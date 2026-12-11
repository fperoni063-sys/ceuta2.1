'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import useEmblaCarousel from 'embla-carousel-react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';

interface ImageCarouselProps {
    images: string[];
}

export function ImageCarousel({ images }: ImageCarouselProps) {
    const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
    const [prevBtnEnabled, setPrevBtnEnabled] = useState(false);
    const [nextBtnEnabled, setNextBtnEnabled] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [lightboxIndex, setLightboxIndex] = useState(0);
    const [mounted, setMounted] = useState(false);

    const thumbsContainerRef = useRef<HTMLDivElement | null>(null);
    const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const hasHydratedIndexRef = useRef(false);
    const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
    const touchStartRef = useRef<{ x: number; y: number } | null>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi]);
    const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi]);

    const onSelect = useCallback(() => {
        if (!emblaApi) return;
        const idx = emblaApi.selectedScrollSnap();
        setSelectedIndex(idx);
        setPrevBtnEnabled(emblaApi.canScrollPrev());
        setNextBtnEnabled(emblaApi.canScrollNext());
    }, [emblaApi]);

    useEffect(() => {
        if (!emblaApi) return;
        onSelect();
        emblaApi.on('select', onSelect);
        emblaApi.on('reInit', onSelect);
        return () => {
            emblaApi.off('select', onSelect);
            emblaApi.off('reInit', onSelect);
        };
    }, [emblaApi, onSelect]);

    useEffect(() => {
        if (!hasHydratedIndexRef.current) {
            hasHydratedIndexRef.current = true;
            return;
        }
        const container = thumbsContainerRef.current;
        const activeThumb = thumbRefs.current[selectedIndex];
        if (!container || !activeThumb) return;
        const targetLeft =
            activeThumb.offsetLeft - container.clientWidth / 2 + activeThumb.clientWidth / 2;
        if (typeof container.scrollTo === 'function') {
            container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        } else {
            container.scrollLeft = Math.max(0, targetLeft);
        }
    }, [selectedIndex]);

    const openLightbox = useCallback((index: number) => {
        setLightboxIndex(index);
        setLightboxOpen(true);
    }, []);

    const closeLightbox = useCallback(() => {
        setLightboxOpen(false);
    }, []);

    const goLightboxPrev = useCallback(() => {
        if (!images || images.length < 2) return;
        setLightboxIndex((prev) => {
            const next = (prev - 1 + images.length) % images.length;
            emblaApi?.scrollTo(next);
            return next;
        });
    }, [images, emblaApi]);

    const goLightboxNext = useCallback(() => {
        if (!images || images.length < 2) return;
        setLightboxIndex((prev) => {
            const next = (prev + 1) % images.length;
            emblaApi?.scrollTo(next);
            return next;
        });
    }, [images, emblaApi]);

    useEffect(() => {
        if (!lightboxOpen) return;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowLeft') goLightboxPrev();
            if (e.key === 'ArrowRight') goLightboxNext();
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [lightboxOpen, closeLightbox, goLightboxPrev, goLightboxNext]);

    if (!images || images.length === 0) return null;

    const handleSlidePointerDown = (e: React.PointerEvent) => {
        pointerStartRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleSlideClick = (index: number, e: React.MouseEvent) => {
        if (pointerStartRef.current) {
            const dx = Math.abs(e.clientX - pointerStartRef.current.x);
            const dy = Math.abs(e.clientY - pointerStartRef.current.y);
            pointerStartRef.current = null;
            if (dx > 8 || dy > 8) return;
        }
        openLightbox(index);
    };

    const handleLightboxTouchStart = (e: React.TouchEvent) => {
        const touch = e.touches[0];
        if (!touch) return;
        touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    };

    const handleLightboxTouchEnd = (e: React.TouchEvent) => {
        const start = touchStartRef.current;
        const touch = e.changedTouches[0];
        touchStartRef.current = null;
        if (!start || !touch || images.length < 2) return;

        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) goLightboxNext();
            else goLightboxPrev();
        }
    };

    const lightboxPortal =
        lightboxOpen && mounted
            ? createPortal(
                  <div
                      role="dialog"
                      aria-modal="true"
                      aria-label="Galería ampliada del curso"
                      className="fixed inset-0 z-[60] flex flex-col bg-[#1e140b]/95 backdrop-blur-sm"
                      onClick={closeLightbox}
                      onTouchStart={handleLightboxTouchStart}
                      onTouchEnd={handleLightboxTouchEnd}
                  >
                      {/* Top bar */}
                      <div
                          className="flex items-center justify-between px-4 py-3 sm:px-6"
                          onClick={(e) => e.stopPropagation()}
                      >
                          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#FAF6F1] tabular-nums">
                              {lightboxIndex + 1} / {images.length}
                          </span>
                          <button
                              type="button"
                              onClick={closeLightbox}
                              aria-label="Cerrar galería"
                              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FAF6F1]/15 text-[#FAF6F1] transition-colors hover:bg-[#FAF6F1]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF6F1]"
                          >
                              <X className="h-5 w-5" />
                          </button>
                      </div>

                      {/* Main image area */}
                      <div className="relative flex flex-1 items-center justify-center px-4 pb-6 sm:px-16">
                          <div
                              className="relative h-full w-full max-w-5xl"
                              onClick={(e) => e.stopPropagation()}
                          >
                              <Image
                                  src={images[lightboxIndex]}
                                  alt={`Imagen ampliada ${lightboxIndex + 1} de ${images.length}`}
                                  fill
                                  sizes="100vw"
                                  className="object-contain"
                                  priority
                              />
                          </div>

                          {images.length >= 2 && (
                              <>
                                  <button
                                      type="button"
                                      onClick={(e) => {
                                          e.stopPropagation();
                                          goLightboxPrev();
                                      }}
                                      aria-label="Imagen anterior"
                                      className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#FAF6F1]/92 text-[#3D2914] shadow-md transition-colors hover:bg-[#FAF6F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF6F1] sm:left-5"
                                  >
                                      <ChevronLeft className="h-6 w-6" />
                                  </button>
                                  <button
                                      type="button"
                                      onClick={(e) => {
                                          e.stopPropagation();
                                          goLightboxNext();
                                      }}
                                      aria-label="Imagen siguiente"
                                      className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#FAF6F1]/92 text-[#3D2914] shadow-md transition-colors hover:bg-[#FAF6F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF6F1] sm:right-5"
                                  >
                                      <ChevronRight className="h-6 w-6" />
                                  </button>
                              </>
                          )}
                      </div>
                  </div>,
                  document.body
              )
            : null;

    if (images.length === 1) {
        return (
            <>
                <div className="relative w-full aspect-[4/3] md:aspect-[16/9] rounded-2xl overflow-hidden bg-[#F2EAE0] dark:bg-[#1c1814] border border-[#DDD3C4]/80 dark:border-white/10 shadow-sm group">
                    <button
                        type="button"
                        onClick={() => openLightbox(0)}
                        aria-label="Ampliar imagen del curso"
                        className="relative block h-full w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <Image
                            src={images[0]}
                            alt="Galería del curso"
                            fill
                            sizes="(min-width: 1024px) 66vw, 100vw"
                            className="object-contain p-1 sm:p-2"
                        />
                    </button>
                    <button
                        type="button"
                        onClick={() => openLightbox(0)}
                        aria-label="Ampliar imagen"
                        className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF6F1]/92 text-[#3D2914] border border-[#DDD3C4]/80 shadow-md transition-colors hover:bg-[#FAF6F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <Expand className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>
                {lightboxPortal}
            </>
        );
    }

    return (
        <>
            <div className="w-full min-w-0 max-w-full">
                <div className="relative group">
                    <div
                        className="overflow-hidden rounded-2xl bg-[#F2EAE0] dark:bg-[#1c1814] border border-[#DDD3C4]/80 dark:border-white/10 shadow-sm"
                        ref={emblaRef}
                    >
                        <div className="flex">
                            {images.map((img, index) => (
                                <div
                                    key={`${img}-${index}`}
                                    className="flex-[0_0_100%] min-w-0 relative aspect-[4/3] md:aspect-[16/9] overflow-hidden cursor-zoom-in"
                                    onPointerDown={handleSlidePointerDown}
                                    onClick={(e) => handleSlideClick(index, e)}
                                >
                                    <Image
                                        src={img}
                                        alt={`Foto ${index + 1} del curso`}
                                        fill
                                        sizes="(min-width: 1024px) 66vw, 100vw"
                                        className="object-contain p-1 sm:p-2 select-none"
                                        priority={index === 0}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Counter pill */}
                    <div
                        aria-live="polite"
                        className="pointer-events-none absolute top-3 left-3 z-20 rounded-full bg-[#3D2914]/80 px-2.5 py-1 text-xs font-medium text-[#FAF6F1] backdrop-blur-sm tabular-nums shadow-sm"
                    >
                        {selectedIndex + 1} / {images.length}
                    </div>

                    {/* Expand lightbox button */}
                    <button
                        type="button"
                        onClick={() => openLightbox(selectedIndex)}
                        aria-label="Ampliar imagen"
                        className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF6F1]/92 text-[#3D2914] border border-[#DDD3C4]/80 shadow-md transition-colors hover:bg-[#FAF6F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <Expand className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {/* Navigation arrows: siempre visibles en móvil/táctil, hover en desktop */}
                    <button
                        type="button"
                        className="absolute left-3 top-1/2 z-20 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-[#FAF6F1]/92 text-[#3D2914] border border-[#DDD3C4]/80 shadow-md transition-opacity hover:bg-[#FAF6F1] opacity-95 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-0"
                        onClick={scrollPrev}
                        disabled={!prevBtnEnabled}
                        aria-label="Imagen anterior"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                        type="button"
                        className="absolute right-3 top-1/2 z-20 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-[#FAF6F1]/92 text-[#3D2914] border border-[#DDD3C4]/80 shadow-md transition-opacity hover:bg-[#FAF6F1] opacity-95 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-0"
                        onClick={scrollNext}
                        disabled={!nextBtnEnabled}
                        aria-label="Imagen siguiente"
                    >
                        <ChevronRight className="h-5 w-5" />
                    </button>
                </div>

                {/* Horizontal scrollable thumbnails strip */}
                <div
                    ref={thumbsContainerRef}
                    className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-1"
                    role="tablist"
                    aria-label="Miniaturas de la galería"
                >
                    {images.map((img, index) => {
                        const isActive = index === selectedIndex;
                        return (
                            <button
                                key={`thumb-${img}-${index}`}
                                ref={(el) => {
                                    thumbRefs.current[index] = el;
                                }}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                aria-label={`Ver foto ${index + 1} de ${images.length}`}
                                onClick={() => emblaApi?.scrollTo(index)}
                                className={`relative h-12 w-16 sm:h-14 sm:w-20 flex-shrink-0 overflow-hidden rounded-lg bg-[#F2EAE0] dark:bg-[#1c1814] border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                    isActive
                                        ? 'border-[#2D6A4F] ring-2 ring-[#2D6A4F]/25 opacity-100'
                                        : 'border-[#DDD3C4] dark:border-white/15 opacity-70 hover:opacity-100'
                                }`}
                            >
                                <Image
                                    src={img}
                                    alt={`Miniatura ${index + 1}`}
                                    fill
                                    sizes="80px"
                                    className="object-cover"
                                />
                            </button>
                        );
                    })}
                </div>
            </div>
            {lightboxPortal}
        </>
    );
}
