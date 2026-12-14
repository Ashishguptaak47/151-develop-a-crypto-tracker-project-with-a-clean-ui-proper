from fastapi import APIRouter, Request, HTTPException
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, Field
from tracker.services import market_service
from tracker.portfolio import (
    add_holding, get_holdings, remove_holding,
    add_alert, get_alerts, remove_alert
)

router = APIRouter()
templates = Jinja2Templates(directory="templates")

class HoldingCreate(BaseModel):
    coin_id: str = Field(..., min_length=1)
    symbol: str = Field(..., min_length=1)
    amount: float = Field(..., gt=0)
    buy_price: float = Field(..., ge=0)

class AlertCreate(BaseModel):
    coin_id: str
    symbol: str
    condition: str = Field(..., pattern="^(ABOVE|BELOW)$")
    target_price: float = Field(..., gt=0)

@router.get("/")
async def index_page(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})

@router.get("/api/markets")
async def get_markets():
    return await market_service.get_market_overview()

@router.get("/api/history/{coin_id}")
async def get_history(coin_id: str, days: int = 7):
    return await market_service.get_coin_history(coin_id, days)

@router.get("/api/portfolio")
async def get_portfolio_summary():
    holdings = get_holdings()
    markets = await market_service.get_market_overview()
    price_map = {m["id"].lower(): m.get("current_price", 0.0) for m in markets}

    detailed = []
    total_current_value = 0.0
    total_invested = 0.0

    for h in holdings:
        cid = h["coin_id"].lower()
        current_price = price_map.get(cid, h["buy_price"])
        invested = h["amount"] * h["buy_price"]
        val = h["amount"] * current_price
        pnl = val - invested
        pnl_pct = (pnl / invested * 100) if invested > 0 else 0.0

        total_current_value += val
        total_invested += invested

        detailed.append({
            "id": h["id"],
            "coin_id": h["coin_id"],
            "symbol": h["symbol"],
            "amount": h["amount"],
            "buy_price": h["buy_price"],
            "current_price": current_price,
            "current_value": round(val, 2),
            "pnl": round(pnl, 2),
            "pnl_pct": round(pnl_pct, 2),
            "created_at": h["created_at"]
        })

    overall_pnl = total_current_value - total_invested
    overall_pnl_pct = (overall_pnl / total_invested * 100) if total_invested > 0 else 0.0

    return {
        "holdings": detailed,
        "total_invested": round(total_invested, 2),
        "total_value": round(total_current_value, 2),
        "total_pnl": round(overall_pnl, 2),
        "total_pnl_pct": round(overall_pnl_pct, 2)
    }

@router.post("/api/portfolio")
async def create_holding(holding: HoldingCreate):
    new_id = add_holding(holding.coin_id, holding.symbol, holding.amount, holding.buy_price)
    return {"status": "success", "id": new_id}

@router.delete("/api/portfolio/{item_id}")
async def delete_holding(item_id: int):
    deleted = remove_holding(item_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Holding not found")
    return {"status": "deleted"}

@router.get("/api/alerts")
async def list_alerts():
    alerts = get_alerts()
    markets = await market_service.get_market_overview()
    price_map = {m["id"].lower(): m.get("current_price", 0.0) for m in markets}

    evaluated = []
    for a in alerts:
        curr = price_map.get(a["coin_id"].lower(), 0.0)
        triggered = False
        if a["condition"] == "ABOVE" and curr >= a["target_price"]:
            triggered = True
        elif a["condition"] == "BELOW" and curr <= a["target_price"]:
            triggered = True

        evaluated.append({
            **a,
            "current_price": curr,
            "triggered": triggered
        })
    return evaluated

@router.post("/api/alerts")
async def create_alert(alert: AlertCreate):
    alert_id = add_alert(alert.coin_id, alert.symbol, alert.condition, alert.target_price)
    return {"status": "success", "id": alert_id}

@router.delete("/api/alerts/{alert_id}")
async def delete_alert(alert_id: int):
    deleted = remove_alert(alert_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {"status": "deleted"}
