import unittest
from unittest.mock import patch
from io import BytesIO
from zipfile import ZipFile

import release
import rollback


class RecoveryTests(unittest.TestCase):
    def test_corrupt_archive_never_installed(self):
        with rollback.workspace() as site:
            with self.assertRaises(ValueError):
                rollback.install(b"invalid", site)
            self.assertFalse(site.exists())

    def test_changed_after_verification_stops_release(self):
        with patch.object(release, "verify_archive", return_value="0" * 64):
            with self.assertRaisesRegex(ValueError, "Aday"):
                rollback.rehearse()

    def test_path_cannot_escape_site(self):
        stream = BytesIO()
        with ZipFile(stream, "w") as archive:
            archive.writestr(release.MANIFEST, '{"files":{"../outside":"x"}}')
            archive.writestr("../outside", "invalid")
        data = stream.getvalue()
        with rollback.workspace() as site, patch.object(rollback, "PIN", release.digest(data)):
            with self.assertRaisesRegex(ValueError, "yolu"):
                rollback.install(data, site)
            self.assertFalse((site.parent / "outside").exists())

    def test_existing_install_preserved(self):
        with rollback.workspace() as site:
            site.mkdir()
            index = site / "index.html"
            index.write_bytes(b"existing")
            with self.assertRaises(FileExistsError):
                rollback.install(rollback.BACKUP.read_bytes(), site)
            self.assertEqual(index.read_bytes(), b"existing")
