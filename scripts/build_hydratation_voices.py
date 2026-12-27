#!/usr/bin/env python3
"""Pack the voices, effects and music of Hydratation City.

    python3 scripts/build_hydratation_voices.py

Reads scripts/hydratation_voices/: `lines.txt` has the script with its
translations and `original/` the recordings, lossless and untouched. Writes to
page/game/hydratation-city/:

    audio/<name>.pack   several small Ogg Opus files in a row, one per line
    audio/<name>.ogg    one tune for the radio, a lift or a chase
    voice-lines.js      what is said, in English, Portuguese and Japanese

A pack begins with four bytes, the length of its index, and the index in JSON:
{id: [first byte after the index, bytes, seconds]}. Recordings of footsteps also
list the second at which each step begins. With the index inside, a copy saved
for offline use never meets the index of another version.

The game downloads one of these files when it is about to need it. Needs
ffmpeg, numpy and soundfile.
"""
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import soundfile as sf

root = Path(__file__).resolve().parents[1]
source, game = root / 'scripts/hydratation_voices', root / 'page/game/hydratation-city'
original, audio = source / 'original', game / 'audio'

# Loudness of the voiced part, in dBFS. A whisper stays below a shout.
usual, by_mood = -20, {'baixo': -27, 'esforco': -24, 'grito': -18, 'megafone': -18}
crackle = 'acompressor=threshold=-26dB:ratio=6:attack=3:release=60,volume=5dB,asoftclip=type=tanh'
radio_set = f'highpass=f=420,lowpass=f=3100,{crackle}'
megaphone = f'highpass=f=520,lowpass=f=4200,{crackle},aecho=0.9:0.5:70:0.22'
effects = {
    'street': ['honk', 'honkLong', 'bump', 'crash', 'door'],
    'guns': ['pistol', 'revolver', 'machineGun', 'sniper', 'explosion'],
    'body': ['stepRoad', 'stepSand', 'splash', 'fall', 'cuffs'],
    'shop': ['register', 'lift', 'camera', 'clippers'],
}
loops = ['siren', 'skid', 'city', 'rain', 'sea', 'bar', 'pier', 'crowd', 'coaster', 'speedboat', 'plane']
stations = ['sunday-tide', 'windows-down', 'rev-limit', 'paint-and-chrome', 'late-edition', 'city-lights']
themes = ['going-up', 'pursuit']


def script():
    out = {}
    for row in (source / 'lines.txt').read_text(encoding='utf-8').splitlines():
        if row and row[0] not in '#=':
            id, mood, *text = row.split('|')
            out[id] = {'mood': mood, 'text': text}
    return out


def opus(x, rate, kbps, filters='anull'):
    x = x if x.ndim > 1 else x[:, None]
    return subprocess.run(
        ['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', str(x.shape[1]), '-i', '-', '-af', filters,
         '-c:a', 'libopus', '-b:a', f'{kbps}k', '-map_metadata', '-1', '-fflags', '+bitexact', '-f', 'ogg', '-'],
        input=x.astype('<f4').tobytes(), capture_output=True, check=True).stdout


def voice(file, mood, pack):
    x, rate = sf.read(file)
    frames = x[:len(x) // 480 * 480].reshape(-1, 480)
    power = np.sqrt((frames ** 2).mean(1))
    voiced = power[power > power.max() * 0.1]
    x = x * 10 ** ((by_mood.get(mood, usual) - 20 * np.log10(np.sqrt((voiced ** 2).mean()))) / 20)
    style = radio_set + ',' if pack == 'dispatch' else megaphone + ',' if mood == 'megafone' else ''
    return opus(x, rate, 28, style + 'alimiter=limit=0.85:level=false:attack=2:release=50'), len(x) / rate


def closed(x, rate, seconds=0.6):
    """The end fades into the beginning, so the loop has no seam."""
    n = int(rate * seconds)
    fade = np.linspace(0, 1, n)[:, None]
    out = x[:-n].copy()
    out[:n] = x[:n] * np.sqrt(fade) + x[-n:] * np.sqrt(1 - fade)
    return out


def level(x, loop):
    if not loop:
        return x * (0.84 / np.abs(x).max())
    return x * min(10 ** (-24 / 20) / np.sqrt((x ** 2).mean()), 0.84 / np.abs(x).max())


def onsets(x, rate, least=0.3):
    """Where each footstep of a recording begins."""
    m = np.abs(x).max(1)
    hop = rate // 100
    e = np.array([m[i:i + hop].max() for i in range(0, len(m) - hop, hop)])
    out, last = [], -999
    for i in range(len(e)):
        if e[i] > e.max() * 0.3 and i - last > least * 100:
            out.append(max(0, i - 1) / 100)
            last = i
    return out


def one_shot(name):
    x, rate = sf.read(original / f'effects/{name}.flac', always_2d=True)
    m = np.abs(x).max(1)
    peak = m.max()
    # Start at the sound itself, so that it answers at once.
    first = max(0, int(np.argmax(m > peak * 0.06)) - rate // 250)
    last = len(m) - int(np.argmax(m[::-1] > peak * 0.006))
    x = x[first:last + rate // 50].mean(1, keepdims=True)
    n = rate // 50
    x[-n:] *= np.linspace(1, 0, n)[:, None]
    x = level(x, False)
    extra = [onsets(x, rate)] if name.startswith('step') else []
    return opus(x, rate, 40), len(x) / rate, *extra


def loop(name):
    x, rate = sf.read(original / f'effects/{name}.flac', always_2d=True)
    x = level(closed(x, rate), True)
    return opus(x, rate, 48), len(x) / rate


def tune(name, seamless):
    file = original / f'music/{name}.mp3'
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', file, '-f', 'f32le', '-ar', '48000', '-ac', '2', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(pcm, '<f4').reshape(-1, 2).astype(float)
    report = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', file, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    x = x * 10 ** ((-18 - float(report.rsplit('I:', 1)[1].split()[0])) / 20)
    if seamless:
        x = closed(x, 48000, 1.5)
    return opus(x, 48000, 64, 'alimiter=limit=0.85:level=false'), len(x) / 48000


def main():
    lines = script()
    jobs = []
    for folder in sorted((original / 'voice').iterdir()):
        for file in folder.glob('*.flac'):
            jobs.append((folder.name, file.stem, voice, (file, lines[file.stem]['mood'], folder.name)))
    order = {id: i for i, id in enumerate(lines)}
    jobs.sort(key=lambda j: (j[0], order[j[1]]))
    jobs += [(pack, name, one_shot, (name,)) for pack, names in effects.items() for name in names]
    jobs += [(name, name, loop, (name,)) for name in loops]
    jobs += [(name, name, tune, (name, name in themes)) for name in stations + themes]
    with ThreadPoolExecutor(8) as pool:
        made = list(pool.map(lambda j: j[2](*j[3]), jobs))
    packs, index = {}, {}
    for (pack, id, *_), (data, seconds, *extra) in zip(jobs, made):
        body = packs.setdefault(pack, bytearray())
        index.setdefault(pack, {})[id] = [len(body), len(data), round(seconds, 2), *extra]
        body += data
    audio.mkdir(exist_ok=True)
    for old in [*audio.glob('*.pack'), *audio.glob('*.ogg')]:
        old.unlink()
    single = set(stations + themes)
    for name, body in packs.items():
        head = json.dumps(index[name], separators=(',', ':')).encode()
        head = b'' if name in single else len(head).to_bytes(4, 'little') + head
        (audio / f"{name}.{'ogg' if name in single else 'pack'}").write_bytes(head + body)
    note = '// Generated by scripts/build_hydratation_voices.py. Do not edit.\n'
    said = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v["text"], ensure_ascii=False)}' for k, v in lines.items() if len(v['text']) == 3)
    (game / 'voice-lines.js').write_text(note + f'// Spoken in English. The subtitles follow the language of the page: EN, PT and JA.\nexport const lines = {{\n{said},\n}};\n', encoding='utf-8')
    size = {k: round(len(v) / 1000) for k, v in packs.items()}
    print(len(jobs), 'sounds in', len(packs), 'files,', round(sum(size.values()) / 1000, 2), 'MB'); print(size)


if __name__ == '__main__':
    main()
