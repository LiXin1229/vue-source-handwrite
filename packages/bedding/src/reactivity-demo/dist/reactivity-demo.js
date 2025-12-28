// ../myvue/shared/src/general.ts
var isObject = (val) => val !== null && typeof val === "object";

// src/reactivity-demo/src/effect.ts
function effect(fn, options) {
  const _effect = new ReactiveEffect(fn, () => {
    _effect.run();
  });
  if (options) {
    Object.assign(_effect, options);
  }
  _effect.run();
  const runner = _effect.run.bind(_effect);
  runner.effect = _effect;
  return runner;
}
var activeEffect;
var ReactiveEffect = class {
  constructor(fn, scheduler) {
    this.fn = fn;
    this.scheduler = scheduler;
    this._trackId = 0;
    // 执行计数器 (每次 run 都自增)
    this._depsLength = 0;
    // 关联的 deps 数组长度
    this._runnings = 0;
    // effect 嵌套执行层数
    this.deps = [];
  }
  run() {
    let lastEffect = activeEffect;
    try {
      activeEffect = this;
      preCleanEffect(this);
      this._runnings++;
      console.log("[ReactiveEffect] \u5F00\u59CB\u6267\u884C fn", activeEffect.fn.name);
      return this.fn();
    } finally {
      console.log("[ReactiveEffect] \u7ED3\u675F\u6267\u884C fn", activeEffect.fn.name);
      postCleanEffect(this);
      this._runnings--;
      activeEffect = lastEffect;
    }
  }
};
var preCleanEffect = (effect2) => {
  effect2._trackId++;
  effect2._depsLength = 0;
};
var postCleanEffect = (effect2) => {
  if (effect2._depsLength < effect2.deps.length) {
    for (let i = effect2._depsLength; i < effect2.deps.length; i++) {
      cleanupDepEffect(effect2.deps[i], effect2);
    }
    effect2.deps.length = effect2._depsLength;
  }
};

// src/reactivity-demo/src/dep.ts
var targetMap = /* @__PURE__ */ new WeakMap();
var createDep = (cleanup, depName) => {
  const dep = /* @__PURE__ */ new Map();
  dep.cleanup = cleanup;
  dep.depName = depName;
  return dep;
};
var track = (target, key) => {
  let depsMap = targetMap.get(target);
  if (!depsMap) {
    targetMap.set(target, depsMap = /* @__PURE__ */ new Map());
  }
  let dep = depsMap.get(key);
  if (!dep) {
    depsMap.set(key, dep = createDep(() => depsMap.delete(key), key));
  }
  trackEffect(activeEffect, dep);
};
var trackEffect = (effect2, dep) => {
  if (dep.get(effect2) === effect2._trackId) return;
  const oldDep = effect2.deps[effect2._depsLength];
  if (oldDep !== dep) {
    if (oldDep) {
      cleanupDepEffect(oldDep, effect2);
    }
    effect2.deps[effect2._depsLength++] = dep;
  } else {
    effect2._depsLength++;
  }
  dep.set(effect2, effect2._trackId);
};
var trigger = (target, key) => {
  const depsMap = targetMap.get(target);
  if (depsMap) {
    const dep = depsMap.get(key);
    if (dep) {
      triggerEffects(dep);
    }
  }
};
var triggerEffects = (dep) => {
  for (const effect2 of dep.keys()) {
    if (effect2._runnings === 0) {
      effect2.scheduler();
    }
  }
};
var cleanupDepEffect = (dep, effect2) => {
  const trackId = dep.get(effect2);
  if (trackId === void 0 || trackId === effect2._trackId) return;
  dep.delete(effect2);
  if (dep.size === 0) {
    dep.cleanup();
  }
};

// src/reactivity-demo/src/baseHandler.ts
var BaseHandler = class {
  get(target, key, receiver) {
    if (key === "__v_isReactive") return true;
    const res = Reflect.get(target, key, receiver);
    console.log(`[BaseHandler] get(${key.toString()}) => ${res}`);
    track(target, key);
    return res;
  }
  set(target, key, newVal, receiver) {
    const oldVal = target[key];
    const res = Reflect.set(target, key, newVal, receiver);
    if (newVal !== oldVal) {
      console.log(`[BaseHandler] set: ${key.toString()} -> ${newVal}`);
      trigger(target, key);
    }
    return res;
  }
};
var baseHandler = new BaseHandler();

// src/reactivity-demo/src/reactive.ts
function reactive(target) {
  if (!isObject(target)) {
    console.log("target \u4E0D\u662F object");
    return target;
  }
  return createReactive(target, baseHandler);
}
var reactiveMap = /* @__PURE__ */ new WeakMap();
var createReactive = (target, baseHandler2) => {
  if (target["__v_isReactive"]) return target;
  const existingProxy = reactiveMap.get(target);
  if (existingProxy) {
    return existingProxy;
  }
  const proxy = new Proxy(target, baseHandler2);
  reactiveMap.set(target, proxy);
  return proxy;
};
var toReactive = (value) => {
  return isObject(value) ? reactive(value) : value;
};

// src/reactivity-demo/src/ref.ts
function ref(value) {
  return creatRef(value);
}
var creatRef = (value) => {
  return new RefImpl(value);
};
var RefImpl = class {
  // 标记这是一个 ref 对象
  constructor(value) {
    // 响应式的原始值
    this.dep = void 0;
    this.__v_isRef = true;
    this._rawVal = value;
    this._value = toReactive(value);
  }
  get value() {
    trackRefValue(this);
    return this._value;
  }
  set value(newVal) {
    if (newVal !== this._rawVal) {
      triggerRefValue(this);
      this._rawVal = newVal;
      this._value = newVal;
    }
  }
};
var trackRefValue = (ref2) => {
  console.log("[trackRefValue]: ", ref2.dep);
  if (activeEffect) {
    trackEffect(activeEffect, ref2.dep ??= createDep(() => ref2.dep = void 0, "refDep"));
    ref2.dep.depName = "refDep-size-" + ref2.dep.size;
  }
};
var triggerRefValue = (ref2) => {
  const dep = ref2.dep;
  if (dep) {
    triggerEffects(dep);
  }
};

// src/reactivity-demo/index.ts
var main = () => {
  testRef();
};
var testRef = () => {
  const showDialog = ref(false);
  effect(() => {
    console.log(showDialog.value);
  });
  effect(() => {
    console.log(showDialog.value);
  });
};
export {
  ReactiveEffect,
  RefImpl,
  activeEffect,
  cleanupDepEffect,
  createDep,
  effect,
  main,
  postCleanEffect,
  preCleanEffect,
  reactive,
  reactiveMap,
  ref,
  targetMap,
  toReactive,
  track,
  trackEffect,
  trackRefValue,
  trigger,
  triggerEffects,
  triggerRefValue
};
//# sourceMappingURL=reactivity-demo.js.map
