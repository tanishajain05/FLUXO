"""
Feature 2 — Anomaly Detection
Uses scipy's zscore. Flags transactions > 2 standard deviations from
the category mean. With enough data, can be upgraded to Isolation Forest.
"""

import numpy as np
from scipy import stats


def detect_anomaly(past_expenses: list, new_transaction: dict) -> dict | None:
    category = new_transaction.get("category", "")
    amount = float(new_transaction.get("amount", 0))

    # Filter past expenses in same category
    amounts = [
        float(e["amount"]) for e in past_expenses
        if e.get("category") == category
    ]

    if len(amounts) < 5:
        return None  # not enough data

    arr = np.array(amounts)
    mean = float(np.mean(arr))
    std = float(np.std(arr))

    if std == 0:
        return None

    z_score = (amount - mean) / std
    is_anomaly = z_score > 2.0

    return {
        "isAnomaly": is_anomaly,
        "zScore": round(z_score, 2),
        "categoryMean": round(mean),
        "message": (
            f"This ₹{amount:.0f} {category} expense is unusually high. "
            f"Your average is ₹{mean:.0f}."
        ) if is_anomaly else None,
    }
