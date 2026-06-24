/**
 * Neuro Sync Lab | Production Payment Module
 * Integration: YooKassa API, SberPay & SBP
 */

const express = require('express');
const axios = require('axios');
const app = express();

app.use(express.json());

// Configuration placeholders (Set via Environment Variables in production)
const SHOP_ID = process.env.YOOKASSA_SHOP_ID || '1384401';
const SECRET_KEY = process.env.YOOKASSA_SECRET_KEY; 

/**
 * Endpoint to process B2B or B2C payments by Order ID
 */
app.post('/api/create-payment', async (req, res) => {
    const { orderId, amount, clientType, inn } = req.body;

    if (!orderId || !amount) {
        return res.status(400).json({ error: 'Missing orderId or amount' });
    }

    try {
        const payload = {
            amount: { value: parseFloat(amount).toFixed(2), currency: 'RUB' },
            capture: true,
            confirmation: { type: 'redirect', return_url: 'https://neuro-sync-lab.ru' },
            description: `Payment for Order №${orderId}`,
            metadata: { orderId: orderId }
        };

        // If client is a Legal Entity, inject B2B bank routing parameters
        if (clientType === 'legal' && inn) {
            payload.payment_method_data = {
                type: 'b2b_sberbank',
                payer_bank_details: { inn: inn }
            };
        }

        const response = await axios.post('https://yookassa.ru', payload, {
            auth: { username: SHOP_ID, password: SECRET_KEY },
            headers: { 'Idempotence-Key': Math.random().toString(36).substring(7) }
        });

        res.json({ paymentUrl: response.data.confirmation.confirmation_url });
    } catch (error) {
        res.status(500).json({ error: 'Payment initialization failed' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Payment Engine running on port ${PORT}`));
