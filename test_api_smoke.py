import subprocess
import requests
import sys

def test_health_endpoint():
    print("Testing /api/health endpoint...")
    try:
        # Sunucunun çalıştığı varsayılır (veya önce başlatılmalıdır)
        response = requests.get("http://127.0.0.1:8000/api/health", timeout=2)
        assert response.status_code == 200
        assert response.json() == {"ok": True}
        print("✅ Health check passed!")
        return True
    except Exception as e:
        print(f"❌ Health check failed: {e}")
        return False

if __name__ == "__main__":
    # Basit bir duman testi (smoke test)
    success = test_health_endpoint()
    if not success:
        sys.exit(1)
    sys.exit(0)
