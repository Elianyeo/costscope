import Foundation

enum Source: String, CaseIterable, Identifiable {
    case claude = "Claude Code"
    case codex = "Codex"
    case kimi = "Kimi Code"
    case workbuddy = "WorkBuddy"
    case antigravity = "Antigravity"
    case qwen = "Qwen"
    case auto = "Auto-detect"

    var id: String { rawValue }

    var defaultDirectory: String {
        switch self {
        case .claude: return ".claude/projects"
        case .codex: return ".codex/sessions"
        case .kimi: return ".kimi-code/sessions"
        case .workbuddy: return ".workbuddy/traces"
        case .antigravity: return ".antigravity"
        case .qwen: return ".qwen"
        case .auto: return ""
        }
    }

    /// Alternative paths checked during auto-detection.
    var alternateDirectories: [String] {
        switch self {
        case .antigravity: return [".config/antigravity"]
        case .qwen: return [".qwen-code", ".config/qwen"]
        default: return []
        }
    }

    var isAgent: Bool { self != .auto }
}

struct ScanResult {
    let records: [UsageRecord]
    let sessionCount: Int
    let sourceLabel: String
    let rootPath: String
    let detectedSources: [String]
}

enum LogScanner {
    static func scan(source: Source, since: Date? = nil) -> ScanResult {
        if source == .auto { return scanAuto(since: since) }

        let home = FileManager.default.homeDirectoryForCurrentUser
        let root = home.appendingPathComponent(source.defaultDirectory)
        var files = listJSONL(at: root).filter { accepts($0, for: source) }
        var usedRoot = root

        // Auto-detect fallbacks for sources with multiple possible locations.
        if files.isEmpty {
            for alt in source.alternateDirectories {
                let altRoot = home.appendingPathComponent(alt)
                let altFiles = listJSONL(at: altRoot).filter { accepts($0, for: source) }
                if !altFiles.isEmpty {
                    files = altFiles
                    usedRoot = altRoot
                    break
                }
            }
        }

        let records = files.flatMap { parse(file: $0, root: usedRoot, source: source) }
        return ScanResult(
            records: filter(records, since: since),
            sessionCount: files.count,
            sourceLabel: source.rawValue,
            rootPath: "~/" + usedRoot.path.replacingOccurrences(of: home.path + "/", with: ""),
            detectedSources: files.isEmpty ? [] : [source.rawValue]
        )
    }

    /// Probe every known agent source; load only those with real data.
    static func scanAuto(since: Date? = nil) -> ScanResult {
        let results = Source.allCases.filter(\.isAgent).map { scan(source: $0, since: since) }
        let active = results.filter { !$0.records.isEmpty }
        return ScanResult(
            records: active.flatMap(\.records),
            sessionCount: active.reduce(0) { $0 + $1.sessionCount },
            sourceLabel: active.isEmpty ? "No sources detected" : active.map(\.sourceLabel).joined(separator: " · "),
            rootPath: "auto-detected local sources",
            detectedSources: active.map(\.sourceLabel)
        )
    }

    /// Which sources actually have parseable data right now.
    static func detectedSources() -> [Source] {
        Source.allCases.filter(\.isAgent).filter { !scan(source: $0).records.isEmpty }
    }

    private static func accepts(_ file: URL, for source: Source) -> Bool {
        switch source {
        case .kimi: return file.lastPathComponent.hasSuffix("wire.jsonl")
        default: return true
        }
    }

    /// Transparently decompress Codex's rotated .jsonl.zst transcripts.
    private static func readText(_ file: URL) -> String? {
        if !file.lastPathComponent.hasSuffix(".zst") {
            return try? String(contentsOf: file, encoding: .utf8)
        }
        let task = Process()
        task.executableURL = URL(fileURLWithPath: "/usr/bin/env")
        task.arguments = ["zstd", "-dc", file.path]
        let pipe = Pipe()
        task.standardOutput = pipe
        task.standardError = Pipe()
        do {
            try task.run()
            let data = pipe.fileHandleForReading.readDataToEndOfFile()
            task.waitUntilExit()
            guard task.terminationStatus == 0 else { return nil }
            return String(data: data, encoding: .utf8)
        } catch {
            return nil
        }
    }

    private static func filter(_ records: [UsageRecord], since: Date?) -> [UsageRecord] {
        guard let since else { return records }
        return records.filter { r in
            guard let ts = r.timestamp else { return false }
            return parseDate(ts) >= since
        }
    }

    // MARK: - File discovery

    private static func listJSONL(at root: URL) -> [URL] {
        let fm = FileManager.default
        var out: [URL] = []
        guard fm.fileExists(atPath: root.path),
              let enumerator = fm.enumerator(
                at: root,
                includingPropertiesForKeys: [.isRegularFileKey],
                options: [.skipsHiddenFiles, .skipsPackageDescendants]
              )
        else { return out }

        for case let url as URL in enumerator {
            let name = url.lastPathComponent
            let isPlain = url.pathExtension == "jsonl"
            let isCompressed = name.hasSuffix(".jsonl.zst")
            guard isPlain || isCompressed else { continue }
            out.append(url)
        }
        return out
    }

    // MARK: - Parsing dispatch

    private static func parse(file: URL, root: URL, source: Source) -> [UsageRecord] {
        guard let text = readText(file) else { return [] }
        let lines = text.split(separator: "\n").map(String.init)
        let project = projectName(from: file, root: root, source: source)
        let name = file.lastPathComponent
        let sessionId = name.replacingOccurrences(of: ".jsonl.zst", with: "")
                             .replacingOccurrences(of: ".jsonl", with: "")

        switch source {
        case .claude: return parseClaude(lines: lines, project: project, sessionId: sessionId)
        case .codex: return parseCodex(lines: lines, project: project, sessionId: sessionId)
        case .kimi: return parseKimi(lines: lines, file: file)
        case .workbuddy: return parseWorkBuddy(lines: lines, sessionId: sessionId)
        case .antigravity, .qwen, .auto: return parseGeneric(lines: lines, project: project, sessionId: sessionId)
        }
    }

    private static func parseClaude(lines: [String], project: String, sessionId: String) -> [UsageRecord] {
        var out: [UsageRecord] = []
        for line in lines {
            guard let obj = json(line),
                  let msg = obj["message"] as? [String: Any],
                  msg["role"] as? String == "assistant",
                  let usage = msg["usage"] as? [String: Any]
            else { continue }

            let input = num(usage["input_tokens"])
            let cacheWrite = num(usage["cache_creation_input_tokens"])
            let cacheRead = num(usage["cache_read_input_tokens"])
            let output = num(usage["output_tokens"])
            guard input != 0 || cacheWrite != 0 || cacheRead != 0 || output != 0 else { continue }

            var thinking: Double = 0
            if let details = usage["output_tokens_details"] as? [String: Any] {
                thinking = num(details["thinking_tokens"])
            }
            out.append(UsageRecord(
                sessionId: sessionId, project: project,
                model: msg["model"] as? String ?? "unknown",
                timestamp: obj["timestamp"] as? String,
                requestId: obj["requestId"] as? String,
                input: input, cacheWrite: cacheWrite, cacheRead: cacheRead,
                output: output, thinking: thinking
            ))
        }
        return out
    }

    private static func parseCodex(lines: [String], project: String, sessionId: String) -> [UsageRecord] {
        var model = "codex-unknown"
        for line in lines {
            guard let obj = json(line), obj["type"] as? String == "turn_context",
                  let payload = obj["payload"] as? [String: Any]
            else { continue }
            if let m = payload["model"] as? String ?? payload["model_slug"] as? String { model = m }
        }

        var out: [UsageRecord] = []
        for line in lines {
            guard let obj = json(line), obj["type"] as? String == "token_usage_record",
                  let payload = obj["payload"] as? [String: Any],
                  let usage = payload["usage"] as? [String: Any]
            else { continue }

            let rawInput = num(usage["input_tokens"])
            let cached = num(usage["cached_input_tokens"])
            let cacheWrite = num(usage["cache_write_input_tokens"])
            let output = num(usage["output_tokens"])
            guard rawInput != 0 || cached != 0 || cacheWrite != 0 || output != 0 else { continue }

            out.append(UsageRecord(
                sessionId: payload["session_id"] as? String ?? sessionId,
                project: project, model: model,
                timestamp: obj["timestamp"] as? String,
                requestId: payload["response_id"] as? String,
                input: max(0, rawInput - cached), cacheWrite: cacheWrite,
                cacheRead: cached, output: output, thinking: num(usage["reasoning_output_tokens"])
            ))
        }
        return out
    }

    // Kimi Code: usage.record events inside wire.jsonl.
    private static func parseKimi(lines: [String], file: URL) -> [UsageRecord] {
        let components = file.pathComponents
        let sessionId = components.count >= 4 ? components[components.count - 4] : "kimi-session"
        var project = "kimi"
        if sessionId.hasPrefix("wd_") {
            project = String(sessionId.dropFirst(3).split(separator: "_").first ?? "kimi")
        }

        var out: [UsageRecord] = []
        for line in lines {
            guard let obj = json(line), obj["type"] as? String == "usage.record",
                  let usage = obj["usage"] as? [String: Any]
            else { continue }

            let input = num(usage["inputOther"])
            let cacheWrite = num(usage["inputCacheCreation"])
            let cacheRead = num(usage["inputCacheRead"])
            let output = num(usage["output"])
            guard input != 0 || cacheWrite != 0 || cacheRead != 0 || output != 0 else { continue }

            let ms = num(obj["time"])
            let ts = ms > 0 ? ISO8601DateFormatter().string(from: Date(timeIntervalSince1970: ms / 1000)) : nil
            out.append(UsageRecord(
                sessionId: sessionId, project: project,
                model: obj["model"] as? String ?? "kimi-unknown",
                timestamp: ts, requestId: nil,
                input: input, cacheWrite: cacheWrite, cacheRead: cacheRead,
                output: output, thinking: 0
            ))
        }
        return out
    }

    // WorkBuddy: span_end generation events carry toolOutput JSON with OpenAI-style usage.
    private static func parseWorkBuddy(lines: [String], sessionId: String) -> [UsageRecord] {
        var out: [UsageRecord] = []
        for line in lines {
            guard let obj = json(line), obj["type"] as? String == "span_end",
                  let span = obj["span"] as? [String: Any],
                  span["type"] as? String == "generation",
                  let toolOutput = span["toolOutput"] as? String,
                  let data = toolOutput.data(using: .utf8),
                  let arr = (try? JSONSerialization.jsonObject(with: data)) as? [[String: Any]]
            else { continue }

            for item in arr {
                guard let usage = item["usage"] as? [String: Any] else { continue }
                let total = num(usage["prompt_tokens"])
                let cached = num((usage["prompt_tokens_details"] as? [String: Any])?["cached_tokens"])
                let rawOutput = num(usage["completion_tokens"])
                let reasoning = num((usage["completion_tokens_details"] as? [String: Any])?["reasoning_tokens"])
                guard total != 0 || rawOutput != 0 else { continue }

                out.append(UsageRecord(
                    sessionId: sessionId, project: "workbuddy",
                    model: item["model"] as? String ?? "wb-unknown",
                    timestamp: span["startedAt"] as? String,
                    requestId: span["spanId"] as? String,
                    input: max(0, total - cached), cacheWrite: 0, cacheRead: cached,
                    output: max(0, rawOutput - reasoning), thinking: reasoning
                ))
            }
        }
        return out
    }

    // Generic fallback for Antigravity / Qwen — no fabrication when format is unknown.
    private static func parseGeneric(lines: [String], project: String, sessionId: String) -> [UsageRecord] {
        var out: [UsageRecord] = []
        for line in lines {
            guard let obj = json(line) else { continue }
            let usage = obj["usage"] as? [String: Any]
                ?? (obj["message"] as? [String: Any])?["usage"] as? [String: Any]
                ?? (obj["payload"] as? [String: Any])?["usage"] as? [String: Any]
            guard let usage else { continue }

            let input = num(usage["input"] ?? usage["input_tokens"] ?? usage["prompt_tokens"])
            let cacheWrite = num(usage["cacheWrite"] ?? usage["cache_creation_input_tokens"])
            let cacheRead = num(usage["cacheRead"] ?? usage["cached_tokens"] ?? usage["cached_input_tokens"])
            let output = num(usage["output"] ?? usage["output_tokens"] ?? usage["completion_tokens"])
            guard input != 0 || cacheWrite != 0 || cacheRead != 0 || output != 0 else { continue }

            out.append(UsageRecord(
                sessionId: sessionId, project: project,
                model: obj["model"] as? String ?? "unknown",
                timestamp: obj["timestamp"] as? String ?? obj["time"] as? String,
                requestId: obj["requestId"] as? String ?? obj["id"] as? String,
                input: max(0, input - cacheRead), cacheWrite: cacheWrite,
                cacheRead: cacheRead, output: output,
                thinking: num(usage["thinking"] ?? usage["reasoning_tokens"])
            ))
        }
        return out
    }

    // MARK: - Helpers

    private static func json(_ line: String) -> [String: Any]? {
        guard let data = line.data(using: .utf8) else { return nil }
        return (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
    }

    private static func projectName(from file: URL, root: URL, source: Source) -> String {
        let rel = file.path.dropFirst(root.path.count).trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        let first = rel.split(separator: "/").first.map(String.init) ?? ""
        if source != .claude { return first }
        var cleaned = first.replacingOccurrences(of: "^\\-Users\\-[^\\-]+?", with: "", options: .regularExpression)
        cleaned = cleaned.replacingOccurrences(of: "-", with: "/")
        cleaned = cleaned.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        return cleaned.isEmpty ? "unknown" : cleaned
    }

    private static func num(_ value: Any?) -> Double {
        if let n = value as? NSNumber { return n.doubleValue }
        if let s = value as? String, let n = Double(s) { return n }
        return 0
    }

    private static func parseDate(_ s: String) -> Date {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let d = f.date(from: s) { return d }
        if let d = f.date(from: String(s.prefix(19)) + "Z") { return d }
        let plain = DateFormatter()
        plain.dateFormat = "yyyy-MM-dd'T'HH:mm:ss"
        return plain.date(from: String(s.prefix(19))) ?? .distantPast
    }
}
