const root = document.documentElement;
const themeToggle = document.getElementById("themeToggle");

/* Theme — restore the saved choice or follow the system preference. */
function applyTheme(theme) {
  root.dataset.theme = theme;
  if (themeToggle) {
    themeToggle.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
    );
  }
}

let savedTheme = null;
try {
  savedTheme = localStorage.getItem("portfolio-theme");
} catch (error) {
  /* Storage may be unavailable in private browsing. */
}

if (savedTheme === "dark" || savedTheme === "light") {
  applyTheme(savedTheme);
} else if (
  window.matchMedia &&
  window.matchMedia("(prefers-color-scheme: dark)").matches
) {
  applyTheme("dark");
} else {
  applyTheme("light");
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    try {
      localStorage.setItem("portfolio-theme", nextTheme);
    } catch (error) {
      /* Ignore storage errors. */
    }
  });
}

/* Mobile navigation */
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("nav-links");

function setMenu(open) {
  if (!navToggle || !navLinks) return;
  navLinks.classList.toggle("is-open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    setMenu(navToggle.getAttribute("aria-expanded") !== "true");
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 760) setMenu(false);
  });
}

/* Highlight the top-level section currently in view */
const navAnchors = navLinks ? Array.from(navLinks.querySelectorAll("a")) : [];
const sections = Array.from(
  document.querySelectorAll("main > section[id], main > article[id]")
);

if ("IntersectionObserver" in window && navAnchors.length) {
  const activeObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const targetId = entry.target.id;
        const matches = (anchor) => {
          const href = anchor.getAttribute("href") || "";
          return href === `#${targetId}` || href.endsWith(`#${targetId}`);
        };

        if (!navAnchors.some(matches)) return;

        navAnchors.forEach((anchor) => {
          anchor.classList.toggle("is-active", matches(anchor));
          if (matches(anchor)) {
            anchor.setAttribute("aria-current", "page");
          } else {
            anchor.removeAttribute("aria-current");
          }
        });
      });
    },
    { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
  );

  sections.forEach((section) => activeObserver.observe(section));
}

/* Gentle scroll-in reveals */
const revealItems = document.querySelectorAll(".reveal");
const reduceMotion =
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if ("IntersectionObserver" in window && !reduceMotion) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12 }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

/* Current year in the footer */
const yearElement = document.getElementById("year");
if (yearElement) yearElement.textContent = new Date().getFullYear();

/* Copy-email feedback (only on pages that have the button) */
const toast = document.getElementById("toast");
const emailLink = document.getElementById("emailLink");
const copyEmail = document.getElementById("copyEmail");

if (toast && emailLink && copyEmail) {
  let toastTimer;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  copyEmail.addEventListener("click", async () => {
    const email = emailLink.textContent.trim();

    try {
      await navigator.clipboard.writeText(email);
      showToast("Email copied to clipboard");
    } catch (error) {
      const temporaryInput = document.createElement("textarea");
      temporaryInput.value = email;
      temporaryInput.setAttribute("readonly", "");
      temporaryInput.style.position = "fixed";
      temporaryInput.style.opacity = "0";
      document.body.appendChild(temporaryInput);
      temporaryInput.select();

      try {
        document.execCommand("copy");
        showToast("Email copied to clipboard");
      } catch (copyError) {
        showToast("Couldn’t copy — please select the email");
      }

      temporaryInput.remove();
    }
  });
}

/* Project detail dialog (only on the home page) */
const projectDetails = {
  studio: {
    eyebrow: "Web · Concept",
    title: "Studio Landing Page",
    text: "A calm one-page home for a fictional creative studio, designed to feel welcoming without getting in the way.",
    points: [
      "Built a responsive layout with CSS Grid and flexible type",
      "Used a restrained palette and generous whitespace",
      "Added subtle hover states and accessible navigation",
    ],
  },
  focus: {
    eyebrow: "Tool · Concept",
    title: "Focus Timer",
    text: "A small browser timer for focused work sessions, with gentle visual feedback instead of loud alerts.",
    points: [
      "Handled start, pause, and reset states in vanilla JavaScript",
      "Kept the interface clear and keyboard friendly",
      "Respected reduced-motion preferences",
    ],
  },
  notes: {
    eyebrow: "App · Concept",
    title: "Notes, Simply",
    text: "A lightweight notes space that saves to the browser so thoughts stay close at hand between visits.",
    points: [
      "Created and edited notes with local storage persistence",
      "Added simple search and a clean empty state",
      "Focused on fast, uncluttered interaction",
    ],
  },
};

const modal = document.getElementById("projectModal");
let closeModal = () => {};

if (modal) {
  const modalEyebrow = document.getElementById("modalEyebrow");
  const modalTitle = document.getElementById("modalTitle");
  const modalText = document.getElementById("modalText");
  const modalPoints = document.getElementById("modalPoints");
  const modalClose = modal.querySelector(".modal__close");
  let lastFocusedElement = null;

  function openProject(key) {
    const project = projectDetails[key];
    if (!project) return;

    modalEyebrow.textContent = project.eyebrow;
    modalTitle.textContent = project.title;
    modalText.textContent = project.text;
    modalPoints.replaceChildren(
      ...project.points.map((point) => {
        const item = document.createElement("li");
        item.textContent = point;
        return item;
      })
    );

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    modalClose.focus();
  }

  closeModal = function () {
    if (!modal.classList.contains("is-open")) return;

    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");

    if (lastFocusedElement) lastFocusedElement.focus();
  };

  document.querySelectorAll("[data-project]").forEach((button) => {
    button.addEventListener("click", () => {
      lastFocusedElement = button;
      openProject(button.dataset.project);
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach((element) => {
    element.addEventListener("click", closeModal);
  });

  /* Keep keyboard focus inside the open dialog. */
  modal.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;

    const focusable = Array.from(
      modal.querySelectorAll(
        "button, [href], input, textarea, [tabindex]:not([tabindex='-1'])"
      )
    ).filter((element) => !element.hasAttribute("disabled"));

    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

/* Escape closes the modal or the mobile menu. */
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  closeModal();
  setMenu(false);
});
