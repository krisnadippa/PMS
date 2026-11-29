/* eslint-disable @next/next/no-html-link-for-pages, @next/next/no-img-element */
"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";

export interface NavLinkItem {
  name: string;
  href: string;
  external?: boolean;
}

export interface FluidHeroNavbarProps {
  brandName?: string;
  brandLogo?: React.ReactNode;
  videoSrc?: string;
  heroImage?: string;
  headlineFirst?: string;
  headlineSecond?: string;
  headlineKicker?: string;
  ctaText?: string;
  ctaHref?: string;
  navLinks?: NavLinkItem[];
  showIntroAnimation?: boolean;
  showNavbar?: boolean;
  accentColor?: string;
  className?: string;
  onIntroComplete?: () => void;
  onHeroComplete?: () => void;
}

export function StarLogo({
  className = "",
  style = {},
  fill = "currentColor",
  size = 48,
}: {
  className?: string;
  style?: React.CSSProperties;
  fill?: string;
  size?: number | string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={fill}
      width={size}
      height={size}
      className={className}
      style={style}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <polygon points="12,1.75 15.22,8.27 22.42,9.32 17.21,14.4 18.44,21.57 12,18.18 5.56,21.57 6.79,14.4 1.58,9.32 8.78,8.27" />
    </svg>
  );
}

function MenuIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="20" y2="17" />
    </svg>
  );
}

function CloseIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function BrandWordmark({
  brandName = "Familien Haus Living",
  isScrolled = false,
}: {
  brandName?: string;
  isScrolled?: boolean;
}) {
  return (
    <div className="flex items-center select-none group">
      <div
        className={`flex items-baseline font-semibold text-lg sm:text-xl tracking-tight transition-colors duration-300 ${
          isScrolled ? "text-neutral-900" : "text-white"
        }`}
      >
        <span>{brandName}</span>
      </div>
    </div>
  );
}

function IntroOverlay({
  brandName,
  accentColor,
  onComplete,
}: {
  brandName: string;
  accentColor: string;
  onComplete: () => void;
}) {
  const [stage, setStage] = useState(1);
  const [unmounted, setUnmounted] = useState(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const t1 = setTimeout(() => setStage(2), 100);
    const t2 = setTimeout(() => setStage(3), 1200);
    const t3 = setTimeout(() => {
      setStage(4);
      onCompleteRef.current?.();
    }, 2400);
    const t4 = setTimeout(() => {
      setStage(5);
      setUnmounted(true);
    }, 3400);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, []);

  if (unmounted) return null;

  const isAnimating = stage >= 2;
  const isRevealed = stage >= 3;
  const isFading = stage >= 4;
  const letters = brandName.split("");

  return (
    <div
      className={`fixed inset-0 z-[99999] bg-white flex items-center justify-center overflow-hidden px-4 select-none transition-all duration-[1100ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
        isFading
          ? "opacity-0 scale-[1.02] invisible pointer-events-none"
          : "opacity-100 scale-100 pointer-events-auto"
      }`}
      aria-hidden={isFading}
    >
      <div
        className={`flex items-center justify-center relative h-12 sm:h-16 md:h-20 max-w-full transition-all duration-[1050ms] ease-[cubic-bezier(0.65,0,0.35,1)] will-change-transform ${
          isRevealed ? "translate-x-0" : "translate-x-10 sm:translate-x-16 md:translate-x-20"
        } ${isFading ? "-translate-y-[20vh] sm:-translate-y-[28vh] opacity-0 duration-[1100ms]" : ""}`}
      >
        <div className="relative w-9 h-9 sm:w-12 sm:h-12 md:w-14 md:h-14 flex items-center justify-center flex-shrink-0">
          <div
            className={`w-full h-full flex items-center justify-center will-change-transform ${
              isAnimating ? "fluid-star-intro" : "scale-[0.12] opacity-0"
            }`}
          >
            <StarLogo fill={accentColor} size="100%" />
          </div>
        </div>

        <div className="flex items-center ml-2.5 sm:ml-4 overflow-visible">
          {letters.map((char, index) => (
            <span
              key={index}
              className="inline-block overflow-hidden py-2 align-middle"
            >
              <span
                className={`inline-block font-medium text-[clamp(1.35rem,4vw,2.75rem)] leading-[1.2] tracking-[-0.03em] text-neutral-900 transition-transform duration-[850ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
                  isRevealed ? "translate-y-0" : "translate-y-[135%]"
                }`}
                style={{ transitionDelay: `${120 + index * 35}ms` }}
              >
                {char === " " ? "\u00A0" : char}
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function FloatingNavbar({
  brandName,
  brandLogo,
  navLinks,
  ctaText,
  ctaHref,
  visible,
}: {
  brandName: string;
  brandLogo?: React.ReactNode;
  navLinks: NavLinkItem[];
  ctaText: string;
  ctaHref: string;
  visible: boolean;
}) {
  const [activeItem, setActiveItem] = useState("Home");
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <header
        className={`fixed top-0 left-0 w-full z-[1002] px-4 sm:px-8 xl:px-12 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] flex items-center justify-between ${
          visible
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 -translate-y-6 pointer-events-none"
        } ${
          mobileMenuOpen
            ? "bg-transparent py-4 sm:py-5"
            : scrolled
            ? "bg-white/95 backdrop-blur-md border-b border-black/[0.08] shadow-[0_4px_24px_rgba(0,0,0,0.06)] py-2.5 sm:py-3.5"
            : "bg-transparent py-4 sm:py-5"
        }`}
      >
        <a href="/coming-soon" className="flex items-center gap-2 outline-none select-none">
          {brandLogo ? (
            brandLogo
          ) : (
            <BrandWordmark
              brandName={brandName}
              isScrolled={mobileMenuOpen ? false : scrolled}
            />
          )}
        </a>

        <nav className="hidden lg:flex items-center gap-5 xl:gap-8 ml-auto mr-5 xl:mr-8">
          {navLinks.map((link) => {
            const isActive = activeItem === link.name;
            return (
              <a
                key={link.name}
                href={link.href}
                onClick={() => setActiveItem(link.name)}
                className={`text-xs xl:text-sm tracking-wide font-medium transition-all duration-300 py-1 ${
                  scrolled
                    ? isActive
                      ? "text-neutral-900 font-semibold"
                      : "text-neutral-600 hover:text-neutral-950"
                    : isActive
                    ? "text-white font-semibold"
                    : "text-white/80 hover:text-white"
                }`}
              >
                {link.name}
              </a>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center ml-auto">
          <a
            href={ctaHref}
            target={ctaHref.startsWith("http") ? "_blank" : undefined}
            rel={ctaHref.startsWith("http") ? "noreferrer" : undefined}
            className={`px-4 xl:px-5 py-2 xl:py-2.5 rounded-full text-[11px] xl:text-xs font-semibold tracking-wider uppercase transition-all duration-300 shadow-sm hover:scale-105 ${
              scrolled
                ? "bg-[#F5B014] text-neutral-900 hover:bg-[#E09F0D]"
                : "bg-white/90 backdrop-blur-md text-neutral-900 hover:bg-white"
            }`}
          >
            {ctaText}
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className={`lg:hidden p-2 rounded-lg transition-colors z-[1002] ${
            mobileMenuOpen
              ? "text-white hover:bg-white/10"
              : scrolled
              ? "text-neutral-900 hover:bg-black/5"
              : "text-white hover:bg-white/10"
          }`}
          aria-label="Toggle Navigation Menu"
        >
          {mobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </header>

      <div
        className={`fixed inset-0 z-[1001] lg:hidden bg-neutral-950/95 backdrop-blur-2xl transition-all duration-500 flex flex-col justify-center items-center px-6 py-12 ${
          mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <ul className="flex flex-col gap-5 text-center w-full max-w-sm">
          {navLinks.map((link) => (
            <li key={link.name}>
              <a
                href={link.href}
                onClick={() => {
                  setActiveItem(link.name);
                  setMobileMenuOpen(false);
                }}
                className="block py-1.5 text-xl font-light text-white/80 hover:text-white"
              >
                {link.name}
              </a>
            </li>
          ))}
          <li className="pt-4">
            <a
              href={ctaHref}
              onClick={() => setMobileMenuOpen(false)}
              className="inline-block w-full py-3.5 rounded-full text-xs font-semibold tracking-wider uppercase bg-[#F5B014] text-neutral-900"
            >
              {ctaText}
            </a>
          </li>
        </ul>
      </div>
    </>
  );
}

export default function FluidHeroNavbar({
  brandName = "Familien Haus Living",
  brandLogo,
  videoSrc,
  heroImage = "https://cdn.21st.dev/assets/mirror/34/34a652ecb244365c77a1fab517eb2f509b95db81dbeab5c3529be8ffe24fc6fc.jpg",
  headlineFirst = "High-performance architectural living",
  headlineSecond = "engineered for vision.",
  headlineKicker = "COMING SOON",
  ctaText = "Masuk Sistem",
  ctaHref = "/",
  navLinks = [
    { name: "Home", href: "/coming-soon" },
    { name: "System", href: "/" },
  ],
  showIntroAnimation = true,
  showNavbar = true,
  accentColor = "#F5B014",
  className = "",
  onIntroComplete,
  onHeroComplete,
}: FluidHeroNavbarProps) {
  const [stage, setStage] = useState<"idle" | "animating" | "done">(
    showIntroAnimation ? "idle" : "done"
  );
  const [navbarVisible, setNavbarVisible] = useState(!showIntroAnimation);

  const startHeroAnimation = useCallback(() => {
    setStage("animating");
    setTimeout(() => {
      setStage("done");
      setNavbarVisible(true);
      onHeroComplete?.();
    }, 1350);
  }, [onHeroComplete]);

  const handleIntroComplete = useCallback(() => {
    onIntroComplete?.();
    startHeroAnimation();
  }, [onIntroComplete, startHeroAnimation]);

  useEffect(() => {
    if (!showIntroAnimation) return;
    const fallbackTimer = setTimeout(() => {
      startHeroAnimation();
    }, 2800);
    return () => clearTimeout(fallbackTimer);
  }, [showIntroAnimation, startHeroAnimation]);

  const frameClass =
    stage === "animating"
      ? "fluid-hero-animating"
      : stage === "done"
      ? "translate-y-0 scale-100 opacity-100"
      : "translate-y-[105vh] scale-[0.78] opacity-0";

  return (
    <div className={`relative w-full overflow-hidden ${className}`}>
      <style>{`
        @keyframes fluidHeroEntrance {
          0% { transform: translateY(105vh) scale(0.78); opacity: 0.4; border-radius: 14px; }
          38% { transform: translateY(0) scale(0.8); opacity: 1; border-radius: 8px; }
          50% { transform: translateY(0) scale(0.82); border-radius: 6px; }
          100% { transform: translateY(0) scale(1); opacity: 1; border-radius: 0px; }
        }
        @keyframes fluidMediaCounterScale {
          0% { transform: scale(1.18); }
          38% { transform: scale(1.12); }
          100% { transform: scale(1); }
        }
        @keyframes starIntro {
          0% { transform: scale(0.12) rotate(-160deg); opacity: 0; }
          30% { opacity: 1; }
          75% { transform: scale(1.04) rotate(3deg); }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
        .fluid-hero-animating { animation: fluidHeroEntrance 1.35s cubic-bezier(0.65, 0, 0.35, 1) forwards !important; }
        .fluid-media-counter-scale { animation: fluidMediaCounterScale 1.35s cubic-bezier(0.65, 0, 0.35, 1) forwards !important; }
        .fluid-star-intro { animation: starIntro 1.25s cubic-bezier(0.16, 1, 0.3, 1) forwards !important; transform-origin: center center; }
      `}</style>

      {showIntroAnimation && (
        <IntroOverlay
          brandName={brandName}
          accentColor={accentColor}
          onComplete={handleIntroComplete}
        />
      )}

      {showNavbar && (
        <FloatingNavbar
          brandName={brandName}
          brandLogo={brandLogo}
          navLinks={navLinks}
          ctaText={ctaText}
          ctaHref={ctaHref}
          visible={navbarVisible}
        />
      )}

      <section className="relative w-full h-[100dvh] min-h-[500px] overflow-hidden bg-white flex items-center justify-center">
        <div className={`relative w-full h-full overflow-hidden origin-center will-change-transform ${frameClass}`}>
          <div
            className={`absolute inset-0 w-full h-full overflow-hidden will-change-transform ${
              stage === "animating" ? "fluid-media-counter-scale" : "scale-100"
            }`}
          >
            {videoSrc ? (
              <video
                src={videoSrc}
                autoPlay
                muted
                loop
                playsInline
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <img
                src={heroImage}
                alt="Familien Haus Living"
                className="w-full h-full object-cover object-center select-none"
                loading="eager"
              />
            )}
            <div className="absolute inset-0 bg-black/45 pointer-events-none z-[2]" />
          </div>

          <div className="absolute inset-0 z-[3] flex flex-col justify-center items-center text-center px-4 sm:px-8 lg:px-12 pointer-events-none max-w-7xl mx-auto">
            {headlineKicker && (
              <div className="overflow-hidden mb-3">
                <span
                  className={`inline-block text-[11px] sm:text-xs uppercase tracking-[0.25em] font-semibold text-[#F5B014] transition-transform duration-700 ease-out ${
                    stage !== "idle" ? "translate-y-0" : "translate-y-full"
                  }`}
                  style={{ transitionDelay: "0.4s" }}
                >
                  {headlineKicker}
                </span>
              </div>
            )}

            <div className="overflow-hidden block max-w-full pb-2">
              <h1
                className={`text-white font-normal text-[clamp(1.65rem,4.2vw,4.25rem)] tracking-[-0.03em] leading-[1.2] m-0 transition-transform duration-[1050ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  stage !== "idle" ? "translate-y-0" : "translate-y-[120%]"
                }`}
                style={{ transitionDelay: "0.55s" }}
              >
                {headlineFirst}
              </h1>
            </div>

            <div className="overflow-hidden block max-w-full mt-1 pb-2">
              <p
                className={`text-white/95 font-normal text-[clamp(1.65rem,4.2vw,4.25rem)] tracking-[-0.03em] leading-[1.2] m-0 transition-transform duration-[1050ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  stage !== "idle" ? "translate-y-0" : "translate-y-[120%]"
                }`}
                style={{ transitionDelay: "0.72s" }}
              >
                {headlineSecond}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
