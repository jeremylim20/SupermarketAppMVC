const db = require('../db');

function getAll(callback) {
    const sql = 'SELECT ProductId AS id, productname AS productName, quantity, Price AS price, image FROM products';
    db.query(sql, (err, results) => callback(err, results));
}

function getById(id, callback) {
    const sql = 'SELECT ProductId AS id, productname AS productName, quantity, Price AS price, image FROM products WHERE ProductId = ?';
    db.query(sql, [id], (err, results) => {
        if (err) return callback(err);
        callback(null, results[0] || null);
    });
}

function add(product, callback) {
    const sql = 'INSERT INTO products (productname, quantity, Price, image) VALUES (?, ?, ?, ?)';
    const params = [product.productname, product.quantity, product.Price, product.image];
    db.query(sql, params, (err, result) => callback(err, result));
}

function update(id, product, callback) {
    const sql = 'UPDATE products SET productname = ?, quantity = ?, Price = ?, image = ? WHERE ProductId = ?';
    const params = [product.productname, product.quantity, product.Price, product.image, id];
    db.query(sql, params, (err, result) => callback(err, result));
}

function remove(id, callback) {
    const sql = 'DELETE FROM products WHERE ProductId = ?';
    db.query(sql, [id], (err, result) => callback(err, result));
}

module.exports = {
    getAll,
    getById,
    add,
    update,
    delete: remove
};