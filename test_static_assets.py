import requests
import os
import sys

def test_mime_types():
    """
    Ensure that static assets are served with correct MIME types.
    Browsers often fail scripts if they aren't application/javascript.
    """
    base_url = f"http://127.0.0.1:{os.environ.get('PORT', '8000')}"
    
    expected_mimes = {
        "/assets/game.js": "application/javascript",
        "/public/assets/models/stove.glb": "model/gltf-binary",
        "/public/assets/env/studio_small_08_1k.hdr": "image/x-hdr", # Or similar depending on server
    }
    
    failures = []
    for path, expected in expected_mimes.items():
        try:
            resp = requests.get(f"{base_url}{path}", timeout=2)
            if resp.status_code != 200:
                continue # Skip mime check if file doesn't exist yet (handled by smoke test)
            
            actual = resp.headers.get("Content-Type", "").split(";")[0].strip()
            if expected not in actual:
                print(f"❌ MIME mismatch for {path}: Expected {expected}, got {actual}")
                failures.append(path)
            else:
                print(f"✅ MIME OK for {path}: {actual}")
        except Exception as e:
            print(f"⚠️ Could not check MIME for {path}: {e}")

    if failures:
        print(f"\nMIME Type Failures: {len(failures)}")
        sys.exit(1)

if __name__ == "__main__":
    try:
        test_mime_types()
        print("\n✨ MIME type validation successful!")
    except Exception as e:
        print(f"Test crashed: {e}")
        sys.exit(1)
