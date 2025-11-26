// ...existing code...
const Product = require('../models/Product');

function listAll(req, res) {
    Product.getAll((err, products) => {
        if (err) {
            console.error('Product list error:', err);
            req.flash('error', 'Unable to load products.');
            return res.redirect('/');
        }

        // Render inventory for admin, shopping for users, otherwise return JSON
        const url = req.originalUrl || req.url || '';
        if (url.includes('/inventory')) {
            return res.render('inventory', { products, user: req.session.user, messages: req.flash() });
        } else if (url.includes('/shopping')) {
            return res.render('shopping', { products, user: req.session.user, messages: req.flash() });
        } else {
            return res.json(products);
        }
    });
}

function getById(req, res) {
    const id = req.params.id;
    Product.getById(id, (err, product) => {
        if (err) {
            console.error('Get product error:', err);
            req.flash('error', 'Unable to load product.');
            return res.redirect('/shopping');
        }
        if (!product) {
            req.flash('error', 'Product not found.');
            return res.redirect('/shopping');
        }

        const url = req.originalUrl || req.url || '';
        // If route is updateProduct show update form, otherwise show product details
        if (url.includes('/updateProduct') || url.includes('/editProduct')) {
            return res.render('updateProduct', { product, user: req.session.user, messages: req.flash() });
        } else {
            return res.render('product', { product, user: req.session.user, messages: req.flash() });
        }
    });
}

function add(req, res) {
    // build product from body and optional uploaded file
    const product = {
        productname: req.body.productname,
        quantity: req.body.quantity,
        Price: req.body.Price,
        image: req.file ? req.file.filename : req.body.image || null
    };

    Product.add(product, (err, result) => {
        if (err) {
            console.error('Add product error:', err);
            req.flash('error', 'Unable to add product.');
            return res.redirect('/addProduct');
        }
        req.flash('success', 'Product created.');
        return res.redirect('/inventory');
    });
}

function update(req, res) {
    const id = req.params.id;
    const product = {
        productname: req.body.productname,
        quantity: req.body.quantity,
        Price: req.body.Price,
        image: req.file ? req.file.filename : req.body.image || null
    };

    Product.update(id, product, (err, result) => {
        if (err) {
            console.error('Update product error:', err);
            req.flash('error', 'Unable to update product.');
            return res.redirect(`/updateProduct/${id}`);
        }
        if (result && result.affectedRows === 0) {
            req.flash('error', 'Product not found.');
            return res.redirect('/inventory');
        }
        req.flash('success', 'Product updated.');
        return res.redirect('/inventory');
    });
}

function remove(req, res) {
    const id = req.params.id;
    Product.delete(id, (err, result) => {
        if (err) {
            console.error('Delete product error:', err);
            req.flash('error', 'Unable to delete product.');
            return res.redirect('/inventory');
        }
        if (result && result.affectedRows === 0) {
            req.flash('error', 'Product not found.');
            return res.redirect('/inventory');
        }
        req.flash('success', 'Product deleted.');
        return res.redirect('/inventory');
    });
}

module.exports = {
    listAll,
    getById,
    add,
    update,
    delete: remove
};
// ...existing code...