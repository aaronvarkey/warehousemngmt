const { logger, errorHandler } = require('./middleware/errorHandler');
const express = require('express');
const app = express();

app.use(logger);
app.use(express.json());
app.use('/api/products', require('./routes/products'));
app.use('/api/suppliers', require('./routes/suppliers'));
app.use('/api/warehouses', require('./routes/warehouses'));
app.use('/api/stock', require('./routes/stock'));
app.use('/api/purchase-orders', require('./routes/purchaseOrders'));
app.use('/api/reports', require('./routes/reports'));
app.use(errorHandler);

app.listen(3000, () => console.log('Server on http://localhost:3000'));
