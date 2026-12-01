import { parentPort } from 'worker_threads';

// Corre en un hilo aparte (worker_threads): calcula el consumo promedio por dia y cuantos dias de stock quedan,
// para que el servidor principal nunca se trabe. Recibe las filas por mensaje y responde con postMessage.
parentPort.on('message', ({ rows, days }) => {
    const stats = rows.map(row => {
        const totalOut = Number(row.total_out);
        const avgDaily = totalOut / days;
        const stock = Number(row.current_stock);
        return {
            productId: row.product_id,
            name: row.name,
            totalOut,
            avgDaily: Number(avgDaily.toFixed(2)),
            daysLeft: avgDaily > 0 ? Number((stock / avgDaily).toFixed(1)) : null
        };
    });

    // los que se van a acabar primero van hasta arriba
    stats.sort((a, b) => (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity));
    parentPort.postMessage(stats);
});
