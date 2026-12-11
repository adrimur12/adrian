const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// === Theme Toggle ===
// The saved theme is applied by an inline script in <head>; this only syncs the icon and handles clicks.
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = themeToggle.querySelector('i');

function isLightTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light';
}

function syncThemeIcon() {
    const light = isLightTheme();
    themeIcon.classList.toggle('fa-sun', light);
    themeIcon.classList.toggle('fa-moon', !light);
    themeToggle.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
}

syncThemeIcon();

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
    let roleIndex = 0;
    let charIndex = 0;
    let isDeleting = false;

    const typeRole = () => {
        const current = roles[roleIndex];
        if (isDeleting) {
            typedEl.textContent = current.substring(0, charIndex--);
            if (charIndex < 0) {
                isDeleting = false;
                roleIndex = (roleIndex + 1) % roles.length;
                setTimeout(typeRole, 400);
                return;
            }
            setTimeout(typeRole, 40);
        } else {
            typedEl.textContent = current.substring(0, charIndex++);
            if (charIndex > current.length) {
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
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
}, { passive: true });

// === Mobile Nav Toggle ===
const navToggle = document.getElementById('nav-toggle');
const navLinks = document.getElementById('nav-links');
const navBackdrop = document.getElementById('nav-backdrop');

function setMenu(open) {
    navLinks.classList.toggle('open', open);
    navToggle.classList.toggle('open', open);
    navBackdrop.classList.toggle('show', open);
    navToggle.setAttribute('aria-expanded', open);
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
}

navToggle.addEventListener('click', () => {
    setMenu(!navLinks.classList.contains('open'));
});

navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
});

navBackdrop.addEventListener('click', () => setMenu(false));

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMenu(false);
});

// Close the menu if the window grows back to desktop width
window.addEventListener('resize', () => {
    if (window.innerWidth > 768) setMenu(false);
});

// === Carousel (Sliding) ===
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
    const autoInterval = 5000;

    let currentIndex = 0;
    let autoPlay = null;
    let progressStart = 0;
    let rafId = null;

    // Reasons the slideshow is stopped. It only plays when all are false.
    const paused = {
        user: prefersReducedMotion, // pause button (on by default for reduced motion)
        hover: false,
        focus: false,
        offscreen: true,            // updated by IntersectionObserver
    };

    // Create dots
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

    function calculateOffset() {
        const cardWidth = cards[0].offsetWidth;
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        const padding = parseFloat(getComputedStyle(wrapper).paddingLeft) || 0;
        const availableWidth = wrapper.offsetWidth - padding * 2;
        return availableWidth / 2 - cardWidth / 2 - currentIndex * (cardWidth + gap);
    }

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
    function shouldPlay() {
        return !Object.values(paused).some(Boolean);
    }

    function updateProgress() {
        const pct = Math.min(((Date.now() - progressStart) / autoInterval) * 100, 100);
        progressBar.style.width = pct + '%';
        rafId = requestAnimationFrame(updateProgress);
    }

    function stop() {
        clearInterval(autoPlay);
        cancelAnimationFrame(rafId);
        autoPlay = null;
        rafId = null;
        progressBar.style.width = '0%';
    }

    function start() {
        stop();
        progressStart = Date.now();
        autoPlay = setInterval(() => {
            goToSlide(currentIndex + 1);
            progressStart = Date.now();
        }, autoInterval);
        rafId = requestAnimationFrame(updateProgress);
    }

    // Start or stop to match the current pause reasons
    function syncPlayback() {
        if (shouldPlay()) {
            if (autoPlay === null) start();
        } else {
            stop();
        }
    }

    // After a manual slide change, give the user a full interval on the new card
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
    wrapper.addEventListener('focusin', (e) => {
        if (e.target.matches(':focus-visible')) { paused.focus = true; syncPlayback(); }
    });
    wrapper.addEventListener('focusout', (e) => {
        if (!wrapper.contains(e.relatedTarget)) { paused.focus = false; syncPlayback(); }
    });

    // --- Touch swipe ---
    let touchStartX = 0;
    let touchStartY = 0;

    track.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        // Mostly horizontal and long enough to be a deliberate swipe
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            goToSlide(currentIndex + (dx < 0 ? 1 : -1));
            restartTimer();
        }
    }, { passive: true });

    // --- Only run while the Projects section is on screen ---
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
            paused.offscreen = !entries[0].isIntersecting;
            syncPlayback();
        }, { threshold: 0.2 }).observe(section);
    } else {
        paused.offscreen = false;
    }

    window.addEventListener('resize', () => goToSlide(currentIndex));

    // Start
    goToSlide(0);
    renderPauseButton();
    syncPlayback();
})();

// === Active Nav Link ===
const sections = Array.from(document.querySelectorAll('section[id]'));
const navAnchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
let clickedId = null; // set after a nav click, until the user scrolls manually

function setActive(id) {
    navAnchors.forEach((a) => {
        a.classList.toggle('active', a.getAttribute('href') === '#' + id);
    });
}

function updateActiveNav() {
    // Last section whose top has passed the middle of the screen. A line near the top
    // (e.g. 120px) can't be reached by sections near the page bottom, because the page
    // runs out of scroll first: "How I Work" was skipped and Connect lit up instead.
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
        clickedId = a.getAttribute('href').slice(1);
        setActive(clickedId);
    });
});

// The clicked link stays active until the user scrolls manually. This matters for
// sections near the page bottom that can't reach the top of the viewport.
function releaseClick() {
    if (clickedId) {
        clickedId = null;
        updateActiveNav();
    }
}
['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((evt) => {
    window.addEventListener(evt, releaseClick, { passive: true });
});

window.addEventListener('scroll', () => {
    if (!clickedId) updateActiveNav();
}, { passive: true });
window.addEventListener('load', updateActiveNav);

// === Analytics consent ===
// Google Analytics is only loaded after the visitor clicks Accept (UK GDPR / PECR).
(() => {
    const GA_ID = 'G-HYCTTDJLRN';
    const STORAGE_KEY = 'analytics-consent'; // 'granted' | 'denied'
    const banner = document.getElementById('cookie-banner');
    const acceptBtn = document.getElementById('cookie-accept');
    const declineBtn = document.getElementById('cookie-decline');
    const settingsBtn = document.getElementById('cookie-settings');
    let gaLoaded = false;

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

    // Remove GA cookies (_ga, _ga_XXXX) if consent is withdrawn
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

    function showBanner() {
        banner.hidden = false;
        acceptBtn.focus({ preventScroll: true });
    }

    function hideBanner() {
        banner.hidden = true;
    }

    acceptBtn.addEventListener('click', () => {
        localStorage.setItem(STORAGE_KEY, 'granted');
        hideBanner();
        loadAnalytics();
    });

    declineBtn.addEventListener('click', () => {
        const wasGranted = localStorage.getItem(STORAGE_KEY) === 'granted';
        localStorage.setItem(STORAGE_KEY, 'denied');
        hideBanner();
        clearAnalyticsCookies();
        // A loaded GA script can't be unloaded, so reload to stop it
        if (wasGranted && gaLoaded) location.reload();
    });

    settingsBtn.addEventListener('click', showBanner);

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'granted') {
        loadAnalytics();
    } else if (saved !== 'denied') {
        banner.hidden = false; // first visit: show without stealing focus
    }
})();
