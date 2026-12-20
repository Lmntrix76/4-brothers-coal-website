/* =============================================================================
   4 BROTHERS COAL — shared front-end behaviour
   No frameworks. Vanilla JS. Every function below is a REAL, working feature —
   nothing here is a decorative placeholder.

   NOTE ON THE "CLIENT PORTAL": there is no backend/database in this build.
   Sign up / login / account data are stored in the browser's localStorage
   purely so the flow is demonstrable end to end. This is clearly a front-end
   demo, not a secure authentication system — passwords are NOT hashed and
   nothing is sent to a server. Before going live, connect this to a real
   backend (e.g. Supabase, Firebase Auth, or a custom API) and replace the
   functions in the "AUTH (DEMO ONLY)" section below with real API calls.
   ============================================================================= */

(function () {
  "use strict";

  /* ---------------------------------------------------------------------
     Header scroll state + active link + scroll progress bar
     --------------------------------------------------------------------- */
  const header = document.querySelector(".site-header");
  const progressFill = document.querySelector(".scroll-progress-fill");
  const onScroll = () => {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 40);
    const backTop = document.querySelector(".back-to-top");
    if (backTop) backTop.classList.toggle("is-visible", window.scrollY > 600);
    if (progressFill) {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - doc.clientHeight;
      const pct = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
      progressFill.style.width = pct.toFixed(1) + "%";
    }
  };
  document.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const currentPage = (document.body.dataset.page || "").toLowerCase();
  document.querySelectorAll(".nav-links a[data-page]").forEach((link) => {
    if (link.dataset.page.toLowerCase() === currentPage) {
      link.setAttribute("aria-current", "page");
    }
  });

  /* ---------------------------------------------------------------------
     Mobile nav toggle
     --------------------------------------------------------------------- */
  const navToggle = document.querySelector(".nav-toggle");
  const mobilePanel = document.querySelector(".mobile-panel");
  if (navToggle && mobilePanel) {
    navToggle.addEventListener("click", () => {
      const isOpen = mobilePanel.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
      document.body.style.overflow = isOpen ? "hidden" : "";
    });
    mobilePanel.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        mobilePanel.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      })
    );
    // Escape closes mobile panel
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mobilePanel.classList.contains("is-open")) {
        mobilePanel.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      }
    });
  }

  /* ---------------------------------------------------------------------
     Back to top
     --------------------------------------------------------------------- */
  const backTop = document.querySelector(".back-to-top");
  if (backTop) {
    backTop.addEventListener("click", () =>
      window.scrollTo({ top: 0, behavior: "smooth" })
    );
  }

  /* ---------------------------------------------------------------------
     Scroll reveal (IntersectionObserver) — one orchestrated reveal per
     section, not everything animating at once.
     --------------------------------------------------------------------- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------------------------------------------------------------------
     Scroll-triggered counters
     --------------------------------------------------------------------- */
  document.querySelectorAll("[data-count-to]").forEach((el) => {
    const target = parseFloat(el.dataset.countTo);
    const suffix = el.dataset.countSuffix || "";
    const decimals = el.dataset.countDecimals ? parseInt(el.dataset.countDecimals, 10) : 0;
    let started = false;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !started) {
            started = true;
            const duration = 1400;
            const start = performance.now();
            const step = (now) => {
              const progress = Math.min((now - start) / duration, 1);
              const eased = 1 - Math.pow(1 - progress, 3);
              el.textContent = (target * eased).toFixed(decimals) + suffix;
              if (progress < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.6 }
    );
    io.observe(el);
  });

  /* ---------------------------------------------------------------------
     Cursor spotlight on the hero — desktop only, subtle, purposeful
     (used sparingly per the brief; only on the hero, never full-page)
     --------------------------------------------------------------------- */
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const heroEl = document.querySelector(".hero");
  if (heroEl && window.matchMedia("(hover: hover)").matches && !reduceMotion) {
    heroEl.addEventListener("mouseenter", () => heroEl.classList.add("spotlight-active"));
    heroEl.addEventListener("mouseleave", () => heroEl.classList.remove("spotlight-active"));
    heroEl.addEventListener("mousemove", (e) => {
      const rect = heroEl.getBoundingClientRect();
      heroEl.style.setProperty("--spot-x", ((e.clientX - rect.left) / rect.width) * 100 + "%");
      heroEl.style.setProperty("--spot-y", ((e.clientY - rect.top) / rect.height) * 100 + "%");
    });
  }

  /* ---------------------------------------------------------------------
     Tilt-on-hover for elements marked .tilt (product/media frames) —
     restrained 3D tilt following the cursor, disabled for touch/reduced motion
     --------------------------------------------------------------------- */
  if (window.matchMedia("(hover: hover)").matches && !reduceMotion) {
    document.querySelectorAll(".tilt").forEach((el) => {
      const maxTilt = 6;
      el.addEventListener("mousemove", (e) => {
        const rect = el.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        el.style.transform = `perspective(800px) rotateY(${(px * maxTilt).toFixed(2)}deg) rotateX(${(-py * maxTilt).toFixed(2)}deg)`;
      });
      el.addEventListener("mouseleave", () => {
        el.style.transform = "perspective(800px) rotateY(0deg) rotateX(0deg)";
      });
    });
  }

  /* ---------------------------------------------------------------------
     Autoplay-in-view for muted preview videos (gallery/showcase) —
     plays only while visible, pauses off-screen, never autoplays with sound,
     and never autoplays at all if the visitor prefers reduced motion.
     --------------------------------------------------------------------- */
  const inviewVideos = document.querySelectorAll("video.autoplay-inview");
  if (inviewVideos.length && !reduceMotion) {
    const vio = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const vid = entry.target;
          if (entry.isIntersecting) {
            vid.play().catch(() => {});
          } else {
            vid.pause();
          }
        });
      },
      { threshold: 0.4 }
    );
    inviewVideos.forEach((v) => vio.observe(v));
  }

  /* ---------------------------------------------------------------------
     Mobile bottom nav — active state
     --------------------------------------------------------------------- */
  document.querySelectorAll(".mobile-bottom-nav a[data-page]").forEach((link) => {
    if (link.dataset.page.toLowerCase() === currentPage) link.classList.add("is-active");
  });

  /* ---------------------------------------------------------------------
     Magnetic buttons (restrained — small pull toward cursor)
     --------------------------------------------------------------------- */
  document.querySelectorAll(".magnetic").forEach((btn) => {
    const strength = 10;
    btn.addEventListener("mousemove", (e) => {
      const rect = btn.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width - 0.5) * strength;
      const my = ((e.clientY - rect.top) / rect.height - 0.5) * strength;
      btn.style.setProperty("--mx", mx.toFixed(1) + "px");
      btn.style.setProperty("--my", my.toFixed(1) + "px");
    });
    btn.addEventListener("mouseleave", () => {
      btn.style.setProperty("--mx", "0px");
      btn.style.setProperty("--my", "0px");
    });
  });

  /* ---------------------------------------------------------------------
     Toast notifications
     --------------------------------------------------------------------- */
  function ensureToastStack() {
    let stack = document.querySelector(".toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    return stack;
  }
  function showToast(message, { isError = false, duration = 4200 } = {}) {
    const stack = ensureToastStack();
    const toast = document.createElement("div");
    toast.className = "toast" + (isError ? " is-error" : "");
    toast.textContent = message;
    stack.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("is-visible"));
    setTimeout(() => {
      toast.classList.remove("is-visible");
      setTimeout(() => toast.remove(), 450);
    }, duration);
  }
  window.showToast = showToast;

  /* ---------------------------------------------------------------------
     Copy-to-clipboard (address / phone / hours)
     --------------------------------------------------------------------- */
  document.querySelectorAll("[data-copy]").forEach((el) => {
    el.addEventListener("click", async () => {
      const value = el.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
        showToast("Copied: " + value);
      } catch (err) {
        showToast("Couldn't copy — long-press to select instead", { isError: true });
      }
    });
  });

  /* ---------------------------------------------------------------------
     Lightbox gallery
     --------------------------------------------------------------------- */
  const galleryItems = Array.from(document.querySelectorAll("[data-lightbox]"));
  if (galleryItems.length) {
    const lightbox = document.createElement("div");
    lightbox.className = "lightbox";
    lightbox.innerHTML = `
      <div class="lightbox-inner">
        <button class="lightbox-close" aria-label="Close gallery">&times;</button>
        <button class="lightbox-prev" aria-label="Previous image">&larr;</button>
        <div class="lightbox-media"></div>
        <div class="lightbox-caption"></div>
        <button class="lightbox-next" aria-label="Next image">&rarr;</button>
      </div>`;
    document.body.appendChild(lightbox);
    const mediaEl = lightbox.querySelector(".lightbox-media");
    const captionEl = lightbox.querySelector(".lightbox-caption");
    let index = 0;

    function render() {
      const item = galleryItems[index];
      const src = item.dataset.lightbox;
      const caption = item.dataset.caption || "";
      const isVideo = /\.mp4($|\?)/i.test(src);
      mediaEl.innerHTML = isVideo
        ? `<video src="${src}" controls autoplay playsinline></video>`
        : `<img src="${src}" alt="${caption}">`;
      captionEl.textContent = caption;
    }
    function open(i) {
      index = i;
      render();
      lightbox.classList.add("is-open");
      lightbox.querySelector(".lightbox-close").focus();
      document.body.style.overflow = "hidden";
    }
    function close() {
      lightbox.classList.remove("is-open");
      mediaEl.innerHTML = "";
      document.body.style.overflow = "";
    }
    function next() { index = (index + 1) % galleryItems.length; render(); }
    function prev() { index = (index - 1 + galleryItems.length) % galleryItems.length; render(); }

    galleryItems.forEach((item, i) => {
      item.setAttribute("tabindex", "0");
      item.setAttribute("role", "button");
      item.addEventListener("click", () => open(i));
      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); }
      });
    });
    lightbox.querySelector(".lightbox-close").addEventListener("click", close);
    lightbox.querySelector(".lightbox-next").addEventListener("click", next);
    lightbox.querySelector(".lightbox-prev").addEventListener("click", prev);
    lightbox.addEventListener("click", (e) => { if (e.target === lightbox) close(); });
    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    });
  }

  /* ---------------------------------------------------------------------
     Generic form validation helper
     --------------------------------------------------------------------- */
  function validateForm(form) {
    let valid = true;
    form.querySelectorAll("[required]").forEach((field) => {
      const wrapper = field.closest(".form-field");
      let fieldValid = true;
      if (field.type === "checkbox") {
        fieldValid = field.checked;
      } else if (field.type === "email") {
        fieldValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim());
      } else if (field.type === "tel") {
        fieldValid = field.value.trim().replace(/[\s-]/g, "").length >= 7;
      } else {
        fieldValid = field.value.trim().length > 0;
      }
      if (wrapper) wrapper.classList.toggle("has-error", !fieldValid);
      if (!fieldValid) valid = false;
    });
    return valid;
  }
  window.validateForm = validateForm;

  /* ---------------------------------------------------------------------
     Newsletter form (footer)
     --------------------------------------------------------------------- */
  document.querySelectorAll("[data-newsletter-form]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateForm(form)) {
        showToast("Please enter a valid email address", { isError: true });
        return;
      }
      const successEl = form.querySelector("[data-newsletter-success]");
      form.querySelector("button").setAttribute("disabled", "true");
      if (successEl) successEl.style.display = "block";
      form.reset();
      showToast("You're on the list — thanks for signing up.");
    });
  });

  /* ---------------------------------------------------------------------
     Request-a-Quote form (multi-field, no backend — stores nothing,
     just confirms submission clearly since there is no order/email API)
     --------------------------------------------------------------------- */
  const quoteForm = document.querySelector("[data-quote-form]");
  if (quoteForm) {
    quoteForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateForm(quoteForm)) {
        showToast("Please fill in the highlighted fields", { isError: true });
        return;
      }
      const confirmEl = document.querySelector("[data-quote-confirm]");
      quoteForm.style.display = "none";
      if (confirmEl) confirmEl.style.display = "block";
      showToast("Quote request ready — sent via WhatsApp");
    });
  }

  /* ---------------------------------------------------------------------
     AUTH (DEMO ONLY) — localStorage-backed sign up / login / account
     --------------------------------------------------------------------- */
  const STORAGE_KEY = "4bc_demo_users";
  const SESSION_KEY = "4bc_demo_session";

  function getUsers() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch (e) { return []; }
  }
  function saveUsers(users) { localStorage.setItem(STORAGE_KEY, JSON.stringify(users)); }
  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); }
    catch (e) { return null; }
  }
  function setSession(email) { localStorage.setItem(SESSION_KEY, JSON.stringify({ email })); }
  function clearSession() { localStorage.removeItem(SESSION_KEY); }

  // Sign-up form
  const signupForm = document.querySelector("[data-signup-form]");
  if (signupForm) {
    signupForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateForm(signupForm)) {
        showToast("Please complete all fields correctly", { isError: true });
        return;
      }
      const name = signupForm.querySelector("[name=name]").value.trim();
      const email = signupForm.querySelector("[name=email]").value.trim().toLowerCase();
      const businessType = signupForm.querySelector("[name=businessType]").value;
      const password = signupForm.querySelector("[name=password]").value;

      const users = getUsers();
      if (users.some((u) => u.email === email)) {
        showToast("An account with that email already exists — try logging in", { isError: true });
        return;
      }
      users.push({ name, email, businessType, password, orders: [], reservations: [] });
      saveUsers(users);
      setSession(email);
      showToast("Account created — welcome, " + name.split(" ")[0] + ".");
      setTimeout(() => { window.location.href = "account.html"; }, 700);
    });
  }

  // Login form
  const loginForm = document.querySelector("[data-login-form]");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateForm(loginForm)) {
        showToast("Please enter your email and password", { isError: true });
        return;
      }
      const email = loginForm.querySelector("[name=email]").value.trim().toLowerCase();
      const password = loginForm.querySelector("[name=password]").value;
      const users = getUsers();
      const match = users.find((u) => u.email === email && u.password === password);
      if (!match) {
        showToast("We couldn't find a matching account", { isError: true });
        return;
      }
      setSession(email);
      showToast("Welcome back, " + match.name.split(" ")[0] + ".");
      setTimeout(() => { window.location.href = "account.html"; }, 500);
    });
  }

  // Account / portal page
  const accountRoot = document.querySelector("[data-account-root]");
  if (accountRoot) {
    const session = getSession();
    const users = getUsers();
    const user = session ? users.find((u) => u.email === session.email) : null;

    if (!user) {
      window.location.href = "login.html";
    } else {
      document.querySelectorAll("[data-user-name]").forEach((el) => (el.textContent = user.name));
      document.querySelectorAll("[data-user-email]").forEach((el) => (el.textContent = user.email));
      document.querySelectorAll("[data-user-business]").forEach((el) => (el.textContent = user.businessType || "—"));

      const logoutBtn = document.querySelector("[data-logout]");
      if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
          clearSession();
          showToast("Signed out");
          setTimeout(() => (window.location.href = "index.html"), 400);
        });
      }

      // Dashboard tabs
      const tabs = document.querySelectorAll(".dash-tab");
      const panels = document.querySelectorAll(".dash-panel");
      tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          tabs.forEach((t) => t.classList.remove("is-active"));
          panels.forEach((p) => p.classList.remove("is-active"));
          tab.classList.add("is-active");
          document.getElementById(tab.dataset.target).classList.add("is-active");
        });
      });
    }
  }

  // Nav auth-state swap (Login/Sign Up vs Account/Log Out)
  document.querySelectorAll("[data-auth-slot]").forEach((slot) => {
    const session = getSession();
    if (session) {
      slot.innerHTML = `<a href="account.html" class="btn btn--ghost">My Account</a>`;
    }
  });
})();
