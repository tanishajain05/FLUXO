const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const auth = require('../middleware/auth'); // Assuming you have JWT middleware

// Create Transaction
router.post('/add', auth, async (req, res) => {
    try {
        const { title, amount, type, category, date, description } = req.body;

        const newTransaction = new Transaction({
            user: req.user.id,
            title,
            amount,
            type,
            category,
            date,
            description
        });

        const savedTransaction = await newTransaction.save();
        res.status(201).json(savedTransaction);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;