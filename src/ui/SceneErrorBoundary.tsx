/**
 * SceneErrorBoundary.tsx
 *
 * Wraps the <Canvas> so a scene crash never leaves the user with a blank screen.
 * On error, renders a minimal 2D fallback that keeps the timer HUD and all
 * controls working (task 16 will add the full illustrated Fallback2D room).
 */
import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class SceneErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: unknown): State {
    const msg = error instanceof Error ? error.message : String(error);
    return { hasError: true, errorMessage: msg };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    // Log for debugging without crashing; never surface raw error to the user.
    console.error("[Night Shift] Scene error caught by boundary:", error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background:
            "radial-gradient(ellipse at 50% 60%, #1a1228 0%, #07080c 100%)",
          color: "var(--parchment, #efe6d2)",
          fontFamily: "var(--font-body, 'Inter', sans-serif)",
          gap: 16,
          zIndex: 0,
        }}
        aria-label="3D scene unavailable — using simplified view"
      >
        {/* Minimal SVG candle placeholder */}
        <svg
          width="40"
          height="80"
          viewBox="0 0 40 80"
          aria-hidden="true"
          style={{ opacity: 0.7 }}
        >
          {/* Flame */}
          <ellipse cx="20" cy="12" rx="6" ry="10" fill="#ff9a3c" opacity="0.9" />
          <ellipse cx="20" cy="10" rx="3" ry="6"  fill="#ffd27a" />
          {/* Wick */}
          <line x1="20" y1="20" x2="20" y2="26" stroke="#555" strokeWidth="1.5" />
          {/* Wax body */}
          <rect x="12" y="26" width="16" height="48" rx="3" fill="#c8b89a" />
          <rect x="12" y="26" width="16" height="6"  rx="2" fill="#ddd0bb" />
        </svg>

        <p
          style={{
            margin: 0,
            fontSize: 14,
            color: "var(--moon, #c9d4ff)",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            opacity: 0.7,
          }}
        >
          3D scene unavailable
        </p>
        <p style={{ margin: 0, fontSize: 13, opacity: 0.5, maxWidth: 280, textAlign: "center" }}>
          Your timer and controls are still working below.
        </p>
      </div>
    );
  }
}
