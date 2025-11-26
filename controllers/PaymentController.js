const express = require('express');
const router = express.Router();
const Payment = require('../models/Payment');

exports.processPayment = (req, res) => {
    const { cardNumber, expiryDate, cvv } = req.body;
    const cart = req.session.cart || [];

    // Validate cart
    if (cart.length === 0) {
        req.flash('error', 'Your cart is empty');
        return res.redirect('/shopping');
    }

    // Validate payment details
    if (!cardNumber || !expiryDate || !cvv) {
        req.flash('error', 'All payment fields are required');
        return res.redirect('/checkout');
    }

    // Simulate payment success - clear cart and redirect
    req.session.cart = [];
    res.redirect('/payment-confirmation');
};

// Export the router
module.exports = router;