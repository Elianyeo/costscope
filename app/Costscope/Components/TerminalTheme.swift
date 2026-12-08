import SwiftUI

enum TerminalTheme {
    // Terminal palette matching assets/banner.svg and the Web demo.
    static let green = Color(nsColor: NSColor(red: 0.247, green: 0.722, blue: 0.314, alpha: 1))
    static let cyan = Color(nsColor: NSColor(red: 0.345, green: 0.659, blue: 0.976, alpha: 1))
    static let blue = Color(nsColor: NSColor(red: 0.353, green: 0.522, blue: 0.976, alpha: 1))
    static let purple = Color(nsColor: NSColor(red: 0.737, green: 0.549, blue: 0.976, alpha: 1))
    static let amber = Color(nsColor: NSColor(red: 0.824, green: 0.600, blue: 0.133, alpha: 1))
    static let red = Color(nsColor: NSColor(red: 1.0, green: 0.373, blue: 0.341, alpha: 1))

    static let primary = Color(nsColor: NSColor(red: 0.902, green: 0.929, blue: 0.957, alpha: 1))
    static let secondary = Color(nsColor: NSColor(red: 0.545, green: 0.588, blue: 0.639, alpha: 1))
    static let dim = Color(nsColor: NSColor(red: 0.431, green: 0.463, blue: 0.502, alpha: 1))

    static let background = Color(nsColor: NSColor(red: 0.051, green: 0.071, blue: 0.094, alpha: 1))
    static let panel = Color(nsColor: NSColor(red: 0.075, green: 0.098, blue: 0.129, alpha: 1))
    static let grid = Color(nsColor: NSColor(red: 0.161, green: 0.188, blue: 0.220, alpha: 1))

    static let accentGradient = LinearGradient(
        colors: [green, cyan], startPoint: .leading, endPoint: .trailing
    )
}

struct TerminalWindow<Content: View>: View {
    @ViewBuilder let content: () -> Content

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 8) {
                Circle().fill(TerminalTheme.red).frame(width: 12, height: 12)
                Circle().fill(TerminalTheme.amber).frame(width: 12, height: 12)
                Circle().fill(TerminalTheme.green).frame(width: 12, height: 12)
                Spacer()
                Text("costscope — local cost microscope")
                    .font(.system(size: 11, design: .monospaced))
                    .foregroundStyle(TerminalTheme.dim)
                Spacer()
            }
            .padding(.horizontal, 16)
            .frame(height: 36)
            .background(TerminalTheme.panel)

            content()
        }
        .background(TerminalTheme.background)
        .preferredColorScheme(.dark)
    }
}
