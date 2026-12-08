import SwiftUI
import Charts

// ShipSwift recipe: chart-bar-chart. Types and .sw modifiers preserved.
// Used for the daily-cost timeline; categories are model names.

struct SWBarChart<CategoryType: Hashable & Plottable>: View {
    enum StackMode { case grouped, stacked }

    struct DataPoint: Identifiable {
        let id: UUID
        let date: Date
        let value: Double
        let category: CategoryType
        init(id: UUID = UUID(), date: Date, value: Double, category: CategoryType) {
            self.id = id; self.date = date; self.value = value; self.category = category
        }
    }

    let dataPoints: [DataPoint]
    let colorMapping: [CategoryType: Color]
    var stackMode: StackMode = .grouped
    var showValueLabels: Bool = false
    var barCornerRadius: CGFloat = 3
    var yDomain: ClosedRange<Double>? = nil
    var visibleDays: Int = 14
    var chartHeight: CGFloat = 200
    var title: String? = nil

    @State private var animationProgress: Double = 0

    private var effectiveYDomain: ClosedRange<Double>? {
        if let yDomain { return yDomain }
        guard !dataPoints.isEmpty else { return nil }
        let maxVal: Double
        if stackMode == .stacked {
            let grouped = Dictionary(grouping: dataPoints) { Calendar.current.startOfDay(for: $0.date) }
            guard let m = grouped.values.map({ $0.reduce(0) { $0 + $1.value } }).max(), m > 0 else { return nil }
            maxVal = m
        } else {
            guard let m = dataPoints.map(\.value).max(), m > 0 else { return nil }
            maxVal = m
        }
        return 0...maxVal
    }

    private var chartXDomain: ClosedRange<Date> {
        let cal = Calendar.current
        let today = cal.startOfDay(for: Date())
        let start = cal.date(byAdding: .day, value: -max(visibleDays, 1), to: today)!
        let end = cal.date(byAdding: .day, value: 1, to: today)!
        return start...end
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if let title {
                Text(title).font(.title3).fontWeight(.semibold)
            }

            Chart(dataPoints) { point in
                BarMark(
                    x: .value("Date", point.date, unit: .day),
                    y: .value("Cost", point.value * animationProgress)
                )
                .foregroundStyle(by: .value("Category", point.category))
                .position(by: .value("Category", point.category))
                .clipShape(RoundedRectangle(cornerRadius: barCornerRadius))
            }
            .chartForegroundStyleScale(
                domain: Array(colorMapping.keys),
                range: Array(colorMapping.values)
            )
            .chartXScale(domain: chartXDomain)
            .applyOptionalYDomain(effectiveYDomain)
            .chartYAxis {
                AxisMarks(position: .leading, values: .automatic(desiredCount: 4)) { _ in
                    AxisGridLine()
                    AxisValueLabel()
                }
            }
            .chartXAxis {
                AxisMarks(values: .stride(by: .day, count: 3)) { _ in
                    AxisGridLine()
                    AxisValueLabel(format: .dateTime.month(.abbreviated).day())
                }
            }
            .chartLegend(position: .bottom, alignment: .leading)
            .frame(height: chartHeight)
            .onAppear {
                withAnimation(.easeOut(duration: 1.0).delay(0.15)) {
                    animationProgress = 1.0
                }
            }
        }
    }
}

private extension View {
    @ViewBuilder
    func applyOptionalYDomain(_ domain: ClosedRange<Double>?) -> some View {
        if let domain { self.chartYScale(domain: domain) } else { self }
    }
}

extension SWBarChart where CategoryType == String {
    init(
        dataPoints: [DataPoint],
        colorMapping: [String: Color],
        stackMode: StackMode = .grouped,
        showValueLabels: Bool = false,
        barCornerRadius: CGFloat = 3,
        yDomain: ClosedRange<Double>? = nil,
        visibleDays: Int = 14,
        chartHeight: CGFloat = 200,
        title: String? = nil
    ) {
        self.dataPoints = dataPoints
        self.colorMapping = colorMapping
        self.stackMode = stackMode
        self.showValueLabels = showValueLabels
        self.barCornerRadius = barCornerRadius
        self.yDomain = yDomain
        self.visibleDays = visibleDays
        self.chartHeight = chartHeight
        self.title = title
    }
}
