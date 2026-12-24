const express = require('express');
const crypto = require('crypto');
const router = express.Router();

const { readData, writeData } = require('../utils/store');

router.get('/', async (req, res) => {
    let data = await readData('stock');

    const { productId, warehouseId } = req.query;

    if (productId) {
        data = data.filter((s) => s.productId === productId);
    }
    if (warehouseId) {
        data = data.filter((s) => s.warehouseId === warehouseId);
    }
    return res.status(200).json(data);
});
router.post('/', async (req, res) => {
    if (req.body === undefined || req.body === null) {
        return res.status(400).json({ error: "Missing request body" });
    }
    const { productId, warehouseId, quantity } = req.body;

    if (!productId || !warehouseId || quantity === undefined) {
        return res.status(400).json({ error: "Missing required fields" });
    }
    if (!Number.isInteger(quantity) || quantity < 0) return res.status(400).json({ error: "quantity should be number and can't be negative" });

    const productRecords = await readData('products');
    const warehouseRecords = await readData('warehouses');

    const product = productRecords.some((p) => p.productId === productId);
    const warehouse = warehouseRecords.some((w) => w.warehouseId === warehouseId);

    if (!product || !warehouse) {
        return res.status(400).json({ error: "Invalid/unknown stock info" });
    }
    const newStock = {
        stockRecordId: crypto.randomUUID(),
        productId: productId,
        warehouseId: warehouseId,
        quantity: quantity,
        lastUpdated: new Date().toISOString()
    };
    const stockRecords = await readData('stock');
    if (stockRecords.some(s => s.productId === productId && s.warehouseId === warehouseId)) {
        return res.status(409).json({ error: "Stock record already exists" });
    }
    stockRecords.push(newStock);
    await writeData('stock', stockRecords);
    return res.status(201).json(newStock);
});
router.post('/transfers', async (req, res) => {
    if (req.body === undefined || req.body === null) {
        return res.status(400).json({ error: "Missing request body" });
    }

    const { productId, sourceWarehouseId, destinationWarehouseId, quantity } = req.body;

    if (!productId || !sourceWarehouseId || !destinationWarehouseId || !Number.isInteger(quantity)) {
        return res.status(400).json({ error: "Required fields are missing or quantity is not a whole number" });
    }

    if (quantity <= 0) {
        return res.status(400).json({ error: "quantity should be greater than zero" });
    }
    if (sourceWarehouseId === destinationWarehouseId) {
        return res.status(400).json({ error: "stock can't be transferred within the same warehouse" });
    }

    const productsRecord = await readData('products');

    const prodCheck = productsRecord.find(p => p.productId === productId);
    if (!prodCheck) {
        return res.status(404).json({ error: "Product dont exist" });
    }

    const warehousesRecord = await readData('warehouses');

    const sourceWarehouseCheck = warehousesRecord.find(w => w.warehouseId === sourceWarehouseId);
    const destinationWarehouseCheck = warehousesRecord.find(w => w.warehouseId === destinationWarehouseId);
    if (!sourceWarehouseCheck || !destinationWarehouseCheck) {
        return res.status(404).json({ error: "Source or Destination warehouse does not exist" });
    }

    const stocksRecord = await readData('stock');

    const sourceStock = stocksRecord.find(s => s.productId === productId && s.warehouseId === sourceWarehouseId);
    if (!sourceStock) {
        return res.status(404).json({ error: "Corresponding Stock doesn't exist at the source Warehouse" });
    }

    if (sourceStock.quantity < quantity) {
        return res.status(400).json({ error: "Not enough stock quantity to transfer" });
    }

    sourceStock.quantity -= quantity;
    sourceStock.lastUpdated = new Date().toISOString();

    let destStock = stocksRecord.find(s => s.productId === productId && s.warehouseId === destinationWarehouseId);
    if (!destStock) {
        destStock = {
            stockRecordId: crypto.randomUUID(),
            productId: productId,
            warehouseId: destinationWarehouseId,
            quantity: quantity,
            lastUpdated: new Date().toISOString()
        };
        stocksRecord.push(destStock);
    }
    else {
        destStock.quantity += quantity;
        destStock.lastUpdated = new Date().toISOString();
    }

    await writeData('stock', stocksRecord);
    return res.status(200).json({ source: sourceStock, destination: destStock });

});

module.exports = router;