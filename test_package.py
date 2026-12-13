import json
import unittest
from urllib.parse import quote
from unittest.mock import patch

import release
from test_api_smoke import ServerCase


class PackageTests(ServerCase):
    def test_served_package(self):
        files = release.package()
        sha = release.verify_archive(files)
        manifest = json.loads(files[release.MANIFEST])
        for name, data in files.items():
            with self.subTest(path=name):
                _, body = self.request("/" + quote(name))
                self.assertEqual(release.digest(body), release.digest(data))
        self.assertEqual(release.digest(self.request("/")[1]), manifest["files"]["index.html"])
        self.assertEqual(sha, release.verify_archive(files))
        print(manifest["id"], len(files), "dosya", sha)

    def test_target_drift_rejected(self):
        for field, changed in (("TARGETS", release.TARGETS[:-1]), ("PAGES", {"index.html": ["pixel"]})):
            with self.subTest(field=field), patch.object(release, field, changed):
                with self.assertRaises(ValueError):
                    release.verify_archive(release.package())

    def test_changed_asset_rejected(self):
        files = release.package()
        files["assets/game.js"] += b" "
        with self.assertRaises(ValueError):
            release.verify_archive(files)


if __name__ == "__main__":
    unittest.main()
