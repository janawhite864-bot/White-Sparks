# Stripe Integration Setup Guide

This guide will walk you through integrating Stripe payments into the White Sparks Pong game.

## Step 1: Create a Stripe Account

1. Go to [stripe.com](https://stripe.com)
2. Click "Sign up" and create a new account
3. Complete the account setup and verification process

## Step 2: Get Your API Keys

1. Log in to your Stripe Dashboard
2. Go to **Developers** → **API keys**
3. You'll see two keys:
   - **Publishable key** (starts with `pk_test_` or `pk_live_`)
   - **Secret key** (starts with `sk_test_` or `sk_live_`)

## Step 3: Configure Environment Variables

1. Create a `.env` file in the project root:
   ```bash
   cp .env.example .env
   ```

2. Open `.env` and add your keys:
   ```
   STRIPE_SECRET_KEY=sk_test_YOUR_KEY_HERE
   STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_KEY_HERE
   PORT=5000
   ```

3. **Never commit `.env` to git!** It's already in `.gitignore`

## Step 4: Install Dependencies

```bash
npm install
```

This installs:
- `express` - Web server
- `cors` - Cross-origin requests
- `dotenv` - Environment variables
- `stripe` - Stripe SDK

## Step 5: Run Locally

```bash
npm start
```

The server will run on `http://localhost:5000`

## Step 6: Test Payment Flow

1. Open `http://localhost:5000` in your browser
2. Click "Unlock Game"
3. Use [Stripe test card numbers](https://stripe.com/docs/testing):
   - **Successful payment**: `4242 4242 4242 4242`
   - **Card declined**: `4000 0000 0000 0002`
   - **Requires 3D Secure**: `4000 0025 0000 3155`
4. Use any future expiration date and any 3-digit CVC

## Step 7: Deploy to Production

When ready to go live:

1. **Switch to Live Mode in Stripe Dashboard**
2. **Get live API keys** (start with `pk_live_` and `sk_live_`)
3. **Update your `.env`** with live keys
4. **Deploy** to your server (Heroku, Render, AWS, etc.)

### Deployment Options:

#### Heroku (Easiest)
```bash
# Install Heroku CLI
npm install -g heroku

# Login
heroku login

# Create app
heroku create your-app-name

# Set environment variables
heroku config:set STRIPE_SECRET_KEY=sk_live_...
heroku config:set STRIPE_PUBLISHABLE_KEY=pk_live_...

# Deploy
git push heroku main
```

#### Render
1. Connect your GitHub repo to [render.com](https://render.com)
2. Create a new Web Service
3. Set environment variables in the dashboard
4. Deploy!

#### AWS/DigitalOcean
1. Deploy Node.js app to your server
2. Set environment variables
3. Use a process manager like `pm2`

## File Structure

```
White-Sparks/
├── server.js              # Express backend with Stripe API
├── index.html             # Game HTML with Stripe form
├── styles.css             # Styling for paywall + game
├── script.js              # Game logic
├── stripe-payment.js      # Stripe payment handling
├── package.json           # Dependencies
├── .env                   # Your API keys (not in git)
├── .env.example           # Template
└── .gitignore             # Excludes .env and node_modules
```

## How It Works

1. **User clicks "Unlock Game"** → `stripe-payment.js` creates a payment intent
2. **Backend creates intent** → Server sends client secret to frontend
3. **User enters card** → Stripe Payment Element handles securely
4. **User submits payment** → Frontend confirms payment with Stripe
5. **Payment succeeds** → Game unlocks!

## API Endpoints

- `POST /api/create-payment-intent` - Create a payment intent
- `POST /api/verify-payment` - Verify payment succeeded
- `GET /api/payment-status/:id` - Check payment status
- `GET /api/health` - Health check

## Testing Webhooks (Advanced)

For production, implement webhooks to track payments:

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks locally
stripe listen --forward-to localhost:5000/webhook

# Get your signing secret and add to .env
```

## Troubleshooting

**"Stripe is not defined"**
- Make sure `stripe-payment.js` loads before your game
- Check that Stripe.js is loaded: `<script src="https://js.stripe.com/v3/"></script>`

**Payment fails silently**
- Check browser console for errors
- Verify API keys are correct
- Check that `.env` is loaded on server

**CORS errors**
- Make sure `cors()` middleware is in `server.js`
- Check that requests use correct API_BASE URL

**Test payments don't work**
- Use test mode keys (start with `pk_test_`)
- Use Stripe test card numbers
- Check browser Network tab for API responses

## Support

- [Stripe Documentation](https://stripe.com/docs)
- [Stripe JavaScript Reference](https://stripe.com/docs/js)
- [Stripe Testing Guide](https://stripe.com/docs/testing)
