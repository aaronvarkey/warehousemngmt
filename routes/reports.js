const express = require('express');
const { readData } = require('../utils/store');
const router = express.Router();

router.get('/low-stock', async (req, res) => {
    const products = await readData('products');
    const stock = await readData('stock');
    const lowStock = [];

    for (const product of products) {
        // add up this product's stock across all warehouses
        let total = 0;
        for (const record of stock) {
            if (record.productId === product.productId) total += record.quantity;
        }

        if (total < product.reorderLevel) {
            lowStock.push({ product, availableStock: total, reorderLevel: product.reorderLevel });
        }
    }

    res.json(lowStock);
});

module.exports = router;