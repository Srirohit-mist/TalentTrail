import React from 'react';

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
    return { hasError: true, message: error.message || 'Unexpected rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="glass-card max-w-md rounded-2xl p-6 text-center space-y-3 border border-[#E8364B]/40">
            <h2 className="font-display text-xl font-bold text-[#B4223A]">Something went wrong</h2>
            <p className="text-xs text-slate-300">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="rounded-xl bg-[#FF5EA8] px-4 py-2 text-xs font-semibold text-white"
            >
              Reload TalentTrail India
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
