
/**
 * Simple backend logger for API routes.
 * In a real app, this would send logs to a service like Sentry or Axiom.
 */
export const logger = {
    info: (message: string, data?: any) => {
        console.log(`[INFO] ${new Date().toISOString()}: ${message}`, data || '');
    },
    error: (message: string, error?: any) => {
        console.error(`[ERROR] ${new Date().toISOString()}: ${message}`, error || '');
        // Here you could also log to a file or external service
    },
    warn: (message: string, data?: any) => {
        console.warn(`[WARN] ${new Date().toISOString()}: ${message}`, data || '');
    }
};
