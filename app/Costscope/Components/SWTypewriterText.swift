import SwiftUI

// ShipSwift recipe: animation-typewriter-text. Types and .sw modifiers preserved.

enum SWTypewriterStyle: Sendable {
    case none, spring, blur, fade, scale, wave
}

struct SWTypewriterText: View {
    let texts: [String]
    var typingSpeed: Double = 0.04
    var deletingSpeed: Double = 0.03
    var pauseDuration: Double = 2.5
    var animationStyle: SWTypewriterStyle = .spring
    var gradient: LinearGradient = LinearGradient(
        colors: [.cyan, .purple], startPoint: .leading, endPoint: .trailing
    )

    @State private var displayedText = ""
    @State private var currentIndex = 0
    @State private var isDeleting = false
    @State private var charStates: [SWTypewriterTextCharState] = []
    @State private var isActive = false

    var body: some View {
        HStack(spacing: 0) {
            HStack(spacing: 0) {
                ForEach(charStates) { state in
                    Text(state.character)
                        .foregroundStyle(gradient)
                        .transition(transitionForStyle)
                }
            }
            .animation(animationForCurrentAction, value: charStates.count)

            Text("|").foregroundStyle(.clear)
        }
        .onAppear {
            isActive = true
            displayedText = ""
            charStates = []
            currentIndex = 0
            isDeleting = false
            startTyping()
        }
        .onDisappear { isActive = false }
    }

    private var transitionForStyle: AnyTransition {
        switch animationStyle {
        case .none: return .identity
        case .spring: return .asymmetric(
            insertion: .scale(scale: 0.3).combined(with: .opacity),
            removal: .scale(scale: 0.3).combined(with: .opacity))
        case .blur: return .asymmetric(
            insertion: .opacity.combined(with: .typewriterBlur),
            removal: .opacity.combined(with: .typewriterBlur))
        case .fade: return .asymmetric(
            insertion: .move(edge: .top).combined(with: .opacity),
            removal: .move(edge: .bottom).combined(with: .opacity))
        case .scale: return .asymmetric(
            insertion: .scale(scale: 1.5).combined(with: .opacity),
            removal: .scale(scale: 1.5).combined(with: .opacity))
        case .wave: return .asymmetric(
            insertion: .offset(y: -8).combined(with: .opacity),
            removal: .offset(y: 8).combined(with: .opacity))
        }
    }

    private var animationForCurrentAction: Animation {
        if isDeleting {
            switch animationStyle {
            case .none: return .linear(duration: 0)
            default: return .easeOut(duration: 0.12)
            }
        } else {
            switch animationStyle {
            case .none: return .linear(duration: 0)
            case .spring: return .spring(response: 0.3, dampingFraction: 0.6)
            case .scale: return .spring(response: 0.25, dampingFraction: 0.7)
            case .wave: return .easeInOut(duration: 0.15)
            default: return .easeOut(duration: 0.2)
            }
        }
    }

    private func startTyping() {
        guard !texts.isEmpty, isActive else { return }
        typeNextCharacter()
    }

    private func typeNextCharacter() {
        guard isActive else { return }
        var currentText = texts[currentIndex]

        if isDeleting {
            if charStates.isEmpty {
                isDeleting = false
                displayedText = ""
                currentIndex = (currentIndex + 1) % texts.count
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { [self] in
                    guard isActive else { return }
                    startTyping()
                }
            } else {
                DispatchQueue.main.asyncAfter(deadline: .now() + deletingSpeed) { [self] in
                    guard isActive else { return }
                    if !charStates.isEmpty {
                        charStates.removeLast()
                        displayedText = String(displayedText.dropLast())
                    }
                    typeNextCharacter()
                }
            }
        } else if displayedText.count < currentText.count {
            let charIndex = currentText.index(currentText.startIndex, offsetBy: displayedText.count)
            let newChar = String(currentText[charIndex])
            DispatchQueue.main.asyncAfter(deadline: .now() + typingSpeed) { [self] in
                guard isActive else { return }
                displayedText.append(newChar)
                charStates.append(SWTypewriterTextCharState(character: newChar))
                typeNextCharacter()
            }
        } else {
            DispatchQueue.main.asyncAfter(deadline: .now() + pauseDuration) { [self] in
                guard isActive else { return }
                isDeleting = true
                typeNextCharacter()
            }
        }
    }
}

private struct SWTypewriterTextCharState: Identifiable, Equatable {
    let id = UUID()
    var character: String
}

fileprivate extension AnyTransition {
    static var typewriterBlur: AnyTransition {
        .modifier(
            active: SWBlurModifier(radius: 10, opacity: 0),
            identity: SWBlurModifier(radius: 0, opacity: 1)
        )
    }
}

private struct SWBlurModifier: ViewModifier {
    let radius: CGFloat
    let opacity: Double
    func body(content: Content) -> some View {
        content.blur(radius: radius).opacity(opacity)
    }
}

extension SWTypewriterText {
    static func spring(texts: [String]) -> SWTypewriterText {
        SWTypewriterText(texts: texts, animationStyle: .spring)
    }
    static func blur(texts: [String]) -> SWTypewriterText {
        SWTypewriterText(texts: texts, animationStyle: .blur)
    }
}
