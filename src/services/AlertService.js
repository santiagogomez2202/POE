import database from '../config/database.js';
import { eventBus } from '../events/AppEventEmitter.js';
import { EVENT_TYPES } from '../config/constants.js';
import { NotFoundError } from '../utils/Errors.js';

export class AlertService {
    // alertas que siguen abiertas, con los datos de su producto
    static async listOpen() {
        const [rows] = await database.query(`
            SELECT a.id, a.product_id, p.name, p.category, p.unit, a.stock_at_detection, a.min_stock, a.created_at
            FROM alerts a JOIN products p ON p.id = a.product_id
            WHERE a.resolved = 0 ORDER BY a.created_at DESC`);
        return rows;
    }

    // solo crea la alerta si ese producto no tiene ya una abierta (sin duplicados)
    static async createIfNone(productId, stockAtDetection, minStock) {
        const [existing] = await database.query(
            'SELECT id FROM alerts WHERE product_id = ? AND resolved = 0', [productId]
        );
        if (existing.length > 0) return null;

        const [result] = await database.query(
            'INSERT INTO alerts (product_id, stock_at_detection, min_stock, resolved) VALUES (?, ?, ?, 0)',
            [productId, stockAtDetection, minStock]
        );
        eventBus.emit(EVENT_TYPES.ALERT_CREATED, { entityId: result.insertId, productId });
        return result.insertId;
    }

    // cuando alguien presiona el boton "Resolved"
    static async resolve(alertId) {
        const [result] = await database.query(
            'UPDATE alerts SET resolved = 1 WHERE id = ? AND resolved = 0', [alertId]
        );
        if (result.affectedRows === 0) throw new NotFoundError('Alert not found or already resolved');
        eventBus.emit(EVENT_TYPES.ALERT_RESOLVED, { entityId: Number(alertId), details: 'Resolved manually' });
    }

    // cierra las alertas solo cuando el stock ya volvio a la normalidad
    static async resolveByProduct(productId) {
        const [result] = await database.query(
            'UPDATE alerts SET resolved = 1 WHERE product_id = ? AND resolved = 0', [productId]
        );
        if (result.affectedRows > 0) {
            eventBus.emit(EVENT_TYPES.ALERT_RESOLVED, { entityId: productId, details: 'Resolved automatically (stock recovered)' });
        }
    }
}
