// Node.js/Express Backend for Payment Processing
// Install dependencies: npm install express cors dotenv stripe

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const stripe = require('stripe');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize Stripe with the secret key
const stripeClient = stripe(process.env.STRIPE_SECRET_KEY);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory store for tracking payments (use database in production)
const payments = new Map();

/**
 * POST /api/create-payment-intent
 * Create a payment intent for $1.99 charge
 */
app.post('/api/create-payment-intent', async (req, res) => {
    try {
        const { email = 'guest@whitesparks.com' } = req.body;

        // Create payment intent for $1.99 (199 cents)
        const paymentIntent = await stripeClient.paymentIntents.create({
            amount: 199, // $1.99 in cents
            currency: 'usd',
            automatic_payment_methods: {
                enabled: true,
            },
            receipt_email: email,
            metadata: {
                game: 'white-sparks-pong',
                timestamp: new Date().toISOString()
            }
        });

        // Store payment record
        payments.set(paymentIntent.id, {
            amount: paymentIntent.amount,
            currency: paymentIntent.currency,
            status: paymentIntent.status,
            created: new Date(paymentIntent.created * 1000),
            email: email
        });

        res.json({
            success: true,
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id
        });

    } catch (error) {
        console.error('Payment intent error:', error);
        res.status(400).json({
            success: false,
            error: error.message || 'Failed to create payment intent'
        });
    }
});

/**
 * POST /api/verify-payment
 * Verify a payment was completed
 */
app.post('/api/verify-payment', async (req, res) => {
    try {
        const { paymentIntentId } = req.body;

        if (!paymentIntentId) {
            return res.status(400).json({
                success: false,
                error: 'Payment Intent ID is required'
            });
        }

        const paymentIntent = await stripeClient.paymentIntents.retrieve(paymentIntentId);

        res.json({
            success: paymentIntent.status === 'succeeded',
            paymentIntentId: paymentIntent.id,
            amount: paymentIntent.amount,
            status: paymentIntent.status
        });

    } catch (error) {
        console.error('Verification error:', error);
        res.status(400).json({
            success: false,
            error: error.message || 'Verification failed'
        });
    }
});

/**
 * GET /api/payment-status/:paymentIntentId
 * Get the status of a specific payment
 */
app.get('/api/payment-status/:paymentIntentId', async (req, res) => {
    try {
        const { paymentIntentId } = req.params;

        const paymentRecord = payments.get(paymentIntentId);

        if (!paymentRecord) {
            return res.status(404).json({
                success: false,
                error: 'Payment not found'
            });
        }

        res.json({
            success: true,
            payment: paymentRecord
        });

    } catch (error) {
        console.error('Status check error:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Status check failed'
        });
    }
});

/**
 * GET /api/health
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'White Sparks Payment API' });
});

// Serve static files
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        error: 'Internal server error'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🎮 White Sparks Payment API running on port ${PORT}`);
    console.log(`📝 Make sure STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY are set in .env file`);
});
