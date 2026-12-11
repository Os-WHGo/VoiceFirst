"""Read a take (one line per paragraph) with a Microsoft neural voice (edge-tts) and write one WAV
with pauses between lines, for cinematic-skill's tts_say.py --cmd.
usage: edge_es.py <txt> <out.wav> [voice] [rate] [pitch] [pause_ms]"""
import asyncio, os, subprocess, sys, tempfile
import certifi
certifi.where = lambda: "/root/.ccr/ca-bundle.crt"   # trust the session proxy's CA bundle
import edge_tts

txt, out = sys.argv[1], sys.argv[2]
voice = sys.argv[3] if len(sys.argv) > 3 else "es-MX-JorgeNeural"
rate = sys.argv[4] if len(sys.argv) > 4 else "+15%"
pitch = sys.argv[5] if len(sys.argv) > 5 else "+0Hz"
pause = int(sys.argv[6]) if len(sys.argv) > 6 else 750
paras = [p.strip() for p in open(txt, encoding="utf-8").read().split("\n") if p.strip()]

async def main():
    with tempfile.TemporaryDirectory() as d:
        sil = os.path.join(d, "sil.wav")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
                        "-t", f"{pause/1000:.3f}", sil], check=True)
        lst = []
        for i, p in enumerate(paras):
            mp3, wav = os.path.join(d, f"{i}.mp3"), os.path.join(d, f"{i}.wav")
            for attempt in range(4):
                try:
                    await edge_tts.Communicate(p, voice, rate=rate, pitch=pitch).save(mp3)
                    break
                except Exception:
                    if attempt == 3: raise
                    await asyncio.sleep(3 * (attempt + 1))
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", mp3, "-ar", "48000", "-ac", "1", wav], check=True)
            lst.append(wav)
            if i < len(paras) - 1:
                lst.append(sil)
        cl = os.path.join(d, "list.txt")
        open(cl, "w").write("".join(f"file '{f}'\n" for f in lst))
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", cl,
                        "-c:a", "pcm_s16le", out], check=True)

asyncio.run(main())
