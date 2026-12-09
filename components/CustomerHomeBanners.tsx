'use client';

import './CustomerHomeBanners.css';
import Image from 'next/image';
import { type MouseEvent, type UIEvent, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCustomerLanguage } from '@/context/CustomerLanguageContext';

const banners = [
  {
    category: 'Vital',
    theme: 'water',
    title: 'Everyday essentials',
    action: 'Shop Vital',
    image: '/assets/vital-250.png',
    supportingImage: '/assets/vital-1500.png',
    alt: 'Vital 250 mL',
  },
  {
    category: 'Mee Chiet',
    theme: 'noodles',
    title: 'Your shelf favorites',
    action: 'Shop Mee Chiet',
    image: '/assets/mc-pack-minced-pork-single.jpg',
    supportingImage: '/assets/mc-pack-chicken-egg-single.jpg',
    alt: 'Mee Chiet minced pork noodles',
  },
  {
    category: 'OM',
    theme: 'pantry',
    title: 'More flavor, every day',
    action: 'Shop OM',
    image: '/assets/om-oyster-sauce-250g.jpg',
    supportingImage: '/assets/om-chili-sauce-250g.jpg',
    alt: 'OM oyster sauce 250g',
  },
] as const;

export function CustomerHomeBanners({
  onBrowseCategory,
}: {
  onBrowseCategory: (category: string) => void;
}) {
  const { t } = useCustomerLanguage();
  const viewport = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);
  const onScroll = (event: UIEvent<HTMLDivElement>) => {
    const node = event.currentTarget;
    if (node.clientWidth)
      setSelected(
        Math.max(
          0,
          Math.min(
            banners.length - 1,
            Math.round(node.scrollLeft / node.clientWidth),
          ),
        ),
      );
  };
  const onBannerControl = (event: MouseEvent<HTMLButtonElement>) => {
    const node = viewport.current;
    if (!node) return;
    const control = event.currentTarget;
    const index =
      control.dataset.slideIndex !== undefined
        ? Number(control.dataset.slideIndex)
        : (selected +
            (control.dataset.direction === 'next' ? 1 : -1) +
            banners.length) %
          banners.length;
    node.scrollTo({
      left: index * node.clientWidth,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  };

  return (
    <section
      className="customer-home-banners"
      aria-label={t('Promotions')}
    >
      <div
        key="native-banner-viewport"
        className="home-banner-viewport"
        ref={viewport}
        onScroll={onScroll}
      >
        <div className="home-banner-track">
          {banners.map((banner, index) => (
            <article
              className={`home-banner-slide is-${banner.theme}`}
              key={banner.category}
              aria-hidden={index !== selected}
            >
              <div className="home-banner-copy">
                <span className="home-banner-brand">{banner.category}</span>
                <h2>{t(banner.title)}</h2>
                <button
                  type="button"
                  onClick={() => onBrowseCategory(banner.category)}
                  tabIndex={index === selected ? 0 : -1}
                >
                  {t(banner.action)} <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
              <div className="home-banner-art" aria-hidden="true">
                <Image
                  className="home-banner-supporting-product"
                  src={banner.supportingImage}
                  alt=""
                  width={150}
                  height={170}
                  unoptimized
                />
                <Image
                  className="home-banner-featured-product"
                  src={banner.image}
                  alt={banner.alt}
                  width={150}
                  height={170}
                  unoptimized
                />
              </div>
              <span className="home-banner-promotion-label">{t('Featured picks')}</span>
            </article>
          ))}
        </div>
      </div>
      <div className="home-banner-controls">
        <button
          type="button"
          className="home-banner-arrow"
          aria-label={t('Previous banner')}
          data-direction="previous"
          onClick={onBannerControl}
        >
          <ChevronLeft size={17} aria-hidden="true" />
        </button>
        <fieldset
          className="home-banner-dots"
          aria-label={t('Choose a banner')}
        >
          {banners.map((banner, index) => (
            <button
              type="button"
              key={banner.category}
              aria-label={t('Show banner {number}', { number: index + 1 })}
              aria-pressed={selected === index}
              data-slide-index={index}
              onClick={onBannerControl}
            >
              <span />
            </button>
          ))}
        </fieldset>
        <button
          type="button"
          className="home-banner-arrow"
          aria-label={t('Next banner')}
          data-direction="next"
          onClick={onBannerControl}
        >
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
