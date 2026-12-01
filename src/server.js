import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import { eventBus } from './events/AppEventEmitter.js';
import { EVENT_TYPES } from './config/constants.js';
import './events/listeners/alertListener.js';                       // Evento #08: el listener de alertas (con importarlo ya empieza a escuchar)
import { flushAudit } from './events/listeners/auditListener.js';   // Evento #10: el listener de auditoria (guarda el registro de cambios)
import { addClient, removeClient } from './events/listeners/uiListener.js'; // Evento #11: el listener de la interfaz (avisa a los navegadores para que se actualicen)

import database from './config/database.js';
import { ProductService } from './services/ProductService.js';
import { AlertService } from './services/AlertService.js';
import { ReportService } from './services/ReportService.js';
import { StatsService } from './services/StatsService.js';
import { recentMovements } from './collections/DataStructures.js';
import { Serializer } from './utils/Serializer.js';
import { AppError, ValidationError } from './utils/Errors.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));


// EVENTO #9: red de seguridad para errores que nadie atrapo.
// Se anotan en el archivo de auditoria y el servidor sigue prendido (eso pide la rubrica).

process.on('uncaughtException', (error) => {
    console.error('[EVENT #09] UNCAUGHT EXCEPTION:', error.message);
    eventBus.emit(EVENT_TYPES.AUDIT_LOG, { action: 'UNCAUGHT_EXCEPTION', entityId: 'SYSTEM', details: error.stack || error.message });
});

process.on('unhandledRejection', (reason) => {
    const message = reason instanceof Error ? (reason.stack || reason.message) : String(reason);
    console.error('[EVENT #09] UNHANDLED REJECTION:', message);
    eventBus.emit(EVENT_TYPES.AUDIT_LOG, { action: 'UNHANDLED_REJECTION', entityId: 'SYSTEM', details: message });
});

export const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: process.env.CORS_ORIGIN || false })); // solo nuestra propia pagina puede usar la API (salvo que CORS_ORIGIN diga otra cosa)
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Envuelve las rutas: si algo falla, el error pasa directo al manejador de errores del final
const route = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

// El frontend manda cost_price (snake_case) y los servicios piden costPrice (camelCase); esto lo traduce
const toInput = (body = {}) => ({
    name: body.name,
    category: body.category,
    unit: body.unit,
    costPrice: body.cost_price,
    supplierId: body.supplier_id,
    currentStock: body.current_stock,
    minStock: body.min_stock
});

const toId = (value) => {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) throw new ValidationError('Invalid id');
    return id;
};


// RUTAS DE LA API: son delgadas a proposito. Solo reciben la peticion y llaman a un servicio; la logica esta en los servicios


// Evento #11: deja una conexion abierta (SSE) para avisarle a cada navegador "algo cambio" y que la pagina se actualice sola
app.get('/api/events', (req, res) => {
    res.set({
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no'
    });
    res.flushHeaders();
    res.write('retry: 3000\n\n');
    addClient(res);
    req.on('close', () => removeClient(res));
});

app.get('/api/summary', route(async (req, res) => {
    res.json(await ReportService.summary());
}));

// CRUD de productos
app.get('/api/products', route(async (req, res) => {
    const products = await ProductService.getAll();
    res.json(products.map(p => p.toApi()));
}));

// Descarga todo el inventario en un archivo JSON (la clase Serializer hace la conversion)
app.get('/api/products/export', route(async (req, res) => {
    const products = await ProductService.getAll();
    res.type('application/json')
       .attachment('inventory.json')
       .send(Serializer.toJSON(products));
}));

app.get('/api/products/:id', route(async (req, res) => {
    const product = await ProductService.getById(toId(req.params.id));
    res.json(product.toApi());
}));

app.post('/api/products', route(async (req, res) => {
    const product = await ProductService.create(toInput(req.body));
    res.status(201).json({ id: product.id, ok: true });
}));

app.put('/api/products/:id', route(async (req, res) => {
    await ProductService.update(toId(req.params.id), toInput(req.body));
    res.json({ ok: true });
}));

app.delete('/api/products/:id', route(async (req, res) => {
    await ProductService.remove(toId(req.params.id));
    res.json({ ok: true });
}));

// Proveedores
app.get('/api/suppliers', route(async (req, res) => {
    const suppliers = await ProductService.getSuppliers();
    res.json(suppliers.map(s => ({ id: s.id, name: s.name })));
}));

// Registrar un movimiento: la ruta mas importante. Aqui puede dispararse el Evento #08 si el stock llega al minimo
app.post('/api/movements', route(async (req, res) => {
    const { product_id, type, quantity, reason } = req.body;
    const product = await ProductService.registerMovement({ productId: product_id, type, quantity, reason });
    res.json({ alert: product.isCritical(), product: product.toApi() });
}));

app.get('/api/movements', route(async (req, res) => {
    res.json(await ReportService.lastWeekMovements());
}));

app.get('/api/movements/history', route(async (req, res) => {
    res.json(await ReportService.movementHistory());
}));

// Los ultimos 10 movimientos, guardados en memoria en una pila (el mas nuevo sale primero)
app.get('/api/movements/recent', (req, res) => {
    res.json(recentMovements.toArray());
});

// Estadisticas de consumo: el calculo pesado va en un worker thread para que el servidor no se trabe
app.get('/api/stats/consumption', route(async (req, res) => {
    res.json(await StatsService.consumption(req.query.days ?? 30));
}));

// Alertas
app.get('/api/alerts', route(async (req, res) => {
    res.json(await AlertService.listOpen());
}));

app.patch('/api/alerts/:id/resolve', route(async (req, res) => {
    await AlertService.resolve(toId(req.params.id));
    res.json({ ok: true });
}));


// MANEJO GLOBAL DE ERRORES: todos los errores de las rutas llegan aqui.
// Si fue error del usuario, mensaje claro (400/404); si fue algo inesperado, un 500 generico para no mostrar detalles internos.

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    let status = 500;
    let message = 'Internal server error';

    if (err instanceof AppError) {
        status = err.status;
        message = err.message;
    } else if (err.type === 'entity.parse.failed') {
        status = 400;
        message = 'Invalid JSON body';
    } else if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        status = 400;
        message = 'Invalid reference (e.g. the supplier does not exist)';
    }

    if (status >= 500) {
        eventBus.emit(EVENT_TYPES.AUDIT_LOG, { action: 'ERROR', entityId: 'SYSTEM', details: err.stack || err.message });
        console.error('[ERROR]', err.message);
    }
    res.status(status).json({ error: message });
});


// EVENTO #6: apagado limpio (Ctrl+C): cierra conexiones, termina de escribir la auditoria y luego cierra MySQL

let server;
async function shutdown(signal) {
    console.log(`\n${signal} received. Releasing resources...`);
    eventBus.emit(EVENT_TYPES.SYSTEM_SHUTDOWN, { signal });
    eventBus.emit(EVENT_TYPES.AUDIT_LOG, { action: 'SHUTDOWN', entityId: 'SYSTEM', details: signal });
    try {
        await new Promise(resolve => (server ? server.close(resolve) : resolve()));
        await flushAudit();
        await database.end();
    } finally {
        process.exit(0);
    }
}

// En las pruebas no se hace app.listen, para no abrir un puerto de verdad
if (process.env.NODE_ENV !== 'test') {
    server = app.listen(PORT, () => {
        console.log(`POE server running at http://localhost:${PORT}`);
        eventBus.emit(EVENT_TYPES.SYSTEM_READY, { timestamp: new Date().toISOString() });
    });
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
}
