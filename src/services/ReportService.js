import database from '../config/database.js';

// Read queries for the dashboard (KPIs, chart and history)
export class ReportService {
    static async summary() {
        const [[kpis]] = await database.query(`
            SELECT
            (SELECT COUNT(*) FROM products) AS supplies,
            (SELECT COUNT(*) FROM alerts WHERE resolved = 0) AS alerts,
            (SELECT COALESCE(SUM(current_stock * cost_price),0) FROM products) AS value,
            (SELECT COUNT(*) FROM products WHERE current_stock <= min_stock) AS critical`);
        return kpis;
    }

    // Movements of the last 7 days grouped by day and type (for the chart)
    static async lastWeekMovements() {
        const [rows] = await database.query(`
            SELECT DATE(created_at) AS day, type, SUM(quantity) AS total
            FROM movements WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
            GROUP BY day, type ORDER BY day`);
        return rows;
    }

    static async movementHistory(limit = 50) {
        const [rows] = await database.query(`
            SELECT m.id, m.product_id, p.name AS product_name, m.type, m.quantity, m.reason, m.created_at
            FROM movements m JOIN products p ON p.id = m.product_id
            ORDER BY m.created_at DESC, m.id DESC LIMIT ?`, [limit]);
        return rows;
    }
}
