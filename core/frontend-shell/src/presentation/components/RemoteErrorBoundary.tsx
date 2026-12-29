import React from 'react';

interface RemoteErrorBoundaryProps {
  readonly serviceTitle: string;
  readonly resetKey: string;
  readonly onRetry: () => void;
  readonly children: React.ReactNode;
}

interface RemoteErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class RemoteErrorBoundary extends React.Component<RemoteErrorBoundaryProps, RemoteErrorBoundaryState> {
  constructor(props: RemoteErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(err: unknown): RemoteErrorBoundaryState {
    return {
      hasError: true,
      message: err instanceof Error ? err.message : 'Error inesperado al renderizar el componente remoto.',
    };
  }

  componentDidUpdate(prevProps: RemoteErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">{this.props.serviceTitle} — Fallo Aislado del Componente</div>
            <button
              type="button"
              className="pk-btn pk-btn-primary pk-btn-sm"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onRetry();
              }}
            >
              Recargar Vista
            </button>
          </div>
          <div className="pk-card-body" style={{ color: 'var(--pk-muted)' }}>
            {this.state.message}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
