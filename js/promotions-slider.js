
import { db } from "./firebase.js";

import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/* =========================================
   PREPSA PREMIUM PROMOTIONS SLIDER
   Firebase + Cloudinary Integration
========================================= */

const track = document.getElementById("prepsa-promotion-track");
const dotsContainer = document.getElementById("promotion-dots");
const prevButton = document.getElementById("promotion-prev");
const nextButton = document.getElementById("promotion-next");

if (track && dotsContainer && prevButton && nextButton) {

  /* =========================================
     CONFIGURATION
  ========================================= */

  const SLIDE_INTERVAL = 5000;
  const INTERACTION_PAUSE = 8000;
  const MEDIA_LIMIT = 100;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const TRANSITION_DURATION = reducedMotion ? 0 : 900;
  const ZOOM_DURATION = reducedMotion ? 0 : 1200;

  /* =========================================
     SLIDER STATE
  ========================================= */

  let promotions = [];
  let currentIndex = 0;

  let sliderTimer = null;
  let resumeTimer = null;
  let resizeTimer = null;

  let viewport = null;

  let isHovering = false;
  let isFocused = false;
  let isPageHidden = document.hidden;
  let interactionPaused = false;

  const hoverArea = track.parentElement || track;

  /* =========================================
     RESPONSIVE SLIDER HEIGHT
  ========================================= */

  function adjustSliderHeight() {

    if (!viewport) return;

    if (window.innerWidth < 640) {

      // Mobile phones
      viewport.style.height =
        "clamp(260px, 48vh, 360px)";

    } else if (window.innerWidth < 1024) {

      // Tablets
      viewport.style.height =
        "clamp(380px, 60vh, 550px)";

    } else {

      // Desktop
      viewport.style.height =
        "min(65vh, 650px)";

    }

  }

  /* =========================================
     LOAD PUBLISHED PROMOTIONS
  ========================================= */

  async function loadPromotions() {

    try {

      const mediaQuery = query(
        collection(db, "media"),
        where("status", "==", "published"),
        orderBy("createdAt", "desc"),
        limit(MEDIA_LIMIT)
      );

      const snapshot = await getDocs(mediaQuery);

      promotions = snapshot.docs
        .map(document => ({
          id: document.id,
          ...document.data()
        }))
        .filter(item =>
          item.category === "promotions" &&
          item.resourceType === "image" &&
          typeof item.secureUrl === "string" &&
          item.secureUrl.startsWith("https://")
        );

      if (promotions.length === 0) {

        showMessage(
          "No promotional designs have been published yet."
        );

        return;

      }

      buildSlider();

    } catch (error) {

      console.error(
        "PREPSA Promotions Slider Error:",
        error
      );

      showMessage(
        "Unable to load promotional designs. Please refresh the page."
      );

    }

  }

  /* =========================================
     MESSAGE DISPLAY
  ========================================= */

  function showMessage(message) {

    stopAutoSlide();

    track.replaceChildren();
    dotsContainer.replaceChildren();

    viewport = null;

    const text = document.createElement("p");

    text.className =
      "flex min-h-[240px] w-full items-center justify-center px-6 text-center text-sm text-white/70";

    text.textContent = message;

    track.appendChild(text);

    prevButton.classList.add("hidden");
    nextButton.classList.add("hidden");

  }

  /* =========================================
     BUILD SLIDER
  ========================================= */

  function buildSlider() {

    stopAutoSlide();

    track.replaceChildren();

    currentIndex = 0;

    viewport = document.createElement("div");

    viewport.className =
      "relative w-full overflow-hidden rounded-xl bg-black/20";

    viewport.style.minHeight = "260px";
    viewport.style.isolation = "isolate";

    // Set the correct height for the current screen.
    adjustSliderHeight();

    /* CREATE PROMOTIONAL SLIDES */

    promotions.forEach((item, index) => {

      const slide = document.createElement("div");

      slide.className = "promotion-slide";

      slide.style.position = "absolute";
      slide.style.inset = "0";
      slide.style.display = "flex";
      slide.style.alignItems = "center";
      slide.style.justifyContent = "center";

      slide.style.opacity =
        index === 0 ? "1" : "0";

      slide.style.transform =
        index === 0 ? "scale(1)" : "scale(1.035)";

      slide.style.transition =
        `opacity ${TRANSITION_DURATION}ms ease, transform ${ZOOM_DURATION}ms cubic-bezier(0.22, 1, 0.36, 1)`;

      slide.style.zIndex =
        index === 0 ? "2" : "1";

      slide.style.pointerEvents =
        index === 0 ? "auto" : "none";
      /* PREMIUM FLYER BACKGROUND */

slide.style.background = `
  radial-gradient(
    ellipse at 15% 20%,
    rgba(0, 180, 216, 0.16),
    transparent 45%
  ),
  radial-gradient(
    ellipse at 85% 80%,
    rgba(212, 175, 55, 0.15),

function buildSlider() {

  stopAutoSlide();

  track.replaceChildren();

  currentIndex = 0;

  viewport = document.createElement("div");

  viewport.className =
    "relative w-full overflow-hidden rounded-xl bg-black/20";

  viewport.style.minHeight = "260px";
  viewport.style.isolation = "isolate";

  // Responsive height
  adjustSliderHeight();

  /* CREATE PROMOTIONAL SLIDES */

  promotions.forEach((item, index) => {

    const slide = document.createElement("div");

    slide.className = "promotion-slide";

    slide.style.position = "absolute";
    slide.style.inset = "0";
    slide.style.display = "flex";
    slide.style.alignItems = "center";
    slide.style.justifyContent = "center";

    slide.style.opacity =
      index === 0 ? "1" : "0";

    slide.style.transform =
      index === 0 ? "scale(1)" : "scale(1.035)";

    slide.style.transition =
      `opacity ${TRANSITION_DURATION}ms ease, transform ${ZOOM_DURATION}ms cubic-bezier(0.22, 1, 0.36, 1)`;

    slide.style.zIndex =
      index === 0 ? "2" : "1";

    slide.style.pointerEvents =
      index === 0 ? "auto" : "none";


    /* =========================================
       DYNAMIC FLYER-MATCHING BACKGROUND
    ========================================= */

    const backgroundLayer = document.createElement("div");

    backgroundLayer.style.position = "absolute";
    backgroundLayer.style.inset = "0";
    backgroundLayer.style.overflow = "hidden";
    backgroundLayer.style.zIndex = "0";

    const backgroundImage = document.createElement("img");

    backgroundImage.src = item.secureUrl;
    backgroundImage.alt = "";
    backgroundImage.setAttribute("aria-hidden", "true");

    backgroundImage.style.width = "100%";
    backgroundImage.style.height = "100%";
    backgroundImage.style.objectFit = "cover";
    backgroundImage.style.filter = "blur(24px)";
    backgroundImage.style.transform = "scale(1.15)";
    backgroundImage.style.opacity = "0.65";

    backgroundLayer.appendChild(backgroundImage);

    const backgroundOverlay = document.createElement("div");

    backgroundOverlay.style.position = "absolute";
    backgroundOverlay.style.inset = "0";

    backgroundOverlay.style.background =
      "linear-gradient(135deg, rgba(7,24,49,0.20), rgba(7,24,49,0.35))";

    backgroundLayer.appendChild(backgroundOverlay);

    slide.appendChild(backgroundLayer);


    /* =========================================
       ORIGINAL PROMOTIONAL IMAGE
    ========================================= */

    const image = document.createElement("img");

    image.src = item.secureUrl;

    image.alt =
      item.alt ||
      item.title ||
      "PREPSA promotional design";

    image.loading =
      index === 0 ? "eager" : "lazy";

    image.decoding = "async";

    image.className =
      "block h-full w-full object-contain";

    image.style.position = "relative";
    image.style.zIndex = "1";
    image.style.userSelect = "none";

    image.draggable = false;

    image.onerror = () => {

      console.error(
        "PREPSA promotional image failed to load:",
        item.id
      );

      slide.style.display = "none";

      if (index === currentIndex && promotions.length > 1) {
        nextSlide();
      }

      const remainingSlides = Array.from(
        viewport.querySelectorAll(".promotion-slide")
      ).filter(existingSlide =>
        existingSlide.style.display !== "none"
      );

      if (remainingSlides.length === 0) {

        showMessage(
          "Promotional designs could not be displayed. Please refresh the page."
        );

      }

    };

    slide.appendChild(image);

    viewport.appendChild(slide);

  });


  /* ATTACH VIEWPORT TO PAGE */

  track.appendChild(viewport);

  /* INITIALISE NAVIGATION */

  createDots();

  updateSlider();


  /* SHOW CONTROLS WHEN NEEDED */

  if (promotions.length <= 1) {

    prevButton.classList.add("hidden");
    nextButton.classList.add("hidden");

  } else {

    prevButton.classList.remove("hidden");
    nextButton.classList.remove("hidden");

    startAutoSlide();

  }


  /* ENABLE MOBILE SWIPING */

  addSwipeSupport(viewport);

}


  /* =========================================
     PAGINATION DOTS
  ========================================= */

  function createDots() {

    dotsContainer.replaceChildren();

    promotions.forEach((item, index) => {

      const dot = document.createElement("button");

      dot.type = "button";

      dot.setAttribute(
        "aria-label",
        `Show promotion ${index + 1}`
      );

      dot.className =
        "h-2.5 w-2.5 rounded-full bg-white/30 transition-all duration-300";

      dot.addEventListener("click", () => {

        currentIndex = index;

        updateSlider();

        pauseAndResume();

      });

      dotsContainer.appendChild(dot);

    });

  }

  /* =========================================
     SMOOTH CROSSFADE TRANSITION
  ========================================= */

  function updateSlider() {

    const slides = track.querySelectorAll(
      ".promotion-slide"
    );

    slides.forEach((slide, index) => {

      const active =
        index === currentIndex &&
        slide.style.display !== "none";

      slide.style.opacity =
        active ? "1" : "0";

      slide.style.transform =
        active ? "scale(1)" : "scale(1.035)";

      slide.style.zIndex =
        active ? "2" : "1";

      slide.style.pointerEvents =
        active ? "auto" : "none";

    });

    /* UPDATE GOLD PAGINATION */

    const dots =
      dotsContainer.querySelectorAll("button");

    dots.forEach((dot, index) => {

      const active = index === currentIndex;

      dot.className = active

        ? "h-2.5 w-7 rounded-full bg-[#D4AF37] shadow-lg shadow-yellow-500/30 transition-all duration-300"

        : "h-2.5 w-2.5 rounded-full bg-white/30 transition-all duration-300";

      dot.setAttribute(
        "aria-current",
        active ? "true" : "false"
      );

    });

  }

  /* =========================================
     NEXT AND PREVIOUS SLIDES
  ========================================= */

  function nextSlide() {

    if (promotions.length <= 1) return;

    const slides = Array.from(
      track.querySelectorAll(".promotion-slide")
    );

    for (let step = 1; step <= promotions.length; step++) {

      const nextIndex =
        (currentIndex + step) % promotions.length;

      if (
        slides[nextIndex] &&
        slides[nextIndex].style.display !== "none"
      ) {

        currentIndex = nextIndex;
        updateSlider();
        return;

      }

    }

  }

  function previousSlide() {

    if (promotions.length <= 1) return;

    const slides = Array.from(
      track.querySelectorAll(".promotion-slide")
    );

    for (let step = 1; step <= promotions.length; step++) {

      const previousIndex =
        (currentIndex - step + promotions.length) %
        promotions.length;

      if (
        slides[previousIndex] &&
        slides[previousIndex].style.display !== "none"
      ) {

        currentIndex = previousIndex;
        updateSlider();
        return;

      }

    }

  }

  nextButton.addEventListener("click", () => {

    nextSlide();

    pauseAndResume();

  });

  prevButton.addEventListener("click", () => {

    previousSlide();

    pauseAndResume();

  });

  /* =========================================
     AUTOMATIC SLIDING
  ========================================= */

  function startAutoSlide() {

    stopAutoSlide();

    if (promotions.length <= 1) return;

    if (
      isHovering ||
      isFocused ||
      isPageHidden ||
      interactionPaused
    ) {

      return;

    }

    sliderTimer = setInterval(() => {

      if (
        !document.hidden &&
        !isHovering &&
        !isFocused
      ) {

        nextSlide();

      }

    }, SLIDE_INTERVAL);

  }

  function stopAutoSlide() {

    if (sliderTimer !== null) {

      clearInterval(sliderTimer);

      sliderTimer = null;

    }

  }

  /* =========================================
     PAUSE AFTER MANUAL INTERACTION
  ========================================= */

  function pauseAndResume() {

    stopAutoSlide();

    clearTimeout(resumeTimer);

    interactionPaused = true;

    resumeTimer = setTimeout(() => {

      interactionPaused = false;

      startAutoSlide();

    }, INTERACTION_PAUSE);

  }

  /* =========================================
     PAUSE ON HOVER
  ========================================= */

  hoverArea.addEventListener("mouseenter", () => {

    isHovering = true;

    stopAutoSlide();

  });

  hoverArea.addEventListener("mouseleave", () => {

    isHovering = false;

    startAutoSlide();

  });

  /* =========================================
     PAUSE WHEN USING KEYBOARD
  ========================================= */

  hoverArea.addEventListener("focusin", () => {

    isFocused = true;

    stopAutoSlide();

  });

  hoverArea.addEventListener("focusout", event => {

    if (!hoverArea.contains(event.relatedTarget)) {

      isFocused = false;

      startAutoSlide();

    }

  });

  /* =========================================
     MOBILE SWIPE SUPPORT
  ========================================= */

  function addSwipeSupport(element) {

    let startX = 0;
    let startY = 0;

    element.addEventListener("touchstart", event => {

      const touch = event.changedTouches[0];

      startX = touch.screenX;
      startY = touch.screenY;

    }, { passive: true });

    element.addEventListener("touchend", event => {

      const touch = event.changedTouches[0];

      const differenceX =
        touch.screenX - startX;

      const differenceY =
        touch.screenY - startY;

      // Ignore vertical page scrolling.

      if (
        Math.abs(differenceX) < 45 ||
        Math.abs(differenceX) < Math.abs(differenceY)
      ) {

        return;

      }

      if (differenceX < 0) {

        nextSlide();

      } else {

        previousSlide();

      }

      pauseAndResume();

    }, { passive: true });

  }

  /* =========================================
     RESPONSIVE RESIZING
  ========================================= */

  window.addEventListener("resize", () => {

    clearTimeout(resizeTimer);

    resizeTimer = setTimeout(() => {

      adjustSliderHeight();

    }, 200);

  });

  /* =========================================
     PAUSE WHEN PAGE IS HIDDEN
  ========================================= */

  document.addEventListener(
    "visibilitychange",
    () => {

      isPageHidden = document.hidden;

      if (isPageHidden) {

        stopAutoSlide();

      } else {

        startAutoSlide();

      }

    }
  );

  /* =========================================
     CLEANUP TIMERS
  ========================================= */

  window.addEventListener("pagehide", () => {

    stopAutoSlide();

    clearTimeout(resumeTimer);
    clearTimeout(resizeTimer);

  });

  /* =========================================
     INITIALISE SLIDER
  ========================================= */

  loadPromotions();

}
