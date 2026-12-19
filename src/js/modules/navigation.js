/**
 * TRNDK Navigation Module (Phase 2 & Enhancements)
 * Handles sticky glassmorphic navbar transitions on scroll,
 * accessible mobile drawer with ARIA attributes and scroll lock,
 * keyboard navigation (Escape key handling),
 * and automatic active section highlighting as the page scrolls.
 */

class NavigationManager {
  constructor() {
    this.navbar = null;
    this.mobileToggle = null;
    this.mobileDrawer = null;
    this.mobileBackdrop = null;
    this.mobileCloseBtn = null;
    this.navLinks = [];
    this.isOpen = false;
    this.activeSectionId = null;
    this.sectionToNavMap = {
      home: 'home',
      trustedClients: 'trustedClients',
      services: 'services',
      portfolio: 'portfolio-gallery',
      about: 'about',
      'how-we-work': 'about',
      faq: 'about',
      'portfolio-gallery': 'portfolio-gallery',
      quote: 'contact',
      contact: 'contact'
    };
  }

  init() {
    this.navbar = document.getElementById('mainNavbar');
    this.mobileToggle = document.getElementById('mobileMenuToggle');
    this.mobileDrawer = document.getElementById('mobileNavDrawer');
    this.mobileBackdrop = document.getElementById('mobileNavBackdrop');
    this.mobileCloseBtn = document.getElementById('mobileCloseBtn');
    this.navLinks = document.querySelectorAll('.nav-link');
    this.drawerBackground = document.querySelectorAll('body > header, body > main, body > footer');

    this.bindScroll();
    this.bindMobileDrawer();
    this.bindAnchorScroll();
    this.initSectionSpy();
  }

  bindScroll() {
    if (!this.navbar) return;

    const onScroll = () => {
      const isScrolled = window.scrollY > 30;
      if (isScrolled) {
        this.navbar.classList.add('navbar-scrolled');
      } else {
        this.navbar.classList.remove('navbar-scrolled');
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll(); // initial position check
  }

  bindMobileDrawer() {
    if (!this.mobileToggle || !this.mobileDrawer) return;

    this.mobileToggle.addEventListener('click', (e) => {
      e.preventDefault();
      this.toggleDrawer();
    });

    if (this.mobileCloseBtn) {
      this.mobileCloseBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.closeDrawer();
      });
    }

    if (this.mobileBackdrop) {
      this.mobileBackdrop.addEventListener('click', () => {
        this.closeDrawer();
      });
    }

    this.mobileDrawer.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeDrawer();
      } else if (e.key === 'Tab') {
        const controls = Array.from(this.mobileDrawer.querySelectorAll('a[href], button'));
        const first = controls[0];
        const last = controls.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    this.mobileDrawer.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        this.closeDrawer(false);
      });
    });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
      if (e.matches && this.isOpen) this.closeDrawer(false);
    });
  }

  openDrawer() {
    this.isOpen = true;
    this.mobileDrawer.classList.remove('invisible', 'ltr:translate-x-full', 'rtl:-translate-x-full', 'pointer-events-none', 'opacity-0');
    this.mobileDrawer.classList.add('translate-x-0', 'opacity-100');
    
    if (this.mobileBackdrop) {
      this.mobileBackdrop.classList.remove('hidden', 'opacity-0', 'pointer-events-none');
      this.mobileBackdrop.classList.add('opacity-100');
    }

    this.mobileToggle?.setAttribute('aria-expanded', 'true');
    this.drawerBackground.forEach(section => { section.inert = true; });
    this.mobileDrawer.inert = false;
    window.requestAnimationFrame(() => {
      if (this.isOpen) this.mobileCloseBtn?.focus({ preventScroll: true });
    });
  }

  closeDrawer(restoreFocus = true) {
    this.isOpen = false;
    this.mobileDrawer.inert = true;
    this.drawerBackground.forEach(section => { section.inert = false; });
    this.mobileDrawer.classList.remove('translate-x-0', 'opacity-100');
    this.mobileDrawer.classList.add('ltr:translate-x-full', 'rtl:-translate-x-full', 'opacity-0', 'pointer-events-none');

    setTimeout(() => {
      if (!this.isOpen && this.mobileDrawer) {
        this.mobileDrawer.classList.add('invisible');
      }
    }, 300);

    if (this.mobileBackdrop) {
      this.mobileBackdrop.classList.remove('opacity-100');
      this.mobileBackdrop.classList.add('opacity-0', 'pointer-events-none');
      setTimeout(() => {
        if (!this.isOpen && this.mobileBackdrop) {
          this.mobileBackdrop.classList.add('hidden');
        }
      }, 300);
    }

    this.mobileToggle?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) this.mobileToggle?.focus({ preventScroll: true });
  }

  toggleDrawer() {
    if (this.isOpen) {
      this.closeDrawer();
    } else {
      this.openDrawer();
    }
  }

  bindAnchorScroll() {
    document.addEventListener('click', (e) => {
      const anchor = e.target.closest('a[href^="#"]');
      if (!anchor || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;

      const target = document.getElementById(anchor.hash.slice(1));
      if (!target) return;
      e.preventDefault();

      const mapped = this.sectionToNavMap[target.id];
      if (mapped) this.setActiveLink(mapped);

      const focusTarget = target.querySelector('h1, h2') || target;
      if (!focusTarget.hasAttribute('tabindex')) focusTarget.tabIndex = -1;
      focusTarget.focus({ preventScroll: true });
      target.scrollIntoView();
      if (window.location.hash !== anchor.hash) {
        window.history.pushState(null, '', anchor.hash);
      }
    });
  }

  initSectionSpy() {
    this.sections = Array.from(document.querySelectorAll('main section[id]'))
      .filter(section => Object.hasOwn(this.sectionToNavMap, section.id));

    let scrollTicking = false;
    const queueUpdate = () => {
      if (!scrollTicking) {
        window.requestAnimationFrame(() => {
          this.updateActiveSection();
          scrollTicking = false;
        });
        scrollTicking = true;
      }
    };
    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', queueUpdate);

    window.addEventListener('hashchange', () => {
      this.handleHashNavigation();
    });

    if (window.location.hash) {
      this.handleHashNavigation();
    } else {
      this.setActiveLink('home');
    }
  }

  handleHashNavigation() {
    const hash = window.location.hash.replace('#', '');
    const mapped = this.sectionToNavMap[hash];
    if (mapped) {
      this.setActiveLink(mapped);
    }
  }

  updateActiveSection() {
    const scrollY = window.scrollY || window.pageYOffset;
    const windowHeight = window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;

    // Boundary 1: Top of document
    if (scrollY < 100) {
      this.setActiveLink('home');
      return;
    }

    // Boundary 2: Bottom of document (Contact section)
    if (windowHeight + scrollY >= docHeight - 80) {
      this.setActiveLink('contact');
      return;
    }

    // Track the section reached just below the fixed header in document order.
    const headerLine = 120;
    let currentId = 'home';
    for (const section of this.sections) {
      const bounds = section.getBoundingClientRect();
      if (bounds.height > 0 && bounds.top <= headerLine) {
        currentId = section.id;
      }
    }

    this.setActiveLink(this.sectionToNavMap[currentId]);
  }

  setActiveLink(targetId) {
    if (this.activeSectionId === targetId) return;
    this.activeSectionId = targetId;

    const targetHref = '#' + targetId;
    this.navLinks.forEach(link => {
      if (link.getAttribute('href') === targetHref) {
        link.classList.add('nav-link-active');
        link.setAttribute('aria-current', 'location');
      } else {
        link.classList.remove('nav-link-active');
        link.removeAttribute('aria-current');
      }
    });
  }
}

export const navigationManager = new NavigationManager();
