// ../myvue/shared/src/general.ts
var isObject = (val) => val !== null && typeof val === "object";

// src/reactivity-demo-ii/src/effect.ts
var ReactiveEffect = class {
  // 记录 effect 当前嵌套执行的层数（用于检测递归）
  constructor(fn, scheduler) {
    this.deps = [];
    // 当前 effect 所依赖的所有 Dep
    this._trackId = 0;
    // 每次 track 阶段递增，确保 dep 只被收集一次: 用于配合 trackOpBit 优化（位运算标记），避免重复收集同一个 dep
    this._depsLength = 0;
    // 当前 deps 数组的有效长度
    this._runnings = 0;
    this.fn = fn;
    this.scheduler = scheduler ?? (() => this.run());
  }
  run() {
    const lastEffect = activeEffect;
    try {
      activeEffect = this;
      preCleanEffect(activeEffect);
      activeEffect._runnings++;
      return this.fn();
    } finally {
      postCleanEffect(activeEffect);
      activeEffect._runnings--;
      activeEffect = lastEffect;
    }
  }
};
var activeEffect;
function effect(fn) {
  const _effect = new ReactiveEffect(fn);
  _effect.run();
  const runner = _effect.run.bind(_effect);
  runner.effect = _effect;
  return runner;
}
var preCleanEffect = (effect2) => {
  effect2._depsLength = 0;
  effect2._trackId++;
};
function postCleanEffect(effect2) {
  if (effect2._depsLength < effect2.deps.length) {
    for (let i = effect2._depsLength; i < effect2.deps.length; i++) {
      cleanupDepEffect(effect2.deps[i], effect2);
    }
    effect2.deps.length = effect2._depsLength;
  }
}

// src/reactivity-demo-ii/src/dep.ts
var createDep = (depName, cleanup) => {
  const dep = /* @__PURE__ */ new Map();
  dep.depName = depName;
  dep.cleanup = cleanup;
  return dep;
};
var targetMap = /* @__PURE__ */ new WeakMap();
var track = (target, key) => {
  let depsMap = targetMap.get(target);
  if (!depsMap) {
    targetMap.set(target, depsMap = /* @__PURE__ */ new Map());
  }
  let dep = depsMap.get(key);
  if (!dep) {
    depsMap.set(key, dep = createDep(`dep[${key.toString()}]`, () => depsMap.delete(key)));
  }
  trackEffect(dep, activeEffect);
};
var trackEffect = (dep, effect2) => {
  if (dep.get(effect2) === effect2._trackId) return;
  const oldDep = effect2.deps[effect2._depsLength];
  if (oldDep !== dep) {
    if (oldDep) cleanupDepEffect(oldDep, effect2);
    effect2.deps[effect2._depsLength++] = dep;
  } else {
    effect2._depsLength++;
  }
  dep.set(effect2, effect2._trackId);
};
var trigger = (target, key) => {
  const depsMap = targetMap.get(target);
  if (depsMap) {
    const deps = depsMap.get(key);
    if (deps) triggerEffects(deps);
  }
};
var triggerEffects = (deps) => {
  for (const effect2 of deps.keys()) {
    if (effect2._runnings !== 0) return;
    effect2.scheduler();
  }
};
var cleanupDepEffect = (dep, effect2) => {
  const trackId = effect2._trackId;
  if (trackId === dep.get(effect2)) return;
  dep.delete(effect2);
  if (dep.size <= 0) dep.cleanup();
};

// src/reactivity-demo-ii/src/baseHandlers.ts
var BaseHandler = class {
  get(target, key, receiver) {
    if (key === "__v_isReactive") return true;
    const result = Reflect.get(target, key, receiver);
    track(target, key);
    if (isObject(result)) {
      return reactive(result);
    }
    return result;
  }
  set(target, key, newValue, receiver) {
    const oldValue = target[key];
    const result = Reflect.set(target, key, newValue, receiver);
    if (newValue !== oldValue) {
      trigger(target, key);
    }
    return result;
  }
};
var baseHandler = new BaseHandler();

// src/reactivity-demo-ii/src/reactive.ts
var proxyMap = /* @__PURE__ */ new WeakMap();
function reactive(target) {
  return createReactive(target);
}
var createReactive = (target) => {
  if (!isObject(target)) {
    console.log("[createReactive] \u4E0D\u662F object");
    return target;
  }
  if (target["__v_isReactive"]) {
    return target;
  }
  const existingProxy = proxyMap.get(target);
  if (existingProxy) {
    return existingProxy;
  }
  const proxy = new Proxy(target, baseHandler);
  proxyMap.set(target, proxy);
  return proxy;
};
var toReactive = (value) => {
  return isObject(value) ? reactive(value) : value;
};

// src/reactivity-demo-ii/src/ref.ts
function ref(value) {
  return createRef(value);
}
var createRef = (value) => {
  return new RefImpl(value);
};
var RefImpl = class {
  // 存储该 ref 的依赖集合（Dep）
  constructor(value) {
    this.__v_isRef = true;
    //  ref 的原始值
    this.dep = void 0;
    this._rawValue = value;
    this._value = toReactive(value);
  }
  get value() {
    trackRefValue(this);
    return this._value;
  }
  set value(newVal) {
    if (newVal !== this._rawValue) {
      this._rawValue = newVal;
      this._value = newVal;
      triggerRefValue(this);
    }
  }
};
var trackRefValue = (ref2) => {
  if (activeEffect !== void 0) {
    trackEffect(ref2.dep ??= createDep("dep[ref]", () => ref2.dep = void 0), activeEffect);
  }
};
var triggerRefValue = (ref2) => {
  const dep = ref2.dep;
  if (dep) {
    triggerEffects(dep);
  }
};
export {
  ReactiveEffect,
  RefImpl,
  activeEffect,
  cleanupDepEffect,
  createDep,
  effect,
  postCleanEffect,
  preCleanEffect,
  reactive,
  ref,
  targetMap,
  toReactive,
  track,
  trackEffect,
  trigger,
  triggerEffects
};
//# sourceMappingURL=reactivity-demo-ii.js.map
