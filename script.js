// 日本語と英語の切り替え。選んだ言語を覚え、選んでいなければ端末の言語に合わせる。
(() => {
  const KEY = "develoq.lang";
  const root = document.documentElement;

  function initial() {
    const saved = localStorage.getItem(KEY);
    if (saved === "ja" || saved === "en") return saved;
    return /^ja\b/i.test(navigator.language || "ja") ? "ja" : "en";
  }

  function apply(lang) {
    root.lang = lang;
    document.title = document.querySelector("title").dataset[lang];
    document.querySelectorAll(".lang-toggle button").forEach((button) => {
      const isActive = button.dataset.lang === lang;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", isActive);
    });
  }

  // 画面に出る前に決め、違う言語がちらつかないようにする
  root.lang = initial();

  document.addEventListener("DOMContentLoaded", () => {
    apply(root.lang);
    document.querySelectorAll(".lang-toggle button").forEach((button) => {
      button.addEventListener("click", () => {
        localStorage.setItem(KEY, button.dataset.lang);
        apply(button.dataset.lang);
      });
    });

    const nav = document.getElementById("nav");
    if (!nav) return;
    const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  });
})();
