# Fluxo ML Service

Python FastAPI service providing ML-powered financial analysis.

## Setup

```bash
cd ml-service
pip install -r requirements.txt
```

## Run

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

## API Docs

Once running, visit: http://localhost:8000/docs

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /categorize | Auto-categorize a transaction description |
| POST | /anomaly | Detect if a new expense is anomalous (Z-score) |
| POST | /forecast | Linear regression spending forecast |
| POST | /health-score | Budget health score (0–100) |
| POST | /patterns | KMeans spending pattern clustering |
| POST | /duplicates | Detect duplicate transactions |
| POST | /recurring | Detect recurring subscriptions |
| POST | /goals | Smart goal recommendations |

## ML Models Used

| Feature | Algorithm | Library |
|---------|-----------|---------|
| Categorization | Keyword matching → upgradeable to Naive Bayes | scikit-learn |
| Anomaly Detection | Z-score (scipy.stats) | scipy |
| Spending Forecast | Linear Regression | scikit-learn |
| Health Score | Weighted scoring with numpy stats | numpy |
| Pattern Clustering | KMeans (k=3) + StandardScaler | scikit-learn |
| Duplicates | Exact match + date proximity | pure Python |
| Recurring | Gap analysis | numpy |
| Goals | Savings simulation | pure Python |
