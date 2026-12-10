// Language: ?lang= > saved choice > browser language. English is the no-JS default.
// The home page has one URL per language (/ and /tr/, data-url-* on <html>); the other pages switch in place.
(function () {
  var d = document.documentElement;
  var fixed = d.classList.contains("tr") ? "tr" : null; // /tr/ is prebuilt Turkish
  function go(l) {
    var u = d.getAttribute("data-url-" + l);
    if (u) location.replace(u + location.hash);
    return !!u;
  }
  function get() {
    if (fixed) return fixed;
    var q = new URLSearchParams(location.search).get("lang");
    if (q === "tr" || q === "en") return q;
    try { var s = localStorage.getItem("ge-lang"); if (s) return s; } catch (e) {}
    return /^tr\b/i.test(navigator.language || "") ? "tr" : "en";
  }
  function set(l, save) {
    d.classList.toggle("tr", l === "tr");
    d.lang = l;
    if (save) try { localStorage.setItem("ge-lang", l); } catch (e) {}
    document.querySelectorAll("[data-alt-tr]").forEach(function (el) {
      if (!el.dataset.altEn) el.dataset.altEn = el.alt;
      el.alt = l === "tr" ? el.dataset.altTr : el.dataset.altEn;
    });
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.value === l));
    });
    var t = d.getAttribute("data-title-" + l);
    if (t) document.title = t;
    // pause the video of the hidden language
    document.querySelectorAll("video").forEach(function (v) { if (!v.offsetParent) v.pause(); });
  }
  if (get() === "tr" && !fixed && go("tr")) return;
  set(get(), false);
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var IO = "IntersectionObserver" in window;
  if (IO) d.classList.add("js");

  function countUp(b) {
    var end = +b.dataset.count, suf = b.dataset.suffix || "", t0 = performance.now();
    (function step(t) {
      var k = Math.min(1, (t - t0) / 1200);
      b.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suf;
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  document.addEventListener("DOMContentLoaded", function () {
    set(d.lang, false);
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.addEventListener("click", function () {
        try { localStorage.setItem("ge-lang", b.value); } catch (e) {}
        if (!go(b.value)) set(b.value, true);
      });
    });
    if (!IO) return;

    // Looping gameplay videos: play only while visible, never with reduced motion (then show controls instead).
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && v.offsetParent) { var p = v.play(); if (p) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.2 });
    document.querySelectorAll("video.loop").forEach(function (v) {
      if (calm) v.controls = true; else vio.observe(v);
    });

    // Scroll reveal with a small stagger among siblings.
    var sel = "section .title, .eyebrow, .facts li, .replay, .step, .chips li, .feature, .mini > div, .rail figure, .video, .contact > *, details";
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        e.target.querySelectorAll("[data-count]").forEach(function (b) { if (!calm) countUp(b); });
        rio.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    document.querySelectorAll(sel).forEach(function (el) {
      if (el.closest(".hero")) return;
      var sib = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.matches(sel); });
      el.style.setProperty("--d", Math.min(sib.indexOf(el), 6));
      el.classList.add("reveal");
      rio.observe(el);
    });
  });
})();
