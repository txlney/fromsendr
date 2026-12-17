// Site nav: on hover devices the panel is pure CSS (see .site-nav in styles.css).
// Phones (below md) get a menu button that opens and closes it. Touch screens at
// md+ have no hover or menu button, so there the first tap on the logo opens the
// panel instead of navigating; a second tap follows the link. Tapping elsewhere
// closes it. While open the page can't scroll (set on <html>, so it can't clash
// with the work page modal's overflow-hidden lock on <body>).
const siteLogo = document.querySelector(".site-logo");
const siteNav = document.getElementById("site-nav");
const menuToggle = document.querySelector(".site-menu-toggle");
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const isWide = window.matchMedia("(min-width: 768px)");

const setNavOpen = (open) => {
    siteNav.classList.toggle("is-open", open);
    document.documentElement.style.overflow = open ? "hidden" : "";
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
};

menuToggle.addEventListener("click", () => {
    setNavOpen(!siteNav.classList.contains("is-open"));
});

if (!canHover) {
    siteLogo.addEventListener("click", (event) => {
        if (isWide.matches && !siteNav.classList.contains("is-open")) {
            event.preventDefault();
            setNavOpen(true);
        }
    });
}

// Capture phase, so a tap on the dimmed page only closes the nav and
// doesn't also follow whatever link or button sits underneath it
document.addEventListener("click", (event) => {
    if (!siteNav.classList.contains("is-open")) return;
    if ([siteLogo, siteNav, menuToggle].some((el) => el.contains(event.target))) return;
    event.preventDefault();
    event.stopPropagation();
    setNavOpen(false);
}, true);

// Leaving phone width with the menu open would leave the md+ panel dropped down
isWide.addEventListener("change", () => setNavOpen(false));

// In-page links (Services and Contact on the home page) don't load a new page,
// so close the panel ourselves; blurring stops :focus-within holding it open
siteNav.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    setNavOpen(false);
    link.blur();
});

document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const wasOpen = siteNav.classList.contains("is-open");
    setNavOpen(false);
    if (siteNav.contains(document.activeElement)) document.activeElement.blur();
    // On phones, hand focus back to the menu button rather than dropping it to the page
    if (wasOpen && !isWide.matches) menuToggle.focus();
});

// The nav links use the same letter roll as the buttons below. Their HTML is just the plain
// label, so build the two-copy .btn-roll-text markup here (without JS they simply don't roll).
siteNav.querySelectorAll(".nav-link, .nav-link-selected").forEach((link) => {
    const text = document.createElement("span");
    text.className = "btn-roll-text";
    const label = document.createElement("span");
    label.textContent = link.textContent.trim();
    const copy = label.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    text.append(label, copy);
    link.replaceChildren(text);
});

// Text roll (.btn-roll-text in styles.css; buttons and nav links): wrap each letter of both label copies in its own
// span, numbered with --i so the letters roll one after another. The aria-label keeps screen
// readers reading the label as words rather than letter by letter.
document.querySelectorAll(".btn-roll-text").forEach((text) => {
    text.closest("a").setAttribute("aria-label", text.firstElementChild.textContent);
    [...text.children].forEach((copy) => {
        const chars = [...copy.textContent].map((letter, i) => {
            const char = document.createElement("span");
            char.className = "btn-roll-char";
            char.style.setProperty("--i", i);
            char.textContent = letter;
            return char;
        });
        copy.replaceChildren(...chars);
    });
    text.classList.add("is-split");
});

// Process steps (index): from md, each card's header is a disclosure button. Clicking, tapping
// or Enter/Space toggles the description (mouse users also get it on hover, pure CSS). Below md
// every description is shown (styles.css), so the buttons report expanded and leave the tab order.
const processButtons = document.querySelectorAll(".process-step-button");

const syncProcessSteps = () => {
    processButtons.forEach((button) => {
        button.closest(".process-step").classList.remove("is-open");
        button.setAttribute("aria-expanded", String(!isWide.matches));
        button.tabIndex = isWide.matches ? 0 : -1;
    });
};

processButtons.forEach((button) => {
    button.addEventListener("click", () => {
        if (!isWide.matches) return;
        const open = button.getAttribute("aria-expanded") !== "true";
        button.setAttribute("aria-expanded", String(open));
        button.closest(".process-step").classList.toggle("is-open", open);
    });
});

if (processButtons.length) {
    syncProcessSteps();
    isWide.addEventListener("change", syncProcessSteps);
}

const typewriter = document.getElementById("typewriter");

// The phrases live in the page: data-phrases="one|two|three" on #typewriter
const phrases = typewriter && typewriter.dataset.phrases ? typewriter.dataset.phrases.split("|") : [];

const typingSpeed = 60; // milliseconds per character
const deletingSpeed = 30; // milliseconds per character
const pauseAfterTyped = 1400; // milliseconds to pause after typing a phrase
const pausedAfterDeleted = 300; // milliseconds to pause after deleting a phrase

let phraseIndex = 0;
let charIndex = 0;
let isDeleting = false;

function tick() {
    const currentPhrase = phrases[phraseIndex];

    charIndex += isDeleting ? -1 : 1;
    typewriter.textContent = currentPhrase.substring(0, charIndex);

    let delay = isDeleting ? deletingSpeed : typingSpeed;

    if (!isDeleting && charIndex === currentPhrase.length) {
        delay = pauseAfterTyped;
        isDeleting = true;
    } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        delay = pausedAfterDeleted;
        // Alternate the typed line (and its cursor, bg-current) between the two accent colours
        typewriter.parentElement.classList.toggle("text-blue", phraseIndex % 2 === 0);
        typewriter.parentElement.classList.toggle("text-orange", phraseIndex % 2 === 1);
    }

    setTimeout(tick, delay);
}

if (phrases.length) {
    // Screen readers read the hidden label instead of the animation: give it every phrase
    const label = document.getElementById("typewriter-label");
    const allPhrases = phrases.length > 1
        ? phrases.slice(0, -1).join(", ") + " and " + phrases[phrases.length - 1]
        : phrases[0];
    if (label) label.textContent = label.textContent.replace(phrases[0], allPhrases);

    // Invisible copies of every phrase share the typed line's grid cell (see index.html),
    // so the heading is always as tall as the longest phrase at the current width and
    // doesn't grow and shrink as a phrase wraps onto a second line mid-typing.
    // The trailing no-break space leaves room for the cursor.
    const typedLine = typewriter.parentElement;
    phrases.forEach((phrase) => {
        const ghost = document.createElement("span");
        ghost.className = "invisible col-start-1 row-start-1";
        ghost.setAttribute("aria-hidden", "true");
        ghost.textContent = phrase + " ";
        typedLine.before(ghost);
    });

    // The first phrase is already in the page. With reduced motion it just stays there (and
    // styles.css hides the cursor); otherwise clear it and start typing
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        typewriter.textContent = "";
        tick();
    }
}
