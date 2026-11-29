import { parentPort } from 'worker_threads';

// SECONDARY THREAD (worker_threads): calculates the average consumption and the remaining days
// of stock without blocking the server's Event Loop. It receives movement rows and answers with postMessage.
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

    // The ones that will run out first go on top
    stats.sort((a, b) => (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity));
    parentPort.postMessage(stats);
});
