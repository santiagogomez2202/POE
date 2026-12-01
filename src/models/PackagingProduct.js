import { Product } from './Product.js';

// Hija de Product: vasos, tapas, popotes. No caducan, asi que se compra mucho de una vez (4 veces el minimo).
export class PackagingProduct extends Product {
    suggestedReorder() {
        return Math.max(0, this.minStock * 4 - this.currentStock);
    }

    describePolicy() {
        return 'Packaging: non-perishable, buy in bulk (target: 4x the minimum).';
    }
}
