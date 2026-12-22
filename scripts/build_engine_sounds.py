#!/usr/bin/env python3
"""Cut seamless engine loops for Hydratation City out of real recordings.

    python3 -B scripts/build_engine_sounds.py <folder with the recordings> [--check <folder>] [family...]

The recordings are not in the repository. Download them from the pages listed in
page/game/hydratation-city/audio/CREDITS.md and name them after the keys below
(renault.mp3, supra.mp3 ...). Needs numpy, scipy and ffmpeg.

An engine that speeds up is a sweep. Follow one of its harmonics, stretch a short
piece until that harmonic is constant, and cut it to whole engine cycles (two
turns of the crank). The game plays the loops of an engine together, each at the
rate that brings it to the current speed, and fades between neighbours. All loops
of an engine start at the same point of the cycle, so they never cancel out.

Writes audio/<family>.mp3 and engine-loops.js.
"""

import json
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d, uniform_filter1d
from scipy.signal import butter, resample, resample_poly, sosfiltfilt, stft

GAME = Path(__file__).resolve().parent.parent / "page/game/hydratation-city"
RATE = 44100
# Loops last a multiple of this, a whole number of samples at 48 kHz as well.
GRID = 147
# The loop goes on for this long at both ends. MP3 decoders shift the sound by
# different amounts, and any shift smaller than this stays seamless.
GUARD = GRID * 21

# family: order of the harmonic to follow (its cycles per turn of the crank), then
# pieces of (recording, from, to, lowest Hz, highest Hz, speeds in rpm to cut) and,
# where they differ, the order and the length in seconds.
FAMILIES = {
    "compact": (2, [
        ("renault", 26.8, 29.4, 20, 40, [840]),
        ("renault", 57.0, 73.0, 70, 110, [2500]),
        ("renault", 44.6, 49.2, 110, 215, [4300, 5500]),
    ]),
    "sport": (2, [
        ("wrx", 0.3, 6.4, 18, 32, [720]),
        ("frs", 5.5, 22.7, 80, 262, [2700, 3900, 5400, 7000]),
    ]),
    "turbo": (3, [
        ("supra", 28.4, 31.6, 50, 140, [1600]),
        ("supra", 11.4, 19.6, 150, 215, [3500]),
        ("supra", 19.8, 25.3, 190, 430, [5000, 7000]),
    ]),
    "six": (3, [
        ("bmw", 1.8, 5.6, 28, 60, [780]),
        ("bmw", 16.0, 21.0, 60, 200, [1900, 3000]),
    ]),
    "v8": (4, [
        ("corvette", 1.6, 3.2, 70, 110, [1250], 4, 0.8),
        ("gt500c", 3.2, 6.1, 60, 240, [2100]),
        ("gt500b", 12.2, 18.4, 120, 245, [3200]),
    ]),
    "ferrari": (4, [
        ("ferrari", 19.0, 25.6, 55, 90, [1080]),
        ("ferrari", 11.2, 15.8, 85, 190, [1700]),
        ("ferrari", 6.7, 8.2, 120, 210, [2750], 4, 0.9),
        ("ferrari", 7.9, 9.8, 110, 330, [4100], 4, 0.45),
    ]),
    "lambo": (5, [
        ("lambo", 2.6, 7.0, 95, 160, [1400]),
        ("lambo", 47.5, 52.5, 220, 460, [3300, 4900]),
    ]),
    "beetle": (2, [
        ("fusca", 49.0, 60.0, 50, 75, [860], 4),
        ("porsche", 26.0, 36.0, 52, 68, [1800]),
        ("fusca", 103.0, 122.0, 425, 485, [4500], 6),
    ]),
    "diesel": (4, [
        ("f350", 2.0, 9.0, 30, 60, [590]),
        ("f350", 10.8, 13.4, 60, 130, [1650], 4, 0.7),
    ]),
    "truck": (3, [
        ("ltl", 5.0, 28.0, 25, 42, [610]),
        ("hill", 0.5, 14.0, 75, 105, [1690]),
    ]),
    "moto": (2, [
        ("hornet", 3.7, 5.4, 35, 70, [1450], 2, 0.8),
        ("hornet", 84.0, 89.0, 110, 180, [3900]),
        ("hornet", 104.5, 111.2, 120, 220, [5200]),
        ("hornet", 81.0, 83.2, 130, 240, [6300], 2, 0.9),
    ]),
}


def load(folder, name, cache={}):
    if name not in cache:
        raw = subprocess.run(
            ["ffmpeg", "-v", "error", "-i", str(folder / f"{name}.mp3"), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"],
            check=True, capture_output=True,
        ).stdout
        cache[name] = np.frombuffer(raw, "<f4").astype(float)
    return cache[name]


def follow(x, low, high):
    """Frequency of the strongest smooth line between two limits, per sample."""
    # The first overtones of every line are below 2 kHz.
    small, rate = resample_poly(x, 1, 10), RATE / 10
    size, hop = 820, 44
    f, t, z = stft(small, rate, nperseg=size, noverlap=size - hop, nfft=4 * size)
    level = np.log(np.abs(z) + 1e-5)
    level -= gaussian_filter1d(level, 60, axis=0)  # lines, not broad noise
    grid = np.geomspace(low, high, 240)
    # The line and its first overtones
    score = sum(w * np.array([np.interp(grid * k, f, col) for col in level.T]) for k, w in ((1, 1), (2, 0.5), (3, 0.25)))
    step, reach = np.log(grid[1] / grid[0]), 6
    best, back = score[0].copy(), np.zeros(score.shape, int)
    moves = np.arange(-reach, reach + 1)
    for i in range(1, len(score)):
        options = np.full((len(moves), len(grid)), -np.inf)
        for k, m in enumerate(moves):
            idx = np.clip(np.arange(len(grid)) + m, 0, len(grid) - 1)
            options[k] = best[idx] - 60 * abs(m) * step
        pick = options.argmax(0)
        back[i] = np.clip(np.arange(len(grid)) + moves[pick], 0, len(grid) - 1)
        best = options.max(0) + score[i]
    path = [int(best.argmax())]
    for i in range(len(score) - 1, 0, -1):
        path.append(int(back[i][path[-1]]))
    line = gaussian_filter1d(grid[path[::-1]], 4)
    return np.interp(np.arange(len(x)) / RATE, t, line)


def smooth(x, seconds):
    """Three box filters, close to a Gaussian and quick for long sounds."""
    for _ in range(3):
        x = uniform_filter1d(x, int(2 * seconds * RATE))
    return x


def lock(x, line):
    """Phase of the line in cycles, corrected with the sound itself."""
    phase = np.cumsum(line) / RATE
    tone = x * np.exp(-2j * np.pi * phase)
    sos = butter(2, 5, fs=RATE, output="sos")
    tone = sosfiltfilt(sos, tone.real) + 1j * sosfiltfilt(sos, tone.imag)
    return phase + np.unwrap(np.angle(tone)) / (2 * np.pi)


def cut(x, line, phase, order, rpm, seconds=1.25):
    """One seamless loop near this speed: samples, exact rpm and engine cycles."""
    wanted = rpm * order / 60
    whole = 2 * order
    count = max(1, round(wanted * seconds / whole))
    spare = max(1, round(wanted * 0.16 / whole))
    # Centre the piece on the moment with the wanted speed, and prefer a steady one.
    need = int((count + spare) * whole / wanted * RATE)
    even = smooth(line, 0.1)
    lo, hi = need // 2 + 2000, len(x) - need // 2 - 2000
    if lo >= hi:
        raise SystemExit(f"piece too short for {rpm} rpm")
    off, slope = np.abs(even - wanted), np.abs(np.gradient(even))
    middle = lo + int(np.argmin(off[lo:hi] / wanted + 0.4 * slope[lo:hi] * need / wanted))
    # The timbre moves with the speed, so take no more than a tenth of it.
    drift = slope[middle] * need / wanted
    taken = count + spare if drift < 0.1 else max(6, round((count + spare) * 0.1 / drift))
    start = phase[middle] - taken * whole / 2
    # The same number of samples for each engine cycle.
    size = round(whole / wanted * RATE)
    at = np.interp(start + np.arange(taken * size) * whole / size, phase, np.arange(len(x)))
    first = int(at[0]) - 200
    fine = resample_poly(x[first : int(at[-1]) + 200], 4, 1)
    y = np.interp((at - first) * 4, np.arange(len(fine)), fine)
    # Even out slow swells, keep the pulses.
    level = np.sqrt(smooth(y**2, 0.12))
    y = y / np.maximum(level, level.max() * 0.1)
    if count < 14:
        # Slow engines are uneven by nature. Close the loop with a crossfade.
        n, length = (taken - count) * size, count * size
        ramp = np.linspace(0, 1, n)
        loop = y[:length].copy()
        loop[:n] = y[:n] * ramp**0.7 + y[length:] * (1 - ramp) ** 0.7
    else:
        loop = weave(y.reshape(taken, size), count)
    # Whole samples at both common rates, and no wind below the lowest order.
    length = max(1, round(count * whole / wanted * RATE / GRID)) * GRID
    loop = resample(loop, length)
    spectrum = np.fft.rfft(loop)
    hz = np.fft.rfftfreq(length, 1 / RATE)
    spectrum *= 1 / (1 + (24 / np.maximum(hz, 1)) ** 6)
    return np.fft.irfft(spectrum, length), count * whole * RATE / length * 60 / order, count


def weave(cycles, count):
    """A steady loop from a moving engine: its average cycle, and the rest in random order."""
    energy = np.sqrt((cycles**2).mean(1))
    good = np.flatnonzero(np.abs(20 * np.log10(energy / np.median(energy))) < 2)
    mean = cycles[good].mean(0)
    rest = cycles - mean
    size = cycles.shape[1]
    # Pieces of about a tenth of a second, joined over half a cycle.
    span = max(1, round(0.1 * RATE / size))
    starts = [i for i in range(len(cycles) - span) if np.isin(np.arange(i, i + span + 1), good).all()]
    starts = starts or list(range(len(cycles) - span))
    flat, half = rest.ravel(), size // 2
    rng = np.random.default_rng(7)
    noise, at, last = np.zeros((count + 1) * size), 0, -9
    while at < count:
        steps = min(span, count - at)
        far = [i for i in starts if abs(i - last) > 1] or starts
        last = int(rng.choice(far))
        piece = flat[last * size : (last + steps) * size + half].copy()
        ramp = np.sqrt(np.linspace(0, 1, half))
        piece[:half] *= ramp
        piece[-half:] *= ramp[::-1]
        noise[at * size : (at + steps) * size + half] += piece
        at += steps
    noise[:size] += noise[count * size :]
    noise = noise[: count * size]
    # Many recordings have wind or fans in them. Let the engine stand out.
    tone, hiss = np.sqrt(np.mean(mean**2)), np.sqrt(np.mean(noise**2))
    share = min(0.85, max(0.3, tone / hiss))
    return np.tile(mean, count) + noise * share


def cycle(loop, count, size=2048):
    """The average engine cycle of a loop."""
    fine = np.interp(np.arange(size * count) * len(loop) / (size * count), np.arange(len(loop) + 1), np.append(loop, loop[0]))
    mean = fine.reshape(count, size).mean(0)
    return mean / (np.linalg.norm(mean) + 1e-9)


def tonal(loop, count):
    """Share of the energy that repeats with the engine, 0 to 1."""
    energy = np.abs(np.fft.rfft(loop)) ** 2
    k = np.arange(len(energy))
    return energy[(k % count == 0) & (k > 0)].sum() / energy[1:].sum()


def build(folder, family, check):
    usual, pieces = FAMILIES[family]
    loops = []
    for name, start, end, low, high, speeds, *more in pieces:
        order, seconds = (*more, *(usual, 1.25)[len(more) :])
        x = load(folder, name)[int(start * RATE) : int(end * RATE)]
        line = follow(x, low, high)
        phase = lock(x, line)
        for rpm in speeds:
            loop, real, count = cut(x, line, phase, order, rpm, seconds)
            loops.append([real, loop / np.sqrt(np.mean(loop**2)), count])
        if check:
            np.save(check / f"{family}-{name}-{start}.npy", np.stack([line[::441], np.full(len(line[::441]), start)]))
    loops.sort(key=lambda item: item[0])
    for i in range(1, len(loops)):
        a, b = cycle(loops[i - 1][1], loops[i - 1][2]), cycle(loops[i][1], loops[i][2])
        # Compare the low orders, which both have in common.
        A, B = np.fft.rfft(a), np.fft.rfft(b)
        A[41:] = B[41:] = 0
        lag = int(np.argmax(np.fft.irfft(A * np.conj(B), len(a))))
        loops[i][1] = np.roll(loops[i][1], round(lag / len(a) * len(loops[i][1]) / loops[i][2]))
    peak = max(np.abs(loop).max() for _, loop, _ in loops)
    sound, table, report = [], [], []
    offset = 0
    for rpm, loop, count in loops:
        padded = np.concatenate([loop[-GUARD:], loop, loop[:GUARD]]) if len(loop) >= GUARD else np.resize(loop, 1)
        table.append([round((offset + GUARD) / RATE, 5), round(len(loop) / RATE, 5), round(rpm, 2)])
        sound.append(padded)
        offset += len(padded)
        report.append(f"  {family:8} {rpm:6.0f} rpm  {len(loop) / RATE:.2f} s  {count:3} cycles  tonal {tonal(loop, count):.2f}  crest {np.abs(loop).max():.1f}")
    sound = np.concatenate(sound) / peak * 0.82
    target = GAME / "audio" / f"{family}.mp3"
    target.parent.mkdir(exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-map_metadata", "-1",
         "-c:a", "libmp3lame", "-b:a", "96k", str(target)],
        input=sound.astype("<f4").tobytes(), check=True,
    )
    if check:
        np.save(check / f"{family}.npy", sound)
    # The level of the loops in the file, so that every engine can be set alike.
    return {"level": round(0.82 / peak, 4), "loops": table}, "\n".join(report)


def main():
    args = sys.argv[1:]
    check = None
    if "--check" in args:
        i = args.index("--check")
        check = Path(args[i + 1])
        check.mkdir(exist_ok=True)
        del args[i : i + 2]
    if not args:
        raise SystemExit(__doc__)
    folder, chosen = Path(args[0]), args[1:] or list(FAMILIES)
    script = GAME / "engine-loops.js"
    head = "// Generated by scripts/build_engine_sounds.py. Do not edit.\n// Start and length in seconds and speed in rpm of each loop in audio/<name>.mp3.\nexport const recordings = "
    old = json.loads(script.read_text()[len(head) :].rstrip().rstrip(";")) if script.exists() else {}
    with ProcessPoolExecutor(4) as pool:
        for family, (entry, report) in zip(chosen, pool.map(build, [folder] * len(chosen), chosen, [check] * len(chosen))):
            old[family] = entry
            print(report)
    body = ",\n".join(f'  "{k}": {json.dumps(old[k])}' for k in FAMILIES if k in old)
    script.write_text(head + "{\n" + body + "\n};\n")


if __name__ == "__main__":
    main()
