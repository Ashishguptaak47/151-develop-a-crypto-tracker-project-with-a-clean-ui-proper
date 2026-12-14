import uvicorn
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from tracker.routes import router
from tracker.portfolio import init_db

app = FastAPI(
    title="Apex Crypto Tracker",
    description="Clean, resilient crypto tracker and portfolio management tool",
    version="1.0.0"
)

init_db()
app.mount("/static", StaticFiles(directory="static"), name="static")
app.include_router(router)

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=False)
