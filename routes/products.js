const express = require('express');
const { read, save } = require('../utils/store');

const router = express.Router();
const FILE = 'products.json';

router.get('/', async (req, res) => {
    const products = await read('products.json');
    const { category } = req.query;

    if (!category) return res.json(products);

    res.json(products.filter(p =>
        p.category?.toLowerCase() === category.toLowerCase()
    ));
});

router.get('/:id', async (req, res) => {
    const products = await read(FILE);
    const product = products.find(p => p.productId === req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
});

router.post('/', async (req, res) => {
    const { name, sku, category, unitPrice, reorderLevel } = req.body || {};

    if (!name || !sku) {
        return res.status(400).json({ error: 'name and sku are required' });
    }
    if (typeof unitPrice !== 'number' || unitPrice < 0 ||
        typeof reorderLevel !== 'number' || reorderLevel < 0) {
        return res.status(400).json({ error: 'unitPrice and reorderLevel must be numbers, 0 or more' });
    }

    const products = await read(FILE);
    if (products.some(p => p.sku === sku)) {
        return res.status(409).json({ error: 'SKU already exists' });
    }

    const newProduct = {
        productId: 'P' + (101 + products.length),
        name, sku, category, unitPrice, reorderLevel
    };
    products.push(newProduct);
    await save(FILE, products);
    res.status(201).json(newProduct);
});

router.patch('/:id', async (req, res) => {
    const products = await read('products.json');
    const product = products.find(p => p.productId === req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const body = req.body || {};
    const updated = { ...product };

    for (const field of ['name', 'sku', 'category']) {
        if (body[field] === undefined) continue;
        if (typeof body[field] !== 'string' || !body[field]) {
            return res.status(400).json({ error: `invalid ${field}` });
        }
        updated[field] = body[field];
    }
    for (const field of ['unitPrice', 'reorderLevel']) {
        if (body[field] === undefined) continue;
        if (typeof body[field] !== 'number' || body[field] < 0) {
            return res.status(400).json({ error: `invalid ${field}` });
        }
        updated[field] = body[field];
    }
    if (products.some(p => p !== product && p.sku === updated.sku)) {
        return res.status(409).json({ error: 'SKU already exists' });
    }

    Object.assign(product, updated);
    await save('products.json', products);
    res.json(product);
});

module.exports = router;