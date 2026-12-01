// Aqui viven los nombres de todos los eventos, para no escribirlos mal en otros archivos

export const EVENT_TYPES = {
    // Eventos del negocio (CRUD)
    PRODUCT_CREATED: 'product:created',
    PRODUCT_UPDATED: 'product:updated',
    PRODUCT_DELETED: 'product:deleted',
    MOVEMENT_REGISTERED: 'movement:registered',
    STOCK_CRITICAL: 'stock:critical',     // Evento #8
    STOCK_RECOVERED: 'stock:recovered',   // El stock ya volvio a un nivel sano
    ALERT_CREATED: 'alert:created',
    ALERT_RESOLVED: 'alert:resolved',
    // Auditoria y errores
    AUDIT_LOG: 'audit:log',               // Evento #10 (cambios) y Evento #9 (errores) se escriben por aqui
    // Ciclo de vida del sistema (prender / apagar)
    SYSTEM_READY: 'system:ready',
    SYSTEM_SHUTDOWN: 'system:shutdown',
    // Multiproceso (worker)
    WORKER_DONE: 'worker:done'
};

// Categorias validas, todas en un solo lugar
export const CATEGORIES = {
    BEVERAGE: 'Beverage',
    DAIRY: 'Dairy',
    SWEETENER: 'Sweetener',
    PACKAGING: 'Packaging',
    PASTRY: 'Pastry'
};

// Sets: una forma rapida de checar "este valor esta permitido?"
export const CATEGORY_SET = new Set(Object.values(CATEGORIES));
export const MOVEMENT_TYPES = new Set(['inflow', 'outflow']);
