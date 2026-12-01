import { CATEGORIES, CATEGORY_SET } from '../config/constants.js';
import { ValidationError } from '../utils/Errors.js';
import { Product } from './Product.js';
import { PerishableProduct } from './PerishableProduct.js';
import { PackagingProduct } from './PackagingProduct.js';

// La fabrica: mira la categoria y crea la clase correcta (perecedero o empaque). Eso es lo que hace funcionar el polimorfismo.
const PERISHABLE = new Set([CATEGORIES.BEVERAGE, CATEGORIES.DAIRY, CATEGORIES.PASTRY]);

function classFor(category) {
    if (PERISHABLE.has(category)) return PerishableProduct;
    if (category === CATEGORIES.PACKAGING) return PackagingProduct;
    return Product;
}

export class ProductFactory {
    // a partir de una fila de MySQL
    static fromRow(row) {
        const Klass = classFor(row.category);
        return new Klass(
            row.id, row.name, row.category, row.unit,
            row.cost_price, row.current_stock, row.min_stock, row.supplier_id
        );
    }

    // a partir de lo que escribio el usuario (primero revisa categoria y valores)
    static fromInput(input, id = null) {
        if (!CATEGORY_SET.has(input.category)) {
            throw new ValidationError(`Invalid category. Use one of: ${[...CATEGORY_SET].join(', ')}`);
        }
        const supplierId = input.supplierId === '' || input.supplierId == null ? null : Number(input.supplierId);
        if (supplierId !== null && (!Number.isInteger(supplierId) || supplierId <= 0)) {
            throw new ValidationError('Invalid supplier');
        }
        const Klass = classFor(input.category);
        return new Klass(
            id, input.name, input.category,
            input.unit ? String(input.unit).trim() : null,
            input.costPrice === '' || input.costPrice == null ? 0 : input.costPrice,
            input.currentStock, input.minStock, supplierId
        );
    }
}
