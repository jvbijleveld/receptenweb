import { Component, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Notebook } from './Notebook';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Verandert deze waarde, dan wordt de inhoud opnieuw geprobeerd. */
  resetKey: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  resetKey: string;
}

/** Vangt fouten tijdens het tekenen op, zodat er geen wit scherm overblijft. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, resetKey: this.props.resetKey };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  static getDerivedStateFromProps({ resetKey }: ErrorBoundaryProps, state: ErrorBoundaryState) {
    return resetKey === state.resetKey ? null : { hasError: false, resetKey };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <Notebook>
        <h1 className="title my-(--line)">Er ging iets mis</h1>
        <p role="alert">Deze pagina kan niet worden getoond.</p>
        <div className="flex flex-wrap gap-x-3">
          <button type="button" onClick={() => window.location.reload()} className="btn btn-primary">
            Opnieuw laden
          </button>
          <Link to="/" className="btn btn-secondary">
            Naar recepten
          </Link>
        </div>
      </Notebook>
    );
  }
}
