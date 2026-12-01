import { eventBus } from '../AppEventEmitter.js';
import { EVENT_TYPES } from '../../config/constants.js';

// Evento #11 (pantalla en vivo): cuando algo cambia, se avisa a todos los navegadores abiertos por SSE
// para que la tabla, las alertas y la grafica se actualicen sin recargar la pagina.
const clients = new Set(); // cada pestana del navegador que esta conectada en este momento

export function addClient(res) {
    clients.add(res);
}

export function removeClient(res) {
    clients.delete(res);
}

export function clientCount() {
    return clients.size;
}

function broadcast(reason, data = {}) {
    const payload = JSON.stringify({ reason, ...data, at: new Date().toISOString() });
    for (const res of clients) {
        res.write(`event: inventory-changed\ndata: ${payload}\n\n`);
    }
}

const REFRESH_EVENTS = [
    EVENT_TYPES.PRODUCT_CREATED,
    EVENT_TYPES.PRODUCT_UPDATED,
    EVENT_TYPES.PRODUCT_DELETED,
    EVENT_TYPES.MOVEMENT_REGISTERED,
    EVENT_TYPES.ALERT_CREATED,
    EVENT_TYPES.ALERT_RESOLVED
];

for (const eventName of REFRESH_EVENTS) {
    eventBus.on(eventName, (data) => broadcast(eventName, { entityId: data?.entityId ?? data?.productId }));
}

// un "ping" cada 25 segundos para que no cierren la conexion por estar quieta
const heartbeat = setInterval(() => {
    for (const res of clients) res.write(': ping\n\n');
}, 25000);
heartbeat.unref();

// al apagar la app (Evento #06) se cierran todas las conexiones abiertas
eventBus.on(EVENT_TYPES.SYSTEM_SHUTDOWN, () => {
    for (const res of clients) res.end();
    clients.clear();
});
