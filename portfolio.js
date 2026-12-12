const screens = [...document.querySelectorAll("[data-page]")];
const projectPage = document.querySelector("[data-page='projects']");
const projectCovers = [...projectPage.querySelectorAll(".project-cover")];
const projectTitle = projectPage.querySelector("[data-project-title]");
const projectDescription = projectPage.querySelector("[data-project-description]");
const projectAction = projectPage.querySelector("[data-project-action]");
let activeProject;
let pendingProjectUpdate;

function updateProject() {
  pendingProjectUpdate = undefined;
  if (projectPage.hidden) return;

  const viewportCenter = window.innerHeight / 2;
  let closestCover = projectCovers[0];
  let closestDistance = Infinity;

  for (const cover of projectCovers) {
    const { top, bottom } = cover.getBoundingClientRect();
    const distance = Math.abs((top + bottom) / 2 - viewportCenter);
    if (distance < closestDistance) {
      closestCover = cover;
      closestDistance = distance;
    }
  }

  if (closestCover === activeProject) return;

  activeProject = closestCover;
  const caption = closestCover.nextElementSibling;
  projectTitle.textContent = caption.querySelector("h2").textContent;
  projectDescription.textContent = caption.querySelector("p").textContent;
  projectAction.href = closestCover.getAttribute("href");
  for (const label of projectAction.querySelectorAll(".label-window > span")) {
    label.textContent = closestCover.querySelector("span").textContent;
  }
}

function scheduleProjectUpdate() {
  if (!projectPage.hidden && pendingProjectUpdate === undefined) {
    pendingProjectUpdate = requestAnimationFrame(updateProject);
  }
}

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const motionSlots = [
  "h1",
  ".intro, .case-intro, .about-row, .contact-links",
  ".visual img, .about img, .about-portrait, .skill-list img"
];
let currentScreen;
let entryAnimations = [];

function visibleContent(screen, selector) {
  return [...screen.querySelectorAll(selector)].find(element => {
    const rect = element.getBoundingClientRect();
    return rect.width && rect.bottom > 0 && rect.top < innerHeight;
  });
}

function contentKey(element) {
  return element instanceof HTMLImageElement ? element.src : element?.textContent.trim();
}

function stopEntryMotion() {
  entryAnimations.forEach(animation => animation.cancel());
  entryAnimations = [];
}

reducedMotion.addEventListener("change", stopEntryMotion);

function menuPositions(screen) {
  if (!screen?.matches(".landing, .service, .about") || reducedMotion.matches || innerWidth <= 760) {
    return [];
  }
  // The fourth slot opens the resume on About Me.
  const links = screen.querySelectorAll(".sidebar :is(.main-nav, .footer-nav) a");
  return Array.from(links, link => {
    const range = document.createRange();
    range.selectNodeContents(link);
    return { link, rect: range.getBoundingClientRect() };
  });
}

function moveMenu(screen, previousPositions) {
  const destinations = menuPositions(screen);
  for (const [index, { link, rect: to }] of destinations.entries()) {
    const from = previousPositions[index]?.rect;
    if (!from || (from.left === to.left && from.top === to.top)) continue;
    const offset = `translate(${from.left - to.left}px, ${from.top - to.top}px)`;
    entryAnimations.push(link.animate(
      [{ transform: offset }, { transform: "none" }],
      { duration: 430, easing: "cubic-bezier(.33, 0, .18, 1)" }
    ));
  }
}

function renderPage() {
  const hash = location.hash.slice(1);
  const route = hash === "services" ? "skill" : hash;
  const selected = screens.find((screen) => screen.dataset.page === route) ?? screens[0];

  if (selected === currentScreen) return;
  const throughHome = currentScreen?.dataset.page === "home" || selected.dataset.page === "home";
  const previousPositions = throughHome ? menuPositions(currentScreen) : [];
  stopEntryMotion();
  const previous = currentScreen && !reducedMotion.matches
    ? motionSlots.map(selector => contentKey(visibleContent(currentScreen, selector)))
    : null;
  for (const screen of screens) screen.hidden = screen !== selected;
  currentScreen = selected;
  window.scrollTo({ top: 0, behavior: "instant" });
  if (selected === projectPage) updateProject();
  if (!previous) return;
  if (previousPositions.length) moveMenu(selected, previousPositions);

  motionSlots.forEach((selector, index) => {
    const element = visibleContent(selected, selector);
    if (!element || contentKey(element) === previous[index]) return;
    const image = element instanceof HTMLImageElement;
    const frames = image
      ? [{ objectPosition: "50% 46%" }, { objectPosition: getComputedStyle(element).objectPosition }]
      : [{ transform: "translateY(5px)" }, { transform: "translateY(0)" }];
    entryAnimations.push(element.animate(frames, {
      duration: image ? 340 : 240,
      delay: index * 25,
      easing: "cubic-bezier(.22, 1, .36, 1)",
      fill: "backwards"
    }));
  });
}

window.addEventListener("hashchange", renderPage);
window.addEventListener("scroll", scheduleProjectUpdate, { passive: true });
window.addEventListener("resize", scheduleProjectUpdate);
const mobileMenu = document.querySelector("#mobile-menu");
document.querySelector("#open-menu").addEventListener("click", () => mobileMenu.showModal());
document.querySelector("#close-menu").addEventListener("click", () => mobileMenu.close());
mobileMenu.addEventListener("click", event => {
  if (event.target.closest("a")) mobileMenu.close();
});
window.addEventListener("hashchange", () => mobileMenu.close());
matchMedia("(max-width: 760px)").addEventListener("change", () => mobileMenu.close());
renderPage();

