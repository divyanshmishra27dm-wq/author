import ctypes
import multiprocessing
import os
import runpy
import socket
import sys
import threading
import time
import urllib.request

APP_TITLE = "SlideCraft - PPT to SCORM Converter"
_MUTEX_HANDLE = None


def acquire_single_instance() -> bool:
    """Ensure only one desktop GUI instance runs; focus existing window if already open."""
    global _MUTEX_HANDLE
    if os.name != "nt":
        return True
    kernel32 = ctypes.windll.kernel32
    _MUTEX_HANDLE = kernel32.CreateMutexW(None, False, "SlideCraftDesktopSingleInstanceMutex")
    if kernel32.GetLastError() == 183:  # ERROR_ALREADY_EXISTS
        user32 = ctypes.windll.user32
        hwnd = user32.FindWindowW(None, APP_TITLE)
        if hwnd:
            user32.ShowWindow(hwnd, 9)  # SW_RESTORE
            user32.SetForegroundWindow(hwnd)
        return False
    return True


def find_free_port(preferred: int = 8000) -> int:
    """Return preferred port if available, otherwise an OS-assigned free port."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(("127.0.0.1", preferred)) != 0:
            return preferred
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def wait_for_server(port: int, timeout: float = 15.0) -> None:
    """Wait until the local FastAPI health endpoint responds."""
    deadline = time.time() + timeout
    url = f"http://127.0.0.1:{port}/api/health"
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.2)


def main() -> None:
    if not acquire_single_instance():
        sys.exit(0)

    import uvicorn
    import webview
    from server import app

    port = find_free_port(int(os.environ.get("PORT", 8000)))
    server_thread = threading.Thread(
        target=uvicorn.run,
        args=(app,),
        kwargs={"host": "127.0.0.1", "port": port, "log_config": None},
        daemon=True,
    )
    server_thread.start()
    wait_for_server(port)

    webview.create_window(
        APP_TITLE,
        f"http://127.0.0.1:{port}",
        width=1280,
        height=820,
        min_size=(960, 640),
    )
    webview.start()
    os._exit(0)


if __name__ == "__main__":
    multiprocessing.freeze_support()
    if len(sys.argv) >= 2 and sys.argv[1] == "--api-convert":
        import converter  # noqa: F401 (ensures PyInstaller bundles converter)
        sys.argv = ["converter.py"] + sys.argv[1:]
        runpy.run_module("converter", run_name="__main__")
    else:
        main()
