import database from '../config/database.js';
import { eventBus } from '../events/AppEventEmitter.js';
import { EVENT_TYPES, MOVEMENT_TYPES } from '../config/constants.js';
import { inventoryCache, recentMovements } from '../collections/DataStructures.js';
import { ProductFactory } from '../models/ProductFactory.js';
import { Supplier } from '../models/Supplier.js';
import { NotFoundError, ValidationError } from '../utils/Errors.js';

// CAPA DE SERVICIOS: las reglas del negocio (CRUD, validaciones) y el lugar donde se emiten los eventos.
// Nunca llama directo a alertas / auditoria / interfaz, solo emite eventos. Eso es lo que los mantiene desacoplados.
export class ProductService {

    static async getAll() {
        const [rows] = await database.query('SELECT * FROM products ORDER BY name');
        return rows.map(row => ProductFactory.fromRow(row));
    }

    // lee primero de la cache (Map); la cache se limpia cada vez que algo cambia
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

    // CREAR (tambien queda en la auditoria: Evento #10)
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

    // ACTUALIZAR (va a la auditoria y, si el stock queda muy bajo, se dispara el Evento #8)
    static async update(id, input) {
        await this.getById(id); // falla con un 404 si no existe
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

    // BORRAR (tambien lo anota el Evento #10)
    static async remove(id) {
        const product = await this.getById(id);
        await database.query('DELETE FROM products WHERE id = ?', [id]);
        inventoryCache.invalidate(id);
        eventBus.emit(EVENT_TYPES.PRODUCT_DELETED, { entityId: Number(id), details: `Product deleted: ${product.name}` });
    }

    // Registra una entrada/salida como UNA sola transaccion (todo o nada):
    // bloquea la fila del producto (FOR UPDATE), revisa, actualiza el stock y guarda el movimiento.
    // El bloqueo evita que dos personas saquen producto al mismo tiempo y lo dejen en negativo.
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
            product.applyMovement(type, qty); // se rechaza si no hay stock suficiente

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
        recentMovements.push({ ...movement, at: new Date().toISOString() }); // tambien se guarda en la pila en memoria (los ultimos 10)

        eventBus.emit(EVENT_TYPES.MOVEMENT_REGISTERED, { entityId: id, details: movement });
        ProductService.#emitStockLevel(product);
        return product;
    }

    // Evento #8: stock en el minimo o menos -> evento "critical", si no -> "recovered". Se emite despues del commit, para no avisar algo que luego se revirtio.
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
