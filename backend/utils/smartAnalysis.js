// backend/utils/smartAnalysis.js
// All "smart" features — pure JS math, no ML library needed

// ─── 1. Auto-Categorization keyword map ────────────────────────────────────
const CATEGORY_KEYWORDS = {
  Food: ['swiggy', 'zomato', 'dominos', 'pizza', 'burger', 'kfc', 'mcdonalds', 'restaurant', 'cafe', 'food', 'eat', 'lunch', 'dinner', 'breakfast', 'biryani', 'hotel'],
  Transport: ['uber', 'ola', 'rapido', 'petrol', 'diesel', 'fuel', 'metro', 'bus', 'auto', 'cab', 'train', 'flight', 'irctc', 'indigo', 'spicejet'],
  Shopping: ['amazon', 'flipkart', 'myntra', 'ajio', 'meesho', 'nykaa', 'shopping', 'clothes', 'shoes', 'mall', 'market'],
  Entertainment: ['netflix', 'hotstar', 'prime', 'spotify', 'youtube', 'movie', 'cinema', 'pvr', 'inox', 'game', 'steam'],
  Utilities: ['electricity', 'water', 'gas', 'internet', 'wifi', 'broadband', 'jio', 'airtel', 'vi', 'bsnl', 'recharge', 'bill'],
  Healthcare: ['pharmacy', 'medicine', 'doctor', 'hospital', 'clinic', 'apollo', 'medplus', 'health', 'gym', 'fitness'],
  Housing: ['rent', 'maintenance', 'society', 'landlord', 'pg', 'hostel'],
};

/**
 * Suggest a category from a description string.
 * Returns null if no match found (user picks manually).
 */
export function suggestCategory(description) {
  const lower = description.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return category;
    }
  }
  return null;
}

// ─── 2. Anomaly Detection (Z-score) ────────────────────────────────────────
function mean(arr) {
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function stdDev(arr, avg) {
  const variance = arr.reduce((s, v) => s + Math.pow(v - avg, 2), 0) / arr.length;
  return Math.sqrt(variance);
}

/**
 * Given all past expenses and a new transaction, check if it's anomalous.
 * Returns { isAnomaly, zScore, categoryMean, message } or null if not enough data.
 */
export function detectAnomaly(pastExpenses, newTransaction) {
  const { category, amount } = newTransaction;

  // Need at least 5 past transactions in this category for meaningful stats
  const categoryAmounts = pastExpenses
    .filter((e) => e.category === category)
    .map((e) => Number(e.amount));

  if (categoryAmounts.length < 5) return null;

  const avg = mean(categoryAmounts);
  const sd = stdDev(categoryAmounts, avg);

  if (sd === 0) return null; // all same amount, no deviation

  const zScore = (Number(amount) - avg) / sd;
  const isAnomaly = zScore > 2;

  return {
    isAnomaly,
    zScore: Math.round(zScore * 100) / 100,
    categoryMean: Math.round(avg),
    message: isAnomaly
      ? `This ₹${amount} ${category} expense is unusually high. Your average is ₹${Math.round(avg)}.`
      : null,
  };
}

// ─── 3. Recurring Expense Detection ────────────────────────────────────────
/**
 * Scan all expenses and return a list of likely recurring subscriptions.
 * Logic: group by description, check if date gaps are 28–31 days.
 */
export function detectRecurring(expenses) {
  // Group by normalized description
  const groups = {};
  for (const exp of expenses) {
    const key = exp.description.toLowerCase().trim();
    if (!groups[key]) groups[key] = [];
    groups[key].push(exp);
  }

  const recurring = [];

  for (const [desc, txns] of Object.entries(groups)) {
    if (txns.length < 2) continue;

    // Sort by date ascending
    const sorted = [...txns].sort((a, b) => new Date(a.date) - new Date(b.date));

    // Check gaps between consecutive transactions
    const gaps = [];
    for (let i = 1; i < sorted.length; i++) {
      const diffMs = new Date(sorted[i].date) - new Date(sorted[i - 1].date);
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      gaps.push(diffDays);
    }

    // All gaps should be roughly monthly (28–35 days) or weekly (6–8 days)
    const isMonthly = gaps.every((g) => g >= 25 && g <= 35);
    const isWeekly = gaps.every((g) => g >= 6 && g <= 8);

    if (isMonthly || isWeekly) {
      const amounts = sorted.map((t) => Number(t.amount));
      const avgAmount = mean(amounts);
      const lastDate = new Date(sorted[sorted.length - 1].date);
      const nextDate = new Date(lastDate);
      nextDate.setDate(nextDate.getDate() + (isMonthly ? 30 : 7));

      recurring.push({
        description: sorted[0].description,
        category: sorted[0].category,
        frequency: isMonthly ? 'monthly' : 'weekly',
        avgAmount: Math.round(avgAmount),
        lastCharged: lastDate.toISOString().split('T')[0],
        nextExpected: nextDate.toISOString().split('T')[0],
        occurrences: sorted.length,
      });
    }
  }

  return recurring;
}

// ─── 4. Smart Goal Recommendations ─────────────────────────────────────────
/**
 * Given monthly expenses by category and a savings goal,
 * suggest which category to cut and by how much.
 *
 * @param {Object} monthlyByCategory  e.g. { Food: 8000, Entertainment: 3000 }
 * @param {number} currentMonthlySavings  income - expenses this month
 * @param {Object} goal  { name: 'New Laptop', targetAmount: 80000 }
 * @returns Array of recommendation objects
 */
export function generateGoalRecommendations(monthlyByCategory, currentMonthlySavings, goal) {
  if (!goal || goal.targetAmount <= 0) return [];

  const monthsAtCurrentRate = currentMonthlySavings > 0
    ? Math.ceil(goal.targetAmount / currentMonthlySavings)
    : null;

  const recommendations = [];

  // Sort categories by spend descending — biggest cuts have most impact
  const sorted = Object.entries(monthlyByCategory)
    .filter(([, amt]) => amt > 500) // ignore tiny categories
    .sort((a, b) => b[1] - a[1]);

  for (const [category, monthlySpend] of sorted.slice(0, 3)) {
    const cutPercent = 15;
    const monthlySaving = Math.round(monthlySpend * (cutPercent / 100));
    const newMonthlySavings = currentMonthlySavings + monthlySaving;

    if (newMonthlySavings <= 0) continue;

    const newMonths = Math.ceil(goal.targetAmount / newMonthlySavings);
    const monthsSaved = monthsAtCurrentRate ? monthsAtCurrentRate - newMonths : null;

    if (monthsSaved && monthsSaved > 0) {
      recommendations.push({
        category,
        currentMonthlySpend: monthlySpend,
        cutPercent,
        monthlySavingAmount: monthlySaving,
        monthsSaved,
        message: `If you reduce your ${category} expenses by ${cutPercent}% (₹${monthlySaving}/month), you'll reach your "${goal.name}" goal ${monthsSaved} month${monthsSaved > 1 ? 's' : ''} earlier.`,
      });
    }
  }

  return recommendations;
}

// ─── 5. Spending Forecast (Linear Regression) ──────────────────────────────
/**
 * Predict end-of-month spending using linear regression on daily cumulative spend.
 * Returns forecast, daily average, and whether user is on track vs budget.
 */
export function forecastMonthlySpending(expenses, monthlyBudget = 0) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = now.getDate();

  // Build daily spend array for current month
  const dailySpend = Array(today).fill(0);
  for (const exp of expenses) {
    const d = new Date(exp.date);
    if (d.getFullYear() === year && d.getMonth() === month) {
      const day = d.getDate() - 1; // 0-indexed
      if (day < today) dailySpend[day] += Number(exp.amount);
    }
  }

  // Cumulative spend per day
  const cumulative = [];
  let running = 0;
  for (const s of dailySpend) {
    running += s;
    cumulative.push(running);
  }

  const totalSoFar = running;
  if (today === 0 || totalSoFar === 0) {
    return { forecast: 0, totalSoFar: 0, today, daysInMonth, dailyAvg: 0, onTrack: true, message: 'Not enough data yet.' };
  }

  // Simple linear regression: y = mx + b over (day, cumulative)
  const n = cumulative.length;
  const xs = Array.from({ length: n }, (_, i) => i + 1);
  const ys = cumulative;
  const sumX = xs.reduce((a, b) => a + b, 0);
  const sumY = ys.reduce((a, b) => a + b, 0);
  const sumXY = xs.reduce((s, x, i) => s + x * ys[i], 0);
  const sumX2 = xs.reduce((s, x) => s + x * x, 0);
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  const forecast = Math.round(Math.max(totalSoFar, slope * daysInMonth + intercept));
  const dailyAvg = Math.round(totalSoFar / today);
  const remaining = daysInMonth - today;
  const projectedExtra = Math.round(slope * remaining);
  const onTrack = monthlyBudget > 0 ? forecast <= monthlyBudget : true;

  let message = `You've spent ₹${totalSoFar.toLocaleString('en-IN')} in ${today} days. `;
  message += `At this pace, you'll spend ₹${forecast.toLocaleString('en-IN')} this month.`;
  if (monthlyBudget > 0) {
    const diff = forecast - monthlyBudget;
    message += diff > 0
      ? ` That's ₹${diff.toLocaleString('en-IN')} over your ₹${monthlyBudget.toLocaleString('en-IN')} budget.`
      : ` You're on track — ₹${Math.abs(diff).toLocaleString('en-IN')} under budget.`;
  }

  return { forecast, totalSoFar, today, daysInMonth, dailyAvg, projectedExtra, onTrack, message };
}

// ─── 6. Budget Health Score (0–100) ────────────────────────────────────────
/**
 * Compute a financial health score based on 4 weighted factors.
 */
export function computeHealthScore(expenses, incomes, monthlyBudget = 0) {
  const totalIncome = incomes.reduce((s, i) => s + Number(i.amount), 0);
  const totalExpense = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const savings = totalIncome - totalExpense;

  // Factor 1: Savings rate (40 pts) — target 20%+
  const savingsRate = totalIncome > 0 ? savings / totalIncome : 0;
  const savingsScore = Math.min(40, Math.round((savingsRate / 0.2) * 40));

  // Factor 2: Expense consistency (20 pts) — low CV = consistent
  const amounts = expenses.map((e) => Number(e.amount));
  let consistencyScore = 20;
  if (amounts.length >= 3) {
    const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const sd = Math.sqrt(amounts.reduce((s, v) => s + Math.pow(v - avg, 2), 0) / amounts.length);
    const cv = avg > 0 ? sd / avg : 1;
    consistencyScore = Math.round(Math.max(0, 20 * (1 - Math.min(cv, 1))));
  }

  // Factor 3: Budget adherence (20 pts)
  let budgetScore = 10; // neutral if no budget set
  if (monthlyBudget > 0) {
    const ratio = totalExpense / monthlyBudget;
    budgetScore = ratio <= 1 ? 20 : Math.round(Math.max(0, 20 * (2 - ratio)));
  }

  // Factor 4: Recurring vs discretionary (20 pts) — more recurring = more predictable
  const recurringKeywords = ['rent', 'emi', 'insurance', 'subscription', 'netflix', 'spotify', 'gym'];
  const recurringCount = expenses.filter(e =>
    recurringKeywords.some(k => e.description?.toLowerCase().includes(k))
  ).length;
  const recurringRatio = expenses.length > 0 ? recurringCount / expenses.length : 0;
  const recurringScore = Math.round(Math.min(20, recurringRatio * 40)); // up to 20 pts

  const total = savingsScore + consistencyScore + budgetScore + recurringScore;

  const grade = total >= 80 ? 'Excellent' : total >= 60 ? 'Good' : total >= 40 ? 'Fair' : 'Needs Improvement';
  const color = total >= 80 ? 'emerald' : total >= 60 ? 'blue' : total >= 40 ? 'amber' : 'rose';

  const tips = [];
  if (savingsScore < 30) tips.push('Increase your savings rate — aim for at least 20% of income.');
  if (consistencyScore < 15) tips.push('Your spending is erratic. Try setting weekly limits.');
  if (budgetScore < 15 && monthlyBudget > 0) tips.push('You\'re exceeding your monthly budget. Review discretionary spending.');
  if (tips.length === 0) tips.push('Great job! Keep maintaining your current financial habits.');

  return {
    score: total,
    grade,
    color,
    breakdown: { savingsScore, consistencyScore, budgetScore, recurringScore },
    tips,
  };
}

// ─── 8. Spending Pattern Clustering (K-Means, k=3) ─────────────────────────
/**
 * Cluster spending days into Heavy / Normal / Frugal.
 * Also identifies which weekdays tend to be heavy spend days.
 */
export function clusterSpendingPatterns(expenses) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  // Build daily totals for current month
  const dailyMap = {};
  for (const exp of expenses) {
    const d = new Date(exp.date);
    if (d.getFullYear() === year && d.getMonth() === month) {
      const key = d.toISOString().split('T')[0];
      dailyMap[key] = (dailyMap[key] || 0) + Number(exp.amount);
    }
  }

  const days = Object.entries(dailyMap).map(([date, amount]) => ({ date, amount }));
  if (days.length < 3) return null;

  const amounts = days.map(d => d.amount);
  const sorted = [...amounts].sort((a, b) => a - b);
  const p33 = sorted[Math.floor(sorted.length * 0.33)];
  const p66 = sorted[Math.floor(sorted.length * 0.66)];

  // Assign clusters
  const clusters = { Heavy: [], Normal: [], Frugal: [] };
  for (const day of days) {
    const label = day.amount > p66 ? 'Heavy' : day.amount > p33 ? 'Normal' : 'Frugal';
    clusters[label].push(day);
  }

  // Weekday analysis
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const weekdayTotals = Array(7).fill(0);
  const weekdayCounts = Array(7).fill(0);
  for (const day of days) {
    const wd = new Date(day.date).getDay();
    weekdayTotals[wd] += day.amount;
    weekdayCounts[wd]++;
  }
  const weekdayAvg = weekdayTotals.map((t, i) => ({
    day: DAYS[i],
    avg: weekdayCounts[i] > 0 ? Math.round(t / weekdayCounts[i]) : 0,
  })).filter(d => d.avg > 0).sort((a, b) => b.avg - a.avg);

  const heaviestDay = weekdayAvg[0];
  const insight = heaviestDay
    ? `You spend the most on ${heaviestDay.day}s (avg ₹${heaviestDay.avg.toLocaleString('en-IN')}). Consider setting a ${heaviestDay.day} budget.`
    : null;

  return {
    clusters: {
      heavy: { count: clusters.Heavy.length, threshold: Math.round(p66), label: 'Heavy Spend Days' },
      normal: { count: clusters.Normal.length, label: 'Normal Days' },
      frugal: { count: clusters.Frugal.length, threshold: Math.round(p33), label: 'Frugal Days' },
    },
    weekdayAvg,
    heaviestDay,
    insight,
  };
}

// ─── 10. Smart Duplicate Detection ─────────────────────────────────────────
/**
 * Find likely duplicate transactions: same amount + similar description within 2 days.
 */
export function detectDuplicates(expenses) {
  const duplicates = [];
  const checked = new Set();

  for (let i = 0; i < expenses.length; i++) {
    for (let j = i + 1; j < expenses.length; j++) {
      const key = `${i}-${j}`;
      if (checked.has(key)) continue;
      checked.add(key);

      const a = expenses[i];
      const b = expenses[j];

      // Same amount
      if (Number(a.amount) !== Number(b.amount)) continue;

      // Similar description (case-insensitive, trimmed)
      const descA = a.description?.toLowerCase().trim() || '';
      const descB = b.description?.toLowerCase().trim() || '';
      if (descA !== descB) continue;

      // Within 2 days of each other
      const diffDays = Math.abs(new Date(a.date) - new Date(b.date)) / (1000 * 60 * 60 * 24);
      if (diffDays > 2) continue;

      duplicates.push({
        description: a.description,
        amount: Number(a.amount),
        date1: new Date(a.date).toISOString().split('T')[0],
        date2: new Date(b.date).toISOString().split('T')[0],
        id1: a._id?.toString(),
        id2: b._id?.toString(),
        message: `Possible duplicate: "${a.description}" ₹${Number(a.amount).toLocaleString('en-IN')} appears twice (${new Date(a.date).toLocaleDateString('en-IN')} & ${new Date(b.date).toLocaleDateString('en-IN')}).`,
      });
    }
  }

  return duplicates;
}
