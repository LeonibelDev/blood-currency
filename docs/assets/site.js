/* currency docs — tiny, dependency-free enhancements */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mobileQuery = window.matchMedia ? window.matchMedia("(max-width: 760px)") : null;
  var scrollObserver = null;
  var languageSwitching = false;

  function isSpanish() {
    return document.documentElement.lang === "es";
  }

  /* ── syntax highlighting ───────────────────────────── */

  function escapeHtml(text) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  var TOKEN_RE = /(\/\/[^\n]*)|("(?:\\.|[^"\\])*")|(\b(?:pub|priv|fn|struct|enum|const|let|match|if|else|for|in|while|return|continue|break|test|assert|needs|fails|from|namespace|use|mut|true|false)\b)|(\b(?:str|u8|u16|u32|u64|i64|f32|f64|bool|Option|Vec|Currency)\b)|(\b\d+(?:u8|u16|u32|u64|i64)?\b)/g;

  function highlight(source) {
    return escapeHtml(source).replace(TOKEN_RE, function (match, comment, string, keyword, type, number) {
      if (comment) return '<span class="tok-c">' + comment + "</span>";
      if (string) return '<span class="tok-s">' + string + "</span>";
      if (keyword) return '<span class="tok-k">' + keyword + "</span>";
      if (type) return '<span class="tok-t">' + type + "</span>";
      if (number) return '<span class="tok-n">' + number + "</span>";
      return match;
    });
  }

  function initHighlighting(root) {
    root.querySelectorAll('code[data-lang="blood"]').forEach(function (el) {
      if (el.closest("[data-no-highlight]")) return;
      if (el.getAttribute("data-highlighted") === "true") return;
      el.innerHTML = highlight(el.textContent);
      el.setAttribute("data-highlighted", "true");
    });
  }

  /* ── copy buttons ──────────────────────────────────── */

  function legacyCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function selectContents(target) {
    if (!target || !window.getSelection || !document.createRange) return;
    var selection = window.getSelection();
    if (!selection) return;
    var range = document.createRange();
    range.selectNodeContents(target);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function initCopyButtons(root) {
    root.querySelectorAll("[data-copy-code]").forEach(function (button) {
      button.addEventListener("click", function () {
        var scope = button.closest(".code-panel, .install-bar, .cta-panel");
        var target = scope ? scope.querySelector("pre code, .install-cmd") : null;
        var text = target ? target.textContent : "";
        if (!text) return;
        var previous = button.textContent;
        copyText(text.trim()).then(function (ok) {
          if (!ok) selectContents(target);
          button.textContent = ok
            ? (isSpanish() ? "copiado" : "copied")
            : (isSpanish() ? "pulsa ctrl+c" : "press ctrl+c");
          if (ok) button.setAttribute("data-copied", "");
          window.setTimeout(function () {
            button.textContent = previous;
            button.removeAttribute("data-copied");
          }, 1800);
        });
      });
    });
  }

  /* ── heading anchors & sidebar ─────────────────────── */

  function initHeadingAnchors(root) {
    root.querySelectorAll(".prose h2[id], .prose h3[id]").forEach(function (heading) {
      if (heading.querySelector(".anchor")) return;
      var link = document.createElement("a");
      link.className = "anchor";
      link.href = "#" + heading.id;
      link.setAttribute("aria-label", (isSpanish() ? "Enlace a " : "Link to ") + heading.textContent);
      link.textContent = "#";
      heading.insertBefore(link, heading.firstChild);
    });
  }

  function syncSideDetails() {
    var details = document.querySelectorAll(".side-details");
    details.forEach(function (detail) {
      detail.open = !mobileQuery || !mobileQuery.matches;
    });
  }

  function initSidebar() {
    syncSideDetails();

    if (scrollObserver) {
      scrollObserver.disconnect();
      scrollObserver = null;
    }

    var sideLinks = Array.prototype.slice.call(document.querySelectorAll('.sidebar a[href^="#"]'));
    if (!sideLinks.length || !("IntersectionObserver" in window)) return;

    var byId = {};
    sideLinks.forEach(function (link) {
      byId[link.getAttribute("href").slice(1)] = link;
    });
    var headings = Object.keys(byId)
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);

    scrollObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        sideLinks.forEach(function (link) { link.classList.remove("active"); });
        var active = byId[entry.target.id];
        if (active) active.classList.add("active");
      });
    }, { rootMargin: "-90px 0px -70% 0px", threshold: 0 });

    headings.forEach(function (heading) { scrollObserver.observe(heading); });
  }

  function initPageEnhancements(root) {
    initHighlighting(root);
    initCopyButtons(root);
    initHeadingAnchors(root);
    initSidebar();
  }

  /* ── mobile navigation ─────────────────────────────── */

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.hasAttribute("data-open");
      if (open) {
        nav.removeAttribute("data-open");
        toggle.setAttribute("aria-expanded", "false");
      } else {
        nav.setAttribute("data-open", "");
        toggle.setAttribute("aria-expanded", "true");
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.hasAttribute("data-open")) {
        nav.removeAttribute("data-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a") && nav.hasAttribute("data-open")) {
        nav.removeAttribute("data-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  if (mobileQuery) {
    if (mobileQuery.addEventListener) {
      mobileQuery.addEventListener("change", syncSideDetails);
    } else if (mobileQuery.addListener) {
      mobileQuery.addListener(syncSideDetails);
    }
  }

  /* ── language switch (in-place, switch-style transition) ── */

  var switchRoot = document.querySelector(".lang-switch");

  function setLanguageActive(lang) {
    if (!switchRoot) return;
    switchRoot.setAttribute("data-active", lang);
    switchRoot.querySelectorAll("a").forEach(function (link) {
      if (link.getAttribute("lang") === lang) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function syncLanguageSwitch(newSwitch) {
    if (!switchRoot || !newSwitch) return;
    switchRoot.setAttribute("aria-label", newSwitch.getAttribute("aria-label") || switchRoot.getAttribute("aria-label") || "");
    var currentLinks = switchRoot.querySelectorAll("a");
    var nextLinks = newSwitch.querySelectorAll("a");
    nextLinks.forEach(function (nextLink, index) {
      var currentLink = currentLinks[index];
      if (!currentLink) return;
      ["href", "lang", "hreflang"].forEach(function (attr) {
        var value = nextLink.getAttribute(attr);
        if (value !== null) currentLink.setAttribute(attr, value);
      });
      if (nextLink.hasAttribute("aria-current")) {
        currentLink.setAttribute("aria-current", nextLink.getAttribute("aria-current"));
      } else {
        currentLink.removeAttribute("aria-current");
      }
    });
    var active = newSwitch.getAttribute("data-active");
    if (active) switchRoot.setAttribute("data-active", active);
  }

  function languageFromPath(pathname) {
    return /(?:^|\/)es(?:\/|$)/.test(pathname) ? "es" : "en";
  }

  function syncHead(newDoc) {
    document.title = newDoc.title;
    [
      ['meta[name="description"]', "content"],
      ['meta[property="og:title"]', "content"],
      ['meta[property="og:description"]', "content"],
      ['meta[property="og:url"]', "content"],
      ['meta[property="og:locale"]', "content"],
      ['meta[property="og:locale:alternate"]', "content"],
      ['link[rel="canonical"]', "href"]
    ].forEach(function (pair) {
      var current = document.querySelector(pair[0]);
      var next = newDoc.querySelector(pair[0]);
      if (current && next) current.setAttribute(pair[1], next.getAttribute(pair[1]) || "");
    });
  }

  function swapContent(newDoc) {
    var currentMain = document.getElementById("main");
    var nextMain = newDoc.getElementById("main");
    if (currentMain && nextMain) {
      currentMain.replaceWith(document.importNode(nextMain, true));
    }

    var currentFooter = document.querySelector(".site-footer");
    var nextFooter = newDoc.querySelector(".site-footer");
    if (currentFooter && nextFooter) {
      currentFooter.replaceWith(document.importNode(nextFooter, true));
    }

    var currentSkip = document.querySelector(".skip-link");
    var nextSkip = newDoc.querySelector(".skip-link");
    if (currentSkip && nextSkip) currentSkip.textContent = nextSkip.textContent;

    var currentBrand = document.querySelector(".brand");
    var nextBrand = newDoc.querySelector(".brand");
    if (currentBrand && nextBrand) {
      currentBrand.setAttribute("aria-label", nextBrand.getAttribute("aria-label") || "currency");
      currentBrand.setAttribute("href", nextBrand.getAttribute("href") || "index.html");
    }

    if (nav) {
      var nextNav = newDoc.querySelector("#site-nav");
      if (nextNav) {
        nav.innerHTML = nextNav.innerHTML;
        nav.setAttribute("aria-label", nextNav.getAttribute("aria-label") || "Site");
        nav.removeAttribute("data-open");
      }
    }
    if (toggle) {
      var nextToggle = newDoc.querySelector(".nav-toggle");
      if (nextToggle) toggle.innerHTML = nextToggle.innerHTML;
      toggle.setAttribute("aria-expanded", "false");
    }
  }

  function animatePageIn() {
    if (reduceMotion) return;
    ["main", ".site-footer"].forEach(function (selector) {
      var el = selector === "main" ? document.getElementById("main") : document.querySelector(selector);
      if (!el) return;
      el.classList.remove("page-enter");
      void el.offsetWidth;
      el.classList.add("page-enter");
      window.setTimeout(function () { el.classList.remove("page-enter"); }, 320);
    });
  }

  function loadLanguagePage(url, options) {
    options = options || {};
    if (languageSwitching) return;
    languageSwitching = true;

    var targetLang = options.lang || languageFromPath(url);
    setLanguageActive(targetLang);
    if (!reduceMotion) document.documentElement.classList.add("lang-leaving");

    var fetchPage = fetch(url, { credentials: "same-origin" }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.text();
    });
    var minimum = reduceMotion
      ? Promise.resolve()
      : new Promise(function (resolve) { window.setTimeout(resolve, 190); });

    Promise.all([fetchPage, minimum]).then(function (results) {
      var newDoc = new DOMParser().parseFromString(results[0], "text/html");
      var newLang = newDoc.documentElement.getAttribute("lang") || targetLang;

      syncHead(newDoc);
      document.documentElement.setAttribute("lang", newLang);
      swapContent(newDoc);
      syncLanguageSwitch(newDoc.querySelector(".lang-switch"));

      if (options.push) {
        history.pushState({ lang: newLang }, "", url);
      }

      document.documentElement.classList.remove("lang-leaving");
      initPageEnhancements(document);
      animatePageIn();

      if (typeof options.scrollY === "number") {
        window.scrollTo(0, options.scrollY);
      }

      languageSwitching = false;
    }).catch(function () {
      document.documentElement.classList.remove("lang-leaving");
      window.location.href = url;
    });
  }

  if (switchRoot) {
    var currentSwitchLink = switchRoot.querySelector('a[aria-current="true"]');
    if (currentSwitchLink) {
      switchRoot.setAttribute("data-active", currentSwitchLink.getAttribute("lang"));
    }

    var prefetched = {};
    function prefetch(url) {
      if (!url || prefetched[url]) return;
      prefetched[url] = true;
      fetch(url, { credentials: "same-origin" }).catch(function () {});
    }

    switchRoot.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("pointerenter", function () { prefetch(link.href); });
      link.addEventListener("focus", function () { prefetch(link.href); });
    });

    switchRoot.addEventListener("click", function (event) {
      var link = event.target.closest("a");
      if (!link || !switchRoot.contains(link)) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
        return;
      }
      if (link.getAttribute("aria-current") === "true") {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      if (languageSwitching) return;

      var targetUrl = link.href + (window.location.hash || "");
      loadLanguagePage(targetUrl, {
        lang: link.getAttribute("lang"),
        push: true,
        scrollY: window.scrollY
      });
    });
  }

  window.addEventListener("popstate", function () {
    if (languageSwitching) return;
    loadLanguagePage(location.href, {
      lang: languageFromPath(location.pathname),
      push: false,
      scrollY: window.scrollY
    });
  });

  initPageEnhancements(document);
  syncSideDetails();
})();
