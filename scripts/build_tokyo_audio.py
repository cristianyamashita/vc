"""Bake Tokyo Stroll's mono samples. The game handles stereo placement.

Run with a directory containing hexgrad/Kokoro-82M's config.json (renamed
kokoro.json), and model_quantized.onnx and the five .bin voices below from
onnx-community/Kokoro-82M-v1.0-ONNX. Requires LAME and Python packages numpy,
scipy, onnxruntime, misaki[ja] and a MeCab dictionary (unidic-lite works).
Only the rendered sound bank ships with the game.
"""
import base64
import json
from pathlib import Path
from subprocess import run
import sys
from tempfile import TemporaryDirectory

import numpy as np
from scipy import signal
from scipy.io import wavfile

OUT = Path(__file__).resolve().parents[1] / "page/game/tokyo-stroll/assets/sounds.js"
SR = 24000
TAU = 2 * np.pi
rng = np.random.default_rng(130)
clips = {}


def time(seconds):
    return np.arange(round(SR * seconds)) / SR


def unit(x):
    return x / max(1e-8, np.sqrt(np.mean(x * x)))


def band(x, lo, hi):
    return signal.sosfilt(signal.butter(2, [lo, hi], fs=SR, btype="bandpass", output="sos"), x)


def air(t, lo, hi):
    return unit(band(rng.normal(size=len(t)), lo, hi))


def note(t, hz):
    return np.sin(TAU * t * hz)


def sweep(hz):
    return np.sin(TAU / SR * np.cumsum(hz))


def hit(t, start, decay, attack=0.002):
    u = np.maximum(0, t - start)
    return (1 - np.exp(-u / attack)) * np.exp(-u / decay)


def loop(name, x, overlap=0.1):
    # Equal-power splice of the two ends, before MP3 compression.
    n = round(overlap * SR)
    a = np.linspace(0, np.pi / 2, n)
    x[:n] = x[-n:] * np.cos(a) + x[:n] * np.sin(a)
    clips[name] = unit(x[:-n])


def motors():
    # A two-revolution firing pattern with small cylinder-to-cylinder
    # differences. Both models are sampled at 1800 RPM, then pitched in-game.
    for name, levels in [("engine", [1, 0.85, 0.92, 0.79]), ("exhaust", [1, 0.53, 0.91, 0.64])]:
        t = time(2.2)
        sport = name == "exhaust"
        pulses = np.zeros(len(t))
        for k in range(132):
            i = round(k * SR / 60) + rng.integers(0, 16)
            pulses[i] = levels[k % 4] * rng.uniform(0.77, 1.2)
        tone = unit(band(pulses, 38, 172 if not sport else 228))
        y = tone + 0.53 * unit(band(pulses, 105, 335 if not sport else 485))
        y += 0.37 * air(t, 54, 208) + 0.26 * air(t, 190, 596) * (0.7 + 0.3 * tone)
        y += 0.1 * air(t, 660, 3120) * np.maximum(0, tone)
        loop(name, np.tanh(y * 0.64), 0.2)
    t = time(0.68)
    clicks = sum(hit(t, i, 0.019) for i in np.arange(0.01, 0.39, 0.067))
    clips["start"] = clicks * (air(t, 100, 420) + 0.56 * air(t, 760, 2620)) + hit(t, 0.27, 0.13) * (
        1.63 * sweep(38 + 61 * hit(t, 0.265, 0.23, 0.05)) + air(t, 60, 172)
    )
    t = time(3.2)
    # Granular rubber noise with two independently slipping resonances.
    skid = air(t, 640, 3620) * 0.45
    for base in [712, 1044]:
        phase = base + 17 * note(t, 6.7) + 23 * air(t, 2, 25)
        skid += sweep(phase) * (0.59 + 0.31 * air(t, 4, 36)) + 0.15 * sweep(2 * phase)
    loop("skid", skid)
    loop("road", air(t, 107, 475) + 0.53 * air(t, 520, 2240) + 0.22 * air(t, 3200, 8200))
    horn = sum(
        (note(t, f) + 0.49 * note(t, 2 * f) + 0.27 * note(t, 3 * f) + 0.16 * note(t, 4 * f))
        for f in [408, 513]
    )
    loop("horn", horn, 1)
    t = time(4.2)
    f = 713 - 237 * np.cos(TAU * t / 4) + 4 * note(t, 8)
    loop("siren", sweep(f) + 0.52 * sweep(f * 2) + 0.31 * sweep(f * 3) + 0.13 * sweep(f * 4), 0.2)
    t = time(1.05)
    clips["door"] = (hit(t, 0.007, 0.023) + 0.54 * hit(t, 0.048, 0.034)) * (
        air(t, 310, 2170) + 0.61 * air(t, 2200, 5300)
    ) + (
        hit(t, 0.103, 0.068) * (2.9 * air(t, 63, 187) + 3 * note(t, 98) + 0.87 * air(t, 200, 864))
        + hit(t, 0.126, 0.027) * air(t, 890, 4690)
        + hit(t, 0.185, 0.049) * air(t, 52, 148)
    )
    clips["crash"] = (4 * air(t, 38, 147) + 1.7 * air(t, 180, 970)) * hit(t, 0.01, 0.12)
    for start in [0.015, 0.069, 0.103, 0.184, 0.293, 0.414]:
        clips["crash"] += hit(t, start, 0.059) * (
            air(t, 350, 3900)
            + air(t, 1750, 6630)
            + 1.12 * note(t, rng.integers(320, 960))
            + 0.64 * note(t, rng.integers(1090, 2580))
        )
    clips["thud"] = hit(t, 0.01, 0.078) * (air(t, 80, 205) + 0.72 * air(t, 210, 1330) + note(t, 74))
    clips["ding"] = sum(
        hit(t, u, 0.185, 0.005) * (note(t, f) + 0.31 * note(t, f * 2.01))
        for u, f in [(0.01, 784), (0.15, 1175)]
    )
    t = time(3.3)
    train = air(t, 47, 142) + 0.47 * air(t, 338, 1840) + 0.19 * air(t, 2550, 6330)
    for start in np.arange(0, 3.3, 1):
        for x in [0, 0.097, 0.325, 0.422]:
            train += hit(t, start + x, 0.045) * (
                3.6 * air(t, 93, 440) + 1.8 * air(t, 520, 1965) + 1.3 * note(t, 724)
            )
    loop("rail", train, 0.3)


def street():
    for i in range(4):
        t = time(0.32)
        heel = hit(t, 0.006, 0.031)
        sole = hit(t, rng.uniform(0.052, 0.087), 0.041, 0.008)
        clips["step" + str(i)] = (
            air(t, 75, 215) * 1.46 + air(t, 278, 1700) + 0.61 * air(t, 2200, 6800)
        ) * heel
        clips["step" + str(i)] += (air(t, 80, 265) + 0.54 * air(t, 714, 4700)) * sole + 0.17 * air(
            t, 1140, 7300
        ) * hit(t, 0.065, 0.073, 0.024)
    for name, f in [("snow", 740), ("splash", 2700)]:
        y = 0.2 * air(t, 160, 900) + air(t, f * 0.45, f * 3) * (0.6 + 0.3 * air(t, 16, 156))
        for _ in range(42):
            y += note(t, rng.uniform(f * 0.58, f * 2)) * hit(t, rng.uniform(0.02, 0.21), 0.009, 0.0005)
        clips[name] = y * hit(t, 0.008, 0.082, 0.024)
    t = time(6.8)
    loop(
        "city",
        air(t, 54, 209) + 0.55 * air(t, 269, 898) + 0.3 * air(t, 980, 3500) * (1 + 0.23 * note(t, 0.6)),
        0.8,
    )
    rain = 0.44 * air(t, 190, 820) + 0.85 * air(t, 820, 3450) + 0.68 * air(t, 3200, 9880)
    for _ in range(1300):
        j = rng.integers(0, len(t) - 900)
        f = rng.uniform(800, 4100)
        u = t[:900]
        rain[j : j + 900] += (
            hit(u, 0.001, 0.007, 0.0003) * rng.uniform(0.1, 3.6) * (air(u, f * 0.7, f * 1.52) + note(u, f))
        )
    loop("rain", rain, 0.8)
    t = time(4.85)
    rumble = 0.8 * air(t, 29, 89) + 0.47 * air(t, 72, 209)
    clips["thunder"] = rumble * sum(
        hit(t, s, d, 0.07) for s, d in [(0, 1.1), (0.5, 1.1), (1.23, 0.81), (2.4, 0.62)]
    )
    clips["thunder"] += hit(t, 0.05, 0.21) * air(t, 200, 1880)
    for i in range(2):
        t = time(0.94)
        y = np.zeros(len(t))
        for j in range(3 + i):
            start = 0.012 + j * (0.24 - i * 0.06)
            u = t - start
            f = rng.uniform(2100, 3380) + 420 * note(u, 5 + i) * (-1) ** j
            y += (sweep(f) + 0.18 * sweep(f * 2)) * hit(t, start, 0.023 + i * 0.012, 0.012)
        clips["bird" + str(i)] = y


# Original incidental dialogue, paired as exchanges, then three taxi riders,
# a patrol loudspeaker and the railway platform announcement.
LINES = [
    (0, "ねえ、このあと、どうする？"),
    (1, "駅のほうに行こうか。"),
    (1, "もうすぐ着くよ。"),
    (3, "うん、わかった。"),
    (2, "あ、スカイツリーが見える！"),
    (1, "ほんとだ。大きいね。"),
    (3, "あのお店、知ってる？"),
    (0, "うん、たまに行くよ。"),
    (1, "ちょっと、休もうか。"),
    (2, "いいね。お茶しよう。"),
    (4, "それで、どうなったの？"),
    (0, "それがさ、びっくりしたよ。"),
    (1, "お疲れ様です。"),
    (3, "お疲れ様でした。"),
    (0, "すみません、今どこですか？"),
    (1, "もしもし、聞こえる？"),
    (3, "じゃあ、また明日ね。"),
    (1, "ありがとう、またね。"),
    (0, "よろしくお願いします。"),
    (0, "ありがとうございました。"),
    (1, "あ、お願いします。"),
    (1, "どうも、ありがとう。"),
    (3, "ここまでお願いします。"),
    (3, "ありがとう。助かりました。"),
    (1, "そこの車、止まりなさい！"),
    (1, "待ちなさい！"),
    (0, "まもなく、電車がまいります。"),
]


def voices(folder):
    from misaki.ja import JAG2P
    import onnxruntime

    ja = JAG2P()
    model = onnxruntime.InferenceSession(str(folder / "model_quantized.onnx"))
    vocab = json.loads((folder / "kokoro.json").read_text())["vocab"]
    voices = ["jf_alpha", "jm_kumo", "jf_tebukuro", "jf_gongitsune", "jf_nezumi"]
    for i, (n, text) in enumerate(LINES):
        phones = ja(text)[0]
        ids = [vocab[ch] for ch in phones if ch in vocab]
        style = np.fromfile(folder / (voices[n] + ".bin"), "float32").reshape(-1, 256)[len(ids)]
        inputs = {
            "input_ids": np.array([[0, *ids, 0]], dtype=np.int64),
            "style": style[None],
            "speed": np.array([1.06 if i < 18 else 1.00], "float32"),
        }
        y = model.run(None, inputs)[0].flatten()
        idx = np.flatnonzero(abs(y) > 0.009)
        y = y[max(0, idx[0] - 950) : idx[-1] + 2400]
        if i in (24, 26):
            y = np.tanh(5 * band(y, 320, 3420))
            y = np.pad(y, (0, 5600)) + 0.24 * np.pad(y, (5600, 0))
        clips["voice" + str(i)] = y


def pack():
    # A calibration pulse compensates for decoders that keep encoder delay.
    # Leave guard space so the adjacent clip can't bleed into a quiet tail.
    pre = time(0.15)
    pre[0:] = 0
    pre[1200] = 0.9
    parts, cues, pos = [pre], {}, len(pre)
    loops = {"engine", "exhaust", "skid", "road", "horn", "siren", "rail", "city", "rain"}
    for name, x in clips.items():
        if name not in loops:
            x[:96] *= np.linspace(0, 1, 96)
            x[-480:] *= np.linspace(1, 0, 480)
        x = x * min(0.88 / np.max(abs(x)), 0.18 / np.std(x))
        # Periodic padding around loop edges ensures codec continuity.
        guard = 1200
        padded = np.pad(x, guard, mode="wrap" if name in loops else "constant")
        cues[name] = [pos + guard, len(x)]
        parts.append(padded)
        pos += len(padded)
    with TemporaryDirectory() as tmp:
        wav, mp3 = Path(tmp) / "bank.wav", Path(tmp) / "bank.mp3"
        wavfile.write(wav, SR, (np.concatenate(parts) * 32767).astype(np.int16))
        run(["lame", "--silent", "-m", "m", "-b", "64", str(wav), str(mp3)], check=True)
        encoded = base64.b64encode(mp3.read_bytes()).decode()
    OUT.write_text(
        "// Generated by scripts/build_tokyo_audio.py. Includes synthesized Japanese dialogue.\n"
        + "Tokyo.soundBank = { cues: "
        + json.dumps(cues)
        + ',\n  mp3: "'
        + encoded
        + '" };\n'
    )


if __name__ == "__main__":
    motors()
    street()
    voices(Path(sys.argv[1]))
    pack()
