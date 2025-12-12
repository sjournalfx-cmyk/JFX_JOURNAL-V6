
import { EventEmitter } from 'events';

// Global event emitter for inter-process communication
// In a serverless environment, this would need Redis or similar
declare global {
    var eaEventEmitter: EventEmitter | undefined;
}

if (!global.eaEventEmitter) {
    global.eaEventEmitter = new EventEmitter();
    global.eaEventEmitter.setMaxListeners(100);
}

export const eaEvents = global.eaEventEmitter!;
