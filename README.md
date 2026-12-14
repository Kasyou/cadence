# Cadence

**A chord playground.**

Pick a key on the circle of fifths, audition the seven diatonic chords, build an eight-bar progression, hear it through a warm browser synth, and export a MIDI file.

[**Open Cadence →**](https://kasyou.github.io/cadence/) &nbsp;·&nbsp; [Report an issue](https://github.com/Kasyou/cadence/issues)

![Cadence, a circle of fifths and a chord progression](preview.png)

## The idea

Cadence is a small music-theory toy and a sketching tool. It is built around the circle of fifths: the outer ring is the twelve major keys, the inner ring is their relative minors. Click a key, click a chord card, and the progression grows. There is a synth underneath, so the theory is not just a diagram.

Everything is synthesized on the spot. No samples, no audio files, no uploads.

## How to use

1. **Choose a key.** Click an outer label for a major key, or an inner label for its relative minor. The **Major / Minor** toggle switches between the two sides of the selected pair.
2. **Audition a chord.** Click the little ▶ on a chord card. The card itself adds the chord to the progression and plays it.
3. **Build a progression.** Up to eight bars. Click a slot to remove it; **Clear** empties the strip. The **Try** chips load common shapes, and **Surprise** jumps to a random key, mode and progression.
4. **Press play.** The loop is on by default. Adjust the tempo; the sound follows.
5. **Take it with you.** **Copy** puts the key, Roman numerals and chord symbols on the clipboard. **Export MIDI** writes a Standard MIDI File with the pad, bass and arpeggio.

### Relative minor, not parallel minor

The inner ring is the **relative** minor of each major key: C major pairs with A minor, G major with E minor, and so on. Selecting G and pressing **Minor** therefore lands on E minor — the inner ring is showing the pairs that share a key signature. The inner labels are also buttons, so you can jump directly to any minor key.

## The chords

The seven cards are the diatonic chords of the current key:

- **Major:** I, ii, iii, IV, V, vi, vii°
- **Minor:** i, ii°, III, iv, v, VI, VII

The **7ths** switch turns the triads into their diatonic seventh chords: Imaj7, iim7, iiim7, IVmaj7, V7, vim7, viiø7 in major, and their minor-key equivalents. The chord cards show the chord tones; the voicing piano shows the actual pad voicing (two octaves, C3–B4); the scale strip marks the chord tones inside the scale.

## The sound

A small WebAudio instrument, designed to be warm rather than loud:

- A two-oscillator detuned triangle pad per chord tone, low-passed.
- A sine bass on the root.
- An eighth-note arpeggio through a high-pass and a tempo-synced delay.
- A generated convolution reverb, a feedback delay, and a compressor on the master.

The transport uses a look-ahead scheduler on the WebAudio clock, so the loop stays steady. The first click creates the audio context, as browsers require; the mute button is in the header.

## MIDI

**Export MIDI** writes a format-0 Standard MIDI File at the current tempo:

- Channel 1: the pad voicing.
- Channel 2: the bass root.
- Channel 3: the eighth-note arpeggio.
- 4/4 time, 480 PPQ, one bar per chord.

It is meant as a starting point: drop it into a DAW and replace the sounds with whatever you like.

## Controls

| Input | Action |
| --- | --- |
| Outer ring label | Select a major key |
| Inner ring label | Select its relative minor |
| Chord card | Add the chord and audition it |
| Card ▶ | Audition without adding |
| Progression slot | Remove that bar |
| Play button | Play / pause |
| `Space` | Play / pause |
| `1`–`7` | Add a diatonic chord |
| `M` | Mute / unmute |
| `L` | Toggle loop |
| Tempo slider | 60–120 BPM |
| Copy | Copy the progression as text |
| Export MIDI | Download a `.mid` file |

## Under the hood

- Key signatures, relative minors, diatonic qualities and seventh qualities are plain data in `app.js`.
- The circle is an SVG ring of twelve wedges with HTML key buttons positioned on top, so every key is reachable by mouse, touch and keyboard.
- The audio graph is created lazily on the first gesture; the scheduler looks 250 ms ahead and schedules bars on the audio clock.
- The MIDI writer encodes variable-length deltas, meta events, program changes and three channels by hand.
- No frameworks, no samples, no build step. The only thing stored is nothing — a reload starts a fresh page.

## Run it locally

```bash
python -m http.server 4177
```

Open <http://localhost:4177>. Opening `index.html` directly also works.

## Project layout

```
cadence/
├── index.html      # circle, chord cards, transport
├── styles.css      # midnight-and-brass studio UI
├── app.js          # theory, synth, scheduler, MIDI writer
├── favicon.svg
├── preview.png
└── LICENSE
```

## License

MIT — see [LICENSE](LICENSE). Play something.
