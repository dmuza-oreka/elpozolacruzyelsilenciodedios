"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Markdown from "react-markdown";

interface Chapter {
  id: string;
  title: string;
  subtitle: string;
  content: string;
}

interface BookReaderProps {
  chapters: Chapter[];
}

const pageVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? "100%" : "-100%",
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? "-100%" : "100%",
    opacity: 0,
  }),
};

const pageTransition = {
  type: "tween" as const,
  duration: 0.35,
  ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number],
};

const SWIPE_THRESHOLD = 50;

export default function BookReader({ chapters }: BookReaderProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const [direction, setDirection] = useState(0);
  const [showToc, setShowToc] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const isSwiping = useRef(false);

  const goToPage = useCallback(
    (page: number) => {
      if (page < 0 || page >= chapters.length) return;
      setDirection(page > currentPage ? 1 : -1);
      setCurrentPage(page);
      setShowToc(false);
    },
    [currentPage, chapters.length]
  );

  const nextPage = useCallback(() => {
    if (currentPage < chapters.length - 1) {
      setDirection(1);
      setCurrentPage((p) => p + 1);
    }
  }, [currentPage, chapters.length]);

  const prevPage = useCallback(() => {
    if (currentPage > 0) {
      setDirection(-1);
      setCurrentPage((p) => p - 1);
    }
  }, [currentPage]);

  // Touch / swipe handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    isSwiping.current = false;
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const deltaX = e.changedTouches[0].clientX - touchStartX.current;
      const deltaY = e.changedTouches[0].clientY - touchStartY.current;

      // Only swipe if horizontal movement is dominant
      if (Math.abs(deltaX) > SWIPE_THRESHOLD && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
        if (deltaX < 0) {
          nextPage();
        } else {
          prevPage();
        }
      }
    },
    [nextPage, prevPage]
  );

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        nextPage();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevPage();
      } else if (e.key === "Escape") {
        setShowToc(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nextPage, prevPage]);

  // Scroll to top on page change
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [currentPage]);

  const chapter = chapters[currentPage];
  const isPortadilla = chapter.id === "portadilla";
  const progress = ((currentPage + 1) / chapters.length) * 100;

  // Determine the display title (the real chapter name, e.g. "¿Por qué el pozo?")
  const displayTitle = chapter.subtitle || chapter.title;
  // The label is the chapter number indicator (e.g. "Capítulo 2") — only if different from subtitle
  const chapterLabel =
    chapter.subtitle && chapter.title !== chapter.subtitle ? chapter.title : null;

  return (
    <div
      className="fixed inset-0 flex flex-col bg-[#faf7f2]"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Progress bar - minimal */}
      <div className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-[#d4c5b0]/20">
        <motion.div
          className="h-full bg-[#8b4513]/50"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>

      {/* TOC Button - small, top left */}
      <button
        onClick={() => setShowToc(!showToc)}
        className="fixed top-3 left-3 z-50 p-2 rounded-full bg-[#faf7f2]/80 backdrop-blur-sm hover:bg-[#e8ddd0] transition-colors cursor-pointer"
        aria-label="Índice"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#8b4513"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="15" y2="12" />
          <line x1="3" y1="18" x2="18" y2="18" />
        </svg>
      </button>

      {/* Page counter - small, top right */}
      <div className="fixed top-4 right-4 z-50 text-xs text-[#8b4513]/60 font-[family-name:var(--font-inter)]">
        {currentPage + 1} / {chapters.length}
      </div>

      {/* Table of Contents Overlay */}
      <AnimatePresence>
        {showToc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm flex items-end md:items-center justify-center"
            onClick={() => setShowToc(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring" as const, stiffness: 300, damping: 30 }}
              className="bg-[#faf7f2] rounded-t-2xl md:rounded-2xl shadow-2xl p-6 md:p-8 w-full md:max-w-lg max-h-[85vh] overflow-y-auto border-t border-[#d4c5b0] md:border"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 bg-[#d4c5b0] rounded-full mx-auto mb-6 md:hidden" />
              <h2 className="text-xl font-bold text-[#2c2420] mb-5">Índice</h2>
              <nav className="space-y-0.5">
                {chapters.map((ch, i) => {
                  const isActive = i === currentPage;
                  const name = ch.subtitle || ch.title;
                  const hasLabel = ch.subtitle && ch.title !== ch.subtitle;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => goToPage(i)}
                      className={`w-full text-left px-4 py-3 rounded-lg transition-all cursor-pointer ${
                        isActive
                          ? "bg-[#8b4513]/10 text-[#8b4513]"
                          : "hover:bg-[#e8ddd0] text-[#2c2420]"
                      }`}
                    >
                      {hasLabel && (
                        <span className="block text-[10px] font-[family-name:var(--font-inter)] text-[#6b5d53]/60 uppercase tracking-[0.2em] mb-0.5">
                          {ch.title}
                        </span>
                      )}
                      <span className={`text-sm ${isActive ? "font-semibold" : ""}`}>
                        {name}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main reading area - full screen */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={currentPage}
          custom={direction}
          variants={pageVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={pageTransition}
          className="flex-1 overflow-hidden"
        >
          <div
            ref={contentRef}
            className="h-full overflow-y-auto overscroll-y-auto"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            {isPortadilla ? (
              /* Cover page */
              <div className="min-h-full flex flex-col items-center justify-center px-8 py-16 text-center">
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.8 }}
                  className="space-y-6"
                >
                  <div className="w-12 h-px bg-[#8b4513]/40 mx-auto" />
                  <h1 className="text-3xl md:text-5xl font-bold leading-tight text-[#2c2420] tracking-tight">
                    {chapter.title}
                  </h1>
                  <div className="w-12 h-px bg-[#8b4513]/40 mx-auto" />
                  <p className="text-lg md:text-2xl text-[#6b5d53] font-light italic">
                    {chapter.subtitle}
                  </p>
                </motion.div>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.8, duration: 0.8 }}
                  className="mt-10 text-base text-[#8b4513] italic"
                >
                  Un libro para los que se atreven a preguntar.
                </motion.p>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.0, duration: 0.6 }}
                  className="mt-6 text-xs font-[family-name:var(--font-inter)] text-[#6b5d53]/50 uppercase tracking-[0.3em]"
                >
                  D. Muza
                </motion.p>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.4, duration: 0.6 }}
                  className="mt-16"
                >
                  <button
                    onClick={nextPage}
                    className="inline-flex items-center gap-2 text-[#8b4513] hover:text-[#6d3610] transition-colors cursor-pointer group text-base"
                  >
                    Comenzar a leer
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="group-hover:translate-x-1 transition-transform"
                    >
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </button>
                </motion.div>
                <p className="mt-12 text-xs text-[#6b5d53]/50 font-[family-name:var(--font-inter)]">
                  Desliza para avanzar →
                </p>
              </div>
            ) : (
              /* Chapter content */
              <div className="px-6 md:px-16 py-14 md:py-20 max-w-3xl mx-auto">
                {/* Chapter header - centered */}
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.4 }}
                  className="mb-12 md:mb-16 text-center"
                >
                  {chapterLabel && (
                    <p className="text-[10px] font-[family-name:var(--font-inter)] text-[#6b5d53]/70 uppercase tracking-[0.35em] mb-4">
                      {chapterLabel}
                    </p>
                  )}
                  <h2 className="text-xl md:text-3xl font-bold text-[#8b4513] leading-tight uppercase tracking-[0.08em]">
                    {displayTitle}
                  </h2>
                  <div className="w-10 h-px bg-[#8b4513]/30 mx-auto mt-6" />
                </motion.div>

                {/* Content */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.25, duration: 0.5 }}
                >
                  <Markdown
                    components={{
                      h3: ({ children }) => (
                        <h3 className="text-lg md:text-xl font-bold text-[#2c2420] mt-10 mb-4 leading-snug">
                          {children}
                        </h3>
                      ),
                      p: ({ children }) => (
                        <p className="text-[15px] md:text-lg leading-[1.9] mb-5 text-[#2c2420]/85">
                          {children}
                        </p>
                      ),
                      strong: ({ children }) => (
                        <strong className="font-bold text-[#2c2420]">
                          {children}
                        </strong>
                      ),
                      em: ({ children }) => (
                        <em className="italic text-[#6b5d53]">{children}</em>
                      ),
                      hr: () => (
                        <div className="my-8 flex justify-center">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-px bg-[#d4c5b0]" />
                            <div className="w-1 h-1 rounded-full bg-[#8b4513]/30" />
                            <div className="w-6 h-px bg-[#d4c5b0]" />
                          </div>
                        </div>
                      ),
                      blockquote: ({ children }) => (
                        <blockquote className="border-l-2 border-[#8b4513]/25 pl-5 my-5 italic text-[#6b5d53] text-[15px] md:text-base">
                          {children}
                        </blockquote>
                      ),
                      ul: ({ children }) => (
                        <ul className="space-y-2 my-4 ml-4 list-disc list-outside text-[15px] md:text-lg leading-[1.9] text-[#2c2420]/85">
                          {children}
                        </ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="space-y-2 my-4 ml-4 list-decimal list-outside text-[15px] md:text-lg leading-[1.9] text-[#2c2420]/85">
                          {children}
                        </ol>
                      ),
                    }}
                  >
                    {chapter.content}
                  </Markdown>
                </motion.div>

                {/* Bottom spacer + subtle next hint */}
                <div className="mt-16 pb-8 text-center">
                  <p className="text-[10px] text-[#6b5d53]/40 font-[family-name:var(--font-inter)] uppercase tracking-widest">
                    {currentPage < chapters.length - 1
                      ? "Desliza para continuar →"
                      : "— Fin —"}
                  </p>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
