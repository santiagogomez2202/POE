import { DomainEntity } from './DomainEntity.js';
import { ValidationError } from '../utils/Errors.js';

// Un producto (herencia: extiende DomainEntity). Aqui viven las reglas del stock.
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
        this.name = name;                 // pasan por los setters, asi que los valores malos se rechazan
        this.#category = category;
        this.#unit = unit ?? null;
        this.costPrice = costPrice ?? 0;
        this.currentStock = currentStock;
        this.minStock = minStock;
        this.#supplierId = supplierId ?? null;
    }

    //  Getters y setters: son la unica puerta de entrada y revisan los valores (encapsulamiento) 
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

    //  Reglas del negocio 
    // es true cuando el stock esta en el minimo o menos; esto es lo que dispara el Evento #8
    isCritical() {
        return this.#currentStock <= this.#minStock;
    }

    // Suma o resta stock. Sacar mas de lo que hay se rechaza, asi el stock nunca queda negativo
    applyMovement(type, quantity) {
        const next = type === 'inflow'
            ? this.#currentStock + quantity
            : this.#currentStock - quantity;
        if (next < 0) {
            throw new ValidationError(`Insufficient stock: only ${this.#currentStock} available`);
        }
        this.#currentStock = next;
    }

    // --- Polimorfismo: las clases hijas (perecedero, empaque) reescriben estas dos ---
    // cuanto conviene pedir
    suggestedReorder() {
        return Math.max(0, this.#minStock * 2 - this.#currentStock);
    }

    // texto corto que explica la regla de compra
    describePolicy() {
        return 'Standard policy: keep twice the minimum stock.';
    }

    // version camelCase, se usa para los logs y la exportacion a JSON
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

    // version snake_case, que es la que usan el frontend y las columnas de la base de datos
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
