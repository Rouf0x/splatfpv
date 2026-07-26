<p align="center">
  <img src="assets/SplatFPVLoadLight.svg" alt="SplatFPV" width="320">
</p>

**Live demo: [roufox.dev/splatfpv](https://roufox.dev/splatfpv)**

Browser-based FPV drone simulator for flying through 3D Gaussian Splat scenes.
[<img src="https://img.youtube.com/vi/uOlS5iUERrI/hqdefault.jpg" width="600" height="300"
/>](https://www.youtube.com/embed/uOlS5iUERrI)

## Quick start

Serve the project over HTTP (required for ES modules):

```bash
cd splatfpv
python3 -m http.server 8080
```

Open [http://localhost:8080/](http://localhost:8080/)

Load a splat via drag-and-drop, URL, or the demo button. Orbit the scene in preview mode, then press **SPACE** to launch.

## Controls

Input | Action
W/S | Throttle up/down
A/D | Yaw
Arrow keys | Pitch / roll
SPACE | Arm/disarm/launch from preview
R | Reset drone
C | Toggle FPV / chase camera
ESC | Return to preview orbit

Gamepad: configurable axis mapping in Settings → Gamepad. Supports Mode 1/2/3 presets and stick center calibration.

## VR

On a WebXR-capable browser (e.g. the Meta Quest Browser) served over HTTPS or `localhost`, a VR icon appears in the top-left corner cluster while flying in FPV view. It hands the real 3D scene to the headset in proper stereo — each eye gets its own offset view of the splat scene with real depth, and turning your head looks around freely from the cockpit. Flight is still gamepad/keyboard only; there's no VR controller input. Click the icon again, or remove the headset, to exit.

Note that `navigator.xr` only exists in a secure context — `https://` or `http://localhost` specifically. A plain `http://` address on a LAN IP (e.g. `http://192.168.1.x:8080`) won't expose WebXR at all, even to a headset on the same network.

## Settings

Open via the **Settings** tile on the main menu, or the gear icon (top-left, next to the mute button) once a scene is loaded:

- **General**: export/import settings as JSON, reset to defaults
- **Flight**: rates, expo, TWR, drag, hover assist
- **Camera**: FPV tilt, FOV, fisheye lens effect, chase cam
- **Controls**: keyboard inversions and sensitivity
- **Gamepad**: enable/disable, sensitivity, deadzone, inversions; controller calibration wizard is on the main menu

**World** settings (sky color, ground collision, splat scale/position/rotation, LOD, experimental voxel colliders) live on the scene-setup screen instead, with a live preview behind the sidebar as you adjust them.

Every change saves to `localStorage` immediately — there's no separate "apply" step, and nothing is lost if you close the panel.

## Supported formats

`.ply`, `.compressed.ply`, `.sog`, `.meta.json`, `.lod-meta.json`

## URL parameter

```
?content=https://example.com/scene.sog
```

## Project structure

```
index.html          Entry point
css/                Stylesheets
src/
  main.js           App bootstrap
  config/           Defaults
  core/             PlayCanvas scene, cameras, drone model, post effects, splat loading
  audio/            Procedural motor/wind audio engine
  physics/          Quadcopter physics
  input/            Keyboard, gamepad, touch
  flight/           Flight mode / arm state
  ui/               HUD, settings, load screen
  storage/          Settings persistence
```

## License

MIT — see [LICENSE](LICENSE).
