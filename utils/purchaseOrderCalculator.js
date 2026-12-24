function purchaseOrderCalculate(orderList){
    let total = 0
    for (const order of orderList){
        const price = order.quantity * order.unitPrice;
        total += price;
    }
    return total
}

module.exports = purchaseOrderCalculate;