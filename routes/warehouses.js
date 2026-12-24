const express = require('express');
const crypto = require('crypto');

const router = express.Router();
const { readData, writeData } = require('../utils/store');

router.get("/", async (req, res) => {
    const data = await readData('warehouses');
    return res.status(200).json(data);
});
router.post("/", async (req, res) => {
    if (req.body === undefined || req.body === null) {
        return res.status(400).json({ error: "missing request body" });
    }
    const { name, location, status } = req.body;
    if (!name || !location || !status) {
        return res.status(400).json({ error: "missing required field/fields" });
    }
    const allowedStatuses = ["active", "inactive"];
    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ error: `status must be "active" or "inactive"` });
    }

    const data = await readData('warehouses');
    const newWarehouse = {
        warehouseId: crypto.randomUUID(),
        name: name,
        location: location,
        status: status,
    };
    data.push(newWarehouse);
    await writeData('warehouses', data);
    return res.status(201).json(newWarehouse);
});


module.exports = router;