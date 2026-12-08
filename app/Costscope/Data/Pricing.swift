import Foundation

enum Pricing {
    // USD per 1M tokens. Mirrors src/pricing.js exactly.
    static let defaults: [String: Rate] = [
        "claude-opus-5": Rate(input: 5, cacheWrite: 6.25, cacheRead: 0.5, output: 25),
        "claude-opus-4": Rate(input: 15, cacheWrite: 18.75, cacheRead: 1.5, output: 75),
        "claude-sonnet-4": Rate(input: 3, cacheWrite: 3.75, cacheRead: 0.3, output: 15),
        "claude-sonnet": Rate(input: 3, cacheWrite: 3.75, cacheRead: 0.3, output: 15),
        "claude-haiku": Rate(input: 0.8, cacheWrite: 1, cacheRead: 0.08, output: 4),
        "gpt-6": Rate(input: 2.5, cacheWrite: 3, cacheRead: 0.25, output: 15),
        "gpt-5": Rate(input: 1.25, cacheWrite: 1.5, cacheRead: 0.125, output: 10),
        "gpt-4": Rate(input: 2.5, cacheWrite: 3, cacheRead: 0.25, output: 10),
        "gemini": Rate(input: 1.25, cacheWrite: 1.5, cacheRead: 0.125, output: 10),
        "kimi-code/k3": Rate(input: 0.6, cacheWrite: 1, cacheRead: 0.1, output: 2.5),
        "kimi-code/kimi-for-coding": Rate(input: 0.6, cacheWrite: 1, cacheRead: 0.1, output: 2.5),
    ]

    /// Exact key wins; otherwise longest prefix. Same as Node's matchPricing.
    static func match(_ model: String?, _ table: [String: Rate] = defaults) -> Rate? {
        guard let model, !model.isEmpty else { return nil }
        let lower = model.lowercased()
        if let exact = table[lower] { return exact }
        let keys = table.keys.sorted { $0.count > $1.count }
        return keys.first { lower.hasPrefix($0.lowercased()) }.flatMap { table[$0] }
    }

    static func cost(of r: UsageRecord, rate: Rate?) -> Double? {
        guard let rate else { return nil }
        return (r.input / 1e6) * rate.input
            + (r.cacheWrite / 1e6) * rate.cacheWrite
            + (r.cacheRead / 1e6) * rate.cacheRead
            + (r.output / 1e6) * rate.output
    }

    /// Load ~/.costscope/prices.json if present (same cache as Node CLI).
    static func loadCustomTable() -> [String: Rate] {
        let url = FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent(".costscope/prices.json")
        guard let data = try? Data(contentsOf: url),
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: [String: Double]]
        else { return defaults }

        var table = defaults
        for (key, raw) in json {
            table[key] = Rate(
                input: raw["input"] ?? 0,
                cacheWrite: raw["cacheWrite"] ?? 0,
                cacheRead: raw["cacheRead"] ?? 0,
                output: raw["output"] ?? 0
            )
        }
        return table
    }
}
