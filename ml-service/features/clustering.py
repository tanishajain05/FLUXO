"""
Feature 8 — Spending Pattern Clustering
Uses sklearn KMeans (k=3) to cluster spending days into
Heavy / Normal / Frugal. Much better than manual percentile splits.
"""

import numpy as np
from datetime import datetime
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler


DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]


def cluster_spending_patterns(expenses: list) -> dict | None:
    now = datetime.now()
    year, month = now.year, now.month

    # Build daily totals
    daily_map = {}
    for exp in expenses:
        try:
            d = datetime.fromisoformat(str(exp["date"]).replace("Z", ""))
        except Exception:
            continue
        if d.year == year and d.month == month:
            key = d.strftime("%Y-%m-%d")
            daily_map[key] = daily_map.get(key, 0) + float(exp.get("amount", 0))

    if len(daily_map) < 3:
        return None

    days_list = [{"date": k, "amount": v} for k, v in daily_map.items()]
    amounts = np.array([d["amount"] for d in days_list]).reshape(-1, 1)

    # KMeans clustering
    scaler = StandardScaler()
    scaled = scaler.fit_transform(amounts)
    kmeans = KMeans(n_clusters=3, random_state=42, n_init=10)
    labels = kmeans.fit_predict(scaled)

    # Map cluster indices to labels by centroid value
    centers = kmeans.cluster_centers_.flatten()
    order = np.argsort(centers)  # low → high
    label_map = {order[0]: "Frugal", order[1]: "Normal", order[2]: "Heavy"}

    clusters = {"Heavy": [], "Normal": [], "Frugal": []}
    for i, day in enumerate(days_list):
        cluster_name = label_map[labels[i]]
        clusters[cluster_name].append(day)

    # Weekday analysis
    weekday_totals = [0.0] * 7
    weekday_counts = [0] * 7
    for day in days_list:
        wd = datetime.strptime(day["date"], "%Y-%m-%d").weekday()
        wd = (wd + 1) % 7  # convert Mon=0 to Sun=0
        weekday_totals[wd] += day["amount"]
        weekday_counts[wd] += 1

    weekday_avg = [
        {"day": DAYS[i], "avg": round(weekday_totals[i] / weekday_counts[i])}
        for i in range(7) if weekday_counts[i] > 0
    ]
    weekday_avg.sort(key=lambda x: x["avg"], reverse=True)

    heaviest = weekday_avg[0] if weekday_avg else None
    insight = (
        f"You spend the most on {heaviest['day']}s "
        f"(avg ₹{heaviest['avg']:,}). Consider setting a {heaviest['day']} budget."
    ) if heaviest else None

    return {
        "clusters": {
            "heavy": {"count": len(clusters["Heavy"]), "label": "Heavy Spend Days"},
            "normal": {"count": len(clusters["Normal"]), "label": "Normal Days"},
            "frugal": {"count": len(clusters["Frugal"]), "label": "Frugal Days"},
        },
        "weekdayAvg": weekday_avg,
        "heaviestDay": heaviest,
        "insight": insight,
    }
