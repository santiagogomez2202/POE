// Las estructuras de datos que hicimos nosotros

// 1. Map: cache de productos en memoria, para no consultar la base de datos cada vez
export class InventoryCache {
    constructor() {
        this.cacheMap = new Map();
    }

    set(productId, productData) {
        this.cacheMap.set(Number(productId), productData);
    }

    get(productId) {
        return this.cacheMap.get(Number(productId));
    }

    invalidate(productId) {
        this.cacheMap.delete(Number(productId));
    }

    clear() {
        this.cacheMap.clear();
    }

    get size() {
        return this.cacheMap.size;
    }
}

// 2 Cola (FIFO): registros de auditoria esperando ser escritos; el primero que entra es el primero que sale
export class AuditQueue {
    constructor() {
        this.queue = [];
    }

    enqueue(eventData) {
        this.queue.push(eventData);
    }

    dequeue() {
        if (this.isEmpty()) return null;
        return this.queue.shift();
    }

    isEmpty() {
        return this.queue.length === 0;
    }

    get size() {
        return this.queue.length;
    }
}

// 3 Pila (LIFO): los ultimos movimientos; el mas nuevo sale primero
export class MovementStack {
    constructor(limit = 10) {
        this.limit = limit;
        this.items = [];
    }

    push(movement) {
        this.items.push(movement);
        if (this.items.length > this.limit) this.items.shift(); // si se pasa del limite: se tira el mas viejo
    }

    pop() {
        return this.items.pop() ?? null;
    }

    peek() {
        return this.items.length ? this.items[this.items.length - 1] : null;
    }

    isEmpty() {
        return this.items.length === 0;
    }

    // el mas nuevo primero
    toArray() {
        return [...this.items].reverse();
    }
}

// una sola instancia de cada una para toda la app
export const inventoryCache = new InventoryCache();
export const auditQueue = new AuditQueue();
export const recentMovements = new MovementStack(10);
