import { check, conflict } from "./model.js";
const db = () =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open("dvk-cardiac-workbench", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("records");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
export async function record(key, data) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction("records", data ? "readwrite" : "readonly"),
      store = tx.objectStore("records");
    const r = data
      ? store.put(data, key)
      : key
        ? store.get(key)
        : store.getAllKeys();
    tx.oncomplete = () => {
      d.close();
      resolve(r.result);
    };
    tx.onabort = () => {
      d.close();
      reject(tx.error);
    };
  });
}
export function validate(state) {
  const tick = (t) =>
    Number.isSafeInteger(t) && t >= 0 && t <= 3600000 && t % 2 === 0;
  if (
    state?.version !== 1 ||
    !tick(state.time) ||
    !tick(state.max) ||
    state.time > state.max ||
    !Array.isArray(state.logs) ||
    ![1, 2].includes(state.logs.length)
  )
    return false;
  return state.logs.every(
    (log) =>
      Array.isArray(log) &&
      log.length > 0 &&
      log.length <= 1000 &&
      log.every(
        (event, i) =>
          tick(event?.t) &&
          event.t <= state.max &&
          (i ? event.t > log[i - 1].t : event.t === 0) &&
          check(event.c) &&
          !conflict(event.c),
      ),
  );
}
export function download(name, data, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
