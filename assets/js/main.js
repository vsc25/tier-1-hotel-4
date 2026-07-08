/* ============================================
   CROSSCLOUDA T1 - HOTEL VERTICAL
   Main JavaScript (main.js)
   Scroll-to-top, Pill Nav, Smooth Scroll, Section Reveals
   ============================================ */

(function() {
  'use strict';

  // ============================================
  // SCROLL-TO-TOP BUTTON
  // Positioned BOTTOM-LEFT (opposite of chat widget on bottom-right)
  // ============================================
  const scrollToTopBtn = document.getElementById('scrollToTop');
  const SCROLL_THRESHOLD = 300;

  function handleScroll() {
    const scrollY = window.scrollY || window.pageYOffset;
    if (scrollY > SCROLL_THRESHOLD) {
      scrollToTopBtn.classList.add('visible');
    } else {
      scrollToTopBtn.classList.remove('visible');
    }
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (scrollToTopBtn) {
    window.addEventListener('scroll', handleScroll, { passive: true });
    scrollToTopBtn.addEventListener('click', scrollToTop);
  }

  // ============================================
  // PILL NAVBAR - Scroll Lift Effect
  // ============================================
  const pillNav = document.getElementById('pillNav');
  const SCROLL_LIFT_THRESHOLD = 80;

  function handlePillNavScroll() {
    const scrollY = window.scrollY || window.pageYOffset;
    if (scrollY > SCROLL_LIFT_THRESHOLD) {
      pillNav.classList.add('scrolled');
    } else {
      pillNav.classList.remove('scrolled');
    }
  }

  if (pillNav) {
    window.addEventListener('scroll', handlePillNavScroll, { passive: true });
  }

  // ============================================
  // PILL NAVBAR - Mobile Toggle
  // ============================================
  const pillToggle = document.getElementById('pillToggle');
  const pillLinks = document.getElementById('pillLinks');

  function togglePillNav() {
    const isExpanded = pillToggle.getAttribute('aria-expanded') === 'true';
    pillToggle.setAttribute('aria-expanded', !isExpanded);
    pillLinks.classList.toggle('active');
    pillNav.classList.toggle('menu-open', !isExpanded);

    // Toggle body scroll lock when menu is open
    if (!isExpanded) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }

  function closePillNav() {
    pillToggle.setAttribute('aria-expanded', 'false');
    pillLinks.classList.remove('active');
    pillNav.classList.remove('menu-open');
    document.body.style.overflow = '';
  }

  if (pillToggle && pillLinks) {
    pillToggle.addEventListener('click', function(e) {
      e.stopPropagation();
      togglePillNav();
    });

    document.addEventListener('click', function(e) {
      if (!pillNav.contains(e.target) && pillLinks.classList.contains('active')) {
        closePillNav();
      }
    });

    pillLinks.querySelectorAll('a').forEach(function(link) {
      link.addEventListener('click', closePillNav);
    });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && pillLinks.classList.contains('active')) {
        closePillNav();
      }
    });
  }

  // ============================================
  // SMOOTH SCROLL for anchor links
  // ============================================
  document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        e.preventDefault();
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // ============================================
  // SECTION REVEAL ON SCROLL
  // ============================================
  const revealElements = document.querySelectorAll('.section-reveal');
  if (revealElements.length > 0 && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    revealElements.forEach(function(el) {
      revealObserver.observe(el);
    });
  } else {
    revealElements.forEach(function(el) {
      el.classList.add('visible');
    });
  }

  // ============================================
  // SKIP LINK FOCUS MANAGEMENT
  // ============================================
  const skipLink = document.querySelector('.skip-link');
  const mainContent = document.getElementById('main-content');
  if (skipLink && mainContent) {
    skipLink.addEventListener('click', function(e) {
      e.preventDefault();
      mainContent.setAttribute('tabindex', '-1');
      mainContent.focus();
      mainContent.removeAttribute('tabindex');
    });
  }

  // ============================================
  // ACTIVE NAV LINK HIGHLIGHTING
  // ============================================
  const currentPath = window.location.pathname;
  const navLinks = document.querySelectorAll('.pill-links a');
  navLinks.forEach(function(link) {
    const linkPath = link.getAttribute('href');
    if (currentPath.endsWith(linkPath) || (currentPath === '/' && linkPath === 'index.html')) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });

  // ============================================
  // PERFORMANCE: Lazy load images
  // ============================================
  if ('IntersectionObserver' in window) {
    const lazyImages = document.querySelectorAll('img[loading="lazy"]');
    const imageObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.classList.add('loaded');
          imageObserver.unobserve(img);
        }
      });
    }, { rootMargin: '50px 0px' });
    lazyImages.forEach(function(img) {
      imageObserver.observe(img);
    });
  }

  // ============================================
  // CONSOLE BRANDING
  // ============================================
  console.log('%c CrossCloudAI ', 'background: #011229; color: #0FCCC5; font-size: 20px; font-weight: bold; padding: 10px; border-radius: 8px;');
  console.log('%c Hotel T1 Website - Built with security and elegance in mind', 'color: #C1502E; font-size: 14px;');

})();
