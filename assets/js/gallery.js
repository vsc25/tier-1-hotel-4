/* ============================================
   CROSSCLOUDA T1 - HOTEL VERTICAL
   Gallery JavaScript (gallery.js)
   Lightbox2 initialization and gallery grid
   ============================================ */

(function() {
  'use strict';

  // ============================================
  // LIGHTBOX2 INITIALIZATION
  // ============================================
  function initLightbox() {
    // Check if Lightbox2 is loaded
    if (typeof lightbox !== 'undefined') {
      lightbox.option({
        'resizeDuration': 200,
        'wrapAround': true,
        'albumLabel': 'Image %1 of %2',
        'fadeDuration': 300,
        'imageFadeDuration': 300,
        'positionFromTop': 80,
        'disableScrolling': true
      });
    } else {
      // Retry after a short delay if Lightbox2 hasn't loaded yet
      setTimeout(initLightbox, 500);
    }
  }

  // ============================================
  // GALLERY FILTERING
  // ============================================
  function initGalleryFilter() {
    const filterButtons = document.querySelectorAll('.gallery-filter-btn');
    const galleryItems = document.querySelectorAll('.gallery-item');

    if (filterButtons.length === 0) return;

    filterButtons.forEach(function(button) {
      button.addEventListener('click', function() {
        const filter = this.getAttribute('data-filter');

        // Update active state
        filterButtons.forEach(function(btn) {
          btn.classList.remove('active');
          btn.setAttribute('aria-pressed', 'false');
        });
        this.classList.add('active');
        this.setAttribute('aria-pressed', 'true');

        // Filter items
        galleryItems.forEach(function(item) {
          const category = item.getAttribute('data-category');

          if (filter === 'all' || category === filter) {
            item.style.display = 'block';
            item.style.animation = 'fade-in-scale 0.4s ease forwards';
          } else {
            item.style.display = 'none';
          }
        });
      });
    });
  }

  // ============================================
  // LAZY LOADING FOR GALLERY IMAGES
  // ============================================
  function initLazyGallery() {
    const galleryImages = document.querySelectorAll('.gallery-item img[data-src]');

    if ('IntersectionObserver' in window) {
      const imageObserver = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            const img = entry.target;
            img.src = img.getAttribute('data-src');
            img.removeAttribute('data-src');
            img.classList.add('loaded');
            imageObserver.unobserve(img);
          }
        });
      }, {
        rootMargin: '100px 0px'
      });

      galleryImages.forEach(function(img) {
        imageObserver.observe(img);
      });
    } else {
      // Fallback: load all images immediately
      galleryImages.forEach(function(img) {
        img.src = img.getAttribute('data-src');
        img.removeAttribute('data-src');
      });
    }
  }

  // ============================================
  // IMAGE COUNT UPDATE
  // ============================================
  function updateImageCount() {
    const countElements = document.querySelectorAll('.gallery-count');
    const galleryItems = document.querySelectorAll('.gallery-item');

    countElements.forEach(function(el) {
      el.textContent = galleryItems.length + ' photos';
    });
  }

  // ============================================
  // INITIALIZATION
  // ============================================
  function init() {
    initLightbox();
    initGalleryFilter();
    initLazyGallery();
    updateImageCount();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
