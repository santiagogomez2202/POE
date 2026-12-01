import { Product } from './Product.js';

// Hija de Product: cosas que se echan a perder (bebidas, lacteos, pan).
// Se compra poquito y seguido para que nada se desperdicie (1.5 veces el minimo).
export class PerishableProduct extends Product {
    suggestedReorder() {
        return Math.max(0, Math.ceil(this.minStock * 1.5) - this.currentStock);
    }

    describePolicy() {
        return 'Perishable: buy small batches often to avoid waste (target: 1.5x the minimum).';
    }
}
