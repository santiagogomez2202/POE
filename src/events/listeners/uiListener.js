import { eventBus } from '../AppEventEmitter.js';
import { EVENT_TYPES } from '../../config/constants.js';

// SUBSCRIBER (Event #11 - GUI State/Render):
// when something changes on the server, it notifies the connected browsers (Server-Sent Events)
// so they refresh the table, alerts and chart WITHOUT reloading the page.
const clients = new Set(); // Set of open HTTP responses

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

// Heartbeat so proxies and browsers do not close the idle connection
const heartbeat = setInterval(() => {
    for (const res of clients) res.write(': ping\n\n');
}, 25000);
heartbeat.unref();

// When the app closes (Event #06) the open connections are closed
eventBus.on(EVENT_TYPES.SYSTEM_SHUTDOWN, () => {
    for (const res of clients) res.end();
    clients.clear();
});
