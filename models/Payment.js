const db = require('../db');

exports.create = (userId, totalAmount, cardNumber, callback) => {
    // Mask card number for security
    const maskedCard = '**** **** **** ' + cardNumber.slice(-4);
    const paymentDate = new Date();

    const sql = 'INSERT INTO payments (user_id, amount, card_last_four, payment_date) VALUES (?, ?, ?, ?)';
    db.query(sql, [userId, totalAmount, maskedCard, paymentDate], callback);
};