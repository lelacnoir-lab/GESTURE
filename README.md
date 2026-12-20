<p align="center"><img src="media/gesture1.png" width="520" alt="GESTURE — Orchestral Phrase Synthesizer"></p>

# GESTURE for M-VAVE FM-1

**English edition · 1.7.5**

Play a chord and shape an orchestral phrase in real time. Start with cellos and double basses, bring in the upper strings, then let the horn and oboe answer.

[Download the English package](releases/GESTURE-1.7.5-English.zip) · [Installation and controls](docs/Guide.txt) · [Phrase list](docs/Phrases.csv)

## First performance

Turn MASTER down before playing. Try **110 · Last Hurdle** at 96 BPM, then **121 · Calm Horizon**. Hold a chord or press REC to latch it. Press HOME again to open the Orchestra page.

| Control | What changes |
| --- | --- |
| K1 · Variation | Add offbeats, then syncopation, then triplets. Turn back to remove one layer at a time. |
| K2 · Profile | Choose the orchestral sound. |
| K3 · Density | Thin out the rhythm or add attacks without changing tempo. |
| K4 · Layers | Bring in more sections and shape expression. The modulation wheel controls the same setting. |

Tap OCT− or OCT+ for octave doubling. Hold either button for a descending or ascending fill. Change chords while holding it, then release to rejoin the phrase in time. MiniLab 3 pads 1 and 2 mirror these commands on MIDI channel 10.

## Project files

- **129 phrases and Held Chord**, six sections and up to 14 voices.
- [Section mixes](docs/Mixes.csv) and [FX presets](docs/FX.csv) by phrase.
- [Firmware source](firmware/) including the embedded bank, scores, display assets and hardware drivers.
- [Release archive](releases/) including the offline HTML installer, firmware, screen previews, checksums and source archive.

The build script expects the external Jieli PI32V2 Linux toolchain archive at `/mnt/share/tc.tar.xz` and the firmware source mounted at `/mnt/share`. The toolchain and the original local packaging environment are external dependencies. The supplied ZIP is the verified installation package.

## Sample credits

See [recording sources and sound design](SAMPLES-CREDITS.md) for section credits, processing notes and sample licenses.

## Release status

Private development snapshot. The English edition has been checked in simulation. Verify it on hardware and review redistribution rights for the sample bank, artwork and third-party components before publication. See the [source license](firmware/LICENSE) and [third-party notices](firmware/LICENSES/).
