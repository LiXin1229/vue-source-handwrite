// src/effect-diff/src/dep.ts
var targetMap = /* @__PURE__ */ new WeakMap();
var track = (target, key) => {
  let depsMap = targetMap.get(target);
  if (!depsMap) {
    targetMap.set(target, depsMap = /* @__PURE__ */ new Map());
  }
  let dep = depsMap.get(key);
  if (!dep) {
    depsMap.set(key, dep = createDep(() => depsMap.delete(key)));
  }
  trackEffect(dep, activeEffect);
};
var createDep = (cleanup) => {
  const dep = /* @__PURE__ */ new Map();
  dep.cleanup = cleanup;
  return dep;
};
var trackEffect = (dep, effect2) => {
  const oldDep = effect2.deps[effect2._depsLength];
  if (oldDep !== dep) {
    if (oldDep !== void 0) {
      cleanupDepEffect(oldDep, effect2);
    }
    effect2.deps[effect2._depsLength++] = dep;
  } else {
    effect2._depsLength++;
  }
  dep.set(effect2, effect2._trackId);
};
var cleanupDepEffect = (dep, effect2) => {
  const currTrackId = effect2._trackId;
  if (dep.get(effect2) !== void 0 && dep.get(effect2) !== currTrackId) {
    dep.delete(effect2);
    if (dep.size <= 0) dep.cleanup();
  }
};
var trigger = (target, key) => {
  const depsMap = targetMap.get(target);
  if (depsMap) {
    const dep = depsMap.get(key);
    if (dep) triggerEffects(dep);
  }
};
var triggerEffects = (dep) => {
  for (const effect2 of dep.keys()) {
    effect2.run();
  }
};

// src/effect-diff/src/effect.ts
var activeEffect;
var ReactiveEffect2 = class {
  constructor(fn) {
    this.deps = [];
    this._trackId = 0;
    this._depsLength = 0;
    this.fn = fn;
  }
  run() {
    const lastEffect = activeEffect;
    try {
      activeEffect = this;
      preCleanEffect(activeEffect);
      this.fn();
    } finally {
      postCleanEffect(activeEffect);
      activeEffect = lastEffect;
    }
  }
};
var preCleanEffect = (effect2) => {
  effect2._depsLength = 0;
  effect2._trackId++;
};
var postCleanEffect = (effect2) => {
  if (effect2._depsLength < effect2.deps.length) {
    for (let i = effect2._depsLength; i < effect2.deps.length; i++) {
      cleanupDepEffect(effect2.deps[i], effect2);
    }
    effect2.deps.length = effect2._depsLength;
  }
};
function effect(fn) {
  const _effect = new ReactiveEffect2(fn);
  _effect.run();
  return _effect;
}

// src/effect-diff/src/reactive.ts
function reactive(target) {
  return new Proxy(target, new Handler());
}
var Handler = class {
  get(target, key, receiver) {
    const res = Reflect.get(target, key, receiver);
    track(target, key);
    return res;
  }
  set(target, key, newValue, receiver) {
    const oldValue = target[key];
    const res = Reflect.set(target, key, newValue, receiver);
    if (newValue !== oldValue) {
      trigger(target, key);
    }
    return res;
  }
};
export {
  ReactiveEffect2 as ReactiveEffect,
  activeEffect,
  cleanupDepEffect,
  createDep,
  effect,
  reactive,
  targetMap,
  track,
  trackEffect,
  trigger,
  triggerEffects
};
//# sourceMappingURL=effect-diff.js.map
