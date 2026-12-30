/* currency docs — tiny, dependency-free enhancements */
(function () {
  "use strict";

  var isSpanish = document.documentElement.lang === "es";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Language switch: slide the active pill to the target, then navigate
  var langSwitch = document.querySelector(".lang-switch");
  if (langSwitch) {
    var langLinks = Array.prototype.slice.call(langSwitch.querySelectorAll("a"));
    var currentLang = langSwitch.querySelector('a[aria-current="true"]');
    if (currentLang) {
      langSwitch.setAttribute("data-active", currentLang.getAttribute("lang"));
    }

    var switching = false;
    langLinks.forEach(function (link) {
      link.addEventListener("click", function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
          return;
        }
        if (link.getAttribute("aria-current") === "true") {
          event.preventDefault();
          return;
        }
        event.preventDefault();
        if (switching) return;
        switching = true;

        langLinks.forEach(function (item) {
          item.removeAttribute("aria-current");
        });
        link.setAttribute("aria-current", "true");
        langSwitch.setAttribute("data-active", link.getAttribute("lang"));

        var href = link.href;
        if (reduceMotion) {
          window.location.href = href;
          return;
        }
        window.setTimeout(function () {
          window.location.href = href;
        }, 260);
      });
    });
  }

  // Mobile navigation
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

  // Blood syntax highlighting for <code data-lang="blood">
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

  document.querySelectorAll('code[data-lang="blood"]').forEach(function (el) {
    if (el.closest("[data-no-highlight]")) return;
    el.innerHTML = highlight(el.textContent);
  });

  // Copy buttons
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

  document.querySelectorAll("[data-copy-code]").forEach(function (button) {
    button.addEventListener("click", function () {
      var scope = button.closest(".code-panel, .install-bar, .cta-panel");
      var target = scope ? scope.querySelector("pre code, .install-cmd") : null;
      var text = target ? target.textContent : "";
      if (!text) return;
      var previous = button.textContent;
      copyText(text.trim()).then(function (ok) {
        if (!ok) selectContents(target);
        button.textContent = ok
          ? (isSpanish ? "copiado" : "copied")
          : (isSpanish ? "pulsa ctrl+c" : "press ctrl+c");
        if (ok) button.setAttribute("data-copied", "");
        window.setTimeout(function () {
          button.textContent = previous;
          button.removeAttribute("data-copied");
        }, 1800);
      });
    });
  });

  // Heading anchor links on docs pages
  document.querySelectorAll(".prose h2[id], .prose h3[id]").forEach(function (heading) {
    var link = document.createElement("a");
    link.className = "anchor";
    link.href = "#" + heading.id;
    link.setAttribute("aria-label", (isSpanish ? "Enlace a " : "Link to ") + heading.textContent);
    link.textContent = "#";
    heading.insertBefore(link, heading.firstChild);
  });

  // Collapse secondary sidebar groups on small screens; keep them open on desktop
  var sideDetails = document.querySelectorAll(".side-details");
  if (sideDetails.length && window.matchMedia) {
    var mobileQuery = window.matchMedia("(max-width: 760px)");
    var syncSideDetails = function (event) {
      sideDetails.forEach(function (detail) {
        detail.open = !event.matches;
      });
    };
    syncSideDetails(mobileQuery);
    if (mobileQuery.addEventListener) {
      mobileQuery.addEventListener("change", syncSideDetails);
    } else if (mobileQuery.addListener) {
      mobileQuery.addListener(syncSideDetails);
    }
  }

  // Highlight current section in the sidebar while scrolling
  var sideLinks = Array.prototype.slice.call(document.querySelectorAll('.sidebar a[href^="#"]'));
  if (sideLinks.length && "IntersectionObserver" in window) {
    var byId = {};
    sideLinks.forEach(function (link) {
      byId[link.getAttribute("href").slice(1)] = link;
    });
    var headings = Object.keys(byId)
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        sideLinks.forEach(function (link) { link.classList.remove("active"); });
        var active = byId[entry.target.id];
        if (active) active.classList.add("active");
      });
    }, { rootMargin: "-90px 0px -70% 0px", threshold: 0 });
    headings.forEach(function (heading) { observer.observe(heading); });
  }
})();
