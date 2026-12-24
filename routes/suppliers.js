const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { readData, writeData } = require('../utils/store');

router.get("/", async (req, res) => {
    const data = await readData('suppliers');
    return res.status(200).json(data);
});
router.post("/", async (req, res) => {
    if (req.body === undefined || req.body === null) {
        return res.status(400).json({ error: "Missing request body" });
    }
    const { name, email, phone, address } = req.body;
    if (!name || !email || !phone || !address) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    const data = await readData('suppliers');

    const newSupplier = {
        supplierId: crypto.randomUUID(),
        name: name,
        email: email,
        phone: phone,
        address: address
    };
    data.push(newSupplier);
    await writeData('suppliers', data);
    return res.status(201).json(newSupplier);
});
router.get("/:id", async (req, res) => {
    const { id } = req.params;
    const data = await readData('suppliers');

    const wanted = data.find((s) => s.supplierId === id);
    if (!wanted) return res.status(404).json({ error: "supplier not found" });
    return res.status(200).json(wanted);

})

router.patch('/:id', async (req, res) => {
    const suppliers = await readData('suppliers');
    const supplier = suppliers.find(s => s.supplierId === req.params.id);
    if (!supplier) return res.status(404).json({ error: 'supplier not found' });

    const body = req.body || {};
    for (const field of ['name', 'email', 'phone', 'address']) {
        if (body[field] !== undefined) {
            if (typeof body[field] !== 'string' || !body[field]) {
                return res.status(400).json({ error: `invalid ${field}` });
            }
            supplier[field] = body[field];
        }
    }

    await writeData('suppliers', suppliers);
    res.json(supplier);
});

module.exports = router;