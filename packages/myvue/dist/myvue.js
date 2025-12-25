// packages/myvue/shared/src/general.ts
var isObject = (val) => val !== null && typeof val === "object";

// packages/myvue/reactivity/src/baseHandlers.ts
var BaseReactiveHandler = class {
  get(target, key, receiver) {
    if (key === "__v_isReactive" /* IS_REACTIVE */) {
      return true;
    }
    const res = Reflect.get(target, key, receiver);
    console.log(`[reactive] get(${key.toString()}) => ${res}`);
    return res;
  }
};
var MutableReactiveHandler = class extends BaseReactiveHandler {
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
  isObject,
  reactive,
  reactiveMap
};
//# sourceMappingURL=myvue.js.map
