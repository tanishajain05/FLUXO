"""
Feature 3 — Recurring Expense Detection
Groups by description, checks if date gaps are ~monthly or ~weekly.
"""

from datetime import datetime, timedelta
import numpy as np


def detect_recurring(expenses: list) -> list:
    groups = {}
    for exp in expenses:
        key = str(exp.get("description", "")).lower().strip()
        if key not in groups:
            groups[key] = []
        groups[key].append(exp)

    recurring = []

    for desc, txns in groups.items():
        if len(txns) < 2:
            continue

        try:
            sorted_txns = sorted(txns, key=lambda t: datetime.fromisoformat(str(t["date"]).replace("Z", "")))
        except Exception:
            continue

        dates = [datetime.fromisoformat(str(t["date"]).replace("Z", "")) for t in sorted_txns]
        gaps = [(dates[i] - dates[i - 1]).days for i in range(1, len(dates))]

        is_monthly = all(25 <= g <= 35 for g in gaps)
        is_weekly = all(6 <= g <= 8 for g in gaps)

        if not (is_monthly or is_weekly):
            continue

        amounts = [float(t.get("amount", 0)) for t in sorted_txns]
        avg_amount = round(float(np.mean(amounts)))
        last_date = dates[-1]
        next_date = last_date + timedelta(days=30 if is_monthly else 7)

        recurring.append({
            "description": sorted_txns[0].get("description"),
            "category": sorted_txns[0].get("category"),
            "frequency": "monthly" if is_monthly else "weekly",
            "avgAmount": avg_amount,
            "lastCharged": last_date.strftime("%Y-%m-%d"),
            "nextExpected": next_date.strftime("%Y-%m-%d"),
            "occurrences": len(sorted_txns),
        })

    return recurring
