"""Render the complete Cloud Letters arrangement as one circular performance."""
import argparse
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from retimbre_cloud_letters import (
    ORIGINAL_GAIN, RATE, left_hand_events, lower_piano_bank, playback_events,
    right_hand_score, upper_piano_bank, write_wav,
)

PHRASE_SECONDS = 6
SECONDS = 96
FRAMES = RATE * SECONDS

# The second section responds to the original motif, rises through the middle,
# then returns through the dominant to D. The last E leads into the opening F#.
# Each row has one left-hand voicing and a sequence of (offset, MIDI, touch).
RESPONSE = (
    # Bm7
    ((47, 54, 57, 62), ((0, 81, .054), (.75, 78, .054), (1.5, 76, .052),
                        (3, 74, .063), (4.5, 78, .050), (5.25, 76, .041))),
    # Gmaj7
    ((43, 50, 54, 59), ((0, 74, .058), (1.5, 78, .057), (2.25, 79, .055),
                        (3, 83, .070), (4.5, 81, .054), (5.25, 76, .039))),
    # D(add9)/F#
    ((42, 50, 57, 64), ((0, 78, .068), (.75, 81, .055), (1.5, 83, .064),
                        (3, 81, .064), (4.5, 76, .048), (5.25, 78, .041))),
    # A(add9)/E
    ((40, 49, 57, 59), ((0, 76, .059), (1.5, 73, .056), (2.25, 71, .046),
                        (3, 73, .060), (4.5, 76, .049))),
    # Em7(add9)
    ((40, 47, 55, 62), ((0, 78, .062), (.75, 79, .054), (1.5, 83, .072),
                        (3, 81, .061), (4.5, 79, .050), (5.25, 76, .038))),
    # Gmaj7/D
    ((38, 47, 55, 66), ((0, 74, .060), (1.5, 78, .060), (2.25, 79, .050),
                        (3, 81, .069), (4.5, 78, .050), (5.25, 74, .040))),
    # A7sus4 resolves to A7 at the middle of the phrase.
    ((45, 52, 55, 62), ((0, 76, .062), (1.5, 79, .058), (2.25, 74, .045),
                        (3.75, 73, .056), (4.5, 71, .042), (5.25, 69, .040))),
    # D6 with a light two-note pickup into the opening Dmaj9.
    ((38, 45, 54, 59), ((0, 74, .066), (1.5, 78, .050), (2.25, 76, .042),
                        (3, 74, .045), (4.5, 73, .041), (5.25, 76, .064))),
)


@dataclass(frozen=True)
class Note:
    start: float
    midi: int
    gain: float
    hold: float
    release: float
    pan: float
    attack: float | None = None


def opening_and_theme():
    notes = right_hand_score()
    for i, event in enumerate(notes):
        start = event['start']
        interval = notes[i + 1]['start'] - start if i + 1 < len(notes) else .75
        gain = event['originalGain'] * event['gainMultiplier']
        if event['voice'] == 'innerPiano':
            # Yield to the next note, especially where the original theme repeats a pitch.
            touch = .77 if start < 6 or start == 47.25 else .63
            release = .88 if start == 47.25 else .66
            yield Note(start, event['midi'], gain * touch, interval * .86, release, event['pan'])
        else:
            touch = .80 if start == 0 else .88 if event['voice'] == 'strongMelody' else .81
            yield Note(start, event['midi'], gain * touch, interval * 1.27, .95, event['pan'],
                       attack=.016 if start == 0 else None)


def response_melody():
    for phrase, (_, notes) in enumerate(RESPONSE, 8):
        for i, (offset, midi, gain) in enumerate(notes):
            following = notes[i + 1][0] if i + 1 < len(notes) else PHRASE_SECONDS
            interval = following - offset
            # Short pickups breathe, while longer notes keep their sampled decay.
            hold = min(1.35, interval * .93)
            release = .76 if interval <= .75 else .98
            start = phrase * PHRASE_SECONDS + offset
            # Carry the closing E into the returning F# as the room decays.
            if start == 95.25:
                hold += .16
            yield Note(start, midi, gain, hold, release, .11,
                       attack=.013 if start == 48 else None)


def bass_notes():
    for event in playback_events(left_hand_events()):
        yield Note(event['start'], event['midi'], event['velocity'] * .050,
                   event['length'] - .82, .82, event['pan'])
    for phrase, (voicing, _) in enumerate(RESPONSE, 8):
        for index, (midi, delay, touch) in enumerate(zip(
            voicing, (0, .041, .093, .165), (.031, .025, .023, .019),
        )):
            hold = 2.05 if phrase == 14 and index == 3 else 3.57 - delay
            yield Note(phrase * PHRASE_SECONDS + delay, midi, touch, hold, .92, -.18 + index * .07)
    # Release the suspended D before playing the third of A7.
    yield Note(87, 61, .024, 2.18, .68, -.08)
    # Let the closing harmony keep ringing through the pickup and into beat one.
    yield Note(93.045, 57, .017, 2.65, .93, -.13)
    yield Note(93.108, 62, .013, 2.50, .93, -.08)


def render_notes(notes, bank, attack):
    stem = np.zeros((FRAMES, 2), dtype=np.float64)
    for note in notes:
        key = min(bank, key=lambda candidate: abs(candidate - note.midi))
        source = bank[key]
        times = np.arange(round((note.hold + note.release) * RATE)) / RATE
        shifted = np.arange(times.size) * 2 ** ((note.midi - key) / 12)
        tone = np.column_stack([
            np.interp(shifted, np.arange(len(source)), channel, right=0)
            for channel in source.T
        ])
        fade_in = np.sin(np.clip(times / (note.attack or attack), 0, 1) * np.pi / 2) ** 2
        fade_out = np.sin(np.clip((note.hold + note.release - times) / note.release,
                                 0, 1) * np.pi / 2) ** 2
        pan = np.sqrt([(1 - note.pan) / 2, (1 + note.pan) / 2])
        tone *= (fade_in * fade_out * note.gain)[:, None] * pan
        start = round(note.start * RATE)
        first = min(FRAMES - start, len(tone))
        stem[start:start + first] += tone[:first]
        stem[:len(tone) - first] += tone[first:]
    return stem


def equalize(stem, cutoff):
    bins = np.fft.rfftfreq(FRAMES, 1 / RATE)
    response = np.minimum(1, bins / 29) ** 2 / (1 + (bins / cutoff) ** 6)
    for channel in range(2):
        stem[:, channel] = np.fft.irfft(np.fft.rfft(stem[:, channel]) * response, FRAMES)


def add_room(stem):
    dry = stem.copy()
    # Circular reflections let the final notes ring under the first downbeat.
    for delay, gain in ((.041, .089), (.089, .072), (.151, .057), (.263, .049),
                        (.389, .039), (.541, .033), (.781, .024), (1.147, .015), (1.593, .009)):
        stem += np.roll(dry[:, ::-1], round(delay * RATE), axis=0) * gain


def render(samples, decoder_root):
    upper = upper_piano_bank(samples, decoder_root)
    melody = render_notes((*opening_and_theme(), *response_melody()), upper, .006)
    equalize(melody, 5300)
    melody *= ORIGINAL_GAIN
    lower = lower_piano_bank(samples, decoder_root)
    bass = render_notes(bass_notes(), lower, .012)
    equalize(bass, 2100)
    bass *= .016 / np.sqrt(np.mean(bass ** 2))
    melody += bass
    add_room(melody)
    peak = float(np.max(np.abs(melody)))
    if peak >= .76:
        melody *= .75 / peak
    return melody


def main():
    audio = Path(__file__).resolve().parents[1] / 'public' / 'assets' / 'audio'
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=audio / 'cloud-letters-night-arrangement.wav')
    parser.add_argument('--decoder-root', type=Path)
    args = parser.parse_args()
    samples = Path(__file__).parent / 'audio-samples' / 'salamander'
    track = render(samples, args.decoder_root)
    write_wav(args.output, track)
    print(f'{len(track) / RATE:g}s, peak {np.max(np.abs(track)):.4f}, RMS {np.sqrt(np.mean(track ** 2)):.4f}')


if __name__ == '__main__':
    main()
