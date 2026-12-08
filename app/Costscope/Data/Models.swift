import Foundation

// Normalized per-request usage record, matching the Node CLI's shape.
struct UsageRecord: Identifiable, Sendable {
    let id = UUID()
    let sessionId: String
    let project: String
    let model: String
    let timestamp: String?
    let requestId: String?
    let input: Double
    let cacheWrite: Double
    let cacheRead: Double
    let output: Double
    let thinking: Double

    var totalTokens: Double { input + cacheWrite + cacheRead + output }
}

struct Rate: Sendable {
    let input: Double
    let cacheWrite: Double
    let cacheRead: Double
    let output: Double
}

struct Bucket: Identifiable, Sendable {
    let id = UUID()
    let key: String
    var requests: Int = 0
    var cost: Double = 0
    var input: Double = 0
    var cacheWrite: Double = 0
    var cacheRead: Double = 0
    var output: Double = 0

    var totalTokens: Double { input + cacheWrite + cacheRead + output }
}

struct CostSummary: Sendable {
    let requests: Int
    let totalCost: Double
    let input: Double
    let cacheWrite: Double
    let cacheRead: Double
    let output: Double
    let cacheHitRate: Double
    let byModel: [Bucket]
    let byProject: [Bucket]
    let byDay: [DayPoint]
    let topRequests: [UsageRecord]
    let unpricedModels: [String]
    let sessionCount: Int
    let detectedSources: [String]

    // Stats for the Codex-style activity strip.
    let cumulativeTokens: Double
    let peakDayTokens: Double
    let longestTaskMinutes: Double
    let currentStreak: Int
    let longestStreak: Int

    struct DayPoint: Identifiable, Sendable {
        let id = UUID()
        let day: String
        var cost: Double = 0
        var tokens: Double = 0
        var requests: Int = 0

        var date: Date {
            let f = DateFormatter()
            f.dateFormat = "yyyy-MM-dd"
            f.timeZone = TimeZone.current
            return f.date(from: day) ?? Date()
        }
    }
}
