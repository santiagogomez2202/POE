// Centralized constants and event types

export const EVENT_TYPES = {
    // Domain events (CRUD / business)
    PRODUCT_CREATED: 'product:created',
    PRODUCT_UPDATED: 'product:updated',
    PRODUCT_DELETED: 'product:deleted',
    MOVEMENT_REGISTERED: 'movement:registered',
    STOCK_CRITICAL: 'stock:critical',     // [EVENT #08 Custom Alert/Threshold]
    STOCK_RECOVERED: 'stock:recovered',   // Stock is back to a healthy level
    ALERT_CREATED: 'alert:created',
    ALERT_RESOLVED: 'alert:resolved',
    // Audit and errors
    AUDIT_LOG: 'audit:log',               // [EVENT #10 CRUD Data Change] / [EVENT #09 exceptions]
    // System lifecycle
    SYSTEM_READY: 'system:ready',
    SYSTEM_SHUTDOWN: 'system:shutdown',
    // Multiprocessing
    WORKER_DONE: 'worker:done'
};

// Product categories, kept in one place for database consistency
export const CATEGORIES = {
    BEVERAGE: 'Beverage',
    DAIRY: 'Dairy',
    SWEETENER: 'Sweetener',
    PACKAGING: 'Packaging',
    PASTRY: 'Pastry'
};

// Sets: O(1) validation of allowed values
export const CATEGORY_SET = new Set(Object.values(CATEGORIES));
export const MOVEMENT_TYPES = new Set(['inflow', 'outflow']);
