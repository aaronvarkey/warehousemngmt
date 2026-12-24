const express = require('express');
const crypto = require('crypto');
const router = express.Router();

const { readData, writeData } = require('../utils/store');
const purchaseOrderCalculate = require('../utils/purchaseOrderCalculator');

router.get('/', async (req, res) => {
    const data = await readData('purchaseOrders');
    return res.status(200).json(data);
});
router.post('/', async (req, res) => {
    if (!req.body) {
        return res.status(400).json({ error: "missing request body" });
    }
    const { supplierId, items } = req.body;
    if (!supplierId || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "missing required fields" });
    }

    for (let item of items) {
        if (!item || !item.productId || !Number.isInteger(item.quantity) || item.quantity <= 0) return res.status(400).json({ error: "each item needs a productId and a positive whole-number quantity" });
    }

    const productIds = items.map(i => i.productId);
    if (new Set(productIds).size !== productIds.length) {
        return res.status(400).json({ error: "same product listed twice" });
    }

    const supplierRecord = await readData('suppliers');
    const productRecord = await readData('products');
    const purchaseOrderRecord = await readData('purchaseOrders');

    const supplier = supplierRecord.some((s) => s.supplierId === supplierId);
    if (!supplier) return res.status(400).json({ error: "supplier doesn't exist" });

    const orderItems = [];
    for (let item of items) {
        const product = productRecord.find((p) => p.productId === item.productId);
        if (!product) return res.status(400).json({ error: "invalid product ordered" });
        orderItems.push({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: product.unitPrice,
            receivedQuantity: 0
        });
    }
    const total = purchaseOrderCalculate(orderItems);

    const newPurchaseOrder = {
        purchaseOrderId: crypto.randomUUID(),
        supplierId: supplierId,
        items: orderItems,
        status: "pending",
        totalAmount: total,
        orderDate: new Date().toISOString()
    };
    purchaseOrderRecord.push(newPurchaseOrder);
    await writeData('purchaseOrders', purchaseOrderRecord);
    return res.status(201).json(newPurchaseOrder);
});

router.get('/:id', async (req, res) => {
    const { id } = req.params;

    const purchaseOrderRecord = await readData('purchaseOrders');
    const purchaseOrder = purchaseOrderRecord.find(p => p.purchaseOrderId === id);

    if (!purchaseOrder) return res.status(404).json({ error: "purchase order not found" });

    return res.status(200).json(purchaseOrder);
});

router.patch('/:id/receive', async (req, res) => {
    if (!req.body) {
        return res.status(400).json({ error: "missing request body" });
    }
    const { warehouseId, items } = req.body;

    if (!warehouseId || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "missing required fields" });
    }

    const { id } = req.params;
    const purchaseOrderRecord = await readData('purchaseOrders');
    const purchaseOrder = purchaseOrderRecord.find(p => p.purchaseOrderId === id);

    if (!purchaseOrder) return res.status(404).json({ error: "purchase order not found" });
    if (purchaseOrder.status === 'received') {
        return res.status(409).json({ error: "Purchase order already fully received" });
    }
    for (let item of items) {
        if (!item || !item.productId || !Number.isInteger(item.receivedQuantity) || item.receivedQuantity < 0) return res.status(400).json({ error: "each item needs a productId and a non-negative received quantity" });

        const orderItem = purchaseOrder.items.find(i => i.productId === item.productId);

        if (!orderItem) { return res.status(404).json({ error: "Unordered product detected" }) };
        if (item.receivedQuantity < orderItem.receivedQuantity) { return res.status(400).json({ error: "total went backwards" }) };
        if (item.receivedQuantity > orderItem.quantity) { return res.status(400).json({ error: "more arrived than ordered" }) };

    }

    const warehouses = await readData('warehouses');

    const warehouse = warehouses.find((w) => w.warehouseId === warehouseId);
    if (!warehouse) {
        return res.status(400).json({ error: "warehouse doesn't exist" });
    }

    const stockRecord = await readData('stock');

    for (let item of items) {
        const orderItem = purchaseOrder.items.find(i => i.productId === item.productId);
        const newQuantity = item.receivedQuantity - orderItem.receivedQuantity;

        const existingStock = stockRecord.find(
            stock => stock.productId === item.productId &&
                stock.warehouseId === warehouseId
        );

        if (existingStock) {
            existingStock.quantity += newQuantity;
            existingStock.lastUpdated = new Date().toISOString();
        } else {
            const newStock = {
                stockRecordId: crypto.randomUUID(),
                productId: item.productId,
                warehouseId: warehouseId,
                quantity: newQuantity,
                lastUpdated: new Date().toISOString()
            };
            stockRecord.push(newStock);
        }

        orderItem.receivedQuantity = item.receivedQuantity;
    }
    await writeData('stock', stockRecord);
    if (purchaseOrder.items.every(item => item.receivedQuantity === item.quantity)) {
        purchaseOrder.status = 'received';
    }
    else if (purchaseOrder.items.some(item => item.receivedQuantity > 0)) {
        purchaseOrder.status = 'partially_received';
    }
    else {
        purchaseOrder.status = 'pending';
    }

    await writeData('purchaseOrders', purchaseOrderRecord);

    return res.status(200).json(purchaseOrder);

});


module.exports = router;