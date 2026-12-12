import os
from pathlib import Path

import uvicorn
from fastapi import FastAPI
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

root = Path(__file__).resolve().parent
dist = root / "dist"
app = FastAPI(title="Son Kuruş")


@app.get("/api/health")
async def health_check():
    return {"ok": True}


@app.get("/")
async def read_index():
    index = dist / "index.html"
    if not index.is_file():
        return JSONResponse({"error": {"code": "BUILD_REQUIRED", "message": "Oyun henüz derlenmedi."}}, status_code=503)
    return FileResponse(index, headers={"Cache-Control": "no-cache"})


@app.exception_handler(404)
async def not_found(request, exc):
    return JSONResponse({"error": {"code": "NOT_FOUND", "message": "Kaynak bulunamadı."}}, status_code=404)


if (root / "public").is_dir():
    app.mount("/public", StaticFiles(directory=root / "public"))
if (dist / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=dist / "assets"))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=int(os.environ.get("PORT", "8000")))
