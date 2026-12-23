#!/usr/bin/env python3
"""Regenerate the Japanese exam cues. Requires Node, ffmpeg and pyopenjtalk-plus.

    python3 scripts/build_driving_school_voice.py             # all lines
    python3 scripts/build_driving_school_voice.py rail hill   # selected lines

The distributed audio uses the Mei voice credited in audio/CREDITS.md.
"""

import argparse
import json
from pathlib import Path
import subprocess

import numpy as np
import pyopenjtalk

GAME = Path(__file__).resolve().parents[1] / "page/game/driving-school"


def render(text: str, destination: Path) -> None:
    samples, rate = pyopenjtalk.tts(text, speed=1.055, half_tone=-1.5)
    peak = np.abs(samples).max()
    voiced = np.flatnonzero(np.abs(samples) > peak * 0.008)
    start = max(0, voiced[0] - round(rate * 0.05))
    end = voiced[-1] + round(rate * 0.09375)
    data = np.int16(samples[start:end] * 26000 / peak).tobytes()
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(rate),
            "-ac", "1", "-i", "pipe:0", "-af", "highpass=f=80,loudnorm=I=-17:TP=-2:LRA=7",
            "-ar", "24000", "-b:a", "64k", str(destination),
        ],
        input=data,
        check=True,
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("keys", nargs="*")
    args = parser.parse_args()
    script = "import {instructions} from './instructions.js'; console.log(JSON.stringify(instructions))"
    lines = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", script], cwd=GAME))
    for key in args.keys or lines:
        if key not in lines:
            parser.error(f"Unknown cue {key}")
        render(lines[key][2], GAME / "audio" / f"{key}.mp3")


if __name__ == "__main__":
    main()
