"""Make Biscuit's Bake Sale Stand's voice lines and sound effects (run by hand).

    python3 tools/game-audio/bake-sale-stand/gen.py

Reads lines.py beside this file. For each line it asks ElevenLabs for speech
with timestamps, using the same Dottie and Biscuit voices as the Bake Sale lesson
video (tools/video/videos/dottie-bake-sale/lines.py), and saves:

  assets/audio/bake-sale-stand/<id>.mp3     small mono MP3 the page plays
  tools/game-audio/bake-sale-stand/timing/<id>.json
                                         the words and when each is spoken

The timestamps come back with the speech, so the word-by-word highlight needs
no separate alignment call. A line whose MP3 and timing already exist, with
the same text, is skipped, so re-running costs nothing; change a line's text
and only that line is made again. Sound effects work the same way through
ElevenLabs sound generation.

Last, it writes assets/js/bake-sale-stand-voice.js: each line's text, speaker,
word timings and file URL, for the page and the tests.

A voice line sometimes comes back with a second or two of silence after the
last word. Each line's tail is cut to TAIL seconds, and its last word's end
moved to match, so the next line isn't kept waiting and the highlight doesn't
sit on the last word. To tidy the files already made, without the key:

    python3 tools/game-audio/bake-sale-stand/gen.py --trim

Needs ELEVENLABS_API_KEY (Text to Speech, Sound Effects), Python 3 with numpy,
and ffmpeg. The key is only ever sent to ElevenLabs.
"""
import json, os, re, subprocess, sys, tempfile, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "tools", "video", "pipeline"))
import gen_audio  # noqa: E402  (tts, words_from_alignment, load_lines)

sys.path.insert(0, HERE)
from lines import LINES, SFX  # noqa: E402

OUT = os.path.join(ROOT, "assets", "audio", "bake-sale-stand")
TIMING = os.path.join(HERE, "timing")
JS = os.path.join(ROOT, "assets", "js", "bake-sale-stand-voice.js")
TAG = re.compile(r"\[[^\]]*\]\s*")

def shown(text):
    return " ".join(TAG.sub("", text).split())

def encode(src, dst, filters, bitrate):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af", filters, "-ac", "1", "-ar", "22050", "-b:a", bitrate, dst], check=True)

TAIL = 0.2  # seconds of quiet left after a line's last sound

def trim_tail(mp3, tj):
    """Cut the silence off the end of a voice line; move its last word's end to match."""
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3],
                               capture_output=True, text=True, check=True).stdout.strip())
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", mp3, "-af", "silencedetect=noise=-40dB:d=0.25", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    trailing = starts and (len(ends) < len(starts) or ends[-1] >= dur - 0.05)
    keep = max(0.0, starts[-1]) + TAIL if trailing else dur
    cut = keep < dur - 0.1
    if cut:
        tmp = mp3 + ".tmp.mp3"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3, "-t", f"{keep:.3f}", "-c", "copy", tmp], check=True)
        os.replace(tmp, mp3)
    t = json.load(open(tj))
    words = t["words"]
    end = round(min(keep, dur), 3)
    if words and words[-1][2] > end and words[-1][1] < end:
        words[-1][2] = end
        json.dump(t, open(tj, "w"), ensure_ascii=False, indent=1)
        cut = True
    return cut

def make_line(lid, voice, text, tmp):
    mp3, tj = os.path.join(OUT, f"{lid}.mp3"), os.path.join(TIMING, f"{lid}.json")
    if os.path.exists(mp3) and os.path.exists(tj) and json.load(open(tj)).get("source") == text:
        return False
    for ext in ("mp3", "json"):
        p = os.path.join(tmp, f"{lid}.{ext}")
        if os.path.exists(p): os.remove(p)
    gen_audio.tts(tmp, lid, voice, text)
    words = gen_audio.words_from_alignment(json.load(open(os.path.join(tmp, f"{lid}.json"))))
    encode(os.path.join(tmp, f"{lid}.mp3"), mp3, "loudnorm=I=-16:TP=-1.5:LRA=11", "32k")
    json.dump({"source": text, "text": shown(text), "words": [[w, round(a, 3), round(b, 3)] for w, a, b in words]}, open(tj, "w"), ensure_ascii=False, indent=1)
    trim_tail(mp3, tj)
    return True

def make_sfx(sid, prompt, seconds, tmp):
    mp3, tj = os.path.join(OUT, f"sfx-{sid}.mp3"), os.path.join(TIMING, f"sfx-{sid}.json")
    meta = {"prompt": prompt, "seconds": seconds}
    if os.path.exists(mp3) and os.path.exists(tj) and json.load(open(tj)) == meta:
        return False
    req = urllib.request.Request(
        "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128",
        data=json.dumps({"text": prompt, "duration_seconds": seconds, "prompt_influence": 0.6}).encode(),
        headers={"Content-Type": "application/json", "xi-api-key": os.environ["ELEVENLABS_API_KEY"]})
    with urllib.request.urlopen(req, timeout=120) as r:
        raw = os.path.join(tmp, f"sfx-{sid}.mp3")
        open(raw, "wb").write(r.read())
    # Trim the silence in front so the sound lands on the moment, then even out the loudness.
    encode(raw, mp3, "silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-18:TP=-2:LRA=11", "48k")
    json.dump(meta, open(tj, "w"))
    return True

def write_js(voices):
    out = ["// Generated by tools/game-audio/bake-sale-stand/gen.py from lines.py. Don't edit by hand.",
           "// Each line: who says it, the words shown, when each word is spoken (seconds), and its file.",
           "/* eslint-disable */", "export const VOICE = {"]
    for lid, spk, _ in LINES:
        t = json.load(open(os.path.join(TIMING, f"{lid}.json")))
        out.append(f"  {lid}: {{ who: {json.dumps(spk)}, text: {json.dumps(t['text'], ensure_ascii=False)}, words: {json.dumps(t['words'], ensure_ascii=False, separators=(',', ':'))}, "
                   f"url: new URL('../audio/bake-sale-stand/{lid}.mp3', import.meta.url).href }},")
    out.append("};")
    out.append("export const SFX = {")
    for sid, _, _ in SFX:
        out.append(f"  {sid}: new URL('../audio/bake-sale-stand/sfx-{sid}.mp3', import.meta.url).href,")
    out.append("};")
    open(JS, "w").write("\n".join(out) + "\n")

def main():
    if "--trim" in sys.argv[1:]:
        cut = [lid for lid, _, _ in LINES if trim_tail(os.path.join(OUT, f"{lid}.mp3"), os.path.join(TIMING, f"{lid}.json"))]
        write_js(None)
        print(f"trimmed {len(cut)}: {' '.join(cut)}; wrote {os.path.relpath(JS, ROOT)}")
        return
    if not os.environ.get("ELEVENLABS_API_KEY"):
        sys.exit("ELEVENLABS_API_KEY is not set (in fish: run this with fish -c '...').")
    os.makedirs(OUT, exist_ok=True); os.makedirs(TIMING, exist_ok=True)
    _, voices, _ = gen_audio.load_lines(os.path.join(ROOT, "tools", "video", "videos", "dottie-bake-sale"))
    made = 0
    with tempfile.TemporaryDirectory() as tmp:
        try:
            for lid, spk, text in LINES:
                if make_line(lid, voices[spk], text, tmp):
                    made += 1; print("line", lid, flush=True)
            for sid, prompt, seconds in SFX:
                if make_sfx(sid, prompt, seconds, tmp):
                    made += 1; print("sfx", sid, flush=True)
        except urllib.error.HTTPError as e:
            sys.exit(f"ElevenLabs said {e.code}: {e.read().decode(errors='replace')[:300]}")
    write_js(voices)
    print(f"made {made}, wrote {os.path.relpath(JS, ROOT)}")

if __name__ == "__main__":
    main()
