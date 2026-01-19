// packages/myvue/shared/src/general.ts
var isObject = (val) => val !== null && typeof val === "object";
var isSymbol = (val) => typeof val === "symbol";
var hasOwn = (val, key) => Object.prototype.hasOwnProperty.call(val, key);

// packages/myvue/reactivity/src/effect.ts
var activeEffect;
var ReactiveEffect = class {
  // 记录 effect 当前嵌套执行的层数（用于检测递归）
  constructor(fn, scheduler) {
    this.fn = fn;
    this.scheduler = scheduler;
    this.active = true;
    // 表示该 effect 是否处于激活状态
    this.deps = [];
    // 当前 effect 所依赖的所有 Dep
    this._trackId = 0;
    // 每次 track 阶段递增，确保 dep 只被收集一次: 用于配合 trackOpBit 优化（位运算标记），避免重复收集同一个 dep
    this._depsLength = 0;
    // 当前 deps 数组的有效长度
    this._runnings = 0;
  }
  run() {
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
function preCleanEffect(effect2) {
  effect2._depsLength = 0;
  effect2._trackId++;
}
function postCleanEffect(effect2) {
  if (effect2._depsLength < effect2.deps.length) {
    for (let i = effect2._depsLength; i < effect2.deps.length; i++) {
      cleanupDepEffect(effect2.deps[i], effect2);
    }
    effect2.deps.length = effect2._depsLength;
  }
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
function trackEffect(effect2, dep) {
  const currTrackId = effect2._trackId;
  if (currTrackId !== dep.get(effect2)) {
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
  }
}
function trigger(target, key, newVal, oldVal) {
  const depsMap = targetMap.get(target);
  if (depsMap) {
    const dep = depsMap.get(key);
    if (dep) {
      triggerEffects(dep);
    }
  }
}
function triggerEffects(dep) {
  for (const effect2 of dep.keys()) {
    if (effect2._runnings !== 0) return;
    console.log(
      `triggerEffects: \u6240\u5C5E\u4F9D\u8D56[${dep.depName.toString()}] effect\u540D\u79F0[${effect2.fn.name || "\u7BAD\u5934\u51FD\u6570"}]`
    );
    if (effect2.scheduler) effect2.scheduler();
  }
}
function cleanupDepEffect(dep, effect2) {
  const currTrackId = effect2._trackId;
  if (dep.get(effect2) !== void 0 && dep.get(effect2) !== currTrackId) {
    dep.delete(effect2);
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
    console.log(`[reactive] get(${key.toString()}) => ${res}`);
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
    trackEffect(activeEffect, ref2.dep ??= createDep(() => ref2.dep = void 0, "refDep"));
  }
}
function triggerRefValue(ref2) {
  const dep = ref2.dep;
  if (dep) {
    triggerEffects(dep);
  }
}
export {
  ReactiveEffect,
  activeEffect,
  cleanupDepEffect,
  createDep,
  effect,
  hasOwn,
  isObject,
  isReactive,
  isSymbol,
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
//# sourceMappingURL=myvue.js.map
