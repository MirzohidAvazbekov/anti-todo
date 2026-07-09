import { Component, type ErrorInfo, type ReactNode } from "react";

type ErrorBoundaryProps = {
  children: ReactNode;
};

type ErrorBoundaryState = {
  error: Error | null;
};

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    error: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Mini App render failed", error, errorInfo);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="min-h-screen bg-tg-bg p-4 text-tg-text">
          <section className="mx-auto max-w-xl rounded-lg bg-tg-secondary p-4">
            <h1 className="text-lg font-semibold">Mini App failed to render</h1>
            <p className="mt-2 text-sm text-tg-hint">
              {this.state.error.message}
            </p>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
