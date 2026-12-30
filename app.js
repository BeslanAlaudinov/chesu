"use strict";

// Slide changes are manual. Inactive headlines and actions stay out of keyboard navigation.
const carousel = document.querySelector(".features");
const slides = Array.from(carousel.querySelectorAll(".feature"));
const count = carousel.querySelector(".slide-count");
const status = carousel.querySelector(".slide-status");
const padded = number => String(number).padStart(2, "0");
let current = 0;
let requested = 0;
let switching = false;

function changeSlide(step) {
  requested = (requested + step + slides.length) % slides.length;
  if (!switching) showRequestedSlide();
}

// Coalesce repeated keys without dropping the opaque background mid-crossfade.
async function showRequestedSlide() {
  switching = true;
  while (requested !== current) {
    const outgoing = slides[current];
    outgoing.classList.add("is-leaving");
    current = requested;
    renderSlide();
    const fade = slides[current].getAnimations?.().find(a => a.transitionProperty === "opacity");
    if (fade) await fade.finished.catch(() => {}); // Can be cancelled by reduced motion.
    outgoing.classList.remove("is-leaving");
  }
  switching = false;
}

function renderSlide() {
  slides.forEach((slide, index) => {
    const active = index === current;
    slide.inert = !active;
    if (active) slide.classList.add("has-switched");
    slide.classList.toggle("is-current", active);
  });
  count.textContent = `${padded(current + 1)} / ${padded(slides.length)}`;
  status.textContent = `${current + 1} из ${slides.length}. ${slides[current].querySelector("h2").textContent}`;
}

carousel.querySelector(".slide-back").addEventListener("click", () => changeSlide(-1));
carousel.querySelector(".slide-next").addEventListener("click", () => changeSlide(1));
carousel.querySelector(".slide-controls").addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  changeSlide(event.key === "ArrowRight" ? 1 : -1);
});

// Browsers without scroll timelines scrub the same paused CSS keyframes by hand.
if (!CSS.supports("(animation-timeline:scroll(root block)) and (animation-range:0px 100px)")) {
  const opening = document.querySelector(".opening");
  const track = document.querySelector(".cover-scroll");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  let travel = 0;
  let frame = 0;
  let previousProgress;
  function paint() {
    frame = 0;
    const progress = travel ? Math.min(1, Math.max(0, scrollY / travel)) : 0;
    if (progress === previousProgress) return;
    previousProgress = progress;
    opening.style.animationDelay = `-${progress}s`;
  }
  function onScroll() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function measure() {
    travel = motion.matches ? track.offsetHeight - opening.offsetHeight : 0;
    onScroll();
  }
  window.addEventListener("scroll", onScroll, {passive: true});
  window.addEventListener("resize", measure);
  motion.addEventListener("change", measure);
  measure();
}


// Four departments per spread. Programme examples come from the corresponding chesu.ru pages.
const departments = [
  ["Медицинский институт", "Лечебное дело, педиатрия, стоматология", "medicine"],
  ["Факультет географии и геоэкологии", "География, туризм, гидрометеорология", "geo"],
  ["Институт экономики и финансов", "Торговое дело, финансы и кредит", "finance-coins"],
  ["Юридический факультет", "Юриспруденция, социальная работа", "law"],

  ["Институт математики, физики и информационных технологий", "Радиофизика, математика, программная инженерия", "science-code"],
  ["Агротехнологический институт", "Агрономия, садоводство, зоотехния", "agro"],
  ["Биолого-химический факультет", "Биология, химия", "biology"],
  ["Факультет государственного управления", "Менеджмент, управление персоналом", "policy"],

  ["Факультет иностранных языков", "Лингвистика", "language"],
  ["Факультет международного образования", "Лечебное дело для иностранных студентов", "international-flags"],
  ["Исторический факультет", "История, культурология, зарубежное регионоведение", "history"],
  ["Филологический факультет", "Журналистика, психология, филология", "words"]
];

// Each tile carries its own photo, arrow, caption and divider as the strip moves.
const higherEducation = departments.map(([title, subjects, photo]) => [title, photo, subjects]);

// Prepare before observation. The waiting state never changes layout or the trigger position.
const reduceMotion = matchMedia("(prefers-reduced-motion:reduce)");
if ("IntersectionObserver" in window && !reduceMotion.matches) {
  const targets = document.querySelectorAll([
    ".directory-head", "#departments", ".news-head", ".story-photo", ".story-copy",
    ".events", ".event", ".event-track .all-news", ".contacts-heading", ".office", ".map",
    "footer .frame"
  ].join(","));
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      target.classList.replace("reveal-wait", "reveal-active");
    }
  }, {rootMargin:`0px 0px -${Math.min(140, Math.round(innerHeight * .14))}px 0px`});

  function showImmediately(target) {
    observer.unobserve(target);
    target.classList.remove("reveal-wait", "reveal-active");
  }
  // Avoid hiding the destination of a deep link or a restored viewport.
  const initialSection = document.querySelector(":target")?.closest("main > section, .event-track, footer");
  const restored = scrollY > 0;
  for (const target of targets) {
    if (initialSection?.contains(target) || target.matches(":focus-within")) continue;
    if (restored && target.getBoundingClientRect().top < innerHeight) continue;
    target.classList.add("reveal-wait");
    target.addEventListener("focusin", () => showImmediately(target), {once:true});
    observer.observe(target);
  }
  reduceMotion.addEventListener("change", () => {
    observer.disconnect();
    targets.forEach(showImmediately);
  }, {once:true});
}

const studyGroups = [
  { title: "Высшее образование", short: "Высшее", heading: "Институты и факультеты", items: higherEducation },
  { title: "Колледжи", heading: "Колледжи университета", items: [
    ["Колледж ЧГУ", "college-craft"],
    ["Медицинский колледж при медицинском институте", "college-nursing"],
    ["Профессиональный колледж", "college-trades"]
  ] },
  { title: "Школьникам", heading: "Лицей, школа и медкласс", items: [
    ["Лицей ЧГУ", "school-lyceum"],
    ["Медицинский класс", "school-med"],
    ["Химико-биологическая школа «Симбиоз»", "school-lab"]
  ] },
  { title: "Дополнительная подготовка", short: "Подготовка", items: [
    ["Институт дополнительного профессионального образования", "extra-study"],
    ["Подготовительное отделение для иностранных граждан", "extra-prep"],
    ["Военный учебный центр", "extra-military"],
    ["Аккредитационно-симуляционный центр", "extra-sim"]
  ] }
];

const groupPicker = document.querySelector(".study-groups");
const pageHeading = document.querySelector(".directory-head :is(h1,h2)");
const viewport = document.querySelector("#departments");
let track;
const previous = document.querySelector("#prev");
const next = document.querySelector("#next");
const paging = document.querySelector(".paging");
const perPage = 4;
const groupPages = studyGroups.map(() => 0);
let activeGroup = 0;

groupPicker.innerHTML = studyGroups.map(({title, short = title, heading}, index) => `
  <label class="study-option" data-title="${index === 0 ? heading : short}">
    <input type="radio" name="study-group" value="${index}" aria-controls="departments" ${index === 0 ? "checked" : ""}>
    <span class="study-name">${short}</span>
    ${title !== short ? `<span class="study-full">${title}</span>` : ""}
    ${index === 0 ? `<span class="study-heading">${heading}</span>` : ""}
  </label>`).join("");

function showStudyPage(page) {
  const size = studyGroups[activeGroup].items.length;
  const last = Math.ceil(size / perPage) - 1;
  groupPages[activeGroup] = Math.max(0, Math.min(last, page));
  const first = groupPages[activeGroup] * perPage;
  track.style.transform = `translateX(${-100 * groupPages[activeGroup]}%)`;
  Array.from(track.children).forEach((item, index) => {
    item.inert = index < first || index >= first + perPage;
    item.setAttribute("aria-hidden", String(item.inert));
  });
  paging.hidden = last === 0;
  previous.setAttribute("aria-disabled", String(first === 0));
  next.setAttribute("aria-disabled", String(first + perPage >= size));
}

function showStudyGroup() {
  activeGroup = Number(groupPicker.querySelector(":checked").value);
  const {title, items} = studyGroups[activeGroup];
  pageHeading.textContent = studyGroups[activeGroup].heading ?? title;
  // Only the arrows should slide the strip. A category opens directly at its own position.
  track = document.createElement("ul");
  track.className = "department-track";
  track.classList.toggle("trio", items.length === 3);
  track.setAttribute("aria-label", title);
  track.innerHTML = items.map(([name, picture, subjects]) => `
    <li class="faculty">
      <div class="visual pic-${picture}" aria-hidden="true"></div>
      <a role="link" tabindex="0" aria-disabled="true" class="tile">
        <svg class="icon" aria-hidden="true"><use href="#diagonal"/></svg>
        <div class="caption"><h3>${name}</h3>${subjects ? `<p>${subjects}</p>` : ""}</div>
      </a>
    </li>`).join("");
  showStudyPage(groupPages[activeGroup]);
  viewport.replaceChildren(track);
}

groupPicker.addEventListener("change", showStudyGroup);
previous.addEventListener("click", () => showStudyPage(groupPages[activeGroup] - 1));
next.addEventListener("click", () => showStudyPage(groupPages[activeGroup] + 1));
showStudyGroup();

// Older browsers scrub the same keyframes using the section's position, not page scroll.
if (!CSS.supports("(animation-timeline:--event-section) and (animation-range:exit-crossing 0px exit-crossing 100px)")) {
  const track = document.querySelector(".event-track");
  const section = track.querySelector(".panel");
  const motion = matchMedia("(prefers-reduced-motion:no-preference)");
  let distance = 0, pending = 0;
  function paintEvents() {
    pending = 0;
    const position = -track.getBoundingClientRect().top;
    const progress = distance ? Math.min(1, Math.max(0, position / distance)) : 1;
    section.style.animationDelay = -progress + "s";
  }
  function scheduleEvents() {
    if (!pending && motion.matches) pending = requestAnimationFrame(paintEvents);
  }
  function measureEvents() {
    distance = parseFloat(getComputedStyle(track, "::after").height) || 0;
    scheduleEvents();
  }
  addEventListener("scroll", scheduleEvents, {passive:true});
  addEventListener("resize", measureEvents);
  motion.addEventListener("change", measureEvents);
  measureEvents();
}
