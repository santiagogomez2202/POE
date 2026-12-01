import { EventEmitter } from 'events';

// Singleton: hay UN solo bus de eventos para toda la app. Si cada archivo creara el suyo, los listeners nunca oirian los eventos.
class AppEventEmitter extends EventEmitter {
    constructor() {
        super();
        // varios listeners (alertas, auditoria, interfaz) oyen los mismos eventos, por eso permitimos mas de los normales
        this.setMaxListeners(30);
    }
}

// todos importan esta misma instancia
export const eventBus = new AppEventEmitter();
