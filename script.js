// Smooth scrolling (lenis.min.js, loaded just before this file): turns each mouse-wheel notch
// into a short eased glide instead of a fixed jump. Touch, trackpad momentum, keyboard and
// in-page # links keep the browser's own scrolling, and Lenis turns itself off with
// prefers-reduced-motion. Areas that scroll on their own opt out with data-lenis-prevent
// (work page: the archive strip and the email modal).
const lenis = window.Lenis ? new Lenis({ autoRaf: true }) : null;

// Site nav: on hover devices the panel is pure CSS (see .site-nav in styles.css).
// Phones and tablets get a menu button that opens and closes it. Any other device without
// hover (rare: e.g. pen only) has no menu button, so there the first tap on the logo opens the
// panel instead of navigating; a second tap follows the link. Tapping elsewhere
// closes it. While open the page can't scroll (set on <html>, so it can't clash
// with the work page modal's overflow-hidden lock on <body>).
const siteLogo = document.querySelector(".site-logo");
const siteNav = document.getElementById("site-nav");
const menuToggle = document.querySelector(".site-menu-toggle");
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
// Phones and tablets (same query as the pill nav in styles.css). It asks about the main input,
// so a touchscreen laptop still counts as desktop.
const pillNav = window.matchMedia("(max-width: 1023.98px), (hover: none) and (pointer: coarse)");
const siteCta = document.querySelector(".site-cta");

const setNavOpen = (open) => {
    siteNav.classList.toggle("is-open", open);
    document.documentElement.style.overflow = open ? "hidden" : "";
    // overflow: hidden doesn't stop Lenis scrolling the page from code, so pause it too
    if (lenis) open ? lenis.stop() : lenis.start();
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
};

menuToggle.addEventListener("click", () => {
    setNavOpen(!siteNav.classList.contains("is-open"));
});

if (!canHover) {
    siteLogo.addEventListener("click", (event) => {
        if (!pillNav.matches && !siteNav.classList.contains("is-open")) {
            event.preventDefault();
            setNavOpen(true);
        }
    });
}

// Capture phase, so a tap on the dimmed page only closes the nav and
// doesn't also follow whatever link or button sits underneath it
document.addEventListener("click", (event) => {
    if (!siteNav.classList.contains("is-open")) return;
    if ([siteLogo, siteNav, menuToggle, siteCta].some((el) => el.contains(event.target))) return;
    event.preventDefault();
    event.stopPropagation();
    setNavOpen(false);
}, true);

// Leaving the pill layout with the menu open would leave the desktop panel dropped down
pillNav.addEventListener("change", () => setNavOpen(false));

// In-page links (Services and Contact on the home page) don't load a new page,
// so close the panel ourselves; blurring stops :focus-within holding it open
siteNav.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    setNavOpen(false);
    link.blur();
});

// "Book a call" stays in the bar while the menu is open: close the menu as it follows its link
siteCta.addEventListener("click", () => {
    if (siteNav.classList.contains("is-open")) setNavOpen(false);
});

document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const wasOpen = siteNav.classList.contains("is-open");
    setNavOpen(false);
    if (siteNav.contains(document.activeElement)) document.activeElement.blur();
    // On phones, hand focus back to the menu button rather than dropping it to the page
    if (wasOpen && pillNav.matches) menuToggle.focus();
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

// FAQ (index): slide answers open and shut, one open at a time. Done here rather than in CSS
// because animating to an automatic height only works in some browsers. Without JS the native
// <details name="faq"> still works, it just snaps.
const faqItems = document.querySelectorAll("#faq details");
const faqReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const faqAnimations = new Map();

const setFaqOpen = (item, open) => {
    const answer = item.querySelector(".faq-answer");
    // Start from the current height, so clicking mid-slide reverses smoothly
    const from = item.open ? answer.getBoundingClientRect().height : 0;
    faqAnimations.get(item)?.cancel();

    item.classList.toggle("is-closing", !open);
    if (open) item.open = true;
    const to = open ? answer.getBoundingClientRect().height : 0;

    const animation = answer.animate(
        { height: [`${from}px`, `${to}px`] },
        {
            duration: faqReducedMotion.matches ? 0 : 450,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            fill: "forwards",
        }
    );
    faqAnimations.set(item, animation);
    animation.onfinish = () => {
        faqAnimations.delete(item);
        if (!open) {
            item.open = false;
            item.classList.remove("is-closing");
        }
        animation.cancel(); // back to automatic height, so the answer can rewrap on resize
    };
};

faqItems.forEach((item) => {
    // The shared name makes the browser snap the others shut; we slide them instead
    item.removeAttribute("name");
    item.querySelector("summary").addEventListener("click", (event) => {
        event.preventDefault();
        const open = !item.open || item.classList.contains("is-closing");
        faqItems.forEach((other) => {
            if (other !== item && other.open && !other.classList.contains("is-closing")) setFaqOpen(other, false);
        });
        setFaqOpen(item, open);
    });
});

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

// Reveal: the given items rise and fade in, staggered, the first time `section` scrolls
// into view, and then stay put (scrolling back up doesn't hide them again). Styles are
// .reveal in styles.css. Skipped with reduced motion, and for a section that is already on
// screen when the page loads (e.g. the short 404 page), so nothing is hidden and re-shown.
const revealOnScroll = (section, items) => {
    if (!section || !items.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (section.getBoundingClientRect().top < window.innerHeight) return;

    items.forEach(([el, i]) => {
        el.classList.add("reveal");
        el.style.setProperty("--reveal-i", i);
    });

    const observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        items.forEach(([el]) => el.classList.add("is-revealed"));
        // After the last one lands (longest delay + 0.8s transition), hand each element its own styles back
        const last = Math.max(...items.map(([, i]) => i));
        setTimeout(() => {
            items.forEach(([el]) => {
                el.classList.remove("reveal", "is-revealed");
                el.style.removeProperty("--reveal-i");
            });
        }, last * 60 + 900);
    }, { threshold: 0.15 });
    observer.observe(section);
};

// FAQ (index): the heading, the line under it, then the questions one after another. Watches the
// grid inside the section, not the section itself, whose tall top padding would set it off early.
const faqGrid = document.querySelector("#faq > div");
if (faqGrid) {
    const items = [...faqGrid.querySelectorAll("h2, h2 + p"), ...faqItems];
    revealOnScroll(faqGrid, items.map((el, i) => [el, i]));
}

// Footer: the logo first, then each link column rising together (row by row), then the
// divider and the bottom row. Works off the footer's structure, so every page's footer
// gets it without extra markup.
const footer = document.querySelector("footer");
if (footer) {
    const [top, divider, bottom] = footer.children;
    const items = [];
    const logo = top && top.querySelector("img");
    if (logo) items.push([logo, 0]);
    let rows = 0;
    if (top) {
        top.querySelectorAll(".footer-link").forEach((link) => {
            const row = [...link.parentElement.children].indexOf(link);
            rows = Math.max(rows, row + 1);
            items.push([link, row + 1]);
        });
    }
    if (divider) items.push([divider, rows + 1]);
    if (bottom) [...bottom.children].forEach((el) => items.push([el, rows + 2]));
    revealOnScroll(footer, items);
}
