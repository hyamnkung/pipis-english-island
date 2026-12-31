import asyncio
import hashlib
import json
import re
from pathlib import Path
import edge_tts

# Multi-character authentic American English cast!
SPEAKER_CONFIG = {
    "pipi": ("en-US-AnaNeural", "-6%"),        # Cute playful American child voice
    "bear": ("en-US-AndrewNeural", "-8%"),     # Warm friendly Bear voice
    "bluebird": ("en-US-JennyNeural", "-4%"),  # Sweet expressive Singing Bluebird voice
    "robot": ("en-US-BrianNeural", "-4%"),     # Approachable quirky Goofy Robot voice
}

ROOT = Path(__file__).resolve().parent.parent
PHRASES_FILE = ROOT / "scripts" / "phrases.json"
AUDIO_DIR = ROOT / "public" / "audio"
MANIFEST_FILE = AUDIO_DIR / "manifest.json"


def normalize_key(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip().lower())


def manifest_key(speaker: str, text: str) -> str:
    norm = normalize_key(text)
    return norm if speaker == "pipi" else f"{speaker}:{norm}"


def hash_key(mkey: str) -> str:
    return hashlib.sha1(mkey.encode("utf-8")).hexdigest()[:12]


async def generate_one(sem: asyncio.Semaphore, speaker: str, text: str, out_path: Path):
    if out_path.exists() and out_path.stat().st_size > 500:
        return True
    voice, rate = SPEAKER_CONFIG.get(speaker, SPEAKER_CONFIG["pipi"])
    async with sem:
        for attempt in range(3):
            try:
                communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate)
                await communicate.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 500:
                    return True
            except Exception:
                await asyncio.sleep(0.5 * (attempt + 1))
    return False


async def main():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    raw = json.loads(PHRASES_FILE.read_text(encoding="utf-8"))

    tasks = []
    sem = asyncio.Semaphore(12)

    for item in raw:
        if isinstance(item, str):
            speaker, text = "pipi", item
        else:
            speaker, text = item.get("speaker", "pipi"), item["text"]
        mkey = manifest_key(speaker, text)
        fid = hash_key(mkey)
        filename = f"{fid}.mp3"
        tasks.append((mkey, filename, generate_one(sem, speaker, text, AUDIO_DIR / filename)))

    total = len(tasks)
    print(f"Generating {total} multi-character en-US MP3 files (incremental skip existing)...")
    results = await asyncio.gather(*(t[2] for t in tasks))

    ok_manifest = {}
    succeeded = 0
    for (mkey, filename, _), ok in zip(tasks, results):
        if ok:
            ok_manifest[mkey] = filename
            succeeded += 1

    MANIFEST_FILE.write_text(json.dumps(ok_manifest, ensure_ascii=False), encoding="utf-8")

    # Automatically prune orphaned legacy MP3 files no longer referenced by manifest.json
    referenced = set(ok_manifest.values())
    pruned = 0
    for mp3 in AUDIO_DIR.glob("*.mp3"):
        if mp3.name not in referenced:
            mp3.unlink()
            pruned += 1

    total_bytes = sum(p.stat().st_size for p in AUDIO_DIR.glob("*.mp3"))
    print(
        f"Done! {succeeded}/{total} files ready ({total_bytes / 1024 / 1024:.2f} MB), pruned {pruned} orphaned MP3s."
    )


if __name__ == "__main__":
    asyncio.run(main())
