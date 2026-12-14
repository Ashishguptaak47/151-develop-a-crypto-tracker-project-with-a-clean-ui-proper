import sqlite3
from typing import List, Dict, Any
from tracker.config import DATABASE_PATH

def get_db():
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS portfolio (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                coin_id TEXT NOT NULL,
                symbol TEXT NOT NULL,
                amount REAL NOT NULL,
                buy_price REAL NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                coin_id TEXT NOT NULL,
                symbol TEXT NOT NULL,
                condition TEXT NOT NULL,
                target_price REAL NOT NULL,
                status TEXT DEFAULT 'ACTIVE',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.commit()

def add_holding(coin_id: str, symbol: str, amount: float, buy_price: float) -> int:
    with get_db() as conn:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO portfolio (coin_id, symbol, amount, buy_price) VALUES (?, ?, ?, ?)",
            (coin_id.lower(), symbol.upper(), amount, buy_price)
        )
        conn.commit()
        return cur.lastrowid

def get_holdings() -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM portfolio ORDER BY id DESC").fetchall()
        return [dict(r) for r in rows]

def remove_holding(holding_id: int) -> bool:
    with get_db() as conn:
        cur = conn.execute("DELETE FROM portfolio WHERE id = ?", (holding_id,))
        conn.commit()
        return cur.rowcount > 0

def add_alert(coin_id: str, symbol: str, condition: str, target_price: float) -> int:
    with get_db() as conn:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO alerts (coin_id, symbol, condition, target_price) VALUES (?, ?, ?, ?)",
            (coin_id.lower(), symbol.upper(), condition.upper(), target_price)
        )
        conn.commit()
        return cur.lastrowid

def get_alerts() -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM alerts ORDER BY id DESC").fetchall()
        return [dict(r) for r in rows]

def remove_alert(alert_id: int) -> bool:
    with get_db() as conn:
        cur = conn.execute("DELETE FROM alerts WHERE id = ?", (alert_id,))
        conn.commit()
        return cur.rowcount > 0
