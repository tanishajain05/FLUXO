"""
Feature 6 — Budget Health Score
Weighted scoring across 4 financial dimensions.
Uses numpy for stats calculations.
"""

import numpy as np


def compute_health_score(expenses: list, incomes: list, monthly_budget: float = 0) -> dict:
    total_income = sum(float(i.get("amount", 0)) for i in incomes)
    total_expense = sum(float(e.get("amount", 0)) for e in expenses)
    savings = total_income - total_expense

    # Factor 1: Savings rate (40 pts) — target ≥ 20%
    savings_rate = savings / total_income if total_income > 0 else 0
    savings_score = min(40, round((savings_rate / 0.20) * 40))

    # Factor 2: Expense consistency (20 pts) — low coefficient of variation
    amounts = np.array([float(e.get("amount", 0)) for e in expenses])
    consistency_score = 20
    if len(amounts) >= 3:
        cv = np.std(amounts) / np.mean(amounts) if np.mean(amounts) > 0 else 1
        consistency_score = round(max(0, 20 * (1 - min(float(cv), 1))))

    # Factor 3: Budget adherence (20 pts)
    budget_score = 10
    if monthly_budget > 0:
        ratio = total_expense / monthly_budget
        budget_score = 20 if ratio <= 1 else round(max(0, 20 * (2 - ratio)))

    # Factor 4: Recurring ratio (20 pts)
    recurring_kw = ["rent", "emi", "insurance", "netflix", "spotify", "gym", "subscription"]
    recurring_count = sum(
        1 for e in expenses
        if any(kw in str(e.get("description", "")).lower() for kw in recurring_kw)
    )
    recurring_ratio = recurring_count / len(expenses) if expenses else 0
    recurring_score = round(min(20, recurring_ratio * 40))

    total = savings_score + consistency_score + budget_score + recurring_score

    grade = (
        "Excellent" if total >= 80 else
        "Good" if total >= 60 else
        "Fair" if total >= 40 else
        "Needs Improvement"
    )
    color = (
        "emerald" if total >= 80 else
        "blue" if total >= 60 else
        "amber" if total >= 40 else
        "rose"
    )

    tips = []
    if savings_score < 30:
        tips.append("Increase your savings rate — aim for at least 20% of income.")
    if consistency_score < 15:
        tips.append("Your spending is erratic. Try setting weekly limits.")
    if budget_score < 15 and monthly_budget > 0:
        tips.append("You're exceeding your monthly budget. Review discretionary spending.")
    if not tips:
        tips.append("Great job! Keep maintaining your current financial habits.")

    return {
        "score": total,
        "grade": grade,
        "color": color,
        "breakdown": {
            "savingsScore": savings_score,
            "consistencyScore": consistency_score,
            "budgetScore": budget_score,
            "recurringScore": recurring_score,
        },
        "tips": tips,
    }
