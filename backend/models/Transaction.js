const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    amount: { type: Number, required: true },
    type: { type: String, enum: ['income', 'expense'], required: true },
    category: { type: String, required: true },
    isAutoCategorized: { type: Boolean, default: false }, // For ML tracking
    date: { type: Date, required: true },
    description: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Transaction', TransactionSchema);