// Calls a function exported by a service module, but fails with a clear error
// (instead of crashing the build/page) when that endpoint helper doesn't exist yet.
export function callApi(ns, name, ...args) {
  const fn = ns && ns[name];
  if (typeof fn !== "function") {
    return Promise.reject(
      Object.assign(new Error(`${name} is not available`), { unavailable: true }),
    );
  }
  return fn(...args);
}
