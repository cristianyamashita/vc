#!/usr/bin/env python3
"""Pack the recordings of the piano and the pool table of Hydratation City.

    python3 scripts/build_leisure_sounds.py FOLDER

FOLDER/piano-raw has the grand piano of VCSL (CC0), one file for each fourth
semitone, renamed to its MIDI note (`60.wav` is middle C). FOLDER/pool-raw has the
`ball_*.wav` of the Pool And Billiards SFX Pack (CC0). The originals are large and
not in the repository: audio/CREDITS.md says where they come from.

Writes page/game/hydratation-city/audio/piano.pack and pool.pack, in the format described in
build_hydratation_voices.py. Needs ffmpeg and numpy.
"""
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

audio = Path(__file__).resolve().parents[1] / 'page/game/hydratation-city/audio'
rate = 48000
notes = range(28, 97, 4)
# The sixth hit of two balls is left out: it is dull and sounds like another table.
hits = {
    **{f'ball{i}': f'ball_collide_ball_{i}' for i in range(1, 6)},
    **{f'rail{i}': f'ball_collide_wall_{i}' for i in range(1, 4)},
    **{f'cue{i}': f'ball_shoot_{i}' for i in range(1, 5)},
    'pot1': 'ball_dropped_in_hole',
}


def read(file):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(file), '-f', 'f32le', '-ac', '2', '-ar', str(rate), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, '<f4').reshape(-1, 2).copy()


def opus(x, kbps):
    return subprocess.run(
        ['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', str(x.shape[1]), '-i', '-',
         '-c:a', 'libopus', '-b:a', f'{kbps}k', '-map_metadata', '-1', '-fflags', '+bitexact', '-f', 'ogg', '-'],
        input=x.astype('<f4').tobytes(), capture_output=True, check=True).stdout


def piano(folder, note):
    """High strings fade first, so they are kept for less time."""
    x = read(folder / f'{note}.wav')
    x = x[:int(rate * (8 - 5 * (note - 28) / 68))]
    out = min(len(x), int(rate * 1.2))
    x[-out:] *= np.linspace(1, 0, out)[:, None] ** 2
    x[:48] *= np.linspace(0, 1, 48)[:, None]
    x *= 0.84 / np.abs(x).max()
    return str(note), opus(x, 96), len(x) / rate


def hit(folder, id):
    """One blow, from the moment it is heard: a late click feels wrong."""
    x = read(folder / f'{hits[id]}.wav').mean(1, keepdims=True)
    x -= np.median(x)
    start = max(0, int(np.argmax(np.abs(x[:, 0]) > np.abs(x).max() * 0.08)) - 48)
    x = x[start:]
    x[:24] *= np.linspace(0, 1, 24)[:, None]
    x[-960:] *= np.linspace(1, 0, 960)[:, None]
    return id, opus(x * (0.84 / np.abs(x).max()), 96), len(x) / rate


def pack(name, sounds):
    index, body = {}, bytearray()
    for id, data, seconds in sounds:
        index[id] = [len(body), len(data), round(seconds, 2)]
        body += data
    head = json.dumps(index, separators=(',', ':')).encode()
    (audio / f'{name}.pack').write_bytes(len(head).to_bytes(4, 'little') + head + body)
    print(name, len(index), 'sounds,', round(len(body) / 1e6, 2), 'MB')


if __name__ == '__main__':
    source = Path(sys.argv[1])
    with ThreadPoolExecutor(6) as pool:
        pack('piano', pool.map(lambda note: piano(source / 'piano-raw', note), notes))
        pack('pool', pool.map(lambda id: hit(source / 'pool-raw', id), hits))
