import { Component, AfterViewInit, OnDestroy, Inject, PLATFORM_ID, HostListener } from '@angular/core';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements AfterViewInit, OnDestroy {
  private isBrowser: boolean;
  menuOpen = false;
  isScrolled = false;

  constructor(@Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  @HostListener('window:scroll')
  onScroll(): void {
    if (!this.isBrowser) return;
    this.isScrolled = window.scrollY > 50;
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu(): void {
    this.menuOpen = false;
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser) return;

    gsap.registerPlugin(ScrollTrigger);

    requestAnimationFrame(() => {
      this.initHeroAnimations();
      this.initScrollAnimations();
      this.initCounterAnimations();
    });
  }

  ngOnDestroy(): void {
    if (this.isBrowser) {
      ScrollTrigger.getAll().forEach((t) => t.kill());
    }
  }

  private initHeroAnimations(): void {
    const heroEls = gsap.utils.toArray<HTMLElement>('[data-animate="hero"]');

    gsap.to(heroEls, {
      opacity: 1,
      y: 0,
      duration: 0.9,
      stagger: 0.15,
      ease: 'power3.out',
      delay: 0.2,
    });
  }

  private initCounterAnimations(): void {
    const statsSection = document.querySelector('[data-animate="stats"]');
    if (!statsSection) return;

    const counters = statsSection.querySelectorAll('.stat-number');
    counters.forEach((counter) => {
      const target = parseInt(counter.getAttribute('data-count') || '0', 10);
      const obj = { val: 0 };

      gsap.to(obj, {
        val: target,
        duration: 2,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: statsSection,
          start: 'top 80%',
          toggleActions: 'play none none none',
        },
        onUpdate: () => {
          counter.textContent = Math.round(obj.val).toString();
        },
      });
    });
  }

  private initScrollAnimations(): void {
    // --- Slide-up sections ---
    const slideUpEls = gsap.utils.toArray<HTMLElement>('[data-animate="slide-up"]');
    slideUpEls.forEach((el) => {
      gsap.to(el, {
        scrollTrigger: {
          trigger: el,
          start: 'top 85%',
          toggleActions: 'play none none none',
        },
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: 'power3.out',
      });
    });

    // --- Metric cards stagger ---
    const metricsContainer = document.querySelector('[data-animate="metrics"]');
    if (metricsContainer) {
      const metricCards = metricsContainer.querySelectorAll('.metric-card');
      gsap.to(metricCards, {
        scrollTrigger: {
          trigger: metricsContainer,
          start: 'top 80%',
          toggleActions: 'play none none none',
        },
        opacity: 1,
        y: 0,
        duration: 0.7,
        stagger: 0.12,
        ease: 'power3.out',
      });
    }

    // --- Stats section ---
    const statsSection = document.querySelector('[data-animate="stats"]');
    if (statsSection) {
      const statCards = statsSection.querySelectorAll('.stat-card');
      gsap.to(statCards, {
        scrollTrigger: {
          trigger: statsSection,
          start: 'top 80%',
          toggleActions: 'play none none none',
        },
        opacity: 1,
        y: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out',
      });
    }

    // --- Feature cards stagger ---
    const featureCards = gsap.utils.toArray<HTMLElement>('[data-animate="feature"]');
    if (featureCards.length) {
      gsap.to(featureCards, {
        scrollTrigger: {
          trigger: featureCards[0],
          start: 'top 85%',
          toggleActions: 'play none none none',
        },
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.7,
        stagger: 0.1,
        ease: 'back.out(1.2)',
      });
    }

    // --- Horizontal timeline pin scroll ---
    const timelineSection = document.querySelector('.timeline-section') as HTMLElement;
    const timelineTrack = document.querySelector('.timeline-track') as HTMLElement;
    const timelineProgressBar = document.querySelector('.timeline-progress-bar') as HTMLElement;

    if (timelineSection && timelineTrack) {
      const cards = timelineTrack.querySelectorAll('.timeline-card');
      const cardWidth = 300;
      const gap = 24;
      const totalScroll = (cards.length - 1) * (cardWidth + gap);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: timelineSection,
          start: 'top top',
          end: `+=${totalScroll + 400}`,
          pin: true,
          scrub: 1,
          anticipatePin: 1,
        },
      });

      tl.to(timelineTrack, {
        x: -totalScroll,
        duration: 1,
        ease: 'none',
      });

      if (timelineProgressBar) {
        tl.to(
          timelineProgressBar,
          {
            width: '100%',
            duration: 1,
            ease: 'none',
          },
          0,
        );
      }

      cards.forEach((card, i) => {
        gsap.fromTo(
          card,
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: timelineSection,
              start: `top+=${i * (cardWidth + gap) * 0.4} top`,
              toggleActions: 'play none none none',
            },
          },
        );
      });
    }
  }
}
