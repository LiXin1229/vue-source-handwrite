// packages/myvue/shared/src/general.ts
var isObject = (val) => val !== null && typeof val === "object";

// packages/myvue/reactivity/src/reactive.ts
var test = () => isObject({});
export {
  isObject,
  test
};
//# sourceMappingURL=myvue.js.map
