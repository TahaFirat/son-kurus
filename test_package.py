import json
import unittest
from pathlib import Path
from urllib.parse import quote
from unittest.mock import patch

import release
from test_api_smoke import ServerCase


class PackageTests(ServerCase):
    def test_served_package(self):
        files = release.package()
        sha = release.verify_archive(files)
        manifest = json.loads(files[release.MANIFEST])
        types = {".html": "text/html", ".json": "application/json", ".css": "text/css",
                 ".js": "application/javascript", ".mjs": "application/javascript",
                 ".glb": "model/gltf-binary", ".hdr": "image/vnd.radiance",
                 ".ttf": "font/ttf", ".png": "image/png", ".txt": "text/plain"}
        for name, data in {**files, "": files["index.html"]}.items():
            path = "/" + quote(name)
            with self.subTest(path=path):
                for mode in ("no-store", "no-cache"):
                    headers, body = self.request(path, headers={"Cache-Control": mode})
                    self.assertEqual(headers.get_content_type(), types[Path(name or "index.html").suffix])
                    self.assertEqual(headers["X-Content-Type-Options"], "nosniff")
                    self.assertEqual(headers["Cache-Control"], "no-cache")
                    self.assertTrue(body.strip())
                    self.assertEqual(release.digest(body), release.digest(data))
                self.request(path, 304, headers={"If-None-Match": headers["ETag"]})
        self.assertEqual(release.digest(self.request("/")[1]), manifest["files"]["index.html"])
        self.assertEqual(sha, release.verify_archive(files))
        print(manifest["id"], len(files), "dosya", sha)

    def test_invalid_page_resources(self):
        for tag in ('<script src="missing.js">', '<script src="main.ts">',
                    '<link rel="stylesheet" href="empty.css">',
                    '<link rel="modulepreload" href="%2e%2e/game.js">'):
            with self.subTest(tag=tag), self.assertRaises(ValueError):
                release.PageResources({"empty.css": b" ", "main.ts": b"x"}).feed(tag)

    def test_target_drift_rejected(self):
        for field, changed in (("TARGETS", release.TARGETS[:-1]), ("PAGES", {"index.html": ["pixel", "other"]})):
            with self.subTest(field=field), patch.object(release, field, changed):
                with self.assertRaises(ValueError):
                    release.verify_archive(release.package())

    def test_changed_asset_rejected(self):
        files = release.package()
        files["assets/game.js"] += b" "
        with self.assertRaises(ValueError):
            release.verify_archive(files)


class ReportTests(unittest.TestCase):
    def setUp(self):
        self.files = {release.MANIFEST: release.encode({"id": "test"})}
        self.rows = [dict(path=page, view=view, release="test", ready=True, reloaded=True, fits=True, **target)
                     for target in release.TARGETS for page, views in release.PAGES.items()
                     for view in views]

    def test_exact_matrix(self):
        self.assertEqual(len(self.rows), 4)
        self.assertTrue(release.evaluate(self.files, "a", self.rows)["verified"])
        for change in ({"ready": False}, {"reloaded": False}, {"fits": False}, {"touch": False}, {"dpr": 1}):
            rows = [dict(self.rows[0], **change), *self.rows[1:]]
            self.assertFalse(release.evaluate(self.files, "a", rows)["verified"])

    def test_dpr_roundoff(self):
        rows = [dict(row, dpr=row["dpr"] + 1.49e-8) for row in self.rows]
        self.assertTrue(release.evaluate(self.files, "a", rows)["verified"])
        rows[-1]["dpr"] = 1.25
        self.assertFalse(release.evaluate(self.files, "a", rows)["verified"])

    def test_invalid_observations(self):
        for rows in (self.rows[:-1], self.rows + self.rows, [self.rows[1], *self.rows[1:]]):
            with self.assertRaises(ValueError):
                release.evaluate(self.files, "a", rows)
        for change in ({"release": "old"}, {"width": 391}, {"view": "other"},
                       {"ready": "true"}, {"touch": 1}, {"dpr": float("nan")}):
            with self.assertRaises(ValueError):
                release.evaluate(self.files, "a", [dict(self.rows[0], **change), *self.rows[1:]])

    def test_profiles_must_share_archive(self):
        desktop = [dict(r, dpr=1, touch=False) for r in self.rows]
        mobile = [dict(r, dpr=2, touch=True) for r in self.rows]
        partial = release.combine(self.files, "a", desktop, None)
        self.assertFalse(partial["verified"])
        self.assertFalse(release.combine(self.files, "b", mobile, partial)["verified"])
        full = release.combine(self.files, "a", mobile, partial)
        self.assertTrue(full["verified"])
        mobile[0]["ready"] = False
        self.assertFalse(release.combine(self.files, "a", mobile, full)["verified"])

    def test_verifier_recomputes_result(self):
        report = release.evaluate(self.files, "a", self.rows)
        with patch.object(release, "verify_archive", return_value="a"), \
                patch.object(release, "REPORT") as source:
            source.read_bytes.return_value = release.encode(report)
            release.verify(self.files)
            for field in ("release", "packageSha256", "manifestSha256", "pages", "targets",
                          "testedAt", "stack", "rawSave", "token"):
                source.read_bytes.return_value = release.encode({**report, field: "old"})
                with self.assertRaises(SystemExit):
                    release.verify(self.files)
            report["checks"][0]["ready"] = False
            source.read_bytes.return_value = release.encode(report)
            with self.assertRaises(SystemExit):
                release.verify(self.files)


if __name__ == "__main__":
    unittest.main()
