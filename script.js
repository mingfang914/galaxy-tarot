import { tarotCards } from "./data.js";
import { synth } from "./music.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = window.matchMedia("(pointer: coarse)").matches;

const state = {
  activeView: "home",
  activeCard: 0,
  atlasCard: 0,
  filteredCards: [...tarotCards],
  intention: "",
  selectedCards: [],
  ritualPool: [],
  soundOn: false,
  dialogTrigger: null,
  railDragging: false,
  railStartX: 0,
  railStartIndex: 0,
  dialogClosing: false
};

const elementThemes = {
  "Khí": ["#263b57", "#12101f", "rgba(132, 194, 224, 0.58)"],
  "Nước": ["#172d48", "#100b24", "rgba(78, 131, 211, 0.55)"],
  "Lửa": ["#573323", "#180c17", "rgba(223, 120, 76, 0.58)"],
  "Đất": ["#344035", "#130f18", "rgba(143, 171, 126, 0.5)"],
  "Lửa / Nước": ["#4a2940", "#111126", "rgba(196, 117, 176, 0.52)"]
};

const dom = {
  portal: document.getElementById("portal"),
  portalTime: document.getElementById("portal-time"),
  enterButton: document.getElementById("enter-btn"),
  portalCard: document.querySelector(".portal-card"),
  portalFoil: document.querySelector(".portal-card .foil"),
  soundButton: document.getElementById("sound-btn"),
  navButtons: document.querySelectorAll("[data-view]"),
  dockButtons: document.querySelectorAll(".dock-item"),
  views: document.querySelectorAll(".view"),
  transitionBlocks: document.querySelectorAll(".transition-veil i"),
  ambientField: document.querySelector(".ambient-field"),
  focusMount: document.querySelector(".focus-card-mount"),
  focusStage: document.getElementById("focus-stage"),
  focusNumber: document.getElementById("focus-number"),
  focusElement: document.getElementById("focus-element"),
  captionIndex: document.getElementById("caption-index"),
  captionTitle: document.getElementById("caption-title"),
  captionName: document.getElementById("caption-name"),
  arcRail: document.getElementById("arc-rail"),
  arcTrack: document.querySelector(".arc-track"),
  openActiveCard: document.getElementById("open-active-card"),
  intentionInput: document.getElementById("intention-input"),
  inputCount: document.querySelector(".input-count"),
  suggestionButtons: document.querySelectorAll("[data-prompt]"),
  beginRitual: document.getElementById("begin-ritual"),
  intentionPanel: document.getElementById("intention-panel"),
  selectionPanel: document.getElementById("selection-panel"),
  readingPanel: document.getElementById("reading-panel"),
  ritualDeck: document.getElementById("ritual-deck"),
  selectionCount: document.getElementById("selection-count"),
  readingQuestion: document.getElementById("reading-question"),
  readingCards: document.getElementById("reading-cards"),
  resetRitual: document.getElementById("reset-ritual"),
  progressSteps: document.querySelectorAll(".progress-step"),
  progressLines: document.querySelectorAll(".progress-line i"),
  searchInput: document.getElementById("search-input"),
  filterButtons: document.querySelectorAll(".filter-button"),
  atlasList: document.getElementById("atlas-list"),
  atlasPreviewMount: document.querySelector(".atlas-preview-mount"),
  previewIndex: document.getElementById("preview-index"),
  previewAstrology: document.getElementById("preview-astrology"),
  dialog: document.getElementById("card-dialog"),
  dialogPanel: document.querySelector(".dialog-panel"),
  dialogCloseButtons: document.querySelectorAll("[data-close-dialog]"),
  dialogMount: document.querySelector(".dialog-card-mount"),
  dialogObject: document.getElementById("dialog-object"),
  dialogKicker: document.getElementById("dialog-kicker"),
  dialogTitle: document.getElementById("dialog-title"),
  dialogName: document.getElementById("dialog-name"),
  dialogElement: document.getElementById("dialog-element"),
  dialogAstrology: document.getElementById("dialog-astrology"),
  dialogKeywords: document.getElementById("dialog-keywords"),
  dialogUpright: document.getElementById("dialog-upright"),
  dialogReversed: document.getElementById("dialog-reversed")
};

function pad(value) {
  return String(value).padStart(2, "0");
}

function getTheme(card) {
  return elementThemes[card.element] || elementThemes["Khí"];
}

function createCard(card, options = {}) {
  const theme = getTheme(card);
  const article = document.createElement(options.button ? "button" : "article");
  article.className = "tarot-card";
  article.dataset.cardId = card.id;
  article.style.setProperty("--card-tone-a", theme[0]);
  article.style.setProperty("--card-tone-b", theme[1]);
  article.style.setProperty("--card-glow", theme[2]);

  if (options.button) {
    article.type = "button";
    article.setAttribute("aria-label", `Mở lá ${card.nameVi}`);
  }

  const art = card.image
    ? `<div class="card-art has-image"><img src="${card.image}" alt="" draggable="false"></div>`
    : `<div class="card-art">
        <div class="star-field"></div>
        <div class="sigil"><i class="ph ${card.icon}" aria-hidden="true"></i></div>
      </div>`;

  article.innerHTML = `
    ${art}
    <div class="card-top"><span>${card.number}</span><span>${card.element}</span></div>
    <div class="card-bottom"><strong>${card.nameVi}</strong><span>${card.name}</span></div>
  `;

  if (!isTouch && !reduceMotion && !options.static) {
    article.addEventListener("pointermove", (event) => {
      const rect = article.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      gsap.to(article, {
        rotateY: x * 7,
        rotateX: y * -7,
        duration: 0.45,
        ease: "power3.out",
        transformPerspective: 900
      });
      article.style.setProperty("--foil-opacity", "0.75");
      article.style.setProperty("--foil-x", `${x * 110}%`);
    });
    article.addEventListener("pointerleave", () => {
      gsap.to(article, { rotateY: 0, rotateX: 0, duration: 0.55, ease: "power3.out" });
      article.style.setProperty("--foil-opacity", "0");
    });
  }

  return article;
}

class StarField {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.stars = [];
    this.pointer = { x: 0, y: 0 };
    this.frame = 0;
    this.resize = this.resize.bind(this);
    this.draw = this.draw.bind(this);
    window.addEventListener("resize", this.resize);
    if (!reduceMotion) {
      window.addEventListener("pointermove", (event) => {
        this.pointer.x = event.clientX / window.innerWidth - 0.5;
        this.pointer.y = event.clientY / window.innerHeight - 0.5;
      }, { passive: true });
    }
    this.resize();
    this.draw();
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.floor(window.innerWidth * ratio);
    this.canvas.height = Math.floor(window.innerHeight * ratio);
    this.canvas.style.width = `${window.innerWidth}px`;
    this.canvas.style.height = `${window.innerHeight}px`;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(260, Math.floor((window.innerWidth * window.innerHeight) / 6500));
    this.stars = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.1 + 0.15,
      a: Math.random() * 0.45 + 0.08,
      d: Math.random() * 18 + 4
    }));
  }

  draw() {
    this.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    this.ctx.fillStyle = "#07060a";
    this.ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    for (const star of this.stars) {
      const x = star.x + this.pointer.x * star.d;
      const y = star.y + this.pointer.y * star.d;
      this.ctx.beginPath();
      this.ctx.arc(x, y, star.r, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(233,226,210,${star.a})`;
      this.ctx.fill();
    }
    if (!reduceMotion) {
      this.frame = requestAnimationFrame(this.draw);
    }
  }
}

function updateClock() {
  const time = new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Ho_Chi_Minh"
  }).format(new Date());
  dom.portalTime.textContent = `${time} ICT`;
}

function initPortal() {
  updateClock();
  setInterval(updateClock, 60000);

  if (!reduceMotion) {
    gsap.from(".portal-meta span", { opacity: 0, y: -12, stagger: 0.08, duration: 0.8, ease: "power3.out" });
    gsap.from(".portal-copy > *", { opacity: 0, y: 35, stagger: 0.09, duration: 1.1, ease: "power4.out", delay: 0.15 });
    gsap.from(".portal-card-wrap", { opacity: 0, x: 70, rotate: 10, duration: 1.35, ease: "power4.out", delay: 0.25 });
    gsap.to(".portal-card", { y: -10, rotateY: 3, duration: 4, repeat: -1, yoyo: true, ease: "sine.inOut" });
    gsap.to(".portal-orbit", { rotate: "+=360", duration: 55, repeat: -1, ease: "none", stagger: 10 });
  }

  if (!isTouch && !reduceMotion) {
    dom.portalCard.addEventListener("pointermove", (event) => {
      const rect = dom.portalCard.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      gsap.to(dom.portalCard, { rotateY: x * 12, rotateX: y * -12, duration: 0.5, ease: "power3.out" });
      gsap.to(dom.portalFoil, { xPercent: x * 100, duration: 0.4 });
    });
    dom.portalCard.addEventListener("pointerleave", () => {
      gsap.to(dom.portalCard, { rotateY: 0, rotateX: 0, duration: 0.7, ease: "power3.out" });
    });
  }

  dom.enterButton.addEventListener("click", enterExperience);
}

function enterExperience() {
  if (!state.soundOn) {
    const muted = synth.toggleMute();
    state.soundOn = !muted;
    syncSoundButton();
  }

  const timeline = gsap.timeline({
    onComplete: () => {
      dom.portal.hidden = true;
      document.querySelector(".dock-item.active")?.focus({ preventScroll: true });
    }
  });

  if (reduceMotion) {
    dom.portal.hidden = true;
    return;
  }

  timeline
    .to(".portal-copy > *, .portal-meta, .portal-note", { opacity: 0, y: -18, stagger: 0.025, duration: 0.45, ease: "power2.in" })
    .to(".portal-card-wrap", { scale: 1.9, rotate: 0, opacity: 0, duration: 0.9, ease: "power3.inOut" }, 0.08)
    .to(dom.portal, { clipPath: "inset(0 0 100% 0)", duration: 1, ease: "power4.inOut" }, 0.35)
    .from(".site-header, .dock", { opacity: 0, y: 18, duration: 0.7, ease: "power3.out" }, 0.9)
    .from(".observatory-copy > *, .focus-caption > *", { opacity: 0, y: 20, stagger: 0.05, duration: 0.8, ease: "power3.out" }, 0.95);
}

function syncSoundButton() {
  dom.soundButton.setAttribute("aria-pressed", String(state.soundOn));
  dom.soundButton.setAttribute("aria-label", state.soundOn ? "Tắt âm thanh" : "Bật âm thanh");
  dom.soundButton.innerHTML = `<i class="ph ${state.soundOn ? "ph-speaker-high" : "ph-speaker-slash"}" aria-hidden="true"></i>`;
}

function initSound() {
  dom.soundButton.addEventListener("click", () => {
    const muted = synth.toggleMute();
    state.soundOn = !muted;
    syncSoundButton();
  });
}

function renderFocusCard(card, direction = 1) {
  const oldCard = dom.focusMount.firstElementChild;
  const newCard = createCard(card);
  dom.focusMount.appendChild(newCard);

  dom.focusNumber.textContent = card.number;
  dom.focusElement.textContent = card.element;
  dom.captionIndex.textContent = `${pad(card.id)} / 21`;
  dom.captionTitle.textContent = card.nameVi;
  dom.captionName.textContent = card.name;

  const theme = getTheme(card);
  dom.ambientField.style.background = `
    radial-gradient(circle at 72% 42%, ${theme[2]}, transparent 30%),
    radial-gradient(circle at 16% 78%, rgba(184,155,94,0.07), transparent 28%)
  `;

  if (reduceMotion || !oldCard) {
    oldCard?.remove();
    return;
  }

  gsap.fromTo(newCard,
    { opacity: 0, x: direction * 70, rotateY: direction * 18, scale: 0.92 },
    { opacity: 1, x: 0, rotateY: 0, scale: 1, duration: 0.8, ease: "power4.out" }
  );
  gsap.to(oldCard, {
    opacity: 0,
    x: direction * -55,
    rotateY: direction * -14,
    scale: 0.94,
    duration: 0.55,
    ease: "power3.in",
    onComplete: () => oldCard.remove()
  });
  gsap.fromTo(".focus-caption h3, .focus-caption p", { opacity: 0, y: 12 }, { opacity: 1, y: 0, stagger: 0.04, duration: 0.45 });
}

function positionArcButtons() {
  const buttons = dom.arcTrack.querySelectorAll(".arc-card-button");
  const spacing = window.innerWidth < 760 ? 34 : 48;
  buttons.forEach((button, index) => {
    const relative = index - state.activeCard;
    const active = relative === 0;
    button.classList.toggle("active", active);
    button.setAttribute("aria-current", active ? "true" : "false");
    gsap.to(button, {
      x: relative * spacing,
      rotation: relative * 2.6,
      y: active ? -18 : -8 + Math.min(Math.abs(relative) * 2.5, 16),
      scale: active ? 1.18 : Math.max(0.72, 1 - Math.abs(relative) * 0.04),
      opacity: Math.abs(relative) > 8 ? 0 : Math.max(0.25, 1 - Math.abs(relative) * 0.09),
      zIndex: 50 - Math.abs(relative),
      duration: reduceMotion ? 0 : 0.65,
      ease: "power4.out"
    });
  });
}

function selectFocusCard(index) {
  const bounded = Math.max(0, Math.min(tarotCards.length - 1, index));
  if (bounded === state.activeCard && dom.focusMount.children.length) return;
  const direction = bounded >= state.activeCard ? 1 : -1;
  state.activeCard = bounded;
  renderFocusCard(tarotCards[bounded], direction);
  positionArcButtons();
  if (state.soundOn) synth.playHoverChime();
}

function initObservatory() {
  tarotCards.forEach((card, index) => {
    const button = document.createElement("button");
    button.className = "arc-card-button";
    button.type = "button";
    button.setAttribute("aria-label", `${card.number}. ${card.nameVi}`);
    button.innerHTML = '<span class="mini-card"></span>';
    button.addEventListener("click", () => selectFocusCard(index));
    dom.arcTrack.appendChild(button);
  });

  state.activeCard = -1;
  selectFocusCard(0);

  dom.arcRail.addEventListener("wheel", (event) => {
    event.preventDefault();
    const delta = Math.sign(event.deltaY || event.deltaX);
    selectFocusCard(state.activeCard + delta);
  }, { passive: false });

  dom.arcRail.addEventListener("pointerdown", (event) => {
    state.railDragging = true;
    state.railStartX = event.clientX;
    state.railStartIndex = state.activeCard;
    dom.arcRail.setPointerCapture?.(event.pointerId);
  });

  dom.arcRail.addEventListener("pointermove", (event) => {
    if (!state.railDragging) return;
    const step = window.innerWidth < 760 ? 28 : 42;
    const offset = Math.round((state.railStartX - event.clientX) / step);
    selectFocusCard(state.railStartIndex + offset);
  });

  const endDrag = () => {
    state.railDragging = false;
  };
  dom.arcRail.addEventListener("pointerup", endDrag);
  dom.arcRail.addEventListener("pointercancel", endDrag);

  dom.openActiveCard.addEventListener("click", (event) => openDialog(tarotCards[state.activeCard], event.currentTarget));
  window.addEventListener("resize", positionArcButtons);

  if (!reduceMotion) {
    gsap.to(".focus-orbit-a", { rotate: "+=360", duration: 46, repeat: -1, ease: "none" });
    gsap.to(".focus-orbit-b", { rotate: "-=360", duration: 34, repeat: -1, ease: "none" });
    gsap.to(".focus-card-mount", { y: -8, duration: 3.4, repeat: -1, yoyo: true, ease: "sine.inOut" });
  }
}

function transitionTo(viewId) {
  if (viewId === state.activeView) return;
  const current = document.querySelector(".view.active");
  const target = document.getElementById(`${viewId}-section`);
  if (!target) return;
  state.activeView = viewId;

  dom.dockButtons.forEach((button) => button.classList.toggle("active", button.dataset.view === viewId));
  if (state.soundOn) synth.playFlipSound();

  const completeSwap = () => {
    current?.classList.remove("active");
    target.classList.add("active");
    target.scrollTop = 0;
    if (viewId === "gallery") renderAtlas();
  };

  if (reduceMotion) {
    completeSwap();
    return;
  }

  const timeline = gsap.timeline();
  timeline
    .to(dom.transitionBlocks, { scaleY: 1, stagger: 0.035, duration: 0.42, ease: "power3.inOut" })
    .add(completeSwap)
    .set(dom.transitionBlocks, { transformOrigin: "top" })
    .to(dom.transitionBlocks, { scaleY: 0, stagger: 0.035, duration: 0.52, ease: "power4.inOut" })
    .set(dom.transitionBlocks, { transformOrigin: "bottom" });
}

function initNavigation() {
  dom.navButtons.forEach((button) => {
    button.addEventListener("click", () => transitionTo(button.dataset.view));
  });
}

function setRitualStep(step) {
  dom.progressSteps.forEach((item, index) => {
    item.classList.toggle("active", index + 1 === step);
    item.classList.toggle("complete", index + 1 < step);
  });
  dom.progressLines.forEach((line, index) => {
    gsap.to(line, { scaleX: index < step - 1 ? 1 : 0, duration: reduceMotion ? 0 : 0.5, ease: "power3.out" });
  });
}

function showRitualPanel(panel) {
  [dom.intentionPanel, dom.selectionPanel, dom.readingPanel].forEach((item) => {
    item.hidden = item !== panel;
  });
  if (!reduceMotion) {
    gsap.from(panel.children, { opacity: 0, y: 22, stagger: 0.05, duration: 0.65, ease: "power3.out" });
  }
}

function shuffleCards(cards) {
  const array = [...cards];
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function buildRitualDeck() {
  dom.ritualDeck.innerHTML = "";
  state.ritualPool = shuffleCards(tarotCards);
  state.selectedCards = [];
  dom.selectionCount.textContent = "0";

  state.ritualPool.forEach((card, index) => {
    const button = document.createElement("button");
    button.className = "ritual-card-choice";
    button.type = "button";
    button.setAttribute("aria-label", `Chọn lá bài úp số ${index + 1}`);
    button.innerHTML = '<span class="mini-card"></span>';

    const center = (state.ritualPool.length - 1) / 2;
    const rotation = (index - center) * (window.innerWidth < 760 ? 3.8 : 4.2);
    gsap.set(button, {
      rotation,
      x: -50,
      y: Math.abs(index - center) * 0.9,
      zIndex: index
    });

    button.addEventListener("click", () => chooseRitualCard(card, button));
    dom.ritualDeck.appendChild(button);
  });

  if (!reduceMotion) {
    gsap.from(".ritual-card-choice", {
      rotation: 0,
      x: -50,
      y: 120,
      opacity: 0,
      stagger: 0.025,
      duration: 0.85,
      ease: "power4.out"
    });
  }
}

function chooseRitualCard(card, button) {
  if (state.selectedCards.length >= 3 || button.classList.contains("selected")) return;
  state.selectedCards.push(card);
  button.classList.add("selected");
  button.setAttribute("aria-pressed", "true");
  dom.selectionCount.textContent = String(state.selectedCards.length);
  if (state.soundOn) synth.playHoverChime();

  if (!reduceMotion) {
    gsap.to(button, { y: -45, scale: 1.12, duration: 0.45, ease: "back.out(1.5)" });
  }

  if (state.selectedCards.length === 3) {
    setTimeout(showReading, reduceMotion ? 50 : 650);
  }
}

function showReading() {
  setRitualStep(3);
  showRitualPanel(dom.readingPanel);
  dom.readingQuestion.textContent = state.intention || "Điều gì đang cần được nhìn thấy ở thời điểm này?";
  dom.readingCards.innerHTML = "";

  const labels = ["Quá khứ", "Hiện tại", "Tương lai"];
  state.selectedCards.forEach((card, index) => {
    const wrapper = document.createElement("div");
    wrapper.className = "reading-card";
    const cardButton = createCard(card, { button: true });
    cardButton.addEventListener("click", (event) => openDialog(card, event.currentTarget));
    wrapper.appendChild(cardButton);
    wrapper.insertAdjacentHTML("beforeend", `
      <div class="reading-card-label"><span>0${index + 1}</span><span>${labels[index]}</span></div>
    `);
    dom.readingCards.appendChild(wrapper);
  });

  if (!reduceMotion) {
    gsap.from(".reading-card", {
      opacity: 0,
      y: 60,
      rotateY: -18,
      stagger: 0.16,
      duration: 0.9,
      ease: "power4.out",
      transformPerspective: 1000
    });
  }
}

function resetRitual() {
  state.intention = "";
  state.selectedCards = [];
  dom.intentionInput.value = "";
  dom.inputCount.textContent = "0 / 120";
  setRitualStep(1);
  showRitualPanel(dom.intentionPanel);
}

function initRitual() {
  dom.intentionInput.addEventListener("input", () => {
    dom.inputCount.textContent = `${dom.intentionInput.value.length} / 120`;
  });

  dom.suggestionButtons.forEach((button) => {
    button.addEventListener("click", () => {
      dom.intentionInput.value = button.dataset.prompt;
      dom.inputCount.textContent = `${dom.intentionInput.value.length} / 120`;
      dom.intentionInput.focus();
    });
  });

  dom.beginRitual.addEventListener("click", () => {
    state.intention = dom.intentionInput.value.trim();
    setRitualStep(2);
    showRitualPanel(dom.selectionPanel);
    buildRitualDeck();
    if (state.soundOn) synth.playShuffleSound();
  });

  dom.resetRitual.addEventListener("click", resetRitual);
}

function setAtlasPreview(card) {
  if (state.atlasCard === card.id && dom.atlasPreviewMount.children.length) return;
  state.atlasCard = card.id;
  const oldCard = dom.atlasPreviewMount.firstElementChild;
  const newCard = createCard(card, { static: true });
  dom.atlasPreviewMount.appendChild(newCard);
  dom.previewIndex.textContent = card.number;
  dom.previewAstrology.textContent = card.astrology;

  dom.atlasList.querySelectorAll(".atlas-row").forEach((row) => {
    row.classList.toggle("active", Number(row.dataset.cardId) === card.id);
  });

  if (oldCard && !reduceMotion) {
    gsap.fromTo(newCard, { opacity: 0, y: 35, rotate: 2 }, { opacity: 1, y: 0, rotate: 0, duration: 0.65, ease: "power4.out" });
    gsap.to(oldCard, { opacity: 0, y: -25, duration: 0.35, onComplete: () => oldCard.remove() });
  } else {
    oldCard?.remove();
  }
}

function renderAtlas() {
  dom.atlasList.innerHTML = "";

  if (!state.filteredCards.length) {
    dom.atlasList.innerHTML = '<p class="atlas-empty">Không tìm thấy thiên thể phù hợp.</p>';
    dom.atlasPreviewMount.innerHTML = "";
    return;
  }

  state.filteredCards.forEach((card) => {
    const row = document.createElement("button");
    row.className = "atlas-row";
    row.type = "button";
    row.dataset.cardId = card.id;
    row.innerHTML = `
      <span class="atlas-row-index">${card.number}</span>
      <span class="atlas-row-title"><strong>${card.nameVi}</strong><span>${card.name}</span></span>
      <span class="atlas-row-meta">${card.element}</span>
    `;
    row.addEventListener("pointerenter", () => setAtlasPreview(card));
    row.addEventListener("focus", () => setAtlasPreview(card));
    row.addEventListener("click", (event) => openDialog(card, event.currentTarget));
    dom.atlasList.appendChild(row);
  });

  setAtlasPreview(state.filteredCards[0]);
  if (!reduceMotion) {
    gsap.from(".atlas-row", { opacity: 0, y: 18, stagger: 0.025, duration: 0.5, ease: "power3.out" });
  }
}

function filterAtlas() {
  const query = dom.searchInput.value.trim().toLowerCase();
  const activeFilter = document.querySelector(".filter-button.active")?.dataset.filter || "all";
  state.filteredCards = tarotCards.filter((card) => {
    const matchesQuery = `${card.name} ${card.nameVi}`.toLowerCase().includes(query);
    const matchesElement = activeFilter === "all" || card.element === activeFilter || card.element.includes(activeFilter);
    return matchesQuery && matchesElement;
  });
  renderAtlas();
}

function initAtlas() {
  dom.searchInput.addEventListener("input", filterAtlas);
  dom.filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      dom.filterButtons.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      filterAtlas();
    });
  });
  renderAtlas();
}

function getFocusableDialogElements() {
  return [...dom.dialogPanel.querySelectorAll("button, [href], input, [tabindex]:not([tabindex='-1'])")]
    .filter((element) => !element.disabled && !element.hidden);
}

function openDialog(card, trigger) {
  if (!card || state.dialogClosing) return;

  state.dialogTrigger = trigger;
  state.dialogClosing = false;
  gsap.killTweensOf([dom.dialogPanel, dom.dialog.querySelector(".dialog-backdrop")]);
  gsap.set([dom.dialogPanel, dom.dialog.querySelector(".dialog-backdrop")], { clearProps: "all" });
  dom.dialogMount.innerHTML = "";
  dom.dialogMount.appendChild(createCard(card));
  dom.dialogObject.textContent = pad(card.id);
  dom.dialogKicker.textContent = `Major Arcana / ${card.number}`;
  dom.dialogTitle.textContent = card.nameVi;
  dom.dialogName.textContent = card.name;
  dom.dialogElement.textContent = card.element;
  dom.dialogAstrology.textContent = card.astrology;
  dom.dialogKeywords.innerHTML = card.keywords.map((keyword) => `<span>${keyword}</span>`).join("");
  dom.dialogUpright.textContent = card.upright;
  dom.dialogReversed.textContent = card.reversed;
  dom.dialog.hidden = false;
  document.body.style.overflow = "hidden";
  if (state.soundOn) synth.playFlipSound();

  const closeButton = dom.dialog.querySelector(".dialog-close");
  requestAnimationFrame(() => closeButton.focus());

  if (!reduceMotion) {
    gsap.from(".dialog-backdrop", { opacity: 0, duration: 0.35 });
    gsap.from(dom.dialogPanel, { opacity: 0, y: 45, scale: 0.96, duration: 0.7, ease: "power4.out" });
    gsap.from(".dialog-content > *", { opacity: 0, y: 18, stagger: 0.04, duration: 0.55, ease: "power3.out", delay: 0.18 });
  }
}

function closeDialog() {
  if (dom.dialog.hidden || state.dialogClosing) return;
  state.dialogClosing = true;

  const finish = () => {
    dom.dialog.hidden = true;
    document.body.style.overflow = "";
    gsap.set([dom.dialogPanel, dom.dialog.querySelector(".dialog-backdrop")], { clearProps: "all" });
    state.dialogClosing = false;
    state.dialogTrigger?.focus?.({ preventScroll: true });
  };

  if (reduceMotion) {
    finish();
    return;
  }

  gsap.timeline({ onComplete: finish })
    .to(dom.dialogPanel, {
      opacity: 0,
      y: 30,
      scale: 0.97,
      duration: 0.3,
      ease: "power2.in"
    }, 0)
    .to(".dialog-backdrop", { opacity: 0, duration: 0.3 }, 0);
}

function initDialog() {
  dom.dialogCloseButtons.forEach((button) => button.addEventListener("click", closeDialog));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !dom.dialog.hidden) closeDialog();
    if (event.key !== "Tab" || dom.dialog.hidden) return;
    const focusable = getFocusableDialogElements();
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

function initMagneticButtons() {
  if (isTouch || reduceMotion) return;
  document.querySelectorAll(".magnetic").forEach((button) => {
    button.addEventListener("pointermove", (event) => {
      const rect = button.getBoundingClientRect();
      gsap.to(button, {
        x: (event.clientX - rect.left - rect.width / 2) * 0.12,
        y: (event.clientY - rect.top - rect.height / 2) * 0.15,
        duration: 0.35,
        ease: "power3.out"
      });
    });
    button.addEventListener("pointerleave", () => {
      gsap.to(button, { x: 0, y: 0, duration: 0.55, ease: "elastic.out(1, 0.4)" });
    });
  });
}

function init() {
  new StarField(document.getElementById("bg-canvas"));
  initPortal();
  initSound();
  initNavigation();
  initObservatory();
  initRitual();
  initAtlas();
  initDialog();
  initMagneticButtons();
}

document.addEventListener("DOMContentLoaded", init);
