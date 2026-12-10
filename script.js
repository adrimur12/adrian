// === Theme Toggle ===
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = themeToggle.querySelector('i');
const savedTheme = localStorage.getItem('theme') || 'dark';

if (savedTheme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
    themeIcon.classList.replace('fa-moon', 'fa-sun');
}

themeToggle.addEventListener('click', () => {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
        document.documentElement.removeAttribute('data-theme');
        themeIcon.classList.replace('fa-sun', 'fa-moon');
        localStorage.setItem('theme', 'dark');
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        themeIcon.classList.replace('fa-moon', 'fa-sun');
        localStorage.setItem('theme', 'light');
    }
});

// === Typing Effect ===
const roles = ['Web Developer', 'Automation Engineer', 'Data Analyst'];
const typedEl = document.getElementById('typed-role');
let roleIndex = 0;
let charIndex = 0;
let isDeleting = false;

function typeRole() {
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
}
typeRole();

// === Navbar Scroll ===
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
});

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

navLinks.querySelectorAll('a').forEach(link => {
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
(function() {
    var track = document.getElementById('carousel-track');
    var btnLeft = document.getElementById('carousel-left');
    var btnRight = document.getElementById('carousel-right');
    var dotsContainer = document.getElementById('carousel-dots');
    var progressBar = document.getElementById('carousel-progress-bar');
    var cards = Array.from(track.querySelectorAll('.project-card'));
    var currentIndex = 0;
    var autoPlay = null;
    var progressStart = Date.now();
    var autoInterval = 5000;
    var cardWidth = 0;
    var gap = 24;

    // Create dots
    cards.forEach(function(_, i) {
        var dot = document.createElement('button');
        dot.classList.add('carousel-dot');
        dot.setAttribute('aria-label', 'Go to project ' + (i + 1));
        if (i === 0) dot.classList.add('active');
        dot.addEventListener('click', function() {
            goToSlide(i);
            resetTimer();
        });
        dotsContainer.appendChild(dot);
    });

    var dots = Array.from(dotsContainer.querySelectorAll('.carousel-dot'));

    function calculateOffset() {
        cardWidth = cards[0].offsetWidth;
        var wrapper = document.querySelector('.carousel-wrapper');
        var wrapperWidth = wrapper.offsetWidth;
        var padding = parseFloat(getComputedStyle(wrapper).paddingLeft) || 0;
        var availableWidth = wrapperWidth - (padding * 2);
        var totalCardSpace = cardWidth + gap;
        var offset = (availableWidth / 2) - (cardWidth / 2) - (currentIndex * totalCardSpace);
        return offset;
    }

    function goToSlide(index) {
        currentIndex = ((index % cards.length) + cards.length) % cards.length;

        var offset = calculateOffset();
        track.style.transform = 'translateX(' + offset + 'px)';

        // Update active class
        cards.forEach(function(card, i) {
            card.classList.toggle('active', i === currentIndex);
        });

        // Update dots
        dots.forEach(function(dot, i) {
            dot.classList.toggle('active', i === currentIndex);
        });
    }

    function resetTimer() {
        clearInterval(autoPlay);
        progressStart = Date.now();
        autoPlay = setInterval(function() {
            goToSlide(currentIndex + 1);
            progressStart = Date.now();
        }, autoInterval);
    }

    function updateProgress() {
        if (autoPlay !== null) {
            var elapsed = Date.now() - progressStart;
            var pct = Math.min((elapsed / autoInterval) * 100, 100);
            progressBar.style.width = pct + '%';
        }
        requestAnimationFrame(updateProgress);
    }

    btnLeft.addEventListener('click', function() {
        goToSlide(currentIndex - 1);
        resetTimer();
    });

    btnRight.addEventListener('click', function() {
        goToSlide(currentIndex + 1);
        resetTimer();
    });

    // Pause on hover over any card
    cards.forEach(function(card) {
        card.addEventListener('mouseenter', function() {
            clearInterval(autoPlay);
            autoPlay = null;
            progressBar.style.width = '0%';
        });
        card.addEventListener('mouseleave', function() {
            resetTimer();
        });
    });

    // Handle resize
    window.addEventListener('resize', function() {
        goToSlide(currentIndex);
    });

    // Start
    goToSlide(0);
    resetTimer();
    updateProgress();
})();

// === Active Nav Link ===
var sections = Array.from(document.querySelectorAll('section[id]'));
var navAnchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
var clickedId = null;   // set while a nav-click smooth scroll is in progress

function setActive(id) {
    navAnchors.forEach(function(a) {
        a.classList.toggle('active', a.getAttribute('href') === '#' + id);
    });
}

function updateActiveNav() {
    // Last section whose top has passed the line just under the navbar
    var line = 120;
    var current = null;
    sections.forEach(function(section) {
        if (section.getBoundingClientRect().top <= line) current = section.id;
    });
    // At the very bottom, highlight the last section
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = sections[sections.length - 1].id;
    }
    setActive(current);
}

// Clicked link wins during the smooth scroll, so intermediate sections don't flash
navAnchors.forEach(function(a) {
    a.addEventListener('click', function() {
        clickedId = a.getAttribute('href').slice(1);
        setActive(clickedId);
    });
});

// The clicked link stays active until the user scrolls manually. This matters for
// sections near the page bottom that can't reach the top of the viewport.
function releaseClick() {
    if (clickedId) { clickedId = null; updateActiveNav(); }
}
['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function(evt) {
    window.addEventListener(evt, releaseClick, { passive: true });
});

window.addEventListener('scroll', function() {
    if (clickedId) return;
    updateActiveNav();
});
window.addEventListener('load', updateActiveNav);
