import { Worker } from 'worker_threads';
import database from '../config/database.js';
import { eventBus } from '../events/AppEventEmitter.js';
import { EVENT_TYPES } from '../config/constants.js';
import { ValidationError } from '../utils/Errors.js';

const WORKER_PATH = new URL('../workers/StatsWorker.js', import.meta.url);

export class StatsService {
    // Calculates the consumption of the last N days in a worker thread
    static async consumption(days = 30) {
        const window = Number(days);
        if (!Number.isInteger(window) || window < 1 || window > 365) {
            throw new ValidationError('days must be a whole number between 1 and 365');
        }

        const [rows] = await database.query(`
            SELECT m.product_id, p.name, p.current_stock, SUM(m.quantity) AS total_out
            FROM movements m JOIN products p ON p.id = m.product_id
            WHERE m.type = 'outflow' AND m.created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
            GROUP BY m.product_id, p.name, p.current_stock`, [window]);

        return new Promise((resolve, reject) => {
            const worker = new Worker(WORKER_PATH);
            // Multiprocess event: the secondary thread reports back with a message when it finishes
            worker.once('message', (stats) => {
                eventBus.emit(EVENT_TYPES.WORKER_DONE, {
                    entityId: 'STATS_WORKER',
                    details: `${window}-day consumption calculated for ${stats.length} products`
                });
                worker.terminate();
                resolve(stats);
            });
            worker.once('error', reject);
            worker.postMessage({ rows, days: window });
        });
    }
}
