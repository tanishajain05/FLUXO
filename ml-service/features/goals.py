"""
Feature 4 — Smart Goal Recommendations
Calculates how cutting top spending categories by 15% accelerates goal achievement.
"""

import math
from collections import defaultdict


def generate_goal_recommendations(expenses: list, incomes: list, goal: dict) -> list:
    target = float(goal.get("targetAmount", 0))
    if target <= 0:
        return []

    total_income = sum(float(i.get("amount", 0)) for i in incomes)
    total_expense = sum(float(e.get("amount", 0)) for e in expenses)
    current_savings = total_income - total_expense

    months_at_current = math.ceil(target / current_savings) if current_savings > 0 else None

    # Category breakdown
    by_category = defaultdict(float)
    for exp in expenses:
        cat = exp.get("category", "Other")
        by_category[cat] += float(exp.get("amount", 0))

    sorted_cats = sorted(by_category.items(), key=lambda x: x[1], reverse=True)

    recommendations = []
    for category, monthly_spend in sorted_cats[:3]:
        if monthly_spend < 500:
            continue
        cut = 0.15
        monthly_saving = round(monthly_spend * cut)
        new_savings = current_savings + monthly_saving
        if new_savings <= 0:
            continue
        new_months = math.ceil(target / new_savings)
        months_saved = (months_at_current - new_months) if months_at_current else None
        if not months_saved or months_saved <= 0:
            continue

        recommendations.append({
            "category": category,
            "currentMonthlySpend": round(monthly_spend),
            "cutPercent": int(cut * 100),
            "monthlySavingAmount": monthly_saving,
            "monthsSaved": months_saved,
            "message": (
                f"If you reduce your {category} expenses by {int(cut*100)}% "
                f"(₹{monthly_saving:,}/month), you'll reach your \"{goal.get('name')}\" "
                f"goal {months_saved} month{'s' if months_saved > 1 else ''} earlier."
            ),
        })

    return recommendations
