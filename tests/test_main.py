import pytest
from starlette.testclient import TestClient
from main import app
from tracker.portfolio import init_db

@pytest.fixture(autouse=True)
def setup_test_db(tmp_path, monkeypatch):
    db_file = tmp_path / "test_tracker.db"
    monkeypatch.setattr("tracker.config.DATABASE_PATH", str(db_file))
    monkeypatch.setattr("tracker.portfolio.DATABASE_PATH", str(db_file))
    init_db()

def test_homepage():
    client = TestClient(app)
    response = client.get("/")
    assert response.status_code == 200
    assert "Apex Crypto" in response.text

def test_markets_api():
    client = TestClient(app)
    response = client.get("/api/markets")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "current_price" in data[0]

def test_history_api():
    client = TestClient(app)
    response = client.get("/api/history/bitcoin?days=1")
    assert response.status_code == 200
    data = response.json()
    assert "prices" in data
    assert len(data["prices"]) > 0

def test_portfolio_lifecycle():
    client = TestClient(app)
    # 1. Add holding
    payload = {
        "coin_id": "bitcoin",
        "symbol": "BTC",
        "amount": 0.5,
        "buy_price": 50000.0
    }
    post_resp = client.post("/api/portfolio", json=payload)
    assert post_resp.status_code == 200
    item_id = post_resp.json()["id"]

    # 2. Verify in portfolio summary
    summary_resp = client.get("/api/portfolio")
    assert summary_resp.status_code == 200
    summary = summary_resp.json()
    assert summary["total_invested"] == 25000.0
    assert len(summary["holdings"]) == 1
    assert summary["holdings"][0]["id"] == item_id

    # 3. Delete holding
    del_resp = client.delete(f"/api/portfolio/{item_id}")
    assert del_resp.status_code == 200

    # 4. Verify emptied
    empty_resp = client.get("/api/portfolio")
    assert len(empty_resp.json()["holdings"]) == 0

def test_alert_lifecycle():
    client = TestClient(app)
    payload = {
        "coin_id": "ethereum",
        "symbol": "ETH",
        "condition": "ABOVE",
        "target_price": 1000.0
    }
    post_resp = client.post("/api/alerts", json=payload)
    assert post_resp.status_code == 200
    alert_id = post_resp.json()["id"]

    # Check evaluated alerts
    list_resp = client.get("/api/alerts")
    assert list_resp.status_code == 200
    alerts = list_resp.json()
    assert len(alerts) >= 1
    created = next(a for a in alerts if a["id"] == alert_id)
    assert created["triggered"] is True  # ETH base price is > 1000

    # Delete
    del_resp = client.delete(f"/api/alerts/{alert_id}")
    assert del_resp.status_code == 200
