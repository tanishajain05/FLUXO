"""
Feature 1 — Auto Categorization
Uses keyword matching. Can be upgraded to a trained Naive Bayes classifier
once enough labeled data is collected.
"""

KEYWORDS = {
    "Food": ["swiggy", "zomato", "dominos", "pizza", "burger", "kfc", "mcdonalds",
             "restaurant", "cafe", "food", "eat", "lunch", "dinner", "breakfast", "biryani"],
    "Transport": ["uber", "ola", "rapido", "petrol", "diesel", "fuel", "metro",
                  "bus", "auto", "cab", "train", "flight", "irctc", "indigo"],
    "Shopping": ["amazon", "flipkart", "myntra", "ajio", "meesho", "nykaa",
                 "shopping", "clothes", "shoes", "mall", "market"],
    "Entertainment": ["netflix", "hotstar", "prime", "spotify", "youtube",
                      "movie", "cinema", "pvr", "inox", "game", "steam"],
    "Utilities": ["electricity", "water", "gas", "internet", "wifi", "broadband",
                  "jio", "airtel", "vi", "bsnl", "recharge", "bill"],
    "Healthcare": ["pharmacy", "medicine", "doctor", "hospital", "clinic",
                   "apollo", "medplus", "health", "gym", "fitness"],
    "Housing": ["rent", "maintenance", "society", "landlord", "pg", "hostel"],
}


def suggest_category(description: str) -> str | None:
    lower = description.lower()
    for category, keywords in KEYWORDS.items():
        if any(kw in lower for kw in keywords):
            return category
    return None
