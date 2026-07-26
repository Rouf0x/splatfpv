import { Entity, StandardMaterial, Color, Layer } from './app.js';
import {
  Texture, RenderTarget,
  PIXELFORMAT_RGBA8, FILTER_LINEAR, ADDRESS_CLAMP_TO_EDGE, CULLFACE_NONE,
  XRTYPE_VR, XRSPACE_LOCAL,
} from 'playcanvas';

// Two VR modes, chosen via settingsStore.camera.vrMode:
//
// '3d' (default) — the FPV camera itself becomes the WebXR camera, so each
// eye renders the actual 3D splat scene from a slightly offset viewpoint —
// genuine stereo depth. It stays parented to the drone, so head rotation
// looks around freely on top of whatever the drone itself is doing.
//
// 'static' — the existing flat mono FPV feed (same fisheye/fov/tilt
// pipeline as the non-VR view) is projected onto a screen that's a *child*
// of the WebXR camera rather than positioned in world space — so it's
// glued to the center of your view with no stabilization of its own,
// exactly like a real pair of FPV goggles showing a fixed video feed
// regardless of how your head moves.
const SCREEN_LAYER_NAME = 'VrScreen';
const RT_WIDTH = 1600;
const RT_HEIGHT = 900;
const SCREEN_DISTANCE = 1.4;
const SCREEN_HFOV_DEG = 100;

export function createXrScreen(app, cameras, settingsStore) {
  let active = false;
  let pending = false;
  let staticBuilt = false;
  let staticCamera = null;
  let renderTarget = null;
  const changeListeners = [];

  function notifyChange() {
    changeListeners.forEach((cb) => cb(active));
  }

  function buildStatic() {
    if (staticBuilt) return;
    staticBuilt = true;

    const layer = new Layer({ name: SCREEN_LAYER_NAME });
    app.scene.layers.push(layer);

    const texture = new Texture(app.graphicsDevice, {
      name: 'VrScreenTexture',
      width: RT_WIDTH,
      height: RT_HEIGHT,
      format: PIXELFORMAT_RGBA8,
      mipmaps: false,
      minFilter: FILTER_LINEAR,
      magFilter: FILTER_LINEAR,
      addressU: ADDRESS_CLAMP_TO_EDGE,
      addressV: ADDRESS_CLAMP_TO_EDGE,
    });
    renderTarget = new RenderTarget({ name: 'VrScreenTarget', colorBuffer: texture, depth: true });

    const mat = new StandardMaterial();
    mat.useLighting = false;
    mat.emissive = new Color(1, 1, 1);
    mat.emissiveMap = texture;
    mat.diffuse = new Color(0, 0, 0);
    mat.cull = CULLFACE_NONE;
    mat.update();

    const width = 2 * SCREEN_DISTANCE * Math.tan((SCREEN_HFOV_DEG * Math.PI) / 360);
    const height = width * (RT_HEIGHT / RT_WIDTH);

    staticCamera = new Entity('XrStaticCamera');
    staticCamera.addComponent('camera', {
      clearColor: new Color(0.02, 0.02, 0.03),
      layers: [layer.id],
    });
    app.root.addChild(staticCamera);

    const screenQuad = new Entity('VrScreen');
    screenQuad.addComponent('render', { type: 'plane', material: mat });
    // The plane primitive lies flat (normal +Y) by default — tip it up to
    // face forward, then park it as a *child* of the camera so it inherits
    // headset tracking instead of countering it: this is what makes it read
    // as glued in place rather than a window into the room.
    screenQuad.setLocalEulerAngles(90, 0, 0);
    screenQuad.setLocalScale(width, 1, height);
    screenQuad.setLocalPosition(0, 0, -SCREEN_DISTANCE);
    screenQuad.render.layers = [layer.id];
    staticCamera.addChild(screenQuad);
  }

  function exit() {
    if (!active) return;
    active = false;
    cameras.setVrActive(false);
    cameras.fpvCamera.camera.renderTarget = null;
    if (app.xr.active) app.xr.end();
    notifyChange();
  }

  function enter() {
    if (active || pending) return;
    pending = true;

    if (settingsStore.camera.vrMode === 'static') {
      buildStatic();
      cameras.fpvCamera.camera.renderTarget = renderTarget;
      staticCamera.camera.startXr(XRTYPE_VR, XRSPACE_LOCAL, {
        callback: (err) => {
          pending = false;
          if (err) {
            cameras.fpvCamera.camera.renderTarget = null;
            return;
          }
          active = true;
          notifyChange();
        },
      });
    } else {
      cameras.setVrActive(true);
      cameras.fpvCamera.camera.startXr(XRTYPE_VR, XRSPACE_LOCAL, {
        callback: (err) => {
          pending = false;
          if (err) {
            cameras.setVrActive(false);
            return;
          }
          active = true;
          notifyChange();
        },
      });
    }
  }

  // Covers every way a session can end that isn't our own exit() call —
  // headset removed, OS/browser VR-exit gesture, etc.
  app.xr.on('end', () => { if (active) exit(); });

  return {
    get isSupported() { return !!(app.xr && app.xr.isAvailable(XRTYPE_VR)); },
    get active() { return active; },
    enter,
    exit,
    onChange(cb) { changeListeners.push(cb); },
  };
}
