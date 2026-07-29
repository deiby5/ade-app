import { Component } from 'react';

export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <main className="fatal-error">
          <p className="eyebrow">Momentum Coaching</p>
          <h1>We couldn’t open this workspace</h1>
          <p>
            Reload the page to try again. If the problem continues, clear this site’s
            browser data and reopen the demo.
          </p>
          <button className="button button-primary" onClick={() => globalThis.location.reload()}>
            Reload application
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}
