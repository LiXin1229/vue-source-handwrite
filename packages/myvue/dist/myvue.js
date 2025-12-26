// packages/myvue/shared/src/general.ts
var isObject = (val) => val !== null && typeof val === "object";

// packages/myvue/reactivity/src/effect.ts
var activeEffect;
var ReactiveEffect = class {
  // 当前 deps 数组的有效长度
  constructor(fn) {
    this.fn = fn;
    this.active = true;
    // 表示该 effect 是否处于激活状态
    this.deps = [];
    // 当前 effect 所依赖的所有 Dep
    this._trackId = 0;
    // 每次 track 阶段递增，确保 dep 只被收集一次: 用于配合 trackOpBit 优化（位运算标记），避免重复收集同一个 dep
    this._depsLength = 0;
  }
  run() {
    let lastEffect = activeEffect;
    try {
      activeEffect = this;
      return this.fn();
    } finally {
      activeEffect = lastEffect;
    }
  }
};
function effect(fn) {
  const effectFn = new ReactiveEffect(fn);
  return effectFn.run();
}

// packages/myvue/reactivity/src/dep.ts
var targetMap = /* @__PURE__ */ new WeakMap();
var createDep = (cleanup, depName) => {
  const dep = /* @__PURE__ */ new Map();
  dep.cleanup = cleanup;
  dep.depName = depName;
  return dep;
};
function track(target, key) {
  let depsMap = targetMap.get(target);
  if (!depsMap) {
    targetMap.set(target, depsMap = /* @__PURE__ */ new Map());
  }
  let dep = depsMap.get(key);
  if (!dep) {
    depsMap.set(key, dep = createDep(() => {
    }, key));
  }
  trackEffect(activeEffect, dep);
}
function trackEffect(effect3, dep) {
  dep.set(effect3, effect3._trackId);
  effect3.deps[effect3._depsLength++] = dep;
}
function trigger(target, key, newVal, oldVal) {
  const depsMap = targetMap.get(target);
  if (depsMap) {
    const dep = depsMap.get(key);
    if (dep) {
      triggerEffects(dep, newVal);
    }
  }
}
function triggerEffects(dep, value) {
  for (const effect3 of dep.keys()) {
    console.log(
      `triggerEffects: \u6240\u5C5E\u4F9D\u8D56[${dep.depName.toString()}] effect\u540D\u79F0[${effect3.fn.name || "\u7BAD\u5934\u51FD\u6570"}]`
    );
    effect3.fn(value);
  }
}

// packages/myvue/reactivity/src/baseHandlers.ts
var BaseReactiveHandler = class {
  get(target, key, receiver) {
    if (key === "__v_isReactive" /* IS_REACTIVE */) {
      return true;
    }
    const res = Reflect.get(target, key, receiver);
    console.log(`[reactive] get(${key.toString()}) => ${res}`);
    if (activeEffect) {
      track(target, key);
    }
    return res;
  }
};
var MutableReactiveHandler = class extends BaseReactiveHandler {
  set(target, key, value, receiver) {
    const oldVal = target[key];
    const res = Reflect.set(target, key, value, receiver);
    if (value !== oldVal) {
      trigger(target, key, value, target[key]);
    }
    return res;
  }
};
var mutableHandlers = new MutableReactiveHandler();

// packages/myvue/reactivity/src/reactive.ts
var reactiveMap = /* @__PURE__ */ new WeakMap();
var reactive = (target) => {
  return createReactiveObject(target, mutableHandlers);
};
function createReactiveObject(target, baseHandler) {
  if (!isObject(target)) {
    console.log("reactive \u4F20\u5165\u7684\u4E0D\u662F object");
  }
  if (target["__v_isReactive" /* IS_REACTIVE */]) return target;
  const existingProxy = reactiveMap.get(target);
  if (existingProxy) return existingProxy;
  const proxy = new Proxy(target, baseHandler);
  reactiveMap.set(target, proxy);
  return proxy;
}
export {
  ReactiveEffect,
  activeEffect,
  createDep,
  effect,
  isObject,
  reactive,
  reactiveMap,
  targetMap,
  track,
  trackEffect,
  trigger,
  triggerEffects
};
//# sourceMappingURL=myvue.js.map
