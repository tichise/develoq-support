// App Storeで公開したら、ここにアプリのURLを入れる。全部のボタンがダウンロードのリンクに変わる。
const APP_STORE_URL = "";

(() => {
  // 読み込まれたときの ?v= を写真にも付け、古い写真がブラウザに残らないようにする
  const VERSION = new URL(document.currentScript.src).search;

  // ---- 日本語と英語の切り替え。選んだ言語を覚え、選んでいなければ端末の言語に合わせる ----
  const KEY = "develoq.lang";
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const saved = localStorage.getItem(KEY);
  // 画面に出る前に決め、違う言語がちらつかないようにする
  root.lang = saved === "ja" || saved === "en" ? saved : /^ja\b/i.test(navigator.language || "ja") ? "ja" : "en";

  function applyLang(lang) {
    root.lang = lang;
    document.title = document.querySelector("title").dataset[lang];
    document.querySelectorAll(".langs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    showNote();
  }

  // ---- 1画面目: 開くと左から現像され、その後は動かして比べられる ----
  function startCompare() {
    const box = document.getElementById("compare");
    if (!box) return;
    const input = box.querySelector("input");
    const set = (x) => { box.style.setProperty("--x", x + "%"); input.value = x; };
    let isTouched = false;
    input.addEventListener("input", () => { isTouched = true; box.style.setProperty("--x", input.value + "%"); });
    const rest = innerWidth > 760 ? 72 : 84; // 狭い画面では、文字に線が重ならない位置で止める
    if (calm) return set(rest);
    const ready = Promise.all([...box.querySelectorAll("img")].map((i) => i.decode().catch(() => {})));
    ready.then(() => {
      let start;
      const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
      const step = (now) => {
        if (isTouched) return;
        start ??= now + 350;
        const t = Math.min(1, Math.max(0, (now - start) / 1900));
        set(rest * ease(t));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  // ---- まとめて現像: 選んだフィルムを、9枚に続けてかける ----
  let picked = null;
  let turn = 0;

  function showNote() {
    const note = document.getElementById("note");
    if (note && picked) note.textContent = picked.dataset[root.lang];
  }

  async function pick(can) {
    const mine = ++turn;
    picked = can;
    document.querySelectorAll(".can").forEach((c) => c.setAttribute("aria-pressed", c === can));
    showNote();
    // 棚だけを横に動かし、選んだ缶を真ん中に出す。ページは動かさない
    const shelf = document.querySelector(".shelf");
    const gap = can.getBoundingClientRect().left + can.offsetWidth / 2 - shelf.getBoundingClientRect().left - shelf.clientWidth / 2;
    shelf.scrollBy({ left: gap, behavior: calm ? "auto" : "smooth" });
    const url = `images/sheet-${can.dataset.film}.webp${VERSION}`;
    const image = new Image();
    image.src = url;
    try { await image.decode(); } catch { return; }
    if (mine !== turn) return;
    document.querySelectorAll(".frame").forEach((frame, i) => {
      const layer = document.createElement("div");
      layer.style.backgroundImage = `url(${url})`;
      layer.style.backgroundPosition = `${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%`;
      frame.append(layer);
      const clean = () => { while (frame.firstChild !== layer && layer.parentNode) frame.firstChild.remove(); };
      if (calm || frame.children.length === 1) return clean();
      layer.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
        { duration: 520, delay: i * 55, easing: "cubic-bezier(.65,0,.2,1)", fill: "backwards" }).finished.then(clean, () => {});
    });
  }

  function startBatch() {
    const sheet = document.getElementById("sheet");
    if (!sheet) return;
    const cans = [...document.querySelectorAll(".can")];
    let isTouched = false;
    cans.forEach((can) => can.addEventListener("click", () => {
      isTouched = true;
      pick(can);
    }));
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      if (!isTouched) pick(cans[0]);
    }, { rootMargin: "600px" });
    near.observe(sheet);
    // 見えたら、1本目を自動でかけて見せる
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      setTimeout(() => { if (!isTouched) pick(document.querySelector('[data-film="slr"]')); }, 600);
    }, { threshold: 0.6 });
    seen.observe(sheet);
  }

  // ---- 押している間だけ、オリジナル ----
  function startHold() {
    const photo = document.getElementById("hold-photo");
    if (!photo) return;
    const set = (on) => photo.setAttribute("aria-pressed", on);
    photo.addEventListener("pointerdown", () => set(true));
    ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((n) => photo.addEventListener(n, () => set(false)));
    photo.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") set(true); });
    photo.addEventListener("keyup", () => set(false));
    photo.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyLang(root.lang);
    document.querySelectorAll(".langs button").forEach((b) => b.addEventListener("click", () => {
      localStorage.setItem(KEY, b.dataset.lang);
      applyLang(b.dataset.lang);
    }));
    if (APP_STORE_URL) document.querySelectorAll(".store").forEach((a) => { a.href = APP_STORE_URL; });
    startCompare();
    startBatch();
    startHold();
  });
})();
