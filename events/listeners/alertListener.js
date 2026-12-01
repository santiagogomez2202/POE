import { eventBus } from '../AppEventEmitter.js';
import { EVENT_TYPES } from '../../config/constants.js';
import { AlertService } from '../../services/AlertService.js';

// Evento #08 (stock critico): cuando el servicio avisa "stock:critical", aqui se crea la alerta.
// El servicio ni sabe que este archivo existe, y de eso se trata usar eventos.
eventBus.on(EVENT_TYPES.STOCK_CRITICAL, async (data) => {
    try {
        console.log(`[EVENT #08] Critical threshold reached for product ID: ${data.productId}`);
        const alertId = await AlertService.createIfNone(data.productId, data.currentStock, data.minStock);
        if (alertId) console.log(`Alert #${alertId} created for product ${data.productId}`);
    } catch (error) {
        console.error('Error in the critical alert listener:', error.message);
    }
});

// Cuando el stock vuelve a la normalidad, la alerta abierta se cierra sola
eventBus.on(EVENT_TYPES.STOCK_RECOVERED, async (data) => {
    try {
        await AlertService.resolveByProduct(data.productId);
    } catch (error) {
        console.error('Error while resolving recovered alerts:', error.message);
    }
});
