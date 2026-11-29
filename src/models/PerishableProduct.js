import { Product } from './Product.js';

// Derived class: perishable supplies (beverages, dairy, pastry).
// Bought in small batches, often, to avoid waste.
export class PerishableProduct extends Product {
    suggestedReorder() {
        return Math.max(0, Math.ceil(this.minStock * 1.5) - this.currentStock);
    }

    describePolicy() {
        return 'Perishable: buy small batches often to avoid waste (target: 1.5x the minimum).';
    }
}
