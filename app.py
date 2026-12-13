import os
from pathlib import Path

import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException
from starlette.responses import Response
from starlette.types import Scope

root = Path(__file__).resolve().parent
dist = root / "dist"
public = root / "public"
app = FastAPI(title="Son Kuruş", docs_url=None, redoc_url=None, openapi_url=None)
JSON_TYPE = "application/json; charset=utf-8"

# Windows file associations can override Python's default MIME mappings.
MEDIA_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".json": JSON_TYPE,
    ".js": "application/javascript",
    ".mjs": "application/javascript",
    ".css": "text/css; charset=utf-8",
    ".glb": "model/gltf-binary",
    ".gltf": "model/gltf+json",
    ".hdr": "image/vnd.radiance",
    ".wasm": "application/wasm",
    ".ttf": "font/ttf",
}


class GameFiles(StaticFiles):
    def __init__(self, *directories: Path):
        # Vite may create or replace dist after the server starts.
        super().__init__()
        self.all_directories = list(directories)

    async def get_response(self, path: str, scope: Scope) -> Response:
        # Check decoded segments before StaticFiles' path normalization can hide them.
        raw = scope["path"]
        if (
            Path(path).anchor
            or any(char in raw for char in '\\:*?"<>|')
            or any(ord(char) < 32 for char in raw)
            or any(part.endswith((".", " ")) or part.startswith(".") for part in raw.split("/"))
        ):
            raise HTTPException(status_code=404)
        response = await super().get_response(path, scope)
        if response.status_code == 200 and response.headers.get("Content-Length") == "0":
            raise HTTPException(status_code=503, headers={"Cache-Control": "no-store"})
        media_type = MEDIA_TYPES.get(Path(path).suffix.lower())
        if media_type and response.status_code in (200, 206):
            response.headers["Content-Type"] = media_type
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Cache-Control"] = "no-cache"
        return response


@app.get("/api/health")
async def health_check():
    return JSONResponse({"ok": True}, media_type=JSON_TYPE)


index_files = GameFiles(dist)


@app.api_route("/", methods=["GET", "HEAD"])
@app.api_route("/index.html", methods=["GET", "HEAD"])
@app.api_route("/sokakta-hayatta-kalma.html", methods=["GET", "HEAD"])
async def read_index(request: Request):
    try:
        page = request.url.path.lstrip("/") or "index.html"
        return await index_files.get_response(page, request.scope)
    except HTTPException as exc:
        if exc.status_code == 404:
            raise HTTPException(status_code=503) from exc
        raise


ERRORS = {
    404: ("NOT_FOUND", "Kaynak bulunamadı."),
    405: ("METHOD_NOT_ALLOWED", "Bu istek yöntemi desteklenmiyor."),
    422: ("INVALID_REQUEST", "İstek bilgilerini kontrol edin."),
    500: ("INTERNAL_ERROR", "İstek tamamlanamadı. Lütfen yeniden deneyin."),
    503: ("BUILD_REQUIRED", "Oyun dosyaları eksik veya boş. Lütfen daha sonra yeniden deneyin."),
}


def error_response(status: int):
    code, message = ERRORS.get(status, ("REQUEST_ERROR", "İstek işlenemedi."))
    return JSONResponse(
        {"error": {"code": code, "message": message}},
        status_code=status,
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
        media_type=JSON_TYPE,
    )


@app.exception_handler(HTTPException)
async def http_error(request, exc):
    response = error_response(exc.status_code)
    if exc.status_code == 405:
        response.headers["Allow"] = "GET" if request.scope["path"] == "/api/health" else "GET, HEAD"
    return response


@app.exception_handler(RequestValidationError)
async def invalid_request(request, exc):
    return error_response(422)


@app.exception_handler(Exception)
async def internal_error(request, exc):
    return error_response(500)


app.mount("/assets", GameFiles(dist / "assets", public / "assets"))
app.mount("/public", GameFiles(public))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=int(os.environ.get("PORT", "8000")), access_log=False)
