"""Run the library's tts_zh.py (edge-tts) trusting the session proxy's CA bundle.
usage: tts_es.py <lines.json> <out_dir> [tts_zh.py flags]"""
import runpy, sys, certifi
certifi.where = lambda: "/root/.ccr/ca-bundle.crt"
sys.argv = ["tts_zh.py"] + sys.argv[1:]
runpy.run_path("/root/lemo-opuscar/core/tts/tts_zh.py", run_name="__main__")
