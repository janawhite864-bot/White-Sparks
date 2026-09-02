/**
 * Stripe Payment Integration for White Sparks Pong
 * Handles all payment processing using Stripe Payment Elements API
 */

// Initialize Stripe (replace with your publishable key)
const stripe = Stripe(window.STRIPE_PUBLISHABLE_KEY || 'pk_test_YOUR_KEY_HERE');
const API_BASE = window.location.origin;

let paymentIntentId = null;
let elements = null;
let paymentElement = null;

// DOM Elements
const paywallOverlay = document.getElementById('paywall-overlay');
const gameContainer = document.getElementById('game-container');
const unlockBtn = document.getElementById('unlock-btn');
const paymentFormContainer = document.getElementById('payment-form-container');
const paymentForm = document.getElementById('payment-form');
const cancelPaymentBtn = document.getElementById('cancel-payment');
const submitPaymentBtn = document.getElementById('submit-payment');
const paymentMessage = document.getElementById('payment-message');

/**
 * Initialize Stripe Elements with the client secret
 */
async function initializeStripeElements(clientSecret) {
    try {
        elements = stripe.elements({ clientSecret });
        
        // Create and mount the payment element
        paymentElement = elements.create('payment');
        paymentElement.mount('#payment-element');
        
        // Set up real-time validation feedback
        paymentElement.on('change', (event) => {
            if (event.error) {
                showMessage(event.error.message, 'error');
            } else {
                paymentMessage.classList.add('hidden');
            }
        });
    } catch (error) {
        console.error('Error initializing Stripe elements:', error);
        showMessage('Failed to initialize payment form. Please try again.', 'error');
    }
}

/**
 * Show payment form when user clicks "Unlock Game"
 */
unlockBtn.addEventListener('click', async () => {
    try {
        unlockBtn.disabled = true;
        unlockBtn.textContent = 'Loading Payment...';

        // Create payment intent on backend
        const response = await fetch(`${API_BASE}/api/create-payment-intent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                email: 'guest@whitesparks.com'
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to create payment intent');
        }

        const data = await response.json();
        paymentIntentId = data.paymentIntentId;

        // Initialize Stripe Elements with the client secret
        await initializeStripeElements(data.clientSecret);

        // Show payment form, hide unlock button
        unlockBtn.classList.add('hidden');
        paymentFormContainer.classList.remove('hidden');
        submitPaymentBtn.disabled = false;
        submitPaymentBtn.textContent = 'Pay $1.99';

    } catch (error) {
        console.error('Error:', error);
        showMessage('Error: ' + error.message, 'error');
        unlockBtn.disabled = false;
        unlockBtn.textContent = 'Unlock Game';
    }
});

/**
 * Cancel payment and return to unlock screen
 */
cancelPaymentBtn.addEventListener('click', (e) => {
    e.preventDefault();
    
    // Hide payment form, show unlock button
    paymentFormContainer.classList.add('hidden');
    unlockBtn.classList.remove('hidden');
    unlockBtn.disabled = false;
    unlockBtn.textContent = 'Unlock Game';
    
    // Clean up payment elements
    if (paymentElement) {
        paymentElement.unmount();
        paymentElement = null;
        elements = null;
    }
    
    // Clear messages
    paymentMessage.classList.add('hidden');
    paymentIntentId = null;
});

/**
 * Handle form submission and payment
 */
paymentForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
        showMessage('Stripe not initialized. Please refresh and try again.', 'error');
        return;
    }

    submitPaymentBtn.disabled = true;
    cancelPaymentBtn.disabled = true;
    submitPaymentBtn.textContent = 'Processing...';

    try {
        // Confirm the payment with Stripe
        const { error, paymentIntent } = await stripe.confirmPayment({
            elements,
            redirect: 'if_required',
        });

        if (error) {
            // Payment failed
            showMessage(`Payment failed: ${error.message}`, 'error');
            submitPaymentBtn.disabled = false;
            cancelPaymentBtn.disabled = false;
            submitPaymentBtn.textContent = 'Pay $1.99';
        } else if (paymentIntent.status === 'succeeded') {
            // Payment successful
            showMessage('✓ Payment successful! Unlocking game...', 'success');
            
            // Verify payment on backend
            const verified = await verifyPayment(paymentIntent.id);
            
            if (verified) {
                // Store unlock status
                sessionStorage.setItem('gameUnlocked', 'true');
                sessionStorage.setItem('paymentIntentId', paymentIntent.id);
                
                // Unlock game after short delay for UX
                setTimeout(() => {
                    unlockGame();
                }, 1500);
            } else {
                showMessage('Payment verified but unable to unlock. Please refresh.', 'error');
                submitPaymentBtn.disabled = false;
                cancelPaymentBtn.disabled = false;
                submitPaymentBtn.textContent = 'Pay $1.99';
            }
        } else if (paymentIntent.status === 'processing') {
            showMessage('Payment processing. Please wait...', 'success');
            // Check status after a delay
            setTimeout(() => {
                checkPaymentStatus(paymentIntent.id);
            }, 2000);
        }
    } catch (error) {
        console.error('Payment error:', error);
        showMessage('Payment error: ' + error.message, 'error');
        submitPaymentBtn.disabled = false;
        cancelPaymentBtn.disabled = false;
        submitPaymentBtn.textContent = 'Pay $1.99';
    }
});

/**
 * Verify payment on backend
 */
async function verifyPayment(paymentIntentId) {
    try {
        const response = await fetch(`${API_BASE}/api/verify-payment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentIntentId })
        });

        const data = await response.json();
        return data.success;
    } catch (error) {
        console.error('Verification error:', error);
        return false;
    }
}

/**
 * Check payment status (for processing state)
 */
async function checkPaymentStatus(paymentIntentId) {
    try {
        const response = await fetch(`${API_BASE}/api/payment-status/${paymentIntentId}`);
        const data = await response.json();
        
        if (data.success && data.payment.status === 'succeeded') {
            sessionStorage.setItem('gameUnlocked', 'true');
            sessionStorage.setItem('paymentIntentId', paymentIntentId);
            unlockGame();
        } else if (data.payment.status === 'processing') {
            // Still processing, check again
            setTimeout(() => {
                checkPaymentStatus(paymentIntentId);
            }, 2000);
        }
    } catch (error) {
        console.error('Status check error:', error);
    }
}

/**
 * Unlock the game and hide paywall
 */
function unlockGame() {
    // Hide paywall, show game
    paywallOverlay.classList.add('hidden');
    gameContainer.classList.remove('hidden');
}

/**
 * Display payment messages
 */
function showMessage(message, type = 'info') {
    paymentMessage.textContent = message;
    paymentMessage.className = 'payment-message';
    if (type !== 'info') {
        paymentMessage.classList.add(type);
    }
    paymentMessage.classList.remove('hidden');
}

/**
 * Check if game is already unlocked (on page reload)
 */
window.addEventListener('load', () => {
    if (sessionStorage.getItem('gameUnlocked') === 'true') {
        unlockGame();
    }
});

console.log('✓ Stripe payment integration loaded');
