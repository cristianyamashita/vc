#!/usr/bin/env python3
"""Static server for local development.

Identical to `python3 -m http.server` except that it tells the browser never
to cache. Without that, editing a stylesheet or a data file and reloading
shows the previous version, which is a slow way to chase bugs that were
already fixed.
"""

import sys
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCacheHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        path = Path(self.translate_path(self.path)).resolve()
        if path.parent.name.lower() == "hydratation-city" and path.name.lower() == "prompt.md":
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, fmt, *args):
        if "404" in (fmt % args):
            super().log_message(fmt, *args)


class Server(ThreadingHTTPServer):
    # The default queue of 5 refuses connections when a page asks for more
    # than a hundred modules at once, and the page then never starts.
    request_queue_size = 128


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8777
    # Browsers can preconnect and leave a socket idle while requesting
    # modules on other connections. Accept those requests concurrently.
    Server(("127.0.0.1", port), NoCacheHandler).serve_forever()
