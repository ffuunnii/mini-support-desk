import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "./ui/button";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false });
    window.location.href = "/tickets";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center animate-in fade-in zoom-in duration-300">
          <div className="bg-destructive/10 rounded-full p-6 mb-6">
            <AlertTriangle className="h-12 w-12 text-destructive" />
          </div>

          <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl mb-2">
            Something went wrong
          </h1>

          <p className="text-muted-foreground max-w-[420px] mb-8">
            An unexpected error occurred while loading this page. The system
            health check might have failed or the data structure was invalid.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <Button variant="outline" onClick={() => window.location.reload()}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </Button>

            <Button onClick={this.handleReset}>
              <Home className="mr-2 h-4 w-4" />
              Return Home
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
