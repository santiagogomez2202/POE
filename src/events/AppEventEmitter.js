import { EventEmitter } from 'events';

// Singleton pattern: guarantees a single event bus instance in the whole app
class AppEventEmitter extends EventEmitter {
    constructor() {
        super();
        // Several subscribers (alerts, audit, UI) listen to the same events
        this.setMaxListeners(30);
    }
}

// Export the one centralized instance
export const eventBus = new AppEventEmitter();
