const screens = [...document.querySelectorAll("[data-page]")];
const menuLinks = [...document.querySelectorAll("#mobile-menu nav a")];
for (const screen of screens) {
  const nav = screen.querySelector(".main-nav, .footer-nav");
  if (nav) nav.append(...menuLinks.map(link => link.cloneNode(true)));
}

function markCurrentPage(screen) {
  const section = screen.matches(".service") ? "skill"
    : screen.matches(".project") ? "projects" : screen.dataset.page;
  const links = screen.querySelectorAll(".main-nav a, .footer-nav a");
  for (const link of [...menuLinks, ...links]) {
    if (link.hash === "#" + section) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}
const projectPage = document.querySelector("[data-page='projects']");
const filters = [...projectPage.querySelectorAll(".project-filters button")];
const cards = [...projectPage.querySelectorAll(".project-card")];
const count = document.createElement("span");
count.className = "filter-count";

for (const card of cards) {
  const cover = card.querySelector(".project-cover");
  const project = caseStudies.find(item => "#" + item.slug === cover.hash);
  const caption = document.createElement("div");
  caption.className = "project-caption";
  const label = card.dataset.label || card.dataset.categories.split(",").join("/");
  caption.textContent = project.title + " - " + label;
  card.append(caption);
  const homeCover = document.querySelector(`[data-page="home"] .project-cover[href="${cover.hash}"]`);
  const wrapper = document.createElement("article");
  wrapper.className = "project-card";
  homeCover.replaceWith(wrapper);
  wrapper.append(homeCover, caption.cloneNode(true));
}

const filtersByName = new Map(filters.map(button => [button.textContent.trim(), button]));
for (const link of document.querySelectorAll('a[href="#projects"]')) {
  link.addEventListener("click", () => {
    selectCategory(filtersByName.get(link.dataset.filter) || filters[0]);
    // Selecting Projects again does not trigger a hashchange.
    if (!projectPage.hidden) {
      projectPage.querySelector(".project-filters").scrollLeft = 0;
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  });
}

function selectCategory(active) {
  count.remove();
  const category = active.textContent.trim();
  let total = 0;
  for (const card of cards) {
    card.hidden = active !== filters[0] && !card.dataset.categories.split(",").includes(category);
    if (!card.hidden) total++;
  }
  for (const button of filters) {
    button.setAttribute("aria-pressed", String(button === active));
  }
  count.textContent = total;
  active.append(count);
}

for (const button of filters) {
  button.addEventListener("click", () => {
    selectCategory(button);
    window.scrollTo({ top: 0, behavior: "instant" });
    if (innerWidth <= 760) button.scrollIntoView({ inline: "nearest", block: "nearest" });
  });
}
selectCategory(filters[0]);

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
  markCurrentPage(selected);
  if (selected === projectPage && innerWidth <= 760) {
    projectPage.querySelector('[aria-pressed="true"]').scrollIntoView({ inline: "nearest", block: "nearest" });
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  if (!previous) return;
  if (previousPositions.length) moveMenu(selected, previousPositions);

  motionSlots.forEach((selector, index) => {
    const element = visibleContent(selected, selector);
    if (!element || contentKey(element) === previous[index]) return;
    const image = element instanceof HTMLImageElement;
    const frames = image
      ? [{ objectPosition: element.matches(".about-portrait") ? "50% 20%" : "50% 46%" },
         { objectPosition: getComputedStyle(element).objectPosition }]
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
const mobileMenu = document.querySelector("#mobile-menu");
document.querySelector("#open-menu").addEventListener("click", () => mobileMenu.showModal());
document.querySelector("#close-menu").addEventListener("click", () => mobileMenu.close());
mobileMenu.addEventListener("click", event => {
  if (event.target.closest("a")) mobileMenu.close();
});
window.addEventListener("hashchange", () => mobileMenu.close());
matchMedia("(max-width: 760px)").addEventListener("change", () => mobileMenu.close());
renderPage();

