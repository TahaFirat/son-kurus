import json
import logging
import socket
import threading
import time
import unittest
from unittest.mock import AsyncMock, patch
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException
from http.client import HTTPConnection

import uvicorn

from app import app, index_files


class ServerCase(unittest.TestCase):
    """Run the real ASGI app on an isolated loopback port."""

    @classmethod
    def setUpClass(cls):
        sock = socket.socket()
        cls.addClassCleanup(sock.close)
        sock.bind(("127.0.0.1", 0))
        cls.address = sock.getsockname()
        config = uvicorn.Config(app, log_config=None, access_log=False, ws="none")
        server = uvicorn.Server(config)
        worker = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        worker.start()
        cls.addClassCleanup(worker.join, 5)
        cls.addClassCleanup(setattr, server, "should_exit", True)
        deadline = time.monotonic() + 5
        while not server.started:
            if not worker.is_alive() or time.monotonic() >= deadline:
                raise RuntimeError("Test sunucusu başlatılamadı.")
            time.sleep(0.01)

    def request(self, path, status=200, method="GET", headers=None):
        conn = HTTPConnection(*self.address, timeout=5)
        try:
            conn.request(method, path, headers=headers or {})
            response = conn.getresponse()
            body = response.read()
            self.assertEqual(response.status, status, path)
            return response.headers, body
        finally:
            conn.close()


class HealthTests(ServerCase):
    def test_error_privacy(self):
        marker = 'test-secret-123'
        for status, exc in (
            (400, HTTPException(400, marker, headers={"X-Detail": marker})),
            (422, RequestValidationError([{"input": marker}])),
            (500, RuntimeError(marker + ' {"run":1} at save (game.js:3:2)')),
        ):
            with self.subTest(status=status), patch.object(
                index_files, "get_response", AsyncMock(side_effect=exc)
            ), patch.object(logging.getLogger("uvicorn.error"), "error"):
                headers, body = self.request("/", status)
                self.assertEqual(headers["Cache-Control"], "no-store")
                self.assertFalse(marker in str(headers) or marker.encode() in body)
                self.assertEqual(set(json.loads(body)["error"]), {"code", "message"})

    def test_api_health(self):
        headers, body = self.request("/api/health")
        self.assertEqual(headers["Content-Type"], "application/json; charset=utf-8")
        self.assertEqual(json.loads(body), {"ok": True})

    def test_api_errors(self):
        for method, path, status, code in (
            ("POST", "/api/health", 405, "METHOD_NOT_ALLOWED"),
            ("GET", "/api/missing", 404, "NOT_FOUND"),
        ):
            with self.subTest(path=path):
                headers, body = self.request(path, status, method)
                self.assertEqual(headers["Content-Type"], "application/json; charset=utf-8")
                error = json.loads(body)["error"]
                self.assertEqual(error["code"], code)
                self.assertTrue(error["message"].strip())


if __name__ == "__main__":
    unittest.main()
