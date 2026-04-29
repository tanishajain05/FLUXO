/**
 * smartRoute.js — proxies ML requests to Python FastAPI service
 */

import express from 'express';
import axios from 'axios';
import authMiddleware from '../middlewares/authMiddleware.js';
import incomeModel from '../models/incomeModel.js';
import expenseModel from '../models/expenseModel.js';
import { suggestCategory } from '../utils/smartAnalysis.js';

const smartRouter = express.Router();
const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

// Serialize MongoDB docs — convert ObjectId/Date to plain strings
const serialize = (docs) => docs.map(d => ({
  _id: d._id?.toString() || '',
  description: d.description || '',
  amount: Number(d.amount) || 0,
  category: d.category || 'Other',
  date: d.date ? new Date(d.date).toISOString() : new Date().toISOString(),
  type: d.type || '',
}));

async function callML(endpoint, data) {
  const res = await axios.post(`${ML_URL}${endpoint}`, data, { timeout: 10000 });
  return res.data;
}

// ── Categorize ────────────────────────────────────────────────────────────────
smartRouter.post('/categorize', authMiddleware, async (req, res) => {
  const { description } = req.body;
  if (!description) return res.status(400).json({ success: false, message: 'Description required' });
  try {
    const result = await callML('/categorize', { description });
    res.json({ success: true, category: result.category });
  } catch {
    res.json({ success: true, category: suggestCategory(description) });
  }
});

// ── Anomaly ───────────────────────────────────────────────────────────────────
smartRouter.post('/anomaly', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;
    const { category, amount } = req.body;
    const raw = await expenseModel.find({ userId }).lean();
    const result = await callML('/anomaly', {
      expenses: serialize(raw),
      new_transaction: { description: '', amount: Number(amount), category, date: new Date().toISOString() },
    });
    res.json({ success: true, data: result.data });
  } catch (err) {
    console.error('Anomaly error:', err.message);
    res.status(500).json({ success: false, message: 'ML service error' });
  }
});

// ── Forecast ──────────────────────────────────────────────────────────────────
smartRouter.get('/forecast', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;
    const monthlyBudget = Number(req.query.budget) || 0;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const raw = await expenseModel.find({ userId, date: { $gte: startOfMonth } }).lean();
    const result = await callML('/forecast', {
      expenses: serialize(raw),
      monthly_budget: monthlyBudget,
    });
    res.json({ success: true, data: result.data });
  } catch (err) {
    console.error('Forecast error:', err.message);
    res.status(500).json({ success: false, message: 'ML service error' });
  }
});

// ── Health Score ──────────────────────────────────────────────────────────────
smartRouter.get('/health', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;
    const monthlyBudget = Number(req.query.budget) || 0;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const [rawExp, rawInc] = await Promise.all([
      expenseModel.find({ userId, date: { $gte: startOfMonth } }).lean(),
      incomeModel.find({ userId, date: { $gte: startOfMonth } }).lean(),
    ]);
    const result = await callML('/health-score', {
      expenses: serialize(rawExp),
      incomes: serialize(rawInc),
      monthly_budget: monthlyBudget,
    });
    res.json({ success: true, data: result.data });
  } catch (err) {
    console.error('Health error:', err.message);
    res.status(500).json({ success: false, message: 'ML service error' });
  }
});

// ── Patterns ──────────────────────────────────────────────────────────────────
smartRouter.get('/patterns', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const raw = await expenseModel.find({ userId, date: { $gte: startOfMonth } }).lean();
    const result = await callML('/patterns', { expenses: serialize(raw) });
    res.json({ success: true, data: result.data });
  } catch (err) {
    console.error('Patterns error:', err.message);
    res.status(500).json({ success: false, message: 'ML service error' });
  }
});

// ── Duplicates ────────────────────────────────────────────────────────────────
smartRouter.get('/duplicates', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const raw = await expenseModel.find({ userId, date: { $gte: startOfMonth } }).lean();
    const result = await callML('/duplicates', { expenses: serialize(raw) });
    res.json({ success: true, data: result.data });
  } catch (err) {
    console.error('Duplicates error:', err.message);
    res.status(500).json({ success: false, message: 'ML service error' });
  }
});

// ── Recurring ─────────────────────────────────────────────────────────────────
smartRouter.get('/recurring', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;
    const raw = await expenseModel.find({ userId }).lean();
    const result = await callML('/recurring', { expenses: serialize(raw) });
    res.json({ success: true, data: result.data });
  } catch (err) {
    console.error('Recurring error:', err.message);
    res.status(500).json({ success: false, message: 'ML service error' });
  }
});

// ── Goals ─────────────────────────────────────────────────────────────────────
smartRouter.post('/goals', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id;
    const { goal } = req.body;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const [rawExp, rawInc] = await Promise.all([
      expenseModel.find({ userId, date: { $gte: startOfMonth } }).lean(),
      incomeModel.find({ userId, date: { $gte: startOfMonth } }).lean(),
    ]);
    const result = await callML('/goals', {
      expenses: serialize(rawExp),
      incomes: serialize(rawInc),
      goal,
    });
    res.json({ success: true, data: result.data });
  } catch (err) {
    console.error('Goals error:', err.message);
    res.status(500).json({ success: false, message: 'ML service error' });
  }
});

export default smartRouter;
