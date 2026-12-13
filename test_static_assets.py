import unittest
from html.parser import HTMLParser
from starlette.responses import Response
from unittest.mock import patch
from urllib.parse import urljoin, urlsplit

from app import dist, index_files
from test_api_smoke import ServerCase


class PageLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "script" and "src" in values:
            self.links.append((values["src"], "application/javascript"))
        if tag == "link" and "stylesheet" in (values.get("rel") or "").lower().split():
            self.links.append((values.get("href"), "text/css"))


class StaticTests(ServerCase):
    def test_empty_build_is_not_a_successful_page(self):
        with patch("app.StaticFiles.get_response", return_value=Response(b"")):
            for path in ("/", "/assets/game.js"):
                headers, body = self.request(path, 503)
                self.assertEqual(headers["Cache-Control"], "no-store")
                self.assertIn(b'"BUILD_REQUIRED"', body)

    def asset(self, path, mime):
        headers, body = self.request(path)
        self.assertEqual(headers.get_content_type(), mime, path)
        self.assertEqual(headers["X-Content-Type-Options"], "nosniff")
        self.assertTrue(body.strip(), path)
        self.assertFalse(body.lstrip().startswith(b"<"), path)
        return body

    def test_missing_build(self):
        with patch.object(index_files, "all_directories", []):
            headers, body = self.request("/", 503)
            self.assertEqual(headers.get_content_type(), "application/json")
            self.assertIn(b'"BUILD_REQUIRED"', body)
            self.request("/api/health")

    def test_built_page(self):
        headers, body = self.request("/")
        self.assertEqual(headers.get_content_type(), "text/html")
        self.assertEqual(self.request("/index.html")[1], body)
        parser = PageLinks()
        parser.feed(body.decode("utf-8"))
        parser.close()
        local = set()
        for href, mime in parser.links:
            self.assertTrue(href)
            url = urlsplit(urljoin("http://localhost/", href))
            if url.netloc != "localhost":
                continue
            self.assertFalse(url.path.lower().endswith(".ts"))
            self.asset(url.path, mime)
            local.add(mime)
        self.assertEqual(local, {"text/css", "application/javascript"})
        for chunk in (dist / "assets").glob("*.js"):
            self.asset("/assets/" + chunk.name, "application/javascript")

    def test_studio_assets(self):
        models = """
            stove sink counter counter_corner fridge service_bar range_hood
            dining_table table_cloth dining_chair trashcan cutting_board knife
            frying_pan pot_stew plate tomato tomato_slice salad meat_raw
            meat_cooked cheese bread burger pizza soup fries chef_a chef_b
            customer_a customer_b
        """.split()
        for prefix in ("/assets", "/public/assets"):
            for model in models:
                path = f"{prefix}/models/{model}.glb"
                with self.subTest(path=path):
                    data = self.asset(path, "model/gltf-binary")
                    self.assertEqual(data[:4], b"glTF")
                    self.assertEqual(int.from_bytes(data[8:12], "little"), len(data))
            hdr = self.asset(prefix + "/env/studio_small_08_1k.hdr", "image/vnd.radiance")
            self.assertTrue(hdr.startswith((b"#?RADIANCE", b"#?RGBE")))

    def test_cache_and_ranges(self):
        path = "/assets/game.js"
        headers, data = self.request(path)
        self.assertEqual(self.request(path, method="HEAD")[1], b"")
        self.request(path, 304, headers={"If-None-Match": headers["ETag"]})
        partial, body = self.request(path, 206, headers={"Range": "bytes=0-15"})
        self.assertEqual(partial.get_content_type(), "application/javascript")
        self.assertEqual(body, data[:16])

    def test_invalid_paths(self):
        for path in (
            "/assets/missing.css", "/app.py", "/public/%2e%2e/app.py",
            "/assets/models/../models/stove.glb", "/assets/%5c..%5capp.py",
            "/assets/game.js%00", "/assets/game.js%3Astream",
        ):
            with self.subTest(path=path):
                self.request(path, 404)


if __name__ == "__main__":
    unittest.main()
