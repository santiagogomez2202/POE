import { DomainEntity } from './DomainEntity.js';
import { ValidationError } from '../utils/Errors.js';

// Derived class: extends DomainEntity. Represents any inventory supply.
export class Product extends DomainEntity {
    #name;
    #category;
    #unit;
    #costPrice;
    #currentStock;
    #minStock;
    #supplierId;

    constructor(id, name, category, unit, costPrice, currentStock, minStock, supplierId) {
        super(id);
        this.name = name;                 // the setters validate
        this.#category = category;
        this.#unit = unit ?? null;
        this.costPrice = costPrice ?? 0;
        this.currentStock = currentStock;
        this.minStock = minStock;
        this.#supplierId = supplierId ?? null;
    }

    // --- Getters and setters with validation (encapsulation) ---
    get name() { return this.#name; }
    set name(value) {
        if (typeof value !== 'string' || value.trim() === '') {
            throw new ValidationError('Name is required');
        }
        this.#name = value.trim();
    }

    get category() { return this.#category; }
    get unit() { return this.#unit; }
    get supplierId() { return this.#supplierId; }

    get costPrice() { return this.#costPrice; }
    set costPrice(value) {
        const n = Number(value);
        if (!Number.isFinite(n) || n < 0) throw new ValidationError('Cost must be a number greater than or equal to 0');
        this.#costPrice = n;
    }

    get currentStock() { return this.#currentStock; }
    set currentStock(value) {
        const n = Number(value);
        if (!Number.isInteger(n) || n < 0) {
            throw new ValidationError('Stock must be a whole number greater than or equal to 0');
        }
        this.#currentStock = n;
    }

    get minStock() { return this.#minStock; }
    set minStock(value) {
        const n = Number(value);
        if (!Number.isInteger(n) || n < 0) {
            throw new ValidationError('Minimum stock must be a whole number greater than or equal to 0');
        }
        this.#minStock = n;
    }

    // --- Business logic ---
    // Checks whether the critical threshold has been reached (Event #08)
    isCritical() {
        return this.#currentStock <= this.#minStock;
    }

    // Applies an inflow or outflow; rejects outflows larger than the available stock
    applyMovement(type, quantity) {
        const next = type === 'inflow'
            ? this.#currentStock + quantity
            : this.#currentStock - quantity;
        if (next < 0) {
            throw new ValidationError(`Insufficient stock: only ${this.#currentStock} available`);
        }
        this.#currentStock = next;
    }

    // --- Polymorphism: subclasses override these rules ---
    // Suggested quantity to restock
    suggestedReorder() {
        return Math.max(0, this.#minStock * 2 - this.#currentStock);
    }

    // Description of the purchasing policy
    describePolicy() {
        return 'Standard policy: keep twice the minimum stock.';
    }

    // JSON serialization (camelCase) for logs and exports
    toJSON() {
        return {
            id: this.id,
            name: this.#name,
            category: this.#category,
            unit: this.#unit,
            costPrice: this.#costPrice,
            currentStock: this.#currentStock,
            minStock: this.#minStock,
            supplierId: this.#supplierId,
            isCritical: this.isCritical(),
            suggestedReorder: this.suggestedReorder()
        };
    }

    // Format consumed by the frontend (snake_case, same as the database columns)
    toApi() {
        return {
            id: this.id,
            name: this.#name,
            category: this.#category,
            unit: this.#unit,
            cost_price: this.#costPrice,
            current_stock: this.#currentStock,
            min_stock: this.#minStock,
            supplier_id: this.#supplierId,
            suggested_reorder: this.suggestedReorder()
        };
    }
}
