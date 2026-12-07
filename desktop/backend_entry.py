"""Frozen entry point for the desktop app (PyInstaller).
- `--api-convert ...`  -> run the converter worker (spawned by server.py)
- otherwise            -> start the FastAPI server
"""
import os, sys, multiprocessing

if __name__ == "__main__":
    multiprocessing.freeze_support()
    if len(sys.argv) >= 2 and sys.argv[1] == "--api-convert":
        import runpy, converter  # noqa: F401  (ensures converter is bundled)
        sys.argv = ["converter.py"] + sys.argv[1:]
        runpy.run_module("converter", run_name="__main__")
    else:
        import uvicorn
        import server
        uvicorn.run(server.app, host="127.0.0.1", port=int(os.environ.get("PORT", 8000)), log_level="info")
