# Ventris

**Explore and understand EEG in your browser.**

Open an EDF or EDF+ file to see its signals, frequency bands, annotations and header details on one screen. There's nothing to install, and the file never leaves your computer.

**[Open Ventris](https://ventris-tools.github.io/ventris/)** and drop in a recording, or start with the built-in demo.

[![Ventris showing eight EEG channels, with frequency band shares and recording details beside the traces](docs/screenshot.png)](https://ventris-tools.github.io/ventris/)

*The demo is synthetic: a blink shows in Fp1 and Fp2, alpha builds at the back of the head when the eyes close at 0:20, and the left and right hands are imagined from 0:44.*

## What it's for

Ventris is built for learning and for looking closely. A student, a researcher and someone building a brain-computer interface can open the same recording and see the same thing.

- **Check a session while you can still redo it.** Spot flat channels, noisy channels and artifacts. A display filter looks past drift and mains hum, and never changes the file.
- **Size up a dataset you didn't record.** Read its sample rate, channels, filters and duration before you write any code. EDF header fields follow MNE-Python's reader, so they usually match `mne.io.read_raw_edf`.
- **Find your events.** Jump between annotations and check that they line up with the signal.
- **Teach.** The demo shows a blink, eyes-closed alpha and the mu rhythm weakening over the hand area opposite an imagined hand, with nothing for students to install.

The [help page](https://ventris-tools.github.io/ventris/help/) explains each panel and what it measures.

## Where it fits

Ventris is the first tool from [Ventris Tools](https://ventris-tools.github.io), an open-source project that brings brain-computer interfaces to the browser. Ventris is the home for recorded EEG, where you understand a signal. Live applications, each with its own name and page, will be where a signal does something. None exists yet.

What you learn to see in Ventris is what an application will respond to in real time. The end of the demo shows one such signal: the mu rhythm weakening opposite an imagined hand, which is what a motor imagery interface reads.

## Your recordings stay on your computer

Your browser reads the file, and Ventris has no code that sends it anywhere. Its Content Security Policy also blocks every connection to other hosts. Watch your browser's network panel while a file opens to see for yourself, or read the code.

## Limits

Ventris is an early preview. It's a research tool, not a medical device.

- BDF files aren't supported yet.
- It doesn't re-reference or export signals.
- The whole file is read into memory, so a very large recording may not open.

Next for Ventris: cutting a recording into parts, summarising it, and finding what's in it, such as artifacts or the strength of motor imagery. If Ventris is missing something you need, [open an issue](https://github.com/ventris-tools/ventris/issues).

## Run it locally

There's no build step and there are no dependencies, so any static file server runs a copy, and it works offline:

```bash
git clone https://github.com/ventris-tools/ventris.git
cd ventris
python3 -m http.server 4173
```

Then open <http://localhost:4173>.

---

Ventris is open source under the [BSD 3-Clause license](LICENSE). To work on it, see [CONTRIBUTING.md](CONTRIBUTING.md).
