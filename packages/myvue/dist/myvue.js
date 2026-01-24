// packages/myvue/shared/src/general.ts
var isObject = (val) => val !== null && typeof val === "object";
var isArray = Array.isArray;
var isSymbol = (val) => typeof val === "symbol";
var isFunction = (val) => typeof val === "function";
var isPlainObject = (val) => Object.prototype.toString.call(val) === "[object Object]";
var hasOwn = (val, key) => Object.prototype.hasOwnProperty.call(val, key);

// packages/myvue/reactivity/src/effect.ts
var activeEffect;
var ReactiveEffect = class {
  constructor(fn, scheduler) {
    this.fn = fn;
    this.scheduler = scheduler;
    this.active = true;
    // 表示该 effect 是否处于激活状态
    this.deps = [];
    // 当前 effect 所依赖的所有 Dep（每次 run 都会更新为激活分支的 Dep）
    this._trackId = 0;
    // 每次 track 阶段递增，确保 dep 只被收集一次: 用于配合 trackOpBit 优化（位运算标记），避免重复收集同一个 dep
    this._depsLength = 0;
    // 当前 deps 数组的有效长度
    this._runnings = 0;
    // 记录 effect 当前嵌套执行的层数（用于检测递归）
    this._dirtyLevel = 4 /* Dirty */;
  }
  run() {
    if (!this.active) {
      return this.fn();
    }
    this._dirtyLevel = 0 /* NotDirty */;
    let lastEffect = activeEffect;
    try {
      activeEffect = this;
      preCleanEffect(this);
      this._runnings++;
      return this.fn();
    } finally {
      postCleanEffect(this);
      activeEffect = lastEffect;
      this._runnings--;
    }
  }
  stop() {
    if (this.active) {
      this.active = false;
      preCleanEffect(this);
      postCleanEffect(this);
    }
  }
  get dirty() {
    return this._dirtyLevel === 4 /* Dirty */;
  }
  set dirty(d) {
    this._dirtyLevel = d ? 4 /* Dirty */ : 0 /* NotDirty */;
  }
};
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
function preCleanEffect(effect3) {
  effect3._depsLength = 0;
  effect3._trackId++;
}
function postCleanEffect(effect3) {
  if (effect3._depsLength < effect3.deps.length) {
    for (let i = effect3._depsLength; i < effect3.deps.length; i++) {
      cleanupDepEffect(effect3.deps[i], effect3);
    }
    effect3.deps.length = effect3._depsLength;
  }
}

// packages/myvue/reactivity/src/dep.ts
var targetMap = /* @__PURE__ */ new WeakMap();
var createDep = (cleanup, depName) => {
  const dep = /* @__PURE__ */ new Map();
  dep.cleanup = cleanup;
  dep.depName = `dep[${depName.toString()}]`;
  return dep;
};
function track(target, key) {
  if (activeEffect !== void 0) {
    let depsMap = targetMap.get(target);
    if (!depsMap) {
      targetMap.set(target, depsMap = /* @__PURE__ */ new Map());
    }
    let dep = depsMap.get(key);
    if (!dep) {
      depsMap.set(
        key,
        dep = createDep(() => {
          depsMap.delete(key);
        }, key)
      );
    }
    trackEffect(activeEffect, dep);
  }
}
function trackEffect(effect3, dep) {
  const currTrackId = effect3._trackId;
  if (currTrackId !== dep.get(effect3)) {
    const oldDep = effect3.deps[effect3._depsLength];
    if (oldDep !== dep) {
      if (oldDep) {
        cleanupDepEffect(oldDep, effect3);
      }
      effect3.deps[effect3._depsLength++] = dep;
    } else {
      effect3._depsLength++;
    }
    dep.set(effect3, effect3._trackId);
  }
}
function trigger(target, key, newVal, oldVal) {
  const depsMap = targetMap.get(target);
  if (depsMap) {
    const dep = depsMap.get(key);
    if (dep) {
      triggerEffects(dep, 4 /* Dirty */);
    }
  }
}
function triggerEffects(dep, dirtyLevel) {
  for (const effect3 of dep.keys()) {
    if (effect3._dirtyLevel < dirtyLevel) {
      effect3._dirtyLevel = dirtyLevel;
    }
    if (effect3._runnings === 0) {
      if (effect3.scheduler) effect3.scheduler();
    }
  }
}
function cleanupDepEffect(dep, effect3) {
  const currTrackId = effect3._trackId;
  if (dep.get(effect3) !== void 0 && dep.get(effect3) !== currTrackId) {
    dep.delete(effect3);
    if (dep.size === 0) {
      dep.cleanup();
    }
  }
}

// packages/myvue/reactivity/src/baseHandlers.ts
var BaseReactiveHandler = class {
  get(target, key, receiver) {
    if (key === "__v_isReactive" /* IS_REACTIVE */) {
      return true;
    }
    const res = Reflect.get(target, key, receiver);
    track(target, key);
    if (isObject(res)) {
      return reactive(res);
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
  // 对响应式对象的属性使用 delete 会触发依赖
  deleteProperty(target, key) {
    const hadKey = hasOwn(target, key);
    const result = Reflect.deleteProperty(target, key);
    if (result && hadKey) trigger(target, key, void 0, target[key]);
    return result;
  }
  // 对响应式对象使用 in 会收集依赖
  has(target, key) {
    const result = Reflect.has(target, key);
    if (!isSymbol(key)) track(target, key);
    return result;
  }
};
var mutableHandlers = new MutableReactiveHandler();

// packages/myvue/reactivity/src/reactive.ts
var reactiveMap = /* @__PURE__ */ new WeakMap();
function reactive(target) {
  return createReactiveObject(target, mutableHandlers);
}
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
var toReactive = (value) => {
  return isObject(value) ? reactive(value) : value;
};
var isReactive = (value) => {
  return !!(value && value["__v_isReactive" /* IS_REACTIVE */]);
};

// packages/myvue/reactivity/src/ref.ts
function ref(value) {
  return createRef(value);
}
function createRef(rawValue) {
  return new RefImpl(rawValue);
}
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
function trackRefValue(ref2) {
  if (activeEffect) {
    trackEffect(
      activeEffect,
      ref2.dep ??= createDep(() => ref2.dep = void 0, ref2._rawValue ?? "undefined")
    );
  }
}
function triggerRefValue(ref2, dirtyLevel = 4 /* Dirty */) {
  const dep = ref2.dep;
  if (dep) {
    triggerEffects(dep, dirtyLevel);
  }
}
function isRef(r) {
  return !!(r && r.__v_isRef === true);
}
function toRef(reactiveObj, key) {
  if (isRef(reactiveObj[key])) {
    reactiveObj[key].value;
    return reactiveObj[key];
  } else {
    return new ObjectRefImpl(reactiveObj, key);
  }
}
var ObjectRefImpl = class {
  constructor(_reactiveObj, _key) {
    this._reactiveObj = _reactiveObj;
    this._key = _key;
    this.__v_isRef = true;
  }
  get value() {
    return this._reactiveObj[this._key];
  }
  set value(value) {
    this._reactiveObj[this._key] = value;
  }
};
function toRefs(reactiveObj) {
  const reft = {};
  for (const key in reactiveObj) {
    reft[key] = toRef(reactiveObj, key);
  }
  return reft;
}
function proxyRefs(target) {
  return new Proxy(target, shallowUnwrapHandlers);
}
var shallowUnwrapHandlers = {
  get: (target, key, receiver) => {
    const ref2 = Reflect.get(target, key, receiver);
    return isRef(ref2) ? ref2.value : ref2;
  },
  set(target, key, newValue, receiver) {
    const oldValue = target[key];
    if (isRef(oldValue)) {
      oldValue.value = newValue;
      return true;
    } else {
      return Reflect.set(target, key, newValue, receiver);
    }
  }
};

// packages/myvue/reactivity/src/computed.ts
var ComputedRefImpl = class {
  constructor(getter, setter) {
    this.getter = getter;
    this.setter = setter;
    this.__v_isRef = true;
    this.dep = void 0;
    this.effect = new ReactiveEffect(
      () => getter(),
      () => triggerRefValue(this)
      // 实现 effect 中使用 computed 的关键
    );
  }
  get value() {
    if (this.effect.dirty) {
      this._value = this.effect.run();
      trackRefValue(this);
    }
    return this._value;
  }
  set value(newValue) {
    this.setter(newValue);
  }
};
function computed(getterOrOptions) {
  let getter;
  let setter;
  if (isFunction(getterOrOptions)) {
    getter = getterOrOptions;
    setter = () => {
    };
  } else {
    getter = getterOrOptions.get;
    setter = getterOrOptions.set;
  }
  return new ComputedRefImpl(getter, setter);
}

// packages/myvue/reactivity/src/apiWatch.ts
function watch(source, callback, options) {
  return doWatch(source, callback, options);
}
function doWatch(source, callback, { deep, immediate } = {}) {
  let oldVal = void 0;
  let getter;
  let isMultiSource = false;
  if (isRef(source)) {
    getter = () => source.value;
  } else if (isReactive(source)) {
    getter = () => reactiveGetter(source, true);
  } else if (isArray(source)) {
    isMultiSource = true;
    const getters = source.map((s) => {
      if (isRef(s)) return () => s.value;
      else if (isReactive(s)) return () => reactiveGetter(s, true);
      else if (isFunction(s)) return s;
    });
    getter = () => getters.map((g) => g());
  } else if (isFunction(source)) {
    getter = source;
  }
  if (deep) {
    const baseGetter = getter;
    getter = () => traverse(baseGetter());
  }
  let cleanup;
  const onCleanup = (fn) => {
    cleanup = () => {
      fn();
      cleanup = void 0;
    };
  };
  const scheduler = () => {
    if (callback) {
      const newVal = effect3.run();
      if (cleanup) cleanup();
      callback(newVal, oldVal, onCleanup);
      oldVal = newVal;
    } else {
      effect3.run();
    }
  };
  const effect3 = new ReactiveEffect(() => getter(), scheduler);
  if (callback) {
    if (immediate) {
      const newVal = effect3.run();
      if (isMultiSource) {
        oldVal = new Array(newVal.length).fill(void 0);
      }
      callback(newVal, oldVal, onCleanup);
      oldVal = newVal;
    } else {
      oldVal = effect3.run();
    }
  } else {
    effect3.run();
  }
  const unwatch = () => {
    effect3.stop();
    if (cleanup) cleanup();
  };
  return unwatch;
}
function traverse(value, seen = /* @__PURE__ */ new Set()) {
  if (isObject(value) && !seen.has(value)) {
    seen.add(value);
    if (isPlainObject(value)) {
      for (const key in value) {
        traverse(value[key], seen);
      }
    }
  }
  return value;
}
function reactiveGetter(source, deep) {
  if (deep === void 0) return traverse(source);
  return deep ? traverse(source) : source;
}
function watchEffect(callback, options) {
  return doWatch(callback, null, options);
}
export {
  ReactiveEffect,
  activeEffect,
  cleanupDepEffect,
  computed,
  createDep,
  effect,
  hasOwn,
  isArray,
  isFunction,
  isObject,
  isPlainObject,
  isReactive,
  isRef,
  isSymbol,
  postCleanEffect,
  preCleanEffect,
  proxyRefs,
  reactive,
  reactiveMap,
  ref,
  targetMap,
  toReactive,
  toRef,
  toRefs,
  track,
  trackEffect,
  trackRefValue,
  trigger,
  triggerEffects,
  triggerRefValue,
  watch,
  watchEffect
};
//# sourceMappingURL=myvue.js.map
