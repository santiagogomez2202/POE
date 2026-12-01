import { test } from 'node:test';
import assert from 'node:assert/strict';

import { DomainEntity } from '../src/models/DomainEntity.js';
import { Product } from '../src/models/Product.js';
import { PerishableProduct } from '../src/models/PerishableProduct.js';
import { PackagingProduct } from '../src/models/PackagingProduct.js';
import { Supplier } from '../src/models/Supplier.js';
import { ProductFactory } from '../src/models/ProductFactory.js';
import { InventoryCache, AuditQueue, MovementStack } from '../src/collections/DataStructures.js';
import { Serializer } from '../src/utils/Serializer.js';
import { ValidationError } from '../src/utils/Errors.js';

test('DomainEntity is abstract', () => {
    assert.throws(() => new DomainEntity(1), TypeError);
    assert.ok(new Supplier(1, 'ACME') instanceof DomainEntity);
});

test('entity id cannot be reassigned once set', () => {
    const s = new Supplier(5, 'ACME');
    assert.throws(() => { s.id = 6; });
    const fresh = new Supplier(null, 'New');
    fresh.id = 9;
    assert.equal(fresh.id, 9);
});

test('Product validates through setters', () => {
    const p = new Product(1, 'Honey', 'Sweetener', 'jar', 110, 10, 3, null);
    assert.throws(() => { p.currentStock = -1; }, ValidationError);
    assert.throws(() => { p.minStock = 1.5; }, ValidationError);
    assert.throws(() => { p.name = '  '; }, ValidationError);
    assert.throws(() => { p.costPrice = -5; }, ValidationError);
});

test('Product.applyMovement rejects outflows larger than the stock', () => {
    const p = new Product(1, 'Honey', 'Sweetener', 'jar', 110, 10, 3, null);
    assert.throws(() => p.applyMovement('outflow', 11), /insufficient/i);
    assert.equal(p.currentStock, 10);
    p.applyMovement('outflow', 7);
    assert.equal(p.currentStock, 3);
    assert.equal(p.isCritical(), true);
    p.applyMovement('inflow', 5);
    assert.equal(p.isCritical(), false);
});

test('polymorphism: each subclass has its own reorder policy', () => {
    const base = new Product(1, 'Honey', 'Sweetener', 'jar', 1, 2, 10, null);
    const perishable = new PerishableProduct(2, 'Milk', 'Dairy', 'liter', 1, 2, 10, null);
    const packaging = new PackagingProduct(3, 'Cup', 'Packaging', 'piece', 1, 2, 10, null);
    assert.equal(base.suggestedReorder(), 18);       // 2 veces el minimo
    assert.equal(perishable.suggestedReorder(), 13); // 1.5 veces el minimo
    assert.equal(packaging.suggestedReorder(), 38);  // 4 veces el minimo
    assert.notEqual(base.describePolicy(), packaging.describePolicy());
});

test('ProductFactory picks the right class and validates input', () => {
    const row = { id: 1, name: 'Milk', category: 'Dairy', unit: 'liter', cost_price: '22.00', current_stock: 5, min_stock: 2, supplier_id: 3 };
    assert.ok(ProductFactory.fromRow(row) instanceof PerishableProduct);
    assert.ok(ProductFactory.fromRow({ ...row, category: 'Packaging' }) instanceof PackagingProduct);
    assert.equal(ProductFactory.fromRow({ ...row, category: 'Sweetener' }).constructor, Product);
    assert.equal(ProductFactory.fromRow(row).costPrice, 22); // MySQL manda los decimales como texto
    assert.throws(() => ProductFactory.fromInput({ name: 'x', category: 'Nope', currentStock: 1, minStock: 1 }), ValidationError);
});

test('serialization: toJSON / Serializer round trip', () => {
    const p = ProductFactory.fromRow({ id: 1, name: 'Milk', category: 'Dairy', unit: 'liter', cost_price: 22, current_stock: 5, min_stock: 2, supplier_id: null });
    const json = Serializer.toJSON([p]);
    const back = Serializer.fromJSON(json);
    assert.equal(back[0].name, 'Milk');
    assert.equal(back[0].isCritical, false);
    assert.throws(() => Serializer.fromJSON('{bad'));
});

test('Map cache, FIFO queue and LIFO stack', () => {
    const cache = new InventoryCache();
    cache.set(1, { a: 1 });
    assert.deepEqual(cache.get('1'), { a: 1 });
    cache.invalidate(1);
    assert.equal(cache.get(1), undefined);

    const q = new AuditQueue();
    q.enqueue('a'); q.enqueue('b');
    assert.equal(q.dequeue(), 'a');
    assert.equal(q.dequeue(), 'b');
    assert.equal(q.dequeue(), null);

    const s = new MovementStack(3);
    [1, 2, 3, 4].forEach(n => s.push(n));
    assert.deepEqual(s.toArray(), [4, 3, 2]); // limite de 3, el mas nuevo primero
    assert.equal(s.pop(), 4);
    assert.equal(s.peek(), 3);
});
