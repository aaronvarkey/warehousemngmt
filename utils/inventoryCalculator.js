function totalStock(stock, productId) {
    return stock
        .filter(s => s.productId === productId)
        .reduce((sum, s) => sum + s.quantity, 0);
}

module.exports = { totalStock };