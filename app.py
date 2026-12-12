import os
from pathlib import Path

import uvicorn
from fastapi import FastAPI
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException
from starlette.responses import Response
from starlette.types import Scope

root = Path(__file__).resolve().parent
dist = root / "dist"
public = root / "public"
app = FastAPI(title="Son Kuruş")

# Windows file associations can override Python's default MIME mappings.
MEDIA_TYPES = {
    ".js": "application/javascript",
    ".mjs": "application/javascript",
    ".css": "text/css; charset=utf-8",
    ".glb": "model/gltf-binary",
    ".gltf": "model/gltf+json",
    ".hdr": "image/vnd.radiance",
    ".wasm": "application/wasm",
}


class GameFiles(StaticFiles):
    def __init__(self, *directories: Path):
        # Vite may create or replace dist after the server starts.
        super().__init__()
        self.all_directories = list(directories)

    async def get_response(self, path: str, scope: Scope) -> Response:
        if Path(path).anchor or ":" in path or "\0" in path or ".." in Path(path).parts:
            raise HTTPException(status_code=404)
        response = await super().get_response(path, scope)
        media_type = MEDIA_TYPES.get(Path(path).suffix.lower())
        if media_type and response.status_code == 200:
            response.headers["Content-Type"] = media_type
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Cache-Control"] = "no-cache"
        return response


@app.get("/api/health")
async def health_check():
    return JSONResponse({"ok": True}, media_type="application/json; charset=utf-8")


@app.head("/", include_in_schema=False)
@app.get("/")
def read_index():
    index = dist / "index.html"
    if not index.is_file():
        return JSONResponse(
            {"error": {"code": "BUILD_REQUIRED", "message": "Oyun henüz derlenmedi."}},
            status_code=503,
            media_type="application/json; charset=utf-8",
        )
    return FileResponse(index, media_type="text/html", headers={"Cache-Control": "no-cache"})


@app.exception_handler(404)
async def not_found(request, exc):
    return JSONResponse(
        {"error": {"code": "NOT_FOUND", "message": "Kaynak bulunamadı."}},
        status_code=404,
        media_type="application/json; charset=utf-8",
    )


app.mount("/assets", GameFiles(dist / "assets", public / "assets"))
app.mount("/public", GameFiles(public))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=int(os.environ.get("PORT", "8000")))
