/*
 Sequence items:
  - { type: "ok", id: "modalOk", message: "Some text" }
  - { type: "password", id: "modal1", password: "letmein1" }
*/
const SEQUENCE = [
  { type: "ok", id: "modalOk", message: "Welcome — tap OK to start." },
  { type: "password", id: "modal1", password: "letmein1" },
  { type: "password", id: "modal2", password: "letmein2" },
  { type: "ok", id: "modalOk", message: "One more step — tap OK to continue." },
  { type: "password", id: "modal3", password: "finalpass" },
  { type: "ok", id: "modalOk", message: "All done. Thank you!" }
];

let currentIndex = -1;
let activeCleanup = null;

document.addEventListener("DOMContentLoaded", () => {
  const startBtn = document.getElementById("start");
  if (startBtn) startBtn.addEventListener("click", () => startSequence(0));
  // auto-start for preview:
  startSequence(0);
});

function startSequence(start = 0) {
  currentIndex = Math.max(0, start - 1);
  showNext();
}

function showNext() {
  // cleanup previous modal
  if (typeof activeCleanup === "function") {
    try { activeCleanup(); } catch (e) { /* ignore */ }
    activeCleanup = null;
  }

  currentIndex += 1;
  if (currentIndex >= SEQUENCE.length) {
    setTimeout(() => alert("Sequence completed."), 10);
    return;
  }

  const cfg = SEQUENCE[currentIndex];
  if (!cfg || !cfg.id) {
    showNext();
    return;
  }

  if (cfg.type === "ok") {
    showOkStep(cfg, showNext);
  } else if (cfg.type === "password") {
    showPasswordStep(cfg, showNext);
  } else {
    // unknown -> skip
    showNext();
  }
}

/* helpers to show/hide and ensure only one modal visible */
function showModal(modal) {
  hideAllModals();
  if (!modal) return;
  modal.classList.add("visible");
  modal.setAttribute("aria-hidden", "false");
}
function hideModal(modal) {
  if (!modal) return;
  modal.classList.remove("visible", "shake");
  modal.setAttribute("aria-hidden", "true");
}
function hideAllModals() {
  document.querySelectorAll(".modal.visible").forEach(m => {
    m.classList.remove("visible", "shake");
    m.setAttribute("aria-hidden", "true");
  });
}

/* OK-only modal */
function showOkStep(cfg, next) {
  const modal = document.getElementById(cfg.id);
  if (!modal) { next(); return; }
  const title = modal.querySelector("#okTitle") || modal.querySelector("h2");
  const okBtn = modal.querySelector("#okOnlyBtn");
  if (title) title.textContent = cfg.message || "OK";

  showModal(modal);

  // block Escape while visible
  function blockEsc(e) { if (e.key === "Escape") e.preventDefault(); }
  document.addEventListener("keydown", blockEsc, { capture: true });

  function overlayHandler(ev) { if (ev.target === modal) ev.stopPropagation(); }
  modal.addEventListener("click", overlayHandler);

  function onOk() {
    cleanup();
    next();
  }
  function cleanup() {
    hideModal(modal);
    document.removeEventListener("keydown", blockEsc, { capture: true });
    modal.removeEventListener("click", overlayHandler);
    if (okBtn) okBtn.removeEventListener("click", onOk);
    activeCleanup = null;
  }

  if (okBtn) okBtn.addEventListener("click", onOk);
  activeCleanup = cleanup;
}

/* Password modal (loops until correct password) */
function showPasswordStep(cfg, next) {
  const modal = document.getElementById(cfg.id);
  if (!modal) { next(); return; }
  const form = modal.querySelector(".pwdForm");
  const input = form ? form.querySelector(".pwd") : null;
  const msg = form ? form.querySelector(".msg") : null;
  const yesBtn = form ? form.querySelector(".yesBtn") : null;
  const noBtn = form ? form.querySelector(".noBtn") : null;

  // safety: if required elements missing, skip step
  if (!form || !input || !msg) {
    console.warn("Missing elements for", cfg.id);
    next();
    return;
  }

  showModal(modal);
  input.value = "";
  msg.textContent = "";
  input.focus();

  function blockEsc(e) { if (e.key === "Escape") e.preventDefault(); }
  document.addEventListener("keydown", blockEsc, { capture: true });

  function overlayHandler(ev) {
    if (ev.target === modal) {
      ev.stopPropagation();
      input.focus();
    }
  }
  modal.addEventListener("click", overlayHandler);

  function cleanupAndContinue() {
    hideModal(modal);
    document.removeEventListener("keydown", blockEsc, { capture: true });
    modal.removeEventListener("click", overlayHandler);
    if (yesBtn) yesBtn.removeEventListener("click", onYes);
    if (noBtn) noBtn.removeEventListener("click", onNo);
    form.onsubmit = null;
    activeCleanup = null;
    next();
  }

  form.onsubmit = (ev) => {
    ev.preventDefault();
    const val = input.value || "";
    if (val === cfg.password) {
      cleanupAndContinue();
    } else {
      msg.textContent = "Wrong password. Try again.";
      animateShake(modal);
      input.value = "";
      input.focus();
    }
  };

  function onYes() {
    msg.textContent = "You chose: Yes. Password required to exit.";
    animateShake(modal);
    input.focus();
  }
  function onNo() {
    msg.textContent = "You chose: No. Password required to exit.";
    animateShake(modal);
    input.focus();
  }

  if (yesBtn) yesBtn.addEventListener("click", onYes);
  if (noBtn) noBtn.addEventListener("click", onNo);

  activeCleanup = () => {
    // if sequence moves forward externally, call this to remove listeners
    try {
      form.onsubmit = null;
      if (yesBtn) yesBtn.removeEventListener("click", onYes);
      if (noBtn) noBtn.removeEventListener("click", onNo);
      document.removeEventListener("keydown", blockEsc, { capture: true });
      modal.removeEventListener("click", overlayHandler);
    } catch (e) { /* ignore */ }
    hideModal(modal);
  };
}

function animateShake(el) {
  if (!el) return;
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}