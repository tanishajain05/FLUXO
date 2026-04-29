"""
Feature 10 — Duplicate Detection
Finds transactions with same amount + same description within 2 days.
"""

from datetime import datetime


def detect_duplicates(expenses: list) -> list:
    duplicates = []
    checked = set()

    for i in range(len(expenses)):
        for j in range(i + 1, len(expenses)):
            key = f"{i}-{j}"
            if key in checked:
                continue
            checked.add(key)

            a, b = expenses[i], expenses[j]

            if float(a.get("amount", 0)) != float(b.get("amount", 0)):
                continue

            desc_a = str(a.get("description", "")).lower().strip()
            desc_b = str(b.get("description", "")).lower().strip()
            if desc_a != desc_b:
                continue

            try:
                date_a = datetime.fromisoformat(str(a["date"]).replace("Z", ""))
                date_b = datetime.fromisoformat(str(b["date"]).replace("Z", ""))
            except Exception:
                continue

            diff_days = abs((date_a - date_b).days)
            if diff_days > 2:
                continue

            amount = float(a.get("amount", 0))
            duplicates.append({
                "description": a.get("description"),
                "amount": amount,
                "date1": date_a.strftime("%Y-%m-%d"),
                "date2": date_b.strftime("%Y-%m-%d"),
                "id1": str(a.get("_id", "")),
                "id2": str(b.get("_id", "")),
                "message": (
                    f"Possible duplicate: \"{a.get('description')}\" "
                    f"₹{amount:,.0f} appears twice "
                    f"({date_a.strftime('%d %b')} & {date_b.strftime('%d %b')})."
                ),
            })

    return duplicates
