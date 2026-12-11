/*
 * script.js: all interactive behaviour for the portfolio page.
 *
 * Sections, in order:
 *   1. Theme toggle         light/dark switch, remembered in localStorage
 *   2. Typing effect        cycles the role text in the hero
 *   3. Navbar scroll        adds a frosted background once the page scrolls
 *   4. Mobile nav           hamburger dropdown menu
 *   5. Projects carousel    sliding cards with autoplay, swipe, dots and pause
 *   6. Active nav link      underlines the link for the section on screen
 *   7. Analytics consent    loads Google Analytics only after the visitor accepts
 *
 * The script is loaded at the end of <body>, so every element it looks up already exists.
 */

// True when the visitor has asked their OS to reduce motion (accessibility setting).
// matchMedia() runs a CSS media query from JavaScript; .matches is true if it applies.
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// === Theme Toggle ===
// The saved theme is applied by an inline script in <head>; this only syncs the icon and handles clicks.
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = themeToggle.querySelector('i');

/**
 * Checks which theme is active.
 * The theme is stored as a data-theme="light" attribute on <html>; no attribute means dark.
 * @returns {boolean} true if the light theme is on
 */
function isLightTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light';
}

/**
 * Shows the sun icon in light theme and the moon icon in dark theme, and updates the
 * button's screen-reader label to describe what a click will do.
 * classList.toggle(name, force) adds the class when force is true and removes it when false.
 */
function syncThemeIcon() {
    const light = isLightTheme();
    themeIcon.classList.toggle('fa-sun', light);
    themeIcon.classList.toggle('fa-moon', !light);
    themeToggle.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
}

syncThemeIcon();

// Flip the theme on click and save the choice so the next visit starts with it.
themeToggle.addEventListener('click', () => {
    if (isLightTheme()) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('theme', 'dark');
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        localStorage.setItem('theme', 'light');
    }
    syncThemeIcon();
});

// === Typing Effect ===
const roles = ['Web Developer', 'Automation Engineer', 'Data Analyst'];
const typedEl = document.getElementById('typed-role');

if (prefersReducedMotion) {
    // No animation: show all roles at once
    typedEl.textContent = roles.join(' · ');
} else {
    let roleIndex = 0;     // which role is being typed
    let charIndex = 0;     // how many characters are currently shown
    let isDeleting = false;

    /**
     * Draws one step of the typing animation, then schedules the next step.
     * Types a role one letter at a time, pauses, deletes it, then moves to the next role.
     * setTimeout(fn, ms) runs fn once after ms milliseconds; calling it again from inside
     * the function creates a loop with a different delay for each step.
     * substring(0, n) returns the first n characters of the string.
     */
    const typeRole = () => {
        const current = roles[roleIndex];
        if (isDeleting) {
            typedEl.textContent = current.substring(0, charIndex--);
            if (charIndex < 0) {
                // Fully deleted: move to the next role (wraps back to the first with %)
                isDeleting = false;
                roleIndex = (roleIndex + 1) % roles.length;
                setTimeout(typeRole, 400);
                return;
            }
            setTimeout(typeRole, 40);   // deleting is faster than typing
        } else {
            typedEl.textContent = current.substring(0, charIndex++);
            if (charIndex > current.length) {
                // Fully typed: hold the word on screen before deleting
                isDeleting = true;
                setTimeout(typeRole, 1800);
                return;
            }
            setTimeout(typeRole, 80);
        }
    };
    typeRole();
}

// === Navbar Scroll ===
// Adds the "scrolled" class (frosted background, border, shadow in CSS) once the page
// has scrolled more than 50px. { passive: true } tells the browser this listener never
// calls preventDefault(), so scrolling stays smooth.
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
}, { passive: true });

// === Mobile Nav Toggle ===
const navToggle = document.getElementById('nav-toggle');
const navLinks = document.getElementById('nav-links');
const navBackdrop = document.getElementById('nav-backdrop');

/**
 * Opens or closes the mobile dropdown menu.
 * - "open" on the links shows the dropdown, and on the hamburger turns it into an X (CSS)
 * - "show" on the backdrop dims the page behind the menu
 * - aria-expanded and aria-label tell screen readers whether the menu is open
 * - overflow: hidden on <body> stops the page scrolling behind the open menu
 * @param {boolean} open true to open the menu, false to close it
 */
function setMenu(open) {
    navLinks.classList.toggle('open', open);
    navToggle.classList.toggle('open', open);
    navBackdrop.classList.toggle('show', open);
    navToggle.setAttribute('aria-expanded', open);
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
}

// Hamburger: open if closed, close if open
navToggle.addEventListener('click', () => {
    setMenu(!navLinks.classList.contains('open'));
});

// Close the menu after choosing a link, so the section isn't hidden behind it
navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
});

// Tapping the dimmed area outside the menu closes it
navBackdrop.addEventListener('click', () => setMenu(false));

// Esc closes the menu (keyboard users)
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMenu(false);
});

// Close the menu if the window grows back to desktop width
window.addEventListener('resize', () => {
    if (window.innerWidth > 768) setMenu(false);
});

// === Carousel (Sliding) ===
// Wrapped in an arrow function that runs immediately: (() => { ... })();
// Its variables stay private to the carousel instead of becoming page-wide globals.
(() => {
    const wrapper = document.querySelector('.carousel-wrapper');
    const track = document.getElementById('carousel-track');
    const btnLeft = document.getElementById('carousel-left');
    const btnRight = document.getElementById('carousel-right');
    const dotsContainer = document.getElementById('carousel-dots');
    const progressBar = document.getElementById('carousel-progress-bar');
    const pauseBtn = document.getElementById('carousel-pause');
    const pauseIcon = pauseBtn.querySelector('i');
    const section = document.getElementById('projects');
    const cards = Array.from(track.querySelectorAll('.project-card'));
    const autoInterval = 5000; // ms each card stays before autoplay moves on

    let currentIndex = 0;   // index of the card in the middle
    let autoPlay = null;    // id from setInterval while autoplay runs, null when stopped
    let progressStart = 0;  // time (ms) the current card's countdown started
    let rafId = null;       // id from requestAnimationFrame for the progress bar loop

    // Reasons the slideshow is stopped. It only plays when all are false.
    const paused = {
        user: prefersReducedMotion, // pause button (on by default for reduced motion)
        hover: false,
        focus: false,
        offscreen: true,            // updated by IntersectionObserver
    };

    // Create one dot button per card. map() returns a new array (the dots) built
    // from the cards array; "_" is the card itself, which isn't needed here.
    const dots = cards.map((_, i) => {
        const dot = document.createElement('button');
        dot.className = 'carousel-dot';
        dot.setAttribute('aria-label', 'Go to project ' + (i + 1));
        dot.addEventListener('click', () => {
            goToSlide(i);
            restartTimer();
        });
        dotsContainer.appendChild(dot);
        return dot;
    });

    /**
     * Works out how far to slide the track so the current card sits in the centre.
     * Reads the real sizes from the page, so it stays right at every screen width:
     * - offsetWidth: an element's rendered width in px
     * - getComputedStyle(): the final CSS values (gap between cards, wrapper padding)
     * @returns {number} horizontal offset in px for translateX()
     */
    function calculateOffset() {
        const cardWidth = cards[0].offsetWidth;
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        const padding = parseFloat(getComputedStyle(wrapper).paddingLeft) || 0;
        const availableWidth = wrapper.offsetWidth - padding * 2;
        return availableWidth / 2 - cardWidth / 2 - currentIndex * (cardWidth + gap);
    }

    /**
     * Shows the card at the given index and updates the dots.
     * The index wraps around: one past the last card goes back to the first, and
     * -1 goes to the last. The formula ((i % n) + n) % n handles negative numbers.
     * Cards that aren't in the middle are made inert (can't be clicked or tabbed into)
     * and aria-hidden (skipped by screen readers).
     * @param {number} index card to show; may be out of range
     */
    function goToSlide(index) {
        currentIndex = ((index % cards.length) + cards.length) % cards.length;
        track.style.transform = 'translateX(' + calculateOffset() + 'px)';

        cards.forEach((card, i) => {
            const active = i === currentIndex;
            card.classList.toggle('active', active);
            // Hidden cards can't be tabbed into or read out
            card.inert = !active;
            card.setAttribute('aria-hidden', String(!active));
        });

        dots.forEach((dot, i) => {
            const active = i === currentIndex;
            dot.classList.toggle('active', active);
            dot.setAttribute('aria-current', active ? 'true' : 'false');
        });
    }

    // --- Autoplay + progress bar ---

    /**
     * Checks whether autoplay is allowed right now.
     * Object.values() lists the values of the paused object; some(Boolean) is true if
     * any of them is true, so this returns true only when nothing is pausing it.
     * @returns {boolean}
     */
    function shouldPlay() {
        return !Object.values(paused).some(Boolean);
    }

    /**
     * Fills the progress bar according to how much of the current card's time has passed.
     * requestAnimationFrame() calls the function again before the next screen repaint
     * (about 60 times a second), which gives a smooth bar. The returned id lets stop()
     * cancel the loop.
     */
    function updateProgress() {
        const pct = Math.min(((Date.now() - progressStart) / autoInterval) * 100, 100);
        progressBar.style.width = pct + '%';
        rafId = requestAnimationFrame(updateProgress);
    }

    /**
     * Stops autoplay and the progress bar loop, and empties the bar.
     * clearInterval() and cancelAnimationFrame() cancel the timers started in start().
     */
    function stop() {
        clearInterval(autoPlay);
        cancelAnimationFrame(rafId);
        autoPlay = null;
        rafId = null;
        progressBar.style.width = '0%';
    }

    /**
     * Starts autoplay from a fresh countdown.
     * setInterval(fn, ms) runs fn every ms milliseconds until clearInterval() is called.
     * Calls stop() first so two timers can never run at once.
     */
    function start() {
        stop();
        progressStart = Date.now();
        autoPlay = setInterval(() => {
            goToSlide(currentIndex + 1);
            progressStart = Date.now();
        }, autoInterval);
        rafId = requestAnimationFrame(updateProgress);
    }

    /**
     * Starts or stops autoplay to match the current pause reasons.
     * Called whenever one of the paused flags changes. If autoplay is already running
     * and allowed, it's left alone so the countdown isn't reset.
     */
    function syncPlayback() {
        if (shouldPlay()) {
            if (autoPlay === null) start();
        } else {
            stop();
        }
    }

    /**
     * Restarts the countdown after a manual slide change (arrow, dot, swipe, key),
     * so the visitor gets a full interval on the card they chose.
     */
    function restartTimer() {
        if (shouldPlay()) start();
    }

    // --- Controls ---
    btnLeft.addEventListener('click', () => {
        goToSlide(currentIndex - 1);
        restartTimer();
    });

    btnRight.addEventListener('click', () => {
        goToSlide(currentIndex + 1);
        restartTimer();
    });

    /**
     * Shows a pause icon while playing and a play icon while paused by the visitor,
     * and updates the button's label. aria-pressed tells screen readers it's a toggle.
     */
    function renderPauseButton() {
        pauseIcon.classList.toggle('fa-pause', !paused.user);
        pauseIcon.classList.toggle('fa-play', paused.user);
        pauseBtn.setAttribute('aria-label', paused.user ? 'Play slideshow' : 'Pause slideshow');
        pauseBtn.setAttribute('aria-pressed', String(paused.user));
    }

    pauseBtn.addEventListener('click', () => {
        paused.user = !paused.user;
        renderPauseButton();
        syncPlayback();
    });

    // Keyboard arrows when focus is inside the carousel
    wrapper.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') { goToSlide(currentIndex - 1); restartTimer(); }
        if (e.key === 'ArrowRight') { goToSlide(currentIndex + 1); restartTimer(); }
    });

    // Pause while a real mouse hovers. Touch taps fire a fake mouseenter with no
    // mouseleave, so pointer events filtered to pointerType 'mouse' are used instead.
    wrapper.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') { paused.hover = true; syncPlayback(); }
    });
    wrapper.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse') { paused.hover = false; syncPlayback(); }
    });

    // Pause while keyboard focus is inside. Mouse clicks also focus buttons in
    // Chrome/Edge, so only count focus the browser marks as :focus-visible.
    // focusin/focusout bubble up from child elements, unlike focus/blur.
    wrapper.addEventListener('focusin', (e) => {
        if (e.target.matches(':focus-visible')) { paused.focus = true; syncPlayback(); }
    });
    // relatedTarget is the element receiving focus; only resume if focus left the carousel
    wrapper.addEventListener('focusout', (e) => {
        if (!wrapper.contains(e.relatedTarget)) { paused.focus = false; syncPlayback(); }
    });

    // --- Touch swipe ---
    // Remember where the finger went down, then compare with where it lifted.
    let touchStartX = 0;
    let touchStartY = 0;

    track.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
    }, { passive: true });

    // changedTouches holds the finger that was just lifted (touches is empty by then)
    track.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        // Mostly horizontal and long enough to be a deliberate swipe
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            goToSlide(currentIndex + (dx < 0 ? 1 : -1)); // swipe left = next card
            restartTimer();
        }
    }, { passive: true });

    // --- Only run while the Projects section is on screen ---
    // IntersectionObserver calls back when the section enters or leaves the viewport.
    // threshold: 0.2 means "counts as visible once 20% of it is on screen".
    // Older browsers without it just treat the carousel as always visible.
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
            paused.offscreen = !entries[0].isIntersecting;
            syncPlayback();
        }, { threshold: 0.2 }).observe(section);
    } else {
        paused.offscreen = false;
    }

    // Card widths change with the window size, so recentre the current card
    window.addEventListener('resize', () => goToSlide(currentIndex));

    // Start
    goToSlide(0);
    renderPauseButton();
    syncPlayback();
})();

// === Active Nav Link ===
// Every <section> with an id, and every nav link that points to one (#about, #skills, ...).
// a[href^="#"] matches links whose href starts with "#".
const sections = Array.from(document.querySelectorAll('section[id]'));
const navAnchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
let clickedId = null; // set after a nav click, until the user scrolls manually

/**
 * Underlines the nav link for one section and removes it from the others.
 * @param {string|null} id section id, e.g. "projects"; null clears all links
 */
function setActive(id) {
    navAnchors.forEach((a) => {
        a.classList.toggle('active', a.getAttribute('href') === '#' + id);
    });
}

/**
 * Picks the section currently being read and underlines its link.
 * The current section is the last one whose top has passed the middle of the screen.
 * A line near the top of the screen wouldn't work for sections near the bottom of the
 * page, because the page runs out of scroll before they reach it.
 * getBoundingClientRect().top is an element's distance from the top of the viewport.
 */
function updateActiveNav() {
    const line = Math.max(120, window.innerHeight * 0.5);
    let current = null;
    sections.forEach((s) => {
        if (s.getBoundingClientRect().top <= line) current = s.id;
    });
    // At the very bottom, highlight the last section
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = sections[sections.length - 1].id;
    }
    setActive(current);
}

// The clicked link wins during the smooth scroll, so sections passed on the way don't flash
navAnchors.forEach((a) => {
    a.addEventListener('click', () => {
        clickedId = a.getAttribute('href').slice(1); // "#journey" -> "journey"
        setActive(clickedId);
    });
});

/**
 * Hands control back to scroll-based highlighting.
 * The clicked link stays active until the user scrolls manually. This matters for
 * sections near the page bottom that can't reach the top of the viewport.
 */
function releaseClick() {
    if (clickedId) {
        clickedId = null;
        updateActiveNav();
    }
}
// Any of these means the visitor is scrolling or interacting themselves
['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((evt) => {
    window.addEventListener(evt, releaseClick, { passive: true });
});

window.addEventListener('scroll', () => {
    if (!clickedId) updateActiveNav();
}, { passive: true });
// 'load' fires once images and fonts have loaded, so section positions are final
window.addEventListener('load', updateActiveNav);

// === Analytics consent ===
// Google Analytics is only loaded after the visitor clicks Accept (UK GDPR / PECR).
// Wrapped in its own immediately-run function so its variables stay private.
(() => {
    const GA_ID = 'G-HYCTTDJLRN';
    const STORAGE_KEY = 'analytics-consent'; // 'granted' | 'denied'
    const banner = document.getElementById('cookie-banner');
    const acceptBtn = document.getElementById('cookie-accept');
    const declineBtn = document.getElementById('cookie-decline');
    const settingsBtn = document.getElementById('cookie-settings');
    let gaLoaded = false;

    /**
     * Loads Google Analytics (GA4). Runs at most once per page view.
     * Sets up Google's standard gtag() queue first: commands pushed to window.dataLayer
     * are picked up when the GA script arrives. Then adds the GA <script> tag to <head>.
     * encodeURIComponent() makes the id safe to put in a URL.
     */
    function loadAnalytics() {
        if (gaLoaded) return;
        gaLoaded = true;
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag('js', new Date());
        window.gtag('config', GA_ID);
        const s = document.createElement('script');
        s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
        document.head.appendChild(s);
    }

    /**
     * Deletes Google Analytics cookies (_ga, _ga_XXXX) if consent is withdrawn.
     * document.cookie lists cookies as "name=value; name2=value2". A cookie is deleted by
     * setting it again with an expiry date in the past. GA may have set it for this host
     * or for ".host", so all variants are cleared.
     */
    function clearAnalyticsCookies() {
        const host = location.hostname;
        document.cookie.split(';').forEach((c) => {
            const name = c.split('=')[0].trim();
            if (name.startsWith('_ga')) {
                const expire = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
                document.cookie = expire;
                document.cookie = expire + '; domain=' + host;
                document.cookie = expire + '; domain=.' + host;
            }
        });
    }

    /**
     * Shows the cookie banner again (from the footer "Cookie settings" link) and moves
     * keyboard focus to Accept. preventScroll stops the page jumping to the banner.
     */
    function showBanner() {
        banner.hidden = false;
        acceptBtn.focus({ preventScroll: true });
    }

    /** Hides the cookie banner. */
    function hideBanner() {
        banner.hidden = true;
    }

    // Accept: remember the choice and load GA
    acceptBtn.addEventListener('click', () => {
        localStorage.setItem(STORAGE_KEY, 'granted');
        hideBanner();
        loadAnalytics();
    });

    // Decline: remember the choice and remove any GA cookies already set
    declineBtn.addEventListener('click', () => {
        const wasGranted = localStorage.getItem(STORAGE_KEY) === 'granted';
        localStorage.setItem(STORAGE_KEY, 'denied');
        hideBanner();
        clearAnalyticsCookies();
        // A loaded GA script can't be unloaded, so reload to stop it
        if (wasGranted && gaLoaded) location.reload();
    });

    settingsBtn.addEventListener('click', showBanner);

    // On page load: load GA if the visitor accepted before, show the banner if they
    // haven't chosen yet, and do nothing if they declined.
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'granted') {
        loadAnalytics();
    } else if (saved !== 'denied') {
        banner.hidden = false; // first visit: show without stealing focus
    }
})();
