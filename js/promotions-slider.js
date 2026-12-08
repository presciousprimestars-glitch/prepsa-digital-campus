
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
   PREPSA PROMOTIONS SLIDER
   Firebase + Cloudinary Integration
========================================= */

const track = document.getElementById("prepsa-promotion-track");
const dotsContainer = document.getElementById("promotion-dots");
const prevButton = document.getElementById("promotion-prev");
const nextButton = document.getElementById("promotion-next");

if (track && dotsContainer && prevButton && nextButton) {

  let promotions = [];
  let currentIndex = 0;
  let sliderTimer = null;
  let resumeTimer = null;

  const SLIDE_INTERVAL = 5000;

  /* =========================================
     LOAD PUBLISHED PROMOTIONS
  ========================================= */

  async function loadPromotions() {

    try {

      const mediaQuery = query(
        collection(db, "media"),
        where("status", "==", "published"),
        orderBy("createdAt", "desc"),
        limit(100)
      );

      const snapshot = await getDocs(mediaQuery);

      promotions = snapshot.docs
        .map(doc => doc.data())
        .filter(item =>
          item.category === "promotions" &&
          item.resourceType === "image" &&
          typeof item.secureUrl === "string" &&
          item.secureUrl.startsWith("https://")
        );

      if (!promotions.length) {
        showMessage("No promotional designs have been published yet.");
        return;
      }

      buildSlider();

    } catch (error) {

      console.error("PREPSA Promotions Error:", error);

      showMessage(
        "Unable to load promotional designs. Please refresh the page."
      );

    }

  }

  /* =========================================
     MESSAGE DISPLAY
  ========================================= */

  function showMessage(message) {

    track.replaceChildren();

    const text = document.createElement("p");

    text.className =
      "min-h-[240px] w-full flex items-center justify-center px-6 text-center text-sm text-white/70 md:min-h-[480px]";

    text.textContent = message;

    track.appendChild(text);

    dotsContainer.replaceChildren();

    prevButton.classList.add("hidden");
    nextButton.classList.add("hidden");

  }

  /* =========================================
     BUILD SLIDER
  ========================================= */

  function buildSlider() {

    track.replaceChildren();

    track.classList.remove(
      "flex",
      "items-center",
      "justify-center"
    );

    const viewport = document.createElement("div");

    viewport.className =
      "w-full overflow-hidden rounded-xl";

    const slidesWrapper = document.createElement("div");

    slidesWrapper.className =
      "flex w-full transition-transform duration-700 ease-in-out";

    slidesWrapper.style.willChange = "transform";

    promotions.forEach((item, index) => {

      const slide = document.createElement("div");

      slide.className =
        "flex w-full flex-shrink-0 items-center justify-center bg-black/20";

      slide.style.flex = "0 0 100%";

      const image = document.createElement("img");

      image.src = item.secureUrl;

      image.alt = "PREPSA promotional design";

      image.loading = index === 0 ? "eager" : "lazy";

      image.decoding = "async";

      image.className =
        "block h-[55vh] min-h-[240px] max-h-[650px] w-full object-contain md:h-[65vh] md:min-h-[400px]";

      image.onerror = () => {
        slide.classList.add("hidden");
      };

      slide.appendChild(image);

      slidesWrapper.appendChild(slide);

    });

    viewport.appendChild(slidesWrapper);

    track.appendChild(viewport);

    createDots();

    updateSlider();

    if (promotions.length <= 1) {

      prevButton.classList.add("hidden");
      nextButton.classList.add("hidden");

    } else {

      prevButton.classList.remove("hidden");
      nextButton.classList.remove("hidden");

      startAutoSlide();

    }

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
     UPDATE SLIDER
  ========================================= */

  function updateSlider() {

    const wrapper = track.querySelector(
      ".flex.w-full.transition-transform"
    );

    if (!wrapper) return;

    wrapper.style.transform =
      `translateX(-${currentIndex * 100}%)`;

    const dots = dotsContainer.querySelectorAll("button");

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
     NAVIGATION
  ========================================= */

  function nextSlide() {

    currentIndex =
      (currentIndex + 1) % promotions.length;

    updateSlider();

  }

  function previousSlide() {

    currentIndex =
      (currentIndex - 1 + promotions.length) %
      promotions.length;

    updateSlider();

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

    sliderTimer = setInterval(() => {

      if (!document.hidden) {
        nextSlide();
      }

    }, SLIDE_INTERVAL);

  }

  function stopAutoSlide() {

    if (sliderTimer) {

      clearInterval(sliderTimer);

      sliderTimer = null;

    }

  }

  function pauseAndResume() {

    stopAutoSlide();

    clearTimeout(resumeTimer);

    resumeTimer = setTimeout(() => {

      startAutoSlide();

    }, 8000);

  }

  /* =========================================
     MOBILE SWIPE SUPPORT
  ========================================= */

  function addSwipeSupport(element) {

    let startX = 0;

    element.addEventListener("touchstart", event => {

      startX = event.changedTouches[0].screenX;

    }, { passive: true });

    element.addEventListener("touchend", event => {

      const endX = event.changedTouches[0].screenX;

      const difference = endX - startX;

      if (Math.abs(difference) < 45) return;

      if (difference < 0) {
        nextSlide();
      } else {
        previousSlide();
      }

      pauseAndResume();

    }, { passive: true });

  }

  /* =========================================
     PAUSE WHEN PAGE IS HIDDEN
  ========================================= */

  document.addEventListener("visibilitychange", () => {

    if (document.hidden) {

      stopAutoSlide();

    } else {

      startAutoSlide();

    }

  });

  /* =========================================
     INITIALISE
  ========================================= */

  loadPromotions();

}
