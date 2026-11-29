import path from 'path';
import { fileURLToPath } from 'url';
import { eventBus } from '../AppEventEmitter.js';
import { EVENT_TYPES } from '../../config/constants.js';
import { auditQueue } from '../../collections/DataStructures.js';
import { FileManager } from '../../utils/FileManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logFilePath = path.join(__dirname, '../../../logs/audit.json');

// Translation of domain events into audit actions
const AUDITED_EVENTS = {
    [EVENT_TYPES.PRODUCT_CREATED]: 'CREATE',
    [EVENT_TYPES.PRODUCT_UPDATED]: 'UPDATE',
    [EVENT_TYPES.PRODUCT_DELETED]: 'DELETE',
    [EVENT_TYPES.MOVEMENT_REGISTERED]: 'MOVEMENT',
    [EVENT_TYPES.ALERT_RESOLVED]: 'ALERT_RESOLVED',
    [EVENT_TYPES.WORKER_DONE]: 'WORKER_DONE'
};

function describe(details) {
    if (typeof details === 'string') return details;
    return JSON.stringify(details);
}

// Writes the queue to disk ONE entry at a time (FIFO). Since there are no simultaneous writes
// to audit.json, no records are lost when events arrive almost at the same time.
let draining = null;
async function drain() {
    while (!auditQueue.isEmpty()) {
        const entry = auditQueue.dequeue();
        try {
            await FileManager.appendToJsonArray(logFilePath, entry);
            console.log(`📝 [AUDIT] ${entry.action} on ID ${entry.entityId}`);
        } catch (error) {
            console.error('❌ Error in the audit listener:', error.message);
        }
    }
}

function schedule() {
    if (!draining) {
        draining = drain().finally(() => { draining = null; if (!auditQueue.isEmpty()) schedule(); });
    }
    return draining;
}

function record(action, entityId, details) {
    auditQueue.enqueue({
        timestamp: new Date().toISOString(),
        action,
        entityId,
        details: describe(details)
    });
    schedule();
}

// SUBSCRIBER (Event #10 - CRUD Data Change): listens to every successful domain event
for (const [eventName, action] of Object.entries(AUDITED_EVENTS)) {
    eventBus.on(eventName, (data) => record(action, data.entityId ?? 'N/A', data.details ?? ''));
}

// Direct entries (errors, unhandled exceptions, startup/shutdown) -> Event #09
eventBus.on(EVENT_TYPES.AUDIT_LOG, (data) => record(data.action, data.entityId ?? 'SYSTEM', data.details ?? ''));

// Waits until everything pending has been written (used when closing the app)
export async function flushAudit() {
    while (draining || !auditQueue.isEmpty()) {
        await schedule();
    }
}
