// Custom data structures used across the system

// 1. Map: in-memory product cache, avoids repeated database queries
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

// 2. Queue (FIFO): audit entries waiting to be written to disk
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

// 3. Stack (LIFO): latest registered movements (the most recent comes out first)
export class MovementStack {
    constructor(limit = 10) {
        this.limit = limit;
        this.items = [];
    }

    push(movement) {
        this.items.push(movement);
        if (this.items.length > this.limit) this.items.shift(); // drop the oldest one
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

    // Most recent first
    toArray() {
        return [...this.items].reverse();
    }
}

// Single instances shared across the whole application
export const inventoryCache = new InventoryCache();
export const auditQueue = new AuditQueue();
export const recentMovements = new MovementStack(10);
