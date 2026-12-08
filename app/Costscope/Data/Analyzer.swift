import Foundation

enum Analyzer {
    static func summarize(
        _ records: [UsageRecord],
        pricing: [String: Rate],
        sessionCount: Int,
        detectedSources: [String] = []
    ) -> CostSummary {
        var totalCost = 0.0
        var input = 0.0, cacheWrite = 0.0, cacheRead = 0.0, output = 0.0
        var models: [String: Bucket] = [:]
        var projects: [String: Bucket] = [:]
        var days: [String: CostSummary.DayPoint] = [:]
        var priced: [(record: UsageRecord, cost: Double)] = []
        var unpriced = Set<String>()

        for r in records {
            let rate = Pricing.match(r.model, pricing)
            let cost = Pricing.cost(of: r, rate: rate)
            if let cost {
                totalCost += cost
                priced.append((r, cost))
            } else {
                unpriced.insert(r.model)
            }

            input += r.input
            cacheWrite += r.cacheWrite
            cacheRead += r.cacheRead
            output += r.output

            bump(&models, key: r.model, record: r, cost: cost)
            bump(&projects, key: r.project, record: r, cost: cost)
            if let day = r.timestamp.map({ String($0.prefix(10)) }) {
                if days[day] == nil {
                    days[day] = CostSummary.DayPoint(day: day)
                }
                days[day]?.cost += cost ?? 0
                days[day]?.tokens += r.totalTokens
                days[day]?.requests += 1
            }
        }

        let freshInput = input + cacheWrite
        let hitRate = cacheRead + freshInput > 0 ? cacheRead / (cacheRead + freshInput) : 0

        let cumulativeTokens = input + cacheWrite + cacheRead + output
        let peakDayTokens = days.values.map(\.tokens).max() ?? 0
        let longestTaskMinutes = Self.longestSessionMinutes(records)
        let activeDays = days.values.filter { $0.tokens > 0 }.compactMap { Self.parseDay($0.day) }.sorted()
        let streaks = Self.streaks(from: activeDays)

        return CostSummary(
            requests: records.count,
            totalCost: totalCost,
            input: input, cacheWrite: cacheWrite, cacheRead: cacheRead, output: output,
            cacheHitRate: hitRate,
            byModel: models.values.sorted { $0.cost > $1.cost },
            byProject: projects.values.sorted { $0.cost > $1.cost },
            byDay: days.values.sorted { $0.day < $1.day },
            topRequests: priced.sorted { $0.cost > $1.cost }.prefix(5).map(\.record),
            unpricedModels: unpriced.sorted(),
            sessionCount: sessionCount,
            detectedSources: detectedSources,
            cumulativeTokens: cumulativeTokens,
            peakDayTokens: peakDayTokens,
            longestTaskMinutes: longestTaskMinutes,
            currentStreak: streaks.current,
            longestStreak: streaks.longest
        )
    }

    /// Longest continuous work burst. A session file can span days, so we split
    /// it into task segments whenever the gap between requests exceeds 2 hours.
    private static func longestSessionMinutes(_ records: [UsageRecord]) -> Double {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        var bySession: [String: [Date]] = [:]

        for r in records {
            guard let ts = r.timestamp,
                  let date = f.date(from: ts) ?? f.date(from: String(ts.prefix(19)) + "Z")
            else { continue }
            bySession[r.sessionId, default: []].append(date)
        }

        let gapLimit: TimeInterval = 2 * 60 * 60
        var longest: TimeInterval = 0
        for dates in bySession.values {
            let sorted = dates.sorted()
            var start = sorted[0]
            var last = sorted[0]
            for date in sorted.dropFirst() {
                if date.timeIntervalSince(last) > gapLimit {
                    longest = max(longest, last.timeIntervalSince(start))
                    start = date
                }
                last = date
            }
            longest = max(longest, last.timeIntervalSince(start))
        }
        return longest / 60
    }

    private static func parseDay(_ s: String) -> Date? {
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        return f.date(from: s)
    }

    /// Consecutive active-day streaks, anchored to today/yesterday for "current".
    private static func streaks(from activeDays: [Date]) -> (current: Int, longest: Int) {
        guard !activeDays.isEmpty else { return (0, 0) }
        let cal = Calendar.current
        let unique = activeDays.map { cal.startOfDay(for: $0) }
        let set = Set(unique)
        let today = cal.startOfDay(for: Date())

        var longest = 0
        var run = 0
        var prev: Date?
        for day in unique {
            if let p = prev, cal.dateComponents([.day], from: p, to: day).day == 1 {
                run += 1
            } else {
                run = 1
            }
            longest = max(longest, run)
            prev = day
        }

        var anchor = today
        if !set.contains(anchor), let y = cal.date(byAdding: .day, value: -1, to: anchor), set.contains(y) {
            anchor = y
        }
        var current = 0
        var cursor = anchor
        while set.contains(cursor) {
            current += 1
            guard let earlier = cal.date(byAdding: .day, value: -1, to: cursor) else { break }
            cursor = earlier
        }
        return (current, longest)
    }

    private static func bump(_ map: inout [String: Bucket], key: String, record r: UsageRecord, cost: Double?) {
        if map[key] == nil { map[key] = Bucket(key: key) }
        map[key]?.requests += 1
        map[key]?.cost += cost ?? 0
        map[key]?.input += r.input
        map[key]?.cacheWrite += r.cacheWrite
        map[key]?.cacheRead += r.cacheRead
        map[key]?.output += r.output
    }
}
