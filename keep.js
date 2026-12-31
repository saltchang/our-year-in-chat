// 把進度存在這個瀏覽器裡。只有這個檔案可以使用瀏覽器儲存空間，而且只在使用者勾選「記住進度」後才寫入。
"use strict";
const KEEP_DAYS = 14, KEEP_DB = "our-year-in-chat";
// 直接打開電腦裡的檔案時，其他本機網頁也可能讀得到，所以只在網站上提供
const canKeep = location.protocol.startsWith("http") && self.origin !== "null" && "indexedDB" in self;

function openKept(use, create) {
  return new Promise((ok, no) => {
    const r = indexedDB.open(KEEP_DB, 1);
    // 只是查看有沒有進度時，不要建立資料庫
    r.onupgradeneeded = () => create ? r.result.createObjectStore("kept") : r.transaction.abort();
    r.onerror = () => r.error?.name === "AbortError" && !create ? ok([]) : no(r.error);
    r.onsuccess = () => {
      const db = r.result, end = (fn, x) => { db.close(); fn(x); };
      try {
        const t = db.transaction("kept", create ? "readwrite" : "readonly"), got = use(t.objectStore("kept"));
        t.oncomplete = () => end(ok, got.map(x => x.result)); t.onabort = () => end(no, t.error);
      } catch (e) { end(no, e); }
    };
  });
}
const readKept = (...keys) => openKept(s => keys.map(k => s.get(k)), false);
// pick 在寫入的當下才取資料。聊天紀錄很大，存著的不是同一份時才重寫，所以開了兩個分頁也不會混在一起
const writeKept = pick => openKept(s => {
  const {id, chat, work} = pick(), old = s.get("id");
  old.onsuccess = () => { if (old.result !== id) { s.put(id, "id"); s.put(chat, "chat"); } };
  return [s.put(work, "work")];
}, true);
const dropKept = () => new Promise((ok, no) => { const r = indexedDB.deleteDatabase(KEEP_DB); r.onsuccess = () => ok(); r.onerror = () => no(r.error); });
