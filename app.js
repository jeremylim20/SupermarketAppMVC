const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const multer = require('multer');
const app = express();

// Import database connection
const connection = require('./db');

// Import controllers
const productController = require('./controllers/ProductController');
const paymentController = require('./controllers/PaymentController');

// Set up multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/images');
    },
    filename: (req, file, cb) => {
        cb(null, file.originalname);
    }
});

const upload = multer({ storage: storage });

// Set up view engine
app.set('view engine', 'ejs');
// enable static files
app.use(express.static('public'));
// enable form processing
app.use(express.urlencoded({
    extended: false
}));

// Session Middleware
app.use(session({
    secret: 'secret',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }
}));

app.use(flash());

// Middleware to check if user is logged in
const checkAuthenticated = (req, res, next) => {
    if (req.session.user) {
        next();
    } else {
        req.flash('error', 'Please log in first');
        res.redirect('/login');
    }
};

// Middleware to check if user is admin
const checkAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.role === 'admin') {
        next();
    } else {
        req.flash('error', 'Admin access required');
        res.redirect('/');
    }
};

// Middleware for form validation
const validateRegistration = (req, res, next) => {
    const { username, email, password, address, contact, role } = req.body;

    if (!username || !email || !password || !address || !contact || !role) {
        req.flash('error', 'All fields are required');
        return res.redirect('/register');
    }

    if (password.length < 6) {
        req.flash('error', 'Password should be at least 6 or more characters long');
        req.flash('formData', req.body);
        return res.redirect('/register');
    }
    next();
};

// Define routes
app.get('/', (req, res) => {
    res.render('index', { user: req.session.user });
});

// Use controller to list products (controller should render inventory or redirect as appropriate)
app.get('/inventory', checkAuthenticated, checkAdmin, (req, res) => {
    return productController.listAll(req, res);
});

// Registration routes (no DB connection code here)
app.get('/register', (req, res) => {
    res.render('register', { messages: req.flash('error'), formData: req.flash('formData')[0], user: req.session.user });
});

app.post('/register', validateRegistration, (req, res) => {
    const { username, email, password, address, contact, role } = req.body;

    // Keep using the model layer or another controller for users if available.
    // This app.js update focuses on moving product DB logic into the product controller.
    const db = require('./db'); // reuse existing db connection module if needed
    const sql = 'INSERT INTO users (username, email, password, address, contact, role) VALUES (?, ?, SHA1(?), ?, ?, ?)';
    db.query(sql, [username, email, password, address, contact, role], (err, result) => {
        if (err) {
            console.error('Registration DB error:', err);
            req.flash('error', 'Registration failed. Please try again later.');
            return res.redirect('/register');
        }
        req.flash('success', 'Registration successful! Please log in.');
        res.redirect('/login');
    });
});

app.get('/login', (req, res) => {
    res.render('login', { messages: req.flash('success'), errors: req.flash('error'), user: req.session.user });
});

// Login route
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    const sql = 'SELECT * FROM users WHERE email = ? AND password = SHA1(?)';
    
    connection.query(sql, [email, password], (err, results) => {
        if (err) {
            req.flash('error', 'Database error');
            return res.redirect('/login');
        }
        
        if (results.length === 0) {
            req.flash('error', 'Invalid email or password');
            return res.redirect('/login');
        }
        
        req.session.user = results[0];
        res.redirect('/');
    });
});

// Shopping route: pass flashes and cart count
app.get('/shopping', checkAuthenticated, (req, res) => {
    const sql = 'SELECT * FROM products';
    connection.query(sql, (err, results) => {
        if (err) {
            console.error('Error fetching products:', err);
            req.flash('error', 'Error fetching products');
            return res.redirect('/');
        }
        const cartCount = (req.session.cart || []).reduce((sum, it) => sum + (it.quantity || 0), 0);
        res.render('shopping', { 
            results, 
            user: req.session.user, 
            messages: req.flash('success'), 
            errors: req.flash('error'), 
            cartCount 
        });
    });
});

// Add-to-cart (accepts POST /add-to-cart and POST /add-to-cart/:id)
app.post(['/add-to-cart', '/add-to-cart/:id'], checkAuthenticated, (req, res) => {
    const productId = req.params.id || req.body.productId;
    const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1);

    if (!productId) {
        req.flash('error', 'Product id missing');
        return res.redirect('/shopping');
    }

    const sql = 'SELECT * FROM products WHERE id = ?';
    connection.query(sql, [productId], (err, results) => {
        if (err) {
            console.error('DB error fetching product:', err);
            req.flash('error', 'Error adding product to cart');
            return res.redirect('/shopping');
        }
        if (!results || results.length === 0) {
            req.flash('error', 'Product not found');
            return res.redirect('/shopping');
        }

        const product = results[0];
        const cartItem = {
            id: product.id,
            productName: product.productName || product.name,
            price: parseFloat(product.price) || 0,
            quantity: Math.min(quantity, Number(product.quantity) || quantity)
        };

        if (!req.session.cart) req.session.cart = [];
        const existing = req.session.cart.find(i => i.id == cartItem.id);
        if (existing) {
            existing.quantity += cartItem.quantity;
        } else {
            req.session.cart.push(cartItem);
        }

        req.flash('success', `${cartItem.productName} added to cart`);
        res.redirect('/shopping');
    });
});

app.get('/cart', checkAuthenticated, (req, res) => {
    const cart = req.session.cart || [];
    res.render('cart', { cart, user: req.session.user });
});

// Add checkout route
app.get('/checkout', checkAuthenticated, (req, res) => {
    const cart = req.session.cart || [];
    if (cart.length === 0) {
        req.flash('error', 'Your cart is empty');
        return res.redirect('/shopping');
    }
    res.render('Checkout', { cart, user: req.session.user });
});

// Add payment processing route
app.post('/process-payment', checkAuthenticated, (req, res) => {
    paymentController.processPayment(req, res);
});

// Add payment confirmation route
app.get('/payment-confirmation', checkAuthenticated, (req, res) => {
    res.render('paymentConfirmation', { user: req.session.user });
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

// Use controller to get single product (controller should render the product view)
app.get('/product/:id', checkAuthenticated, (req, res) => {
    const sql = 'SELECT * FROM products WHERE id = ?';
    connection.query(sql, [req.params.id], (err, results) => {
        if (err || results.length === 0) {
            req.flash('error', 'Product not found');
            return res.redirect('/shopping');
        }
        res.render('product', { results, user: req.session.user });
    });
});

// Inventory route
app.get('/inventory', checkAuthenticated, checkAdmin, (req, res) => {
    const sql = 'SELECT * FROM products';
    connection.query(sql, (err, results) => {
        if (err) {
            req.flash('error', 'Error fetching products');
            return res.redirect('/');
        }
        res.render('inventory', { results, user: req.session.user });
    });
});

// Add product route
app.get('/addProduct', checkAuthenticated, checkAdmin, (req, res) => {
    res.render('addProduct', { user: req.session.user });
});

app.post('/addProduct', checkAuthenticated, checkAdmin, upload.single('image'), (req, res) => {
    const { name, quantity, price } = req.body;
    const image = req.file ? req.file.filename : 'default.jpg';
    
    const sql = 'INSERT INTO products (productName, quantity, price, image) VALUES (?, ?, ?, ?)';
    connection.query(sql, [name, quantity, price, image], (err) => {
        if (err) {
            req.flash('error', 'Error adding product');
            return res.redirect('/addProduct');
        }
        req.flash('success', 'Product added successfully');
        res.redirect('/inventory');
    });
});

// Update product route
app.get('/updateProduct/:id', checkAuthenticated, checkAdmin, (req, res) => {
    const sql = 'SELECT * FROM products WHERE id = ?';
    connection.query(sql, [req.params.id], (err, results) => {
        if (err || results.length === 0) {
            req.flash('error', 'Product not found');
            return res.redirect('/inventory');
        }
        res.render('updateProduct', { results, user: req.session.user });
    });
});

app.post('/updateProduct/:id', checkAuthenticated, checkAdmin, upload.single('image'), (req, res) => {
    const { name, quantity, price } = req.body;
    const image = req.file ? req.file.filename : req.body.currentImage;
    
    const sql = 'UPDATE products SET productName = ?, quantity = ?, price = ?, image = ? WHERE id = ?';
    connection.query(sql, [name, quantity, price, image, req.params.id], (err) => {
        if (err) {
            req.flash('error', 'Error updating product');
            return res.redirect(`/updateProduct/${req.params.id}`);
        }
        req.flash('success', 'Product updated successfully');
        res.redirect('/inventory');
    });
});

// Delete product route
app.get('/deleteProduct/:id', checkAuthenticated, checkAdmin, (req, res) => {
    const sql = 'DELETE FROM products WHERE id = ?';
    connection.query(sql, [req.params.id], (err) => {
        if (err) {
            req.flash('error', 'Error deleting product');
            return res.redirect('/inventory');
        }
        req.flash('success', 'Product deleted successfully');
        res.redirect('/inventory');
    });
});

// Logout route
app.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.redirect('/');
        }
        res.redirect('/login');
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
