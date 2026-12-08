import SwiftUI

// ShipSwift recipe: chart-activity-heatmap. Types / .sw behavior preserved.
// Provides streak calculation used by the stats strip.

enum SWActivityHeatmap {
    struct StreakInfo {
        let currentStreak: Int
        let startDate: Date?

        func displayText() -> String {
            guard currentStreak > 0 else { return "No records yet. Start today!" }
            if currentStreak == 1 { return "Started today. Keep it up!" }
            guard let startDate else { return "Current streak started \(currentStreak) days ago." }
            let days = Calendar.current.dateComponents([.day], from: startDate, to: Date()).day ?? 0
            if days < 7 { return "Current streak started \(days) days ago." }
            return "Current streak started \(days / 7) weeks ago."
        }
    }

    static func calculateStreak(from timestamps: [Date]) -> StreakInfo {
        guard !timestamps.isEmpty else { return StreakInfo(currentStreak: 0, startDate: nil) }
        let cal = Calendar.current
        let today = cal.startOfDay(for: Date())
        let days = Set(timestamps.map { cal.startOfDay(for: $0) }).filter { $0 <= today }.sorted(by: >)
        guard let mostRecent = days.first else { return StreakInfo(currentStreak: 0, startDate: nil) }
        let gap = cal.dateComponents([.day], from: mostRecent, to: today).day ?? 0
        guard gap <= 1 else { return StreakInfo(currentStreak: 0, startDate: nil) }

        var count = 1
        var start = mostRecent
        var expected = cal.date(byAdding: .day, value: -1, to: mostRecent)!
        for day in days.dropFirst() {
            let diff = cal.dateComponents([.day], from: expected, to: day).day ?? 999
            if diff == 0 { count += 1; start = day; expected = cal.date(byAdding: .day, value: -1, to: expected)! }
            else { break }
        }
        return StreakInfo(currentStreak: count, startDate: start)
    }
}
