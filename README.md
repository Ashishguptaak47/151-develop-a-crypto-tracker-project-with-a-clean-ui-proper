# Apex Crypto Tracker

A modern, responsive cryptocurrency market tracker and portfolio management system built with Python, FastAPI, SQLite, and Tailwind CSS.

## Features
- **Real-Time Market Data**: Live prices, 24h price changes, 24h volume, and market capitalization for top cryptocurrencies.
- **Built-in Resilience**: Connects to the public CoinGecko API with automatic fallback data simulation and local caching to safeguard against rate-limits.
- **Interactive Historical Charts**: Dynamic price charts (24h, 7d, 30d) rendered via Chart.js.
- **Portfolio Tracker**: Record coin holdings with purchase price, quantity, and date. Automatically computes current value, allocation, and unrealized profit/loss ($ and %).
- **Price Alert System**: Set target ceiling/floor price triggers with automated condition checks.
- **Clean Dark UI**: Intuitive, responsive dashboard built with modern Tailwind CSS and vanilla JavaScript.

## Installation & Run

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Run the application
python main.py
```

Open your browser and navigate to `http://127.0.0.1:8000`.

## Running Tests

```bash
pytest
```
