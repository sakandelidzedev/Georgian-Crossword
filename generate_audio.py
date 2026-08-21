
import wave
import math
import struct
import random

def save_wav(filename, samples, sample_rate=44100):
    with wave.open(filename, 'w') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(sample_rate)
        for s in samples:
            f.writeframesraw(struct.pack('<h', int(s * 32767.0)))

def generate_click():
    samples = []
    # 0.05 seconds of decaying noise
    for i in range(int(44100 * 0.03)):
        envelope = math.exp(-i / 400.0)
        s = (random.random() * 2 - 1) * envelope * 0.5
        samples.append(s)
    save_wav('assets/audio/click.wav', samples)

def generate_correct():
    samples = []
    # A pleasant chord (C major: 523.25, 659.25, 783.99)
    freqs = [523.25, 659.25, 783.99]
    for i in range(int(44100 * 0.5)):
        envelope = math.exp(-i / 5000.0)
        s = sum(math.sin(2 * math.pi * f * i / 44100.0) for f in freqs) / 3.0
        samples.append(s * envelope * 0.6)
    save_wav('assets/audio/correct.wav', samples)

def generate_win():
    samples = []
    # Arpeggio: C4, E4, G4, C5
    notes = [
        (261.63, 0.15),
        (329.63, 0.15),
        (392.00, 0.15),
        (523.25, 0.6)
    ]
    for freq, duration in notes:
        for i in range(int(44100 * duration)):
            envelope = math.exp(-i / (44100 * duration / 3.0))
            s = math.sin(2 * math.pi * freq * i / 44100.0)
            samples.append(s * envelope * 0.6)
    save_wav('assets/audio/win.wav', samples)

generate_click()
generate_correct()
generate_win()
print('Audio generated successfully.')

