import os
from fastapi import FastAPI, Request, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

app = FastAPI(title="Kitchen Chaos API")

# CORS Ayarları - Geliştirme aşamasında esnek tutulmuştur
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- API ENDPOINTS ---

@app.get("/api/health")
async def health_check():
    """Sunucunun sağlıklı çalışıp çalışmadığını kontrol eder."""
    return {"ok": True}

# Gelecekteki oyun mantığı rotaları buraya eklenecek (Codex'in çekirdek mantığına bağlanacak)
# Örneğin: @app.post("/api/save") async def save_game(...): pass

# --- STATIC FILES & ROUTING ---

# Public klasörünü statik dosya olarak servis et (Modeller, HDRlar vb.)
# Bu sayede /public/assets/... şeklinde erişilebilir olur.
if os.path.exists("public"):
    app.mount("/public", StaticFiles(directory="public"), name="public")

# Src klasörü genellikle bir bundler (Vite gibi) tarafından yönetilir ancak 
# doğrudan geliştirme modunda erişim gerekirse mount edilebilir.
if os.path.exists("src"):
    app.mount("/src", StaticFiles(directory="src"), name="src")

@app.get("/")
async def read_index():
    """Ana sayfayı döndürür."""
    if os.path.exists("index.html"):
        return FileResponse("index.html")
    raise HTTPException(status_code=404, detail="index.html bulunamadı.")

# Catch-all handler for SPA routing if necessary
@app.exception_handler(404)
async def custom_404_handler(request: Request, exc: HTTPException):
    return {"error": {"code": "NOT_FOUND", "message": "İstenen kaynak bulunamadı."}}

if __name__ == "__main__":
    # Port bilgisini ortam değişkeninden al, varsayılan 8000
    port = int(os.environ.get("PORT", 8000))
    host = "127.0.0.1"
    print(f"🚀 Server başlatılıyor: http://{host}:{port}")
    uvicorn.run(app, host=host, port=port)
