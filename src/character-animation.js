const CLIP_ALIASES = {
  idle: ["idle", "stand", "standing", "breathing"],
  walk: ["walk", "walking", "locomotion"],
  run: ["run", "running", "sprint"],
  jump: ["jump", "jumping"],
  fall: ["fall", "falling", "drop"],
  getup: ["get up", "getup", "stand up", "standing up"],
  enterVehicle: ["enter vehicle", "enter car", "get in", "enter"],
  drive: ["drive", "driving", "sitting", "sit"],
  exitVehicle: ["exit vehicle", "exit car", "get out", "exit"]
};

const TRANSITIONS = {
  idle: 0.22, walk: 0.18, run: 0.14, jump: 0.1,
  fall: 0.08, getup: 0.16, enterVehicle: 0.2,
  drive: 0.2, exitVehicle: 0.2
};

function normalize(value) {
  return String(value || "").toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}

function findClip(clips, state) {
  const aliases = CLIP_ALIASES[state] || [state];
  return clips.find(clip => {
    const name = normalize(clip.name);
    return aliases.some(alias => name === alias || name.includes(alias));
  }) || null;
}

/**
 * Animation state machine for a humanoid GLTF/GLB model.
 * It cross-fades between clips when the model actually contains them.
 * Physics-driven ragdoll is deliberately handled by a separate physics layer.
 */
export class CharacterAnimationController {
  constructor(THREE, model, clips = []) {
    this.THREE = THREE;
    this.model = model;
    this.clips = Array.isArray(clips) ? clips : [];
    this.mixer = new THREE.AnimationMixer(model);
    this.actions = new Map();
    this.currentState = null;
    this.currentAction = null;
    this.disposed = false;

    for (const state of Object.keys(CLIP_ALIASES)) {
      const clip = findClip(this.clips, state);
      if (clip) this.actions.set(state, this.mixer.clipAction(clip));
    }
  }

  has(state) {
    return this.actions.has(state);
  }

  availableStates() {
    return [...this.actions.keys()];
  }

  setState(state, options = {}) {
    if (this.disposed || !this.actions.has(state)) return false;
    if (this.currentState === state && !options.restart) return true;

    const next = this.actions.get(state);
    const previous = this.currentAction;
    const duration = options.fade ?? TRANSITIONS[state] ?? 0.18;

    next.reset();
    next.enabled = true;
    next.setEffectiveTimeScale(options.timeScale ?? 1);
    next.setEffectiveWeight(1);
    next.play();

    if (previous && previous !== next) {
      previous.crossFadeTo(next, duration, true);
    } else {
      next.fadeIn(duration);
    }

    this.currentAction = next;
    this.currentState = state;
    return true;
  }

  stop(fade = 0.12) {
    if (this.disposed) return;
    if (this.currentAction) this.currentAction.fadeOut(fade);
    this.currentAction = null;
    this.currentState = null;
  }

  update(deltaSeconds) {
    if (!this.disposed) this.mixer.update(Math.min(Math.max(deltaSeconds, 0), 0.05));
  }

  dispose() {
    if (this.disposed) return;
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.model);
    this.actions.clear();
    this.currentAction = null;
    this.currentState = null;
    this.disposed = true;
  }
}
