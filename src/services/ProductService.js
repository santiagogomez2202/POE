import database from '../config/database.js';
import { eventBus } from '../events/AppEventEmitter.js';
import { EVENT_TYPES, MOVEMENT_TYPES } from '../config/constants.js';
import { inventoryCache, recentMovements } from '../collections/DataStructures.js';
import { ProductFactory } from '../models/ProductFactory.js';
import { Supplier } from '../models/Supplier.js';
import { NotFoundError, ValidationError } from '../utils/Errors.js';

// BUSINESS LAYER: CRUD, validation and event emission.
// The service does NOT know who listens to its events (alerts, audit, UI): that is decoupled.
export class ProductService {

    static async getAll() {
        const [rows] = await database.query('SELECT * FROM products ORDER BY name');
        return rows.map(row => ProductFactory.fromRow(row));
    }

    // Uses the cache (Map); it is invalidated on every write
    static async getById(id) {
        const cached = inventoryCache.get(id);
        if (cached) return cached;

        const [rows] = await database.query('SELECT * FROM products WHERE id = ?', [id]);
        if (rows.length === 0) throw new NotFoundError('Product not found');

        const product = ProductFactory.fromRow(rows[0]);
        inventoryCache.set(id, product);
        return product;
    }

    static async getSuppliers() {
        const [rows] = await database.query('SELECT * FROM suppliers ORDER BY name');
        return rows.map(r => new Supplier(r.id, r.name, r.contact, r.phone));
    }

    // CREATE -> Event #10 (CDC)
    static async create(input) {
        const product = ProductFactory.fromInput(input);
        const [result] = await database.query(
            'INSERT INTO products (name, category, unit, cost_price, current_stock, min_stock, supplier_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [product.name, product.category, product.unit, product.costPrice, product.currentStock, product.minStock, product.supplierId]
        );
        product.id = result.insertId;

        eventBus.emit(EVENT_TYPES.PRODUCT_CREATED, { entityId: product.id, details: product.toJSON() });
        ProductService.#emitStockLevel(product);
        return product;
    }

    // UPDATE -> Event #10 (CDC) and, if it reaches the threshold, Event #08
    static async update(id, input) {
        await this.getById(id); // throws 404 if it does not exist
        const product = ProductFactory.fromInput(input, Number(id));
        await database.query(
            'UPDATE products SET name=?, category=?, unit=?, cost_price=?, supplier_id=?, current_stock=?, min_stock=? WHERE id=?',
            [product.name, product.category, product.unit, product.costPrice, product.supplierId, product.currentStock, product.minStock, id]
        );
        inventoryCache.invalidate(id);

        eventBus.emit(EVENT_TYPES.PRODUCT_UPDATED, { entityId: Number(id), details: product.toJSON() });
        ProductService.#emitStockLevel(product);
        return product;
    }

    // DELETE -> Event #10 (CDC)
    static async remove(id) {
        const product = await this.getById(id);
        await database.query('DELETE FROM products WHERE id = ?', [id]);
        inventoryCache.invalidate(id);
        eventBus.emit(EVENT_TYPES.PRODUCT_DELETED, { entityId: Number(id), details: `Product deleted: ${product.name}` });
    }

    // Registers an inflow/outflow ATOMICALLY:
    // locks the row (FOR UPDATE), validates, updates the stock and saves the movement in a single transaction.
    // This way, two users discounting at the same time cannot overwrite each other or leave negative stock.
    static async registerMovement({ productId, type, quantity, reason }) {
        const id = Number(productId);
        const qty = Number(quantity);
        if (!Number.isInteger(id) || id <= 0) throw new ValidationError('A valid product is required');
        if (!MOVEMENT_TYPES.has(type)) throw new ValidationError("Movement type must be 'inflow' or 'outflow'");
        if (!Number.isInteger(qty) || qty <= 0) throw new ValidationError('Quantity must be a positive whole number');
        const cleanReason = reason ? String(reason).trim().slice(0, 160) : null;

        const connection = await database.getConnection();
        let product;
        try {
            await connection.beginTransaction();

            const [rows] = await connection.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [id]);
            if (rows.length === 0) throw new NotFoundError('Product not found');

            product = ProductFactory.fromRow(rows[0]);
            product.applyMovement(type, qty); // throws ValidationError if the stock is not enough

            await connection.query('UPDATE products SET current_stock = ? WHERE id = ?', [product.currentStock, id]);
            await connection.query(
                'INSERT INTO movements (product_id, type, quantity, reason) VALUES (?, ?, ?, ?)',
                [id, type, qty, cleanReason]
            );
            await connection.commit();
        } catch (error) {
            await connection.rollback().catch(() => {});
            throw error;
        } finally {
            connection.release();
        }

        inventoryCache.invalidate(id);
        const movement = { productId: id, name: product.name, type, quantity: qty, reason: cleanReason, stockAfter: product.currentStock };
        recentMovements.push({ ...movement, at: new Date().toISOString() }); // Stack

        eventBus.emit(EVENT_TYPES.MOVEMENT_REGISTERED, { entityId: id, details: movement });
        ProductService.#emitStockLevel(product);
        return product;
    }

    // Event #08: if the stock is at or below the minimum the alert fires; otherwise open alerts are resolved
    static #emitStockLevel(product) {
        if (product.isCritical()) {
            eventBus.emit(EVENT_TYPES.STOCK_CRITICAL, {
                productId: product.id,
                currentStock: product.currentStock,
                minStock: product.minStock
            });
        } else {
            eventBus.emit(EVENT_TYPES.STOCK_RECOVERED, { productId: product.id });
        }
    }
}
