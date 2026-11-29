import { Product } from './Product.js';

// Derived class: packaging (cups, lids, straws). It does not expire, so it is bought in bulk.
export class PackagingProduct extends Product {
    suggestedReorder() {
        return Math.max(0, this.minStock * 4 - this.currentStock);
    }

    describePolicy() {
        return 'Packaging: non-perishable, buy in bulk (target: 4x the minimum).';
    }
}
