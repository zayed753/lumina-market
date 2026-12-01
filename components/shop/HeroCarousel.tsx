'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface HeroSlide {
    id: string;
    title: string;
    subtitle?: string | null;
    cta_label?: string | null;
    cta_url?: string | null;
    bg_color?: string | null;
    image_url?: string | null;
    display_order: number;
}

interface HeroCarouselProps {
    slides: HeroSlide[];
}

const FALLBACK_SLIDES: HeroSlide[] = [
    {
        id: 'fallback-1',
        title: "Explore Today's Deals",
        subtitle: 'Find the best products at unbeatable prices',
        cta_label: 'Shop Now',
        cta_url: '/products',
        bg_color: 'linear-gradient(to right, #e8d5f5, #fce4ec, #fff3e0)',
        display_order: 1,
    },
];

export default function HeroCarousel({ slides }: HeroCarouselProps) {
    const items = slides.length > 0 ? slides : FALLBACK_SLIDES;
    const [current, setCurrent] = useState(0);
    const [paused, setPaused] = useState(false);

    const next = useCallback(() => {
        setCurrent((c) => (c + 1) % items.length);
    }, [items.length]);

    const prev = useCallback(() => {
        setCurrent((c) => (c - 1 + items.length) % items.length);
    }, [items.length]);

    // Auto-advance every 5 seconds
    useEffect(() => {
        if (paused || items.length <= 1) return;
        const id = setInterval(next, 5000);
        return () => clearInterval(id);
    }, [next, paused, items.length]);

    const slide = items[current];

    return (
        <div
            className="relative overflow-hidden"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            aria-roledescription="carousel"
            aria-label="Featured promotions"
        >
            {/* Slide */}
            <div
                className="relative h-[400px] flex items-center justify-center transition-colors duration-500"
                style={{ background: slide.bg_color ?? '#e3e6e6' }}
            >
                {slide.image_url && (
                    <Image
                        src={slide.image_url}
                        alt={slide.title}
                        fill
                        className="object-cover"
                        priority
                    />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-900/55 to-slate-900/30" />
                <div className="relative z-10 text-center px-4 max-w-2xl">
                    <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 drop-shadow">{slide.title}</h1>
                    {slide.subtitle && (
                        <p className="text-xl text-slate-100 mb-6">{slide.subtitle}</p>
                    )}
                    {slide.cta_label && slide.cta_url && (
                        <Link
                            href={slide.cta_url}
                            className="inline-block bg-amber-500 text-slate-950 font-semibold px-8 py-3 rounded hover:bg-amber-400 transition-colors"
                        >
                            {slide.cta_label}
                        </Link>
                    )}
                </div>
            </div>

            {/* Prev arrow */}
            {items.length > 1 && (
                <button
                    onClick={prev}
                    aria-label="Previous slide"
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white shadow-lg rounded-sm p-3 z-10"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
            )}

            {/* Next arrow */}
            {items.length > 1 && (
                <button
                    onClick={next}
                    aria-label="Next slide"
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white shadow-lg rounded-sm p-3 z-10"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            )}

            {/* Dot indicators */}
            {items.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                    {items.map((_, i) => (
                        <button
                            key={i}
                            onClick={() => setCurrent(i)}
                            aria-label={`Go to slide ${i + 1}`}
                            className={`w-2.5 h-2.5 rounded-full transition-colors ${i === current ? 'bg-white' : 'bg-white/50'
                                }`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
