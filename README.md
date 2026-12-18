# Nidra

Sleep and meditation sounds, with a moon that keeps time. Mix 40 sounds, set a sleep timer that fades out, sit timed meditations with bells, follow a breathing guide and wake gently.

Nine illustrated scenes, each with its own lettering, shapes and way of keeping time (among them a Himalayan monastery whose butter lamps go out one by one, a monsoon balcony where the city goes to sleep, and a Kerala houseboat that drifts home), and fourteen colour palettes plus your own.

It can also wind you down with one tap, read guided pieces in English and Hindi, play nights that change until morning, time study sessions, share a mix as a link and keep a small sleep diary.

The sounds are generated in the browser. The guided voices are recordings made with Kokoro, an open text-to-speech model; the words and timings are in `src/voice/`. There is no server, no account and no tracking: mixes, notes, ratings and audio files stay on the device.

- `public/` is the finished app. It installs from the browser and works offline.
- `src/` is what it is made from. To rebuild: `cd src && python3 build.py`

Fonts are under the SIL Open Font License 1.1.
