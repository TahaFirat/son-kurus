import unittest
import json
from unittest.mock import patch
from copy import deepcopy

import qa


class EvidenceTests(unittest.TestCase):
    def test_private_data_rejected_before_storage(self):
        for value in ("access_token test", "sk-testexample", "ＡＰＩ＿ＫＥＹ demo",
                      "Authorization Basic demo", "eyJabc.def.ghi", "secret demo",
                      "sonkurus.1.run", "player: 42", "%7B%22run%22%7D",
                      "save@game.js:11:4", "at player (native.js:8)", "a" * 40):
            with self.assertRaises(ValueError):
                qa.label(value)
        self.results["T01"]["observed"] = "access_token test"
        report = qa.record(self.package, self.results)
        with self.assertRaises(ValueError):
            self.validate(report)
        report["release"] = "1.0.0-" + "0" * 16
        with patch.object(qa, "ROOT") as root, self.assertRaises(ValueError):
            qa.archive_previous(json.dumps(report))
        root.__truediv__.assert_not_called()

    def setUp(self):
        self.package = dict(release="test", packageSha256="a" * 64, sourceSha256="b" * 64)
        self.results = {case: dict(status="passed", observed="Doğrulandı.") for case in qa.AUTO}
        self.report = qa.record(self.package, self.results)

    def validate(self, report):
        qa.validate(report, self.package, self.results)

    def test_complete_and_unique(self):
        self.validate(self.report)
        for key in self.package:
            with self.assertRaises(ValueError):
                self.validate({**self.report, key: "eski"})
        rows = self.report["tests"]
        for changed in (rows[:-1], rows * 2, [rows[1], *rows[1:]]):
            with self.assertRaises(ValueError):
                self.validate({**self.report, "tests": changed})

    def test_incomplete_or_unsafe(self):
        for section, key in [("", "owner"), ("", "expected"), ("engine", "observed"),
                             ("engine", "evidence"), ("browser", "reason"), ("browser", "evidence"),
                             ("browser", "observed"), ("browser", "testedAt"), ("environment", "os")]:
            report = deepcopy(self.report)
            row = report["tests"][0]
            target = row["browser"]["environment"] if section == "environment" else row.get(section, row)
            target[key] = " "
            with self.subTest(section=section, key=key), self.assertRaises(ValueError):
                self.validate(report)
        for value in ('{"run":1}', "Bearer example", "Traceback (most recent call last)", "../\n"):
            self.report["tests"][0]["browser"]["evidence"] = value
            with self.assertRaises(ValueError):
                self.validate(self.report)

    def test_status_cannot_hide_block_or_failure(self):
        row = self.report["tests"][0]
        row["status"] = "passed"
        with self.assertRaises(ValueError):
            self.validate(self.report)
        row["browser"]["status"] = "passed"
        row["browser"]["reason"] = ""
        with self.assertRaises(ValueError):
            self.validate(self.report)
        self.results["T01"]["status"] = "failed"
        report = qa.record(self.package, self.results)
        self.assertEqual(report["tests"][0]["status"], "failed")
        self.validate(report)

    def test_browser_import(self):
        data = dict(release="test", packageSha256="a" * 64,
                    tests={r["id"]: r["browser"] for r in self.report["tests"]})
        browser = data["tests"]["T01"]
        browser.update(status="passed", evidence="QA 124", observed="İki profilde aynı başlangıç.",
                       reason="", environment=dict(device="PC", os="Windows 11", browser="Test 1",
                                                   viewport="1366×768", view="pixel"))
        report = qa.record(self.package, self.results, data)
        self.validate(report)
        self.assertEqual(report["tests"][0]["status"], "passed")
        browser["status"] = "out_of_scope"
        with self.assertRaises(ValueError):
            self.validate(qa.record(self.package, self.results, data))
        browser["reason"] = "Bu deneme için ayrı bir kapsam tanımlandı."
        self.validate(qa.record(self.package, self.results, data))
        data["packageSha256"] = "c" * 64
        with self.assertRaises(ValueError):
            qa.record(self.package, self.results, data)
