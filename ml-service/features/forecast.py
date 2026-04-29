"""
Feature 5 — Spending Forecast
Uses sklearn LinearRegression on daily cumulative spend to project
end-of-month total. Much more accurate than manual slope calculation.
"""

import numpy as np
from datetime import datetime
from sklearn.linear_model import LinearRegression


def forecast_spending(expenses: list, monthly_budget: float = 0) -> dict:
    now = datetime.now()
    year, month = now.year, now.month
    today = now.day
    days_in_month = (datetime(year, month % 12 + 1, 1) - __import__('datetime').timedelta(days=1)).day \
        if month < 12 else 31

    # Build daily spend for current month
    daily = [0.0] * today
    for exp in expenses:
        try:
            d = datetime.fromisoformat(str(exp["date"]).replace("Z", ""))
        except Exception:
            continue
        if d.year == year and d.month == month and 1 <= d.day <= today:
            daily[d.day - 1] += float(exp.get("amount", 0))

    # Cumulative
    cumulative = []
    running = 0.0
    for s in daily:
        running += s
        cumulative.append(running)

    total_so_far = running

    if today < 3 or total_so_far == 0:
        return {
            "forecast": 0, "totalSoFar": 0, "today": today,
            "daysInMonth": days_in_month, "dailyAvg": 0,
            "onTrack": True, "message": "Not enough data yet."
        }

    # Linear regression
    X = np.array(range(1, today + 1)).reshape(-1, 1)
    y = np.array(cumulative)
    model = LinearRegression()
    model.fit(X, y)

    forecast = max(total_so_far, float(model.predict([[days_in_month]])[0]))
    forecast = round(forecast)
    daily_avg = round(total_so_far / today)
    on_track = forecast <= monthly_budget if monthly_budget > 0 else True

    msg = f"You've spent ₹{total_so_far:,.0f} in {today} days. At this pace, you'll spend ₹{forecast:,.0f} this month."
    if monthly_budget > 0:
        diff = forecast - monthly_budget
        msg += f" That's ₹{abs(diff):,.0f} {'over' if diff > 0 else 'under'} your ₹{monthly_budget:,.0f} budget."

    return {
        "forecast": forecast,
        "totalSoFar": round(total_so_far),
        "today": today,
        "daysInMonth": days_in_month,
        "dailyAvg": daily_avg,
        "onTrack": on_track,
        "message": msg,
    }
