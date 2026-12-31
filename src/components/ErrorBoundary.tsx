import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let displayMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error) {
          displayMsg = `Storage error (${parsed.operationType || 'operation'} on ${parsed.path || 'database'}): ${parsed.error}`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-screen forge-ambient-bg text-[#F4F7FC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full forge-modal rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-amber-300">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="forge-heading">Something went wrong</h1>
            </div>
            <p className="forge-body break-words">{displayMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="forge-btn-primary"
            >
              <RefreshCw className="w-4 h-4" />
              Reload workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
