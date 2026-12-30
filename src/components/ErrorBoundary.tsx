import { Component } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { reportError } from '../lib/telemetry';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    reportError('react_error', error);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="glass-surface w-full max-w-md space-y-4 rounded-2xl border p-6 text-center">
          <AlertTriangle className="mx-auto h-9 w-9 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <div className="space-y-1">
            <h1 className="type-headline text-slate-900 dark:text-slate-50">Something went wrong</h1>
            <p className="type-body-sm text-slate-600 dark:text-slate-400">
              {this.state.message}
            </p>
          </div>
          <button
            type="button"
            onClick={this.handleReload}
            className="font-ui inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Return home
          </button>
        </div>
      </div>
    );
  }
}
