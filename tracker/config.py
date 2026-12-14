import os

DATABASE_PATH = os.getenv("CRYPTO_TRACKER_DB", "crypto_tracker.db")
COINGECKO_BASE_URL = "https://api.coingecko.com/api/v3"
CACHE_EXPIRY_SECONDS = 45

SUPPORTED_COINS = [
    {"id": "bitcoin", "symbol": "BTC", "name": "Bitcoin", "base_price": 64250.00},
    {"id": "ethereum", "symbol": "ETH", "name": "Ethereum", "base_price": 3450.00},
    {"id": "solana", "symbol": "SOL", "name": "Solana", "base_price": 148.50},
    {"id": "cardano", "symbol": "ADA", "name": "Cardano", "base_price": 0.46},
    {"id": "ripple", "symbol": "XRP", "name": "XRP", "base_price": 0.52},
    {"id": "polkadot", "symbol": "DOT", "name": "Polkadot", "base_price": 7.15},
    {"id": "avalanche-2", "symbol": "AVAX", "name": "Avalanche", "base_price": 28.90},
    {"id": "chainlink", "symbol": "LINK", "name": "Chainlink", "base_price": 15.20}
]
