
'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
    
    // Log error details for debugging
    if (process.env.NODE_ENV === 'development') {
      console.error('Error stack:', error.stack);
      console.error('Component stack:', errorInfo.componentStack);
    }
    
    // You could also log to an error reporting service here
    // Example: logErrorToService(error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <Card className="w-full h-full flex flex-col items-center justify-center bg-destructive/10 border-destructive/50">
          <CardHeader>
            <CardTitle className="text-destructive">Something went wrong</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-center text-sm text-destructive-foreground">
              We encountered an error and are working on it. Please try refreshing the page.
            </p>
            {this.state.error && (
              <details className="mt-4 text-xs text-muted-foreground">
                <summary>Error Details</summary>
                <pre className="mt-2 whitespace-pre-wrap">
                  {this.state.error.stack}
                </pre>
              </details>
            )}
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
