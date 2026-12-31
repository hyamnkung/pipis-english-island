import asyncio
import hashlib
import json
import os
import re
from pathlib import Path
import edge_tts

VOICE = "en-US-AnaNeural"
RATE = "-6%"  # Clear, child-friendly American English pace

ROOT = Path(__file__).resolve().parent.parent
PHRASES_FILE = ROOT / "scripts" / "phrases.json"
AUDIO_DIR = ROOT / "public" / "audio"
MANIFEST_FILE = AUDIO_DIR / "manifest.json"


def normalize_key(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip().lower())


def hash_key(norm: str) -> str:
    return hashlib.sha1(norm.encode("utf-8")).hexdigest()[:12]


async def generate_one(sem: asyncio.Semaphore, text: str, out_path: Path):
    if out_path.exists() and out_path.stat().st_size > 500:
        return True
    async with sem:
        for attempt in range(3):
            try:
                communicate = edge_tts.Communicate(text=text, voice=VOICE, rate=RATE)
                await communicate.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 500:
                    return True
            except Exception:
                await asyncio.sleep(0.5 * (attempt + 1))
    return False


async def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    phrases = json.loads(PHRASES_FILE.read_text(encoding="utf-8"))

    manifest = {}
    tasks = []
    sem = asyncio.Semaphore(12)

    for text in phrases:
        norm = normalize_key(text)
        fid = hash_key(norm)
        filename = f"{fid}.mp3"
        manifest[norm] = filename
        tasks.append((norm, filename, generate_one(sem, text, AUDIO_DIR / filename)))

    total = len(tasks)
    print(f"Generating {total} en-US-AnaNeural child-voice MP3 files...")
    results = await asyncio.gather(*(t[2] for t in tasks))

    ok_manifest = {}
    succeeded = 0
    for (norm, filename, _), ok in zip(tasks, results):
        if ok:
            ok_manifest[norm] = filename
            succeeded += 1

    MANIFEST_FILE.write_text(json.dumps(ok_manifest, ensure_ascii=False), encoding="utf-8")
    total_bytes = sum(p.stat().st_size for p in AUDIO_DIR.glob("*.mp3"))
    print(f"Done! {succeeded}/{total} files ready ({total_bytes / 1024 / 1024:.2f} MB).")


if __name__ == "__main__":
    asyncio.run(main())
