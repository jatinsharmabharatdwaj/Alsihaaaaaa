# A Sky Full of Love ❤️

An HTML Canvas fireworks show with a personalized finale. The midnight skyline,
lit bridge, river reflections, and fireworks are drawn procedurally. A large
firework explodes into colored dots that reconstruct the supplied photograph,
followed by "I love you Alisha" and a sparkling heart.

**Live show:** <https://inspiring-starlight-2b4fc1.netlify.app/>

## Run locally

Open `index.html` in a browser, or serve the files using:

```bash
python3 -m http.server 8000
```

In the local project checkout, the deployable files are under `dist/`, so
serve that directory instead:

```bash
python3 -m http.server 8000 --directory dist
```

No backend, dependencies, API keys, or external asset requests are required.
Tap the sky to launch additional fireworks; press Replay to restart. Reduced
motion preferences are respected.

## Files

- `index.html`: main page and interactive controls.
- `style.css`: full-screen responsive layout.
- `fireworks.js`: procedural scene, firework physics and particle portrait.
- `portrait-data.js`: encoded user-provided photo for Canvas color sampling.
