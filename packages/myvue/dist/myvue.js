// packages/myvue/shared/src/general.ts
var EMPTY_OBJ = {};
var isObject = (val) => val !== null && typeof val === "object";
var isArray = Array.isArray;
var isSymbol = (val) => typeof val === "symbol";
var isFunction = (val) => typeof val === "function";
var isString = (val) => typeof val === "string";
var isPlainObject = (val) => Object.prototype.toString.call(val) === "[object Object]";
var hasOwn = (val, key) => Object.prototype.hasOwnProperty.call(val, key);
var isOn = (key) => key.charCodeAt(0) === 111 && key.charCodeAt(1) === 110 && // uppercase letter
(key.charCodeAt(2) > 122 || key.charCodeAt(2) < 97);
var invokeArrayFns = (fns) => {
  for (let i = 0; i < fns.length; i++) {
    fns[i]();
  }
};

// packages/myvue/shared/src/shapeFlags.ts
var ShapeFlags = /* @__PURE__ */ ((ShapeFlags2) => {
  ShapeFlags2[ShapeFlags2["ELEMENT"] = 1] = "ELEMENT";
  ShapeFlags2[ShapeFlags2["FUNCTIONAL_COMPONENT"] = 2] = "FUNCTIONAL_COMPONENT";
  ShapeFlags2[ShapeFlags2["STATEFUL_COMPONENT"] = 4] = "STATEFUL_COMPONENT";
  ShapeFlags2[ShapeFlags2["TEXT_CHILDREN"] = 8] = "TEXT_CHILDREN";
  ShapeFlags2[ShapeFlags2["ARRAY_CHILDREN"] = 16] = "ARRAY_CHILDREN";
  ShapeFlags2[ShapeFlags2["SLOTS_CHILDREN"] = 32] = "SLOTS_CHILDREN";
  ShapeFlags2[ShapeFlags2["TELEPORT"] = 64] = "TELEPORT";
  ShapeFlags2[ShapeFlags2["SUSPENSE"] = 128] = "SUSPENSE";
  ShapeFlags2[ShapeFlags2["COMPONENT_SHOULD_KEEP_ALIVE"] = 256] = "COMPONENT_SHOULD_KEEP_ALIVE";
  ShapeFlags2[ShapeFlags2["COMPONENT_KEPT_ALIVE"] = 512] = "COMPONENT_KEPT_ALIVE";
  ShapeFlags2[ShapeFlags2["COMPONENT"] = 6] = "COMPONENT";
  return ShapeFlags2;
})(ShapeFlags || {});

// packages/myvue/shared/src/runtime-test.ts
var TestNodeTypes = /* @__PURE__ */ ((TestNodeTypes2) => {
  TestNodeTypes2["TEXT"] = "text";
  TestNodeTypes2["ELEMENT"] = "element";
  TestNodeTypes2["COMMENT"] = "comment";
  return TestNodeTypes2;
})(TestNodeTypes || {});
var NodeOpTypes = /* @__PURE__ */ ((NodeOpTypes2) => {
  NodeOpTypes2["CREATE"] = "create";
  NodeOpTypes2["INSERT"] = "insert";
  NodeOpTypes2["REMOVE"] = "remove";
  NodeOpTypes2["SET_TEXT"] = "setText";
  NodeOpTypes2["SET_ELEMENT_TEXT"] = "setElementText";
  NodeOpTypes2["PATCH"] = "patch";
  return NodeOpTypes2;
})(NodeOpTypes || {});
function serialize(node, indent = 0, depth = 0) {
  if (node.type === "element" /* ELEMENT */) {
    return serializeElement(node, indent, depth);
  } else {
    return serializeText(node, indent, depth);
  }
}
function serializeInner(node, indent = 0, depth = 0) {
  const newLine = indent ? `
` : ``;
  return node.children.length ? newLine + node.children.map((c) => serialize(c, indent, depth + 1)).join(newLine) + newLine : ``;
}
function serializeElement(node, indent, depth) {
  const props = Object.keys(node.props).map((key) => {
    const value = node.props[key];
    return isOn(key) || value == null ? `` : value === `` ? key : `${key}=${JSON.stringify(value)}`;
  }).filter(Boolean).join(" ");
  const padding = indent ? ` `.repeat(indent).repeat(depth) : ``;
  return `${padding}<${node.tag}${props ? ` ${props}` : ``}>${serializeInner(node, indent, depth)}${padding}</${node.tag}>`;
}
function serializeText(node, indent, depth) {
  const padding = indent ? ` `.repeat(indent).repeat(depth) : ``;
  return padding + (node.type === "comment" /* COMMENT */ ? `<!--${node.text}-->` : node.text);
}
function triggerEvent(el, event, payload = []) {
  const { eventListeners } = el;
  if (eventListeners) {
    const listener = eventListeners[event];
    if (listener) {
      if (isArray(listener)) {
        for (let i = 0; i < listener.length; i++) {
          listener[i](...payload);
        }
      } else {
        listener(...payload);
      }
    }
  }
}

// packages/myvue/shared/src/patchFlags.ts
var PatchFlags = /* @__PURE__ */ ((PatchFlags2) => {
  PatchFlags2[PatchFlags2["TEXT"] = 1] = "TEXT";
  PatchFlags2[PatchFlags2["CLASS"] = 2] = "CLASS";
  PatchFlags2[PatchFlags2["STYLE"] = 4] = "STYLE";
  PatchFlags2[PatchFlags2["PROPS"] = 8] = "PROPS";
  PatchFlags2[PatchFlags2["FULL_PROPS"] = 16] = "FULL_PROPS";
  PatchFlags2[PatchFlags2["NEED_HYDRATION"] = 32] = "NEED_HYDRATION";
  PatchFlags2[PatchFlags2["STABLE_FRAGMENT"] = 64] = "STABLE_FRAGMENT";
  PatchFlags2[PatchFlags2["KEYED_FRAGMENT"] = 128] = "KEYED_FRAGMENT";
  PatchFlags2[PatchFlags2["UNKEYED_FRAGMENT"] = 256] = "UNKEYED_FRAGMENT";
  PatchFlags2[PatchFlags2["NEED_PATCH"] = 512] = "NEED_PATCH";
  PatchFlags2[PatchFlags2["DYNAMIC_SLOTS"] = 1024] = "DYNAMIC_SLOTS";
  PatchFlags2[PatchFlags2["DEV_ROOT_FRAGMENT"] = 2048] = "DEV_ROOT_FRAGMENT";
  PatchFlags2[PatchFlags2["HOISTED"] = -1] = "HOISTED";
  PatchFlags2[PatchFlags2["BAIL"] = -2] = "BAIL";
  return PatchFlags2;
})(PatchFlags || {});
var PatchFlagNames = {
  [1 /* TEXT */]: `TEXT`,
  [2 /* CLASS */]: `CLASS`,
  [4 /* STYLE */]: `STYLE`,
  [8 /* PROPS */]: `PROPS`,
  [16 /* FULL_PROPS */]: `FULL_PROPS`,
  [32 /* NEED_HYDRATION */]: `NEED_HYDRATION`,
  [64 /* STABLE_FRAGMENT */]: `STABLE_FRAGMENT`,
  [128 /* KEYED_FRAGMENT */]: `KEYED_FRAGMENT`,
  [256 /* UNKEYED_FRAGMENT */]: `UNKEYED_FRAGMENT`,
  [512 /* NEED_PATCH */]: `NEED_PATCH`,
  [1024 /* DYNAMIC_SLOTS */]: `DYNAMIC_SLOTS`,
  [2048 /* DEV_ROOT_FRAGMENT */]: `DEV_ROOT_FRAGMENT`,
  [-1 /* HOISTED */]: `HOISTED`,
  [-2 /* BAIL */]: `BAIL`
};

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
var isReactive = (value) => {
  return !!(value && value["__v_isReactive" /* IS_REACTIVE */]);
};
var toReactive = (value) => {
  return isObject(value) ? reactive(value) : value;
};
function toRaw(observed) {
  const raw = observed && observed["__v_raw" /* RAW */];
  return raw ? toRaw(raw) : observed;
}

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

// packages/myvue/runtime-dom/src/nodeOps.ts
var doc = typeof document !== "undefined" ? document : null;
var nodeOps = {
  // 将一个子节点插入到父节点中，可选地在某个“锚点”（anchor）之前插入
  // anchor：可选的参考节点。如果提供，则 child 会插入到 anchor 之前；否则插到末尾（因为 insertBefore(..., null) 等价于 appendChild）
  insert: (child, parent, anchor) => {
    parent.insertBefore(child, anchor || null);
  },
  // 移除一个子节点
  remove: (child) => {
    const parent = child.parentNode;
    if (parent) parent.removeChild(child);
  },
  // 创建一个 DOM 元素节点
  createElement(type) {
    return document.createElement(type);
  },
  // 创建一个文本节点
  createText: (text) => doc.createTextNode(text),
  // 更新文本节点内容
  setText: (node, text) => {
    node.nodeValue = text;
  },
  // 设置元素节点的全部文本内容
  setElementText(el, text) {
    el.textContent = text;
  },
  // 获取父节点
  parentNode: (node) => node.parentNode
};

// packages/myvue/runtime-dom/src/modules/class.ts
function patchClass(el, value) {
  if (value === null) {
    el.removeAttribute("class");
  } else {
    el.className = value;
  }
}

// packages/myvue/runtime-dom/src/modules/style.ts
function patchStyle(el, prev, next) {
  const style = el.style;
  if (next) {
    if (prev) {
      for (const key in prev) {
        if (next[key] == null) {
          style.setProperty(key, "");
        }
      }
    }
    for (const key in next) {
      style[key] = next[key];
    }
  } else {
    el.removeAttribute("style");
  }
}

// packages/myvue/runtime-dom/src/modules/events.ts
var veiKey = /* @__PURE__ */ Symbol("_vei");
function patchEvent(el, rawName, prevValue, nextValue) {
  const eventName = rawName.slice(2).toLowerCase();
  const invokers = el[veiKey] || (el[veiKey] = {});
  const existingInvoker = invokers[eventName];
  if (nextValue) {
    if (existingInvoker) {
      existingInvoker.callback = nextValue;
    } else {
      const invoker = createInvoker(nextValue);
      invokers[eventName] = invoker;
      el.addEventListener(eventName, invoker);
    }
  } else if (existingInvoker) {
    el.removeEventListener(eventName, existingInvoker);
    invokers[eventName] = void 0;
  }
}
function createInvoker(fn) {
  const invoker = (e) => {
    if (isArray(invoker.callback)) {
      invoker.callback.forEach((cb) => cb(e));
    } else {
      invoker.callback(e);
    }
  };
  invoker.callback = fn;
  return invoker;
}

// packages/myvue/runtime-dom/src/modules/attrs.ts
function patchAttr(el, key, value) {
  if (value) {
    el.setAttribute(key, value);
  } else {
    el.removeAttribute(key);
  }
}

// packages/myvue/runtime-dom/src/patchProp.ts
var patchProp = (el, key, prevValue, nextValue) => {
  if (key === "class") {
    return patchClass(el, nextValue);
  } else if (key === "style") {
    return patchStyle(el, prevValue, nextValue);
  } else if (isOn(key)) {
    patchEvent(el, key, prevValue, nextValue);
  } else {
    patchAttr(el, key, nextValue);
  }
};

// packages/myvue/runtime-core/src/vnode.ts
var Text = /* @__PURE__ */ Symbol.for("v-txt");
var Fragment = /* @__PURE__ */ Symbol.for("v-fgt");
function isVNode(value) {
  return value ? value.__v_isVNode === true : false;
}
function isSameVNodeType(n1, n2) {
  return n1.type === n2.type && n1.key === n2.key;
}
function createVNode(type, props = null, children = null, patchFlag = 0) {
  const vnode = {
    __v_isVNode: true,
    type,
    children,
    props,
    shapeFlag: 0,
    key: props?.key,
    el: null,
    component: null,
    ref: props?.ref ?? null,
    patchFlag
  };
  if (isString(type)) vnode.shapeFlag |= 1 /* ELEMENT */;
  else if (isObject(type)) vnode.shapeFlag |= 4 /* STATEFUL_COMPONENT */;
  else if (isFunction(type)) vnode.shapeFlag |= 2 /* FUNCTIONAL_COMPONENT */;
  if (children !== null) {
    if (isString(children)) vnode.shapeFlag |= 8 /* TEXT_CHILDREN */;
    else if (isArray(children)) {
      vnode.shapeFlag |= 16 /* ARRAY_CHILDREN */;
      if (type === Fragment) {
        vnode.children = normalizeChildren(children);
      }
    } else if (isObject(children)) {
      vnode.shapeFlag |= 32 /* SLOTS_CHILDREN */;
      vnode.children = normalizeSlot(children);
    } else if (isFunction(children)) {
      vnode.shapeFlag |= 32 /* SLOTS_CHILDREN */;
      vnode.children = { default: vnode.children };
    } else {
      vnode.shapeFlag |= 8 /* TEXT_CHILDREN */;
      vnode.children = String(children);
    }
  }
  if (currentBlock && patchFlag > 0) {
    currentBlock.push(vnode);
  }
  return vnode;
}
var normalizeVNode = (vnode) => {
  if (isString(vnode)) {
    return createVNode(Text, null, String(vnode));
  }
  return vnode;
};
function normalizeChildren(children) {
  if (children == null) {
    return [];
  } else if (isArray(children)) {
    return children.map((c) => normalizeVNode(c));
  } else if (isObject(children) && children.__v_isVNode) {
    return [children];
  } else {
    return [createVNode(Text, null, String(children))];
  }
}
var normalizeSlot = (rawSlots) => {
  const normalized = {};
  for (const key in rawSlots) {
    normalized[key] = (...args) => {
      const rawResult = rawSlots[key].apply(null, args);
      return normalizeChildren(rawResult);
    };
  }
  return normalized;
};
var blockStack = [];
var currentBlock = null;
function openBlock(disableTracking = false) {
  blockStack.push(currentBlock = disableTracking ? null : []);
}
function closeBlock() {
  blockStack.pop();
  currentBlock = blockStack[blockStack.length - 1] || null;
}
function createElementBlock(type, props, children, patchFlag) {
  return setupBlock(createVNode(type, props, children, patchFlag));
}
function setupBlock(vnode) {
  vnode.dynamicChildren = currentBlock;
  closeBlock();
  return vnode;
}

// packages/myvue/runtime-core/src/componentProps.ts
function initProps(instance, rawProps) {
  const props = {};
  const attrs = {};
  const options = instance.propsOptions;
  if (rawProps) {
    for (let key in rawProps) {
      if (key in options) {
        props[key] = rawProps[key];
      } else {
        attrs[key] = rawProps[key];
      }
    }
    instance.props = reactive(props);
    instance.attrs = attrs;
  }
}
function updateProps(instance, prevProps, nextProps) {
  if (prevProps === null) prevProps = {};
  if (nextProps === null) nextProps = {};
  let hasPropsChanged = false;
  const nextKeys = Object.keys(nextProps);
  if (nextKeys.length !== Object.keys(prevProps).length) {
    hasPropsChanged = true;
  } else {
    for (let i = 0; i < nextKeys.length; i++) {
      const key = nextKeys[i];
      if (nextProps[key] !== prevProps[key]) {
        instance.props[key] = nextProps[key];
        hasPropsChanged = true;
      }
    }
  }
  if (hasPropsChanged) {
    for (const key in instance.props) {
      if (!(key in nextProps)) {
        delete instance.props[key];
      }
    }
    return true;
  }
  return false;
}

// packages/myvue/runtime-core/src/componentPublicInstance.ts
var publicPropertiesMap = Object.assign(/* @__PURE__ */ Object.create(null), {
  $props: (i) => i.props,
  $attrs: (i) => i.attrs,
  $slots: (i) => i.slots
});
function createProxy(instance) {
  return new Proxy(instance, {
    get(target, key) {
      const { data, props, setupState } = target;
      if (data && hasOwn(data, key)) {
        return data[key];
      } else if (hasOwn(props, key)) {
        return props[key];
      } else if (hasOwn(setupState, key)) {
        return setupState[key];
      }
      const publicGetter = publicPropertiesMap[key];
      if (publicGetter) {
        return publicGetter(target);
      }
    },
    set(target, key, value) {
      const { data, props } = target;
      if (data && hasOwn(data, key)) {
        data[key] = value;
        return true;
      } else if (hasOwn(props, key)) {
        console.warn(`Attempting to mutate prop "${key}". Props are readonly.`);
        return false;
      }
      return false;
    }
  });
}

// packages/myvue/runtime-core/src/componentSlots.ts
function initSlots(instance, children) {
  if (instance.vnode.shapeFlag & 32 /* SLOTS_CHILDREN */) {
    if (children) {
      instance.slots = children;
    }
  }
}

// packages/myvue/runtime-core/src/componentEmits.ts
function emit(instance, event, ...args) {
  const eventName = "on" + event[0].toLocaleUpperCase() + event.slice(1);
  const handler = instance.vnode.props?.[eventName];
  if (handler) {
    handler.apply(null, args);
  }
}

// packages/myvue/runtime-core/src/components.ts
var currentInstance = null;
var setCurrentInstance = (i) => {
  currentInstance = i;
};
var getCurrentInstance = () => currentInstance;
function createComponentInstance(vnode) {
  const { props: propsOptions = {} } = vnode.type;
  const instance = {
    data: null,
    // 组件自己的响应式数据
    vnode,
    subTree: null,
    // 保存该组件 render 函数返回的 VNode 树
    isMounted: false,
    propsOptions,
    // 组件的 props 选项
    props: {},
    // 保存响应式的属性
    attrs: {},
    // 保存普通的属性
    proxy: {},
    // 作为代理对象供外界访问
    setupState: {},
    // setup 函数返回的响应式数据
    slots: {},
    // 插槽
    exposed: {}
  };
  return instance;
}
function setupComponent(instance) {
  const { props, type, children } = instance.vnode;
  initProps(instance, props);
  initSlots(instance, children);
  instance.proxy = createProxy(instance);
  instance.emit = emit.bind(null, instance);
  const { setup, data, render: render2 = () => createVNode({}) } = type;
  if (setup) {
    setCurrentInstance(instance);
    const setupContext = {
      attrs: instance.attrs,
      slots: instance.slots,
      emit: instance.emit,
      expose(value) {
        instance.exposed = value;
      }
    };
    const setupResult = setup(instance.props, setupContext);
    setCurrentInstance(null);
    if (isFunction(setupResult)) {
      instance.render = setupResult;
    } else if (isObject(setupResult)) {
      instance.setupState = proxyRefs(setupResult);
    }
  }
  if (!instance.render) {
    instance.render = render2;
  }
  if (data) {
    if (isFunction(data)) {
      instance.data = reactive(data.call(instance.proxy));
    } else {
      console.warn("The data option must be a function.");
    }
  }
}

// packages/myvue/runtime-core/src/getSequence.ts
function getSequence(nums) {
  const prevIndexMap = nums.slice();
  const res = [0];
  for (let i2 = 1; i2 < nums.length; i2++) {
    const curr = nums[i2];
    if (curr !== 0) {
      const lastIndex = res[res.length - 1];
      if (nums[lastIndex] < curr) {
        prevIndexMap[i2] = lastIndex;
        res.push(i2);
      } else {
        const insertIndex = binarySearch(curr);
        if (curr < nums[res[insertIndex]]) {
          if (insertIndex > 0) prevIndexMap[i2] = res[insertIndex - 1];
          res[insertIndex] = i2;
        }
      }
    }
  }
  let i = res.length;
  let last = res[i - 1];
  while (i-- > 0) {
    res[i] = last;
    last = prevIndexMap[last];
  }
  return res;
  function binarySearch(target) {
    let left = 0;
    let right = res.length - 1;
    let mid;
    while (left <= right) {
      mid = left + right >> 1;
      if (target <= nums[res[mid]]) {
        right = mid - 1;
      } else {
        left = mid + 1;
      }
    }
    return left;
  }
}

// packages/myvue/runtime-core/src/scheduler.ts
var queue = [];
var isFlushing = false;
function queueJob(job) {
  if (!queue.includes(job)) {
    queue.push(job);
  }
  if (!isFlushing) {
    isFlushing = true;
    Promise.resolve().then(flushJobs);
  }
}
function flushJobs() {
  queue.forEach((job) => job());
  queue.length = 0;
  isFlushing = false;
}

// packages/myvue/runtime-core/src/rendererTemplateRef.ts
function setRef(rawRef, vnode) {
  if (vnode.shapeFlag & 6 /* COMPONENT */) {
    rawRef.value = vnode.component?.exposed;
  } else {
    rawRef.value = vnode.el;
  }
}

// packages/myvue/runtime-core/src/renderer.ts
function createRenderer(options) {
  const {
    insert: hostInsert,
    remove: hostRemove,
    patchProp: hostPatchProp,
    createElement: hostCreateElement,
    createText: hostCreateText,
    setText: hostSetText,
    setElementText: hostSetElementText,
    parentNode: hostParentNode
  } = options;
  const patch = (n1, n2, container, anchor = null) => {
    if (n1 === n2) return;
    if (n1 && !isSameVNodeType(n1, n2)) {
      unmount(n1);
      n1 = null;
    }
    const { type, ref: ref2, shapeFlag } = n2;
    switch (type) {
      case Text:
        processText(n1, n2, container, anchor);
        break;
      case Fragment:
        processFragment(n1, n2, container, anchor);
        break;
      default:
        if (shapeFlag & 1 /* ELEMENT */) {
          processElement(n1, n2, container, anchor);
        } else if (shapeFlag & 6 /* COMPONENT */) {
          processComponent(n1, n2, container, anchor);
        }
    }
    if (ref2) {
      setRef(ref2, n2);
    }
  };
  const processElement = (n1, n2, container, anchor) => {
    if (n1 === null) {
      mountElement(n2, container, anchor);
    } else {
      patchElement(n1, n2, container);
    }
  };
  const mountElement = (vnode, container, anchor) => {
    const { type, children, props, shapeFlag } = vnode;
    const el = vnode.el = hostCreateElement(type);
    if (props) {
      for (const key in props) {
        hostPatchProp(el, key, null, props[key]);
      }
    }
    if (shapeFlag & 8 /* TEXT_CHILDREN */) {
      hostSetElementText(el, children);
    } else if (shapeFlag & 16 /* ARRAY_CHILDREN */) {
      mountChildren(children, el);
    }
    hostInsert(el, container, anchor);
  };
  const patchElement = (n1, n2, container) => {
    const el = n2.el = n1.el;
    const oldProps = n1.props ?? EMPTY_OBJ;
    const newProps = n2.props ?? EMPTY_OBJ;
    const { patchFlag, dynamicChildren } = n2;
    if (dynamicChildren) {
      patchBlockChildren(n1.dynamicChildren, dynamicChildren, el);
    } else {
      patchChildren(n1, n2, el, null);
    }
    if (patchFlag) {
      if (patchFlag & 2 /* CLASS */) {
        if (oldProps.class !== newProps.class) {
          hostPatchProp(el, "class", null, newProps.class);
        }
      }
      if (patchFlag & 4 /* STYLE */) {
        hostPatchProp(el, "style", oldProps.style, newProps.style);
      }
      if (patchFlag & 1 /* TEXT */) {
        if (n1.children !== n2.children) {
          hostSetElementText(el, n2.children);
        }
      }
    } else {
      patchProps(el, oldProps, newProps);
    }
  };
  const patchBlockChildren = (oldChildren, newChildren, fallbackContainer) => {
    for (let i = 0; i < newChildren.length; i++) {
      const oldVNode = oldChildren[i];
      const newVNode = newChildren[i];
      patch(oldVNode, newVNode, fallbackContainer, null);
    }
  };
  const patchProps = (el, oldProps, newProps) => {
    for (const key in newProps) {
      hostPatchProp(el, key, oldProps[key], newProps[key]);
    }
    for (const key in oldProps) {
      if (!(key in newProps)) {
        hostPatchProp(el, key, oldProps[key], null);
      }
    }
  };
  const processText = (n1, n2, container, anchor) => {
    if (n1 === null) {
      n2.el = hostCreateText(n2.children);
      hostInsert(n2.el, container, anchor);
    } else {
      n2.el = n1.el;
      if (n2.children !== n1.children) {
        hostSetElementText(n2.el, n2.children);
      }
    }
  };
  const processFragment = (n1, n2, container, anchor) => {
    if (n1 === null) {
      mountChildren(n2.children, container);
    } else {
      patchChildren(n1, n2, container, anchor);
    }
  };
  const processComponent = (n1, n2, container, anchor) => {
    if (n1 === null) {
      mountComponent(n2, container, anchor);
    } else {
      updateComponent(n1, n2, container, anchor);
    }
  };
  const mountComponent = (vnode, container, anchor) => {
    const instance = vnode.component = createComponentInstance(vnode);
    setupComponent(instance);
    setupRenderEffect(instance, container, anchor, patch);
  };
  const unmountComponent = (instance) => {
    if (instance) {
      const { bum, um } = instance;
      if (bum) {
        invokeArrayFns(bum);
      }
      unmount(instance.subTree);
      instance.isMounted = false;
      if (um) {
        invokeArrayFns(um);
      }
    }
  };
  const setupRenderEffect = (instance, container, anchor, patch2) => {
    const { render: render3 = () => createVNode({}) } = instance;
    const componentFn = () => {
      if (!instance.isMounted) {
        const { bm, m } = instance;
        if (bm) {
          invokeArrayFns(bm);
        }
        const subTree = render3.call(instance.proxy, instance.proxy);
        if (subTree) {
          if (Object.keys(instance.attrs).length > 0) {
            subTree.props = { ...subTree.props, ...instance.attrs };
          }
          patch2(null, subTree, container, anchor);
          instance.subTree = subTree;
          instance.isMounted = true;
          if (m) {
            invokeArrayFns(m);
          }
        }
      } else {
        const { bu, u } = instance;
        if (bu) {
          invokeArrayFns(bu);
        }
        const subTree = render3.call(instance.proxy, instance.proxy);
        if (subTree !== null) {
          if (Object.keys(instance.attrs).length > 0) {
            subTree.props = { ...subTree.props, ...instance.attrs };
          }
          patch2(instance.subTree, subTree, container, anchor);
          instance.subTree = subTree;
          if (u) {
            invokeArrayFns(u);
          }
        } else {
          if (instance.subTree) {
            unmount(instance.subTree);
            instance.subTree = null;
          }
        }
      }
    };
    const update = () => {
      effect3.run();
    };
    instance.update = update;
    const effect3 = new ReactiveEffect(componentFn, () => queueJob(update));
    update();
  };
  const updateComponent = (n1, n2, container, anchor) => {
    const instance = n2.component = n1.component;
    const { props: prevProps } = n1;
    const { props: nextProps } = n2;
    const shouldUpdateComp = updateProps(instance, prevProps, nextProps);
    if (shouldUpdateComp || !instance.isMounted) {
      instance.update?.();
    }
  };
  const patchChildren = (n1, n2, container, anchor) => {
    const c1 = n1.children;
    const c2 = n2.children;
    const prevShapeFlag = n1.shapeFlag;
    const shapeFlag = n2.shapeFlag;
    if (shapeFlag & 8 /* TEXT_CHILDREN */) {
      if (prevShapeFlag & 16 /* ARRAY_CHILDREN */) {
        unmountChildren(c1, container);
      }
      if (c2 !== c1) {
        hostSetElementText(container, c2);
      }
    } else {
      if (prevShapeFlag & 16 /* ARRAY_CHILDREN */) {
        if (shapeFlag & 16 /* ARRAY_CHILDREN */) {
          patchKeyedChildren(c1, c2, container, anchor);
        } else {
          unmountChildren(c1, container);
        }
      } else {
        if (prevShapeFlag & 8 /* TEXT_CHILDREN */) {
          hostSetElementText(container, "");
        }
        mountChildren(c2 ?? [], container);
      }
    }
  };
  const patchKeyedChildren = (c1, c2, container, parentAnchor) => {
    let i = 0;
    let e1 = c1.length - 1;
    let e2 = c2.length - 1;
    while (i <= e1 && i <= e2) {
      if (isSameVNodeType(c1[i], c2[i])) {
        patch(c1[i], c2[i], container);
      } else {
        break;
      }
      i++;
    }
    while (i <= e1 && i <= e2) {
      if (isSameVNodeType(c1[e1], c2[e2])) {
        patch(c1[e1], c2[e2], container);
      } else {
        break;
      }
      e1--;
      e2--;
    }
    if (i > e1) {
      if (i <= e2) {
        let nextPos = e2 + 1;
        let anchor = c2[nextPos]?.el;
        while (i <= e2) {
          patch(null, c2[i], container, anchor);
          i++;
        }
      }
    } else if (i > e2) {
      while (i <= e1) {
        unmount(c1[i]);
        i++;
      }
    } else {
      const s1 = i;
      const s2 = i;
      const keyToNewIndexMap = /* @__PURE__ */ new Map();
      for (let i2 = s2; i2 <= e2; i2++) {
        keyToNewIndexMap.set(c2[i2].key, i2);
      }
      let toBePatched = e2 - s2 + 1;
      const newIndexToOldIndexMap = new Array(toBePatched);
      for (i = 0; i < toBePatched; i++) newIndexToOldIndexMap[i] = 0;
      for (let i2 = s1; i2 <= e1; i2++) {
        const prevChild = c1[i2];
        const newIndex = keyToNewIndexMap.get(prevChild.key);
        if (newIndex === void 0) {
          unmount(prevChild);
        } else {
          newIndexToOldIndexMap[newIndex - s2] = i2 + 1;
          patch(prevChild, c2[newIndex], container);
        }
      }
      const increasingNewIndexSequence = getSequence(newIndexToOldIndexMap);
      let j = increasingNewIndexSequence.length - 1;
      for (let i2 = toBePatched - 1; i2 >= 0; i2--) {
        const nextIndex = s2 + i2;
        const nextChild = c2[nextIndex];
        const anchor = c2[nextIndex + 1]?.el;
        if (nextChild?.el === null) {
          patch(null, nextChild, container, anchor);
        } else {
          if (j >= 0 && i2 === increasingNewIndexSequence[j]) {
            j--;
          } else {
            hostInsert(nextChild.el, container, anchor);
          }
        }
      }
    }
  };
  const mountChildren = (children, container) => {
    for (const vnode of children) {
      patch(null, vnode, container);
    }
  };
  const unmountChildren = (children, container) => {
    for (let i = 0; i < children.length; i++) {
      unmount(children[i]);
    }
  };
  const unmount = (vnode) => {
    const { type, shapeFlag } = vnode;
    if (type === Fragment) {
      unmountChildren(vnode.children, vnode.el);
    } else if (shapeFlag & 6 /* COMPONENT */) {
      unmountComponent(vnode.component);
    }
    if (vnode.el) hostRemove(vnode.el);
  };
  const render2 = (vnode, container) => {
    if (vnode === null) {
      if (container._vnode) {
        unmount(container._vnode);
      }
    } else {
      patch(container._vnode ?? null, vnode, container);
    }
    container._vnode = vnode;
  };
  return {
    render: render2
  };
}

// packages/myvue/runtime-core/src/h.ts
function h(type, propsOrChildren, children) {
  const l = arguments.length;
  if (l === 2) {
    if (isObject(propsOrChildren) && !Array.isArray(propsOrChildren)) {
      if (isVNode(propsOrChildren)) {
        return createVNode(type, null, [propsOrChildren]);
      }
      return createVNode(type, propsOrChildren);
    } else {
      return createVNode(type, null, propsOrChildren);
    }
  } else {
    if (l > 3) {
      children = Array.prototype.slice.call(arguments, 2);
    } else if (l === 3 && isVNode(children)) {
      children = [children];
    }
    return createVNode(type, propsOrChildren, children);
  }
}

// packages/myvue/runtime-core/src/apiLifecycle.ts
var LifecycleHooks = /* @__PURE__ */ ((LifecycleHooks2) => {
  LifecycleHooks2["BEFORE_MOUNT"] = "bm";
  LifecycleHooks2["MOUNTED"] = "m";
  LifecycleHooks2["BEFORE_UPDATE"] = "bu";
  LifecycleHooks2["UPDATED"] = "u";
  LifecycleHooks2["BEFORE_UNMOUNT"] = "bum";
  LifecycleHooks2["UNMOUNTED"] = "um";
  return LifecycleHooks2;
})(LifecycleHooks || {});
function createHook(type) {
  return (hook) => {
    const target = getCurrentInstance();
    if (target) {
      const wrappedHook = () => {
        setCurrentInstance(target);
        hook.call(target);
        setCurrentInstance(null);
      };
      const hooks = target[type] ?? (target[type] = []);
      hooks.push(wrappedHook);
    }
  };
}
var onBeforeMount = createHook("bm" /* BEFORE_MOUNT */);
var onMounted = createHook("m" /* MOUNTED */);
var onBeforeUpdate = createHook("bu" /* BEFORE_UPDATE */);
var onUpdated = createHook("u" /* UPDATED */);
var onBeforeUnmount = createHook("bum" /* BEFORE_UNMOUNT */);
var onUnmounted = createHook("um" /* UNMOUNTED */);

// packages/myvue/runtime-dom/src/index.ts
var rendererOptions = Object.assign({ patchProp }, nodeOps);
var renderer;
function ensureRenderer() {
  return renderer || (renderer = createRenderer(rendererOptions));
}
function render(vnode, container) {
  return ensureRenderer().render(vnode, container);
}

// packages/myvue/compiler-core/src/runtimeHelpers.ts
var TO_DISPLAY_STRING = /* @__PURE__ */ Symbol(`toDisplayString`);
var CREATE_TEXT = /* @__PURE__ */ Symbol(`createTextVNode`);
var CREATE_ELEMENT_VNODE = /* @__PURE__ */ Symbol(`createElementVNode`);
var helperNameMap = {
  [TO_DISPLAY_STRING]: `toDisplayString`,
  [CREATE_TEXT]: `createTextVNode`,
  [CREATE_ELEMENT_VNODE]: `createElementVNode`
};

// packages/myvue/compiler-core/src/ast.ts
var Namespaces = /* @__PURE__ */ ((Namespaces2) => {
  Namespaces2[Namespaces2["HTML"] = 0] = "HTML";
  Namespaces2[Namespaces2["SVG"] = 1] = "SVG";
  Namespaces2[Namespaces2["MATH_ML"] = 2] = "MATH_ML";
  return Namespaces2;
})(Namespaces || {});
var NodeTypes = /* @__PURE__ */ ((NodeTypes2) => {
  NodeTypes2[NodeTypes2["ROOT"] = 0] = "ROOT";
  NodeTypes2[NodeTypes2["ELEMENT"] = 1] = "ELEMENT";
  NodeTypes2[NodeTypes2["TEXT"] = 2] = "TEXT";
  NodeTypes2[NodeTypes2["COMMENT"] = 3] = "COMMENT";
  NodeTypes2[NodeTypes2["SIMPLE_EXPRESSION"] = 4] = "SIMPLE_EXPRESSION";
  NodeTypes2[NodeTypes2["INTERPOLATION"] = 5] = "INTERPOLATION";
  NodeTypes2[NodeTypes2["ATTRIBUTE"] = 6] = "ATTRIBUTE";
  NodeTypes2[NodeTypes2["DIRECTIVE"] = 7] = "DIRECTIVE";
  NodeTypes2[NodeTypes2["COMPOUND_EXPRESSION"] = 8] = "COMPOUND_EXPRESSION";
  NodeTypes2[NodeTypes2["IF"] = 9] = "IF";
  NodeTypes2[NodeTypes2["IF_BRANCH"] = 10] = "IF_BRANCH";
  NodeTypes2[NodeTypes2["FOR"] = 11] = "FOR";
  NodeTypes2[NodeTypes2["TEXT_CALL"] = 12] = "TEXT_CALL";
  NodeTypes2[NodeTypes2["VNODE_CALL"] = 13] = "VNODE_CALL";
  NodeTypes2[NodeTypes2["JS_CALL_EXPRESSION"] = 14] = "JS_CALL_EXPRESSION";
  NodeTypes2[NodeTypes2["JS_OBJECT_EXPRESSION"] = 15] = "JS_OBJECT_EXPRESSION";
  NodeTypes2[NodeTypes2["JS_PROPERTY"] = 16] = "JS_PROPERTY";
  NodeTypes2[NodeTypes2["JS_ARRAY_EXPRESSION"] = 17] = "JS_ARRAY_EXPRESSION";
  NodeTypes2[NodeTypes2["JS_FUNCTION_EXPRESSION"] = 18] = "JS_FUNCTION_EXPRESSION";
  NodeTypes2[NodeTypes2["JS_CONDITIONAL_EXPRESSION"] = 19] = "JS_CONDITIONAL_EXPRESSION";
  NodeTypes2[NodeTypes2["JS_CACHE_EXPRESSION"] = 20] = "JS_CACHE_EXPRESSION";
  return NodeTypes2;
})(NodeTypes || {});
var ConstantTypes = /* @__PURE__ */ ((ConstantTypes2) => {
  ConstantTypes2[ConstantTypes2["NOT_CONSTANT"] = 0] = "NOT_CONSTANT";
  ConstantTypes2[ConstantTypes2["CAN_SKIP_PATCH"] = 1] = "CAN_SKIP_PATCH";
  ConstantTypes2[ConstantTypes2["CAN_HOIST"] = 2] = "CAN_HOIST";
  ConstantTypes2[ConstantTypes2["CAN_STRINGIFY"] = 3] = "CAN_STRINGIFY";
  return ConstantTypes2;
})(ConstantTypes || {});
var ElementTypes = /* @__PURE__ */ ((ElementTypes2) => {
  ElementTypes2[ElementTypes2["ELEMENT"] = 0] = "ELEMENT";
  ElementTypes2[ElementTypes2["COMPONENT"] = 1] = "COMPONENT";
  ElementTypes2[ElementTypes2["SLOT"] = 2] = "SLOT";
  ElementTypes2[ElementTypes2["TEMPLATE"] = 3] = "TEMPLATE";
  return ElementTypes2;
})(ElementTypes || {});
var locStub = {
  start: { line: 1, column: 1, offset: 0 },
  end: { line: 1, column: 1, offset: 0 },
  source: ""
};
function createCompoundExpression(children, loc = locStub) {
  return {
    type: 8 /* COMPOUND_EXPRESSION */,
    loc,
    children
  };
}
function createCallExpression(callee, args = [], loc = locStub) {
  return {
    type: 14 /* JS_CALL_EXPRESSION */,
    loc,
    callee,
    arguments: args
  };
}
function createVNodeCall(context, tag, props, children, patchFlag, loc = locStub) {
  if (context) {
    context.helper(CREATE_ELEMENT_VNODE);
  }
  return {
    type: 13 /* VNODE_CALL */,
    tag,
    props,
    children,
    patchFlag,
    loc
  };
}
function createObjectProperty(key, value) {
  return {
    type: 16 /* JS_PROPERTY */,
    loc: locStub,
    key: isString(key) ? createSimpleExpression(key, true) : key,
    value
  };
}
function createSimpleExpression(content, isStatic = false, loc = locStub, constType = 0 /* NOT_CONSTANT */) {
  return {
    type: 4 /* SIMPLE_EXPRESSION */,
    loc,
    content,
    isStatic,
    constType: isStatic ? 3 /* CAN_STRINGIFY */ : constType
  };
}
function createObjectExpression(properties, loc = locStub) {
  return {
    type: 15 /* JS_OBJECT_EXPRESSION */,
    loc,
    properties
  };
}

// packages/myvue/compiler-core/src/parse.ts
function baseParse(template) {
  const context = createParserContext(template);
  const start = getCursor(context);
  const children = parseChildren(context);
  const root = createRoot(children, context.originalSource);
  root.loc = getSelection(context, start);
  return root;
}
function createParserContext(content) {
  return {
    line: 1,
    // 当前行号（从1开始）
    column: 1,
    // 当前列号（从1开始）
    offset: 0,
    // 当前字符在整个原始字符串中的偏移量（从0开始） -> 光标处
    source: content,
    // source会不停的被截取
    originalSource: content
    // 原始内容
  };
}
function createRoot(children, source = "") {
  return {
    type: 0 /* ROOT */,
    source,
    children,
    loc: void 0
  };
}
function isEnd(context) {
  const source = context.source;
  if (context.source.startsWith("</")) {
    return true;
  }
  return source === "";
}
function parseChildren(context) {
  const children = [];
  while (!isEnd(context)) {
    let node;
    const s = context.source;
    if (s.startsWith("{{")) {
      node = parseInterpolation(context);
    } else if (s[0] === "<") {
      node = parseElement(context);
    } else {
      node = parseText(context);
    }
    children.push(node);
  }
  return children;
}
function parseInterpolation(context) {
  const start = getCursor(context);
  const closeIndex = context.source.indexOf("}}", 2);
  const preTrimLength = closeIndex - 2;
  advanceContext(context, "{{");
  const preTrimContent = context.source.slice(0, preTrimLength);
  const content = preTrimContent.trim();
  const startOffest = preTrimContent.indexOf(content);
  if (startOffest > 0) {
    advanceContext(context, startOffest);
  }
  const innerStart = getCursor(context);
  advanceContext(context, content.length);
  const contentNode = {
    type: 4 /* SIMPLE_EXPRESSION */,
    isStatic: false,
    constType: 0 /* NOT_CONSTANT */,
    content,
    loc: getSelection(context, innerStart)
  };
  advanceContext(context, preTrimLength - content.length - startOffest);
  advanceContext(context, "}}");
  const node = {
    type: 5 /* INTERPOLATION */,
    content: contentNode,
    loc: getSelection(context, start)
  };
  advanceSpaces(context);
  return node;
}
function parseElement(context) {
  const element = parseTag(context);
  const children = element?.isSelfClosing === true ? [] : parseChildren(context);
  const startTag = element?.tag;
  if (context.source.startsWith("</")) {
    const endTag = parseTag(context)?.tag;
    if (startTag !== endTag) {
      console.error(`Missing end tag for <${startTag}>`);
    }
  }
  if (element) {
    element.children = children;
    element.loc = getSelection(context, element.loc.start);
  }
  return element;
}
function parseTag(context) {
  const start = getCursor(context);
  const match = /^<\/?([a-z][^ \t\r\n/>]*)/.exec(context.source);
  if (match) {
    const tag = match[1];
    advanceContext(context, match[0].length);
    advanceSpaces(context);
    const props = parseAttributes(context);
    const isSelfClosing = context.source.startsWith("/>");
    if (isSelfClosing) {
      advanceContext(context, "/>");
      return createSelfClosingElement(context, tag, start);
    } else {
      advanceContext(context, ">");
    }
    advanceSpaces(context);
    const node = {
      type: 1 /* ELEMENT */,
      tagType: 0 /* ELEMENT */,
      tag,
      props,
      children: [],
      loc: getSelection(context, start),
      codegenNode: void 0,
      ns: 0 /* HTML */
    };
    return node;
  } else {
    console.error("Invalid tag syntax");
    advanceContext(context, "<");
    return null;
  }
}
function createSelfClosingElement(context, tag, start) {
  const node = {
    type: 1 /* ELEMENT */,
    tagType: 0 /* ELEMENT */,
    tag,
    props: [],
    children: [],
    loc: getSelection(context, start),
    codegenNode: void 0,
    isSelfClosing: true,
    ns: 0 /* HTML */
  };
  return node;
}
function parseAttributes(context) {
  const props = [];
  if (context.source.startsWith("/")) {
    return props;
  }
  while (context.source.length > 0 && !context.source.startsWith(">")) {
    const attr = parseAttribute(context);
    if (attr) props.push(attr);
    advanceSpaces(context);
  }
  return props;
}
function parseAttribute(context) {
  const start = getCursor(context);
  const match = /^[^\t\r\n\f />][^\t\r\n\f />=]*/.exec(context.source);
  if (match) {
    const name = match[0];
    advanceContext(context, name.length);
    let value;
    if (/^[\t\r\n\f ]*=/.test(context.source)) {
      advanceSpaces(context);
      advanceContext(context, 1);
      advanceSpaces(context);
      value = parseAttributeValue(context);
    }
    const node = {
      type: 6 /* ATTRIBUTE */,
      name,
      value,
      loc: getSelection(context, start)
    };
    advanceSpaces(context);
    return node;
  } else {
    return null;
  }
}
function parseAttributeValue(context) {
  const start = getCursor(context);
  let content = "";
  const quote = context.source[0];
  const isQuoteed = quote === '"' || quote === "'";
  if (isQuoteed) {
    advanceContext(context, 1);
    const endQuoteIndex = context.source.indexOf(quote);
    if (endQuoteIndex === -1) {
      console.error(`Missing closing quote for attribute value`);
      content = context.source;
      advanceContext(context, context.source.length);
    } else {
      content = context.source.slice(0, endQuoteIndex);
      advanceContext(context, endQuoteIndex + 1);
    }
  } else {
    let i = 0;
    while (i < context.source.length) {
      const char = context.source[i];
      if (/[\s/>=]/.test(char)) {
        break;
      }
      content += char;
      i++;
    }
    advanceContext(context, content.length);
  }
  const value = {
    type: 2 /* TEXT */,
    content,
    loc: getSelection(context, start)
  };
  return value;
}
function parseText(context) {
  const tokens = ["<", "{{"];
  let endIndex = context.source.length;
  for (const token of tokens) {
    const index = context.source.indexOf(token, 1);
    if (index !== -1 && index < endIndex) {
      endIndex = index;
    }
  }
  const content = context.source.slice(0, endIndex);
  const start = getCursor(context);
  advanceContext(context, endIndex);
  const node = {
    type: 2 /* TEXT */,
    content,
    loc: getSelection(context, start)
  };
  return node;
}
function advanceContext(context, lengthOrString) {
  const endIndex = isString(lengthOrString) ? lengthOrString.length : lengthOrString;
  let linesCount = 0;
  let linePos = -1;
  for (let i = 0; i < endIndex; i++) {
    if (context.source.charCodeAt(i) === 10) {
      linesCount++;
      linePos = i;
    }
  }
  context.offset += endIndex;
  context.line += linesCount;
  context.column = linePos == -1 ? context.column + endIndex : endIndex - linePos;
  context.source = context.source.slice(endIndex);
}
function advanceSpaces(context) {
  const match = /^[ \t\r\n]+/.exec(context.source);
  if (match) {
    advanceContext(context, match[0].length);
  }
}
function getCursor(context) {
  let { line, column, offset } = context;
  return { line, column, offset };
}
function getSelection(context, start) {
  const end = getCursor(context);
  return {
    start,
    end,
    source: context.originalSource.slice(start.offset, end.offset)
  };
}

// packages/myvue/compiler-core/src/utils.ts
function isText(node) {
  return !!node && (node.type === 5 /* INTERPOLATION */ || node.type === 2 /* TEXT */);
}

// packages/myvue/compiler-core/src/transform.ts
function transform(root) {
  const context = createTransformContext(root);
  traverseNode(root, context);
  root.helpers = /* @__PURE__ */ new Set([...context.helpers.keys()]);
  console.log(root);
}
function createTransformContext(root) {
  const context = {
    currentNode: root,
    parent: null,
    nodeTransforms: [transformElement, transformText, transformExpression],
    helpers: /* @__PURE__ */ new Map(),
    // 创建帮助映射表，记录调用方法次数
    helper(name) {
      const count = context.helpers.get(name) || 0;
      context.helpers.set(name, count + 1);
      return name;
    },
    removeHelper(name) {
      const count = context.helpers.get(name);
      if (count) {
        const currentCount = count - 1;
        if (!currentCount) {
          context.helpers.delete(name);
        } else {
          context.helpers.set(name, currentCount);
        }
      }
    }
  };
  return context;
}
function traverseNode(node, context) {
  if (node === null) return;
  context.currentNode = node;
  const exitFns = [];
  const { nodeTransforms } = context;
  for (let i2 = 0; i2 < nodeTransforms.length; i2++) {
    const onExit = nodeTransforms[i2](node, context);
    if (onExit) {
      if (isArray(onExit)) {
        exitFns.push(...onExit);
      } else {
        exitFns.push(onExit);
      }
    }
  }
  switch (node.type) {
    case 1 /* ELEMENT */:
    case 0 /* ROOT */:
      for (let i2 = 0; i2 < node.children.length; i2++) {
        context.parent = node;
        traverseNode(node.children[i2], context);
      }
      break;
    case 5 /* INTERPOLATION */:
      context.helper(TO_DISPLAY_STRING);
  }
  context.currentNode = node;
  let i = exitFns.length;
  while (i--) {
    exitFns[i]();
  }
}
function transformElement(node, context) {
  if (node === null || node.type !== 1 /* ELEMENT */) return;
  return function postTransformElement() {
    let vnodeTag = `'${node.tag}'`;
    let properties = [];
    let props = node.props;
    for (let i = 0; i < props.length; i++) {
      properties.push({
        key: props[i].name,
        value: props[i].value?.content
      });
    }
    const propsExpression = props.length > 0 ? createObjectExpression(properties) : void 0;
    let vnodeChildren = void 0;
    if (node.children.length === 1) {
      const child = node.children[0];
      vnodeChildren = child;
    } else {
      if (node.children.length > 0) {
        vnodeChildren = node.children;
      }
    }
    node.codegenNode = createVNodeCall(
      context,
      vnodeTag,
      propsExpression,
      vnodeChildren
    );
  };
}
function transformText(node, context) {
  if (node === null || !(node.type === 1 /* ELEMENT */ || node.type === 0 /* ROOT */)) return;
  return () => {
    const children = node.children;
    let currentContainer = void 0;
    let hasText = false;
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (isText(child)) {
        hasText = true;
        for (let j = i + 1; j < children.length; j++) {
          const next = children[j];
          if (isText(next)) {
            if (!currentContainer) {
              currentContainer = children[i] = createCompoundExpression([child], child.loc);
            }
            currentContainer.children.push(` + `, next);
            children.splice(j, 1);
            j--;
          } else {
            currentContainer = void 0;
            break;
          }
        }
      }
    }
    if (hasText && children.length !== 1) {
      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        if (child === null) continue;
        if (isText(child) || child.type === 8 /* COMPOUND_EXPRESSION */) {
          const callArgs = [];
          callArgs.push(child);
          if (child.type !== 2 /* TEXT */) {
            callArgs.push(1 /* TEXT */ + "");
          }
          children[i] = {
            type: 12 /* TEXT_CALL */,
            content: child,
            loc: child.loc,
            codegenNode: createCallExpression(context.helper(CREATE_TEXT), callArgs)
            // 创建表达式调用
          };
        }
      }
    }
  };
}
function transformExpression(node, context) {
  if (node === null || node.type !== 5 /* INTERPOLATION */) return;
  node.content = processExpression(node.content);
}
function processExpression(node) {
  node.content = `_ctx.${node.content}`;
  return node;
}

// packages/myvue/compiler-core/src/index.ts
function compile(template) {
  const ast = baseParse(template);
  transform(ast);
  return ast;
}
export {
  ConstantTypes,
  EMPTY_OBJ,
  ElementTypes,
  Fragment,
  LifecycleHooks,
  Namespaces,
  NodeOpTypes,
  NodeTypes,
  PatchFlagNames,
  PatchFlags,
  ReactiveEffect,
  ShapeFlags,
  TestNodeTypes,
  Text,
  activeEffect,
  baseParse,
  blockStack,
  cleanupDepEffect,
  closeBlock,
  compile,
  computed,
  createCallExpression,
  createComponentInstance,
  createCompoundExpression,
  createDep,
  createElementBlock,
  createObjectExpression,
  createObjectProperty,
  createRenderer,
  createSimpleExpression,
  createVNode,
  createVNodeCall,
  currentBlock,
  effect,
  getCurrentInstance,
  h,
  hasOwn,
  invokeArrayFns,
  isArray,
  isFunction,
  isObject,
  isOn,
  isPlainObject,
  isReactive,
  isRef,
  isSameVNodeType,
  isString,
  isSymbol,
  isVNode,
  locStub,
  nodeOps,
  normalizeChildren,
  normalizeSlot,
  normalizeVNode,
  onBeforeMount,
  onBeforeUnmount,
  onBeforeUpdate,
  onMounted,
  onUnmounted,
  onUpdated,
  openBlock,
  patchProp,
  postCleanEffect,
  preCleanEffect,
  proxyRefs,
  queueJob,
  reactive,
  reactiveMap,
  ref,
  render,
  rendererOptions,
  serialize,
  serializeInner,
  setCurrentInstance,
  setupBlock,
  setupComponent,
  targetMap,
  toRaw,
  toReactive,
  toRef,
  toRefs,
  track,
  trackEffect,
  trackRefValue,
  trigger,
  triggerEffects,
  triggerEvent,
  triggerRefValue,
  watch,
  watchEffect
};
//# sourceMappingURL=myvue.js.map
