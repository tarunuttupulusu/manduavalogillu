import React from 'react';
import { categoryHeroData, ChhatriMotif } from '../data/categoryHeroData';

export default function CategoryHeroBanner({
  activeCategory = 'all',
  activeMaterial = 'all',
  totalCount = 0,
  onCategorySelect,
  categories = []
}) {
  const currentHero = categoryHeroData[activeCategory] || categoryHeroData['all'];
  const MotifComponent = currentHero.motif || ChhatriMotif;

  return (
    <div className="yellow-verandah-hero-section">
      <div className="yellow-verandah-hero-inner">
        {/* 1. Bespoke Indian Heritage Illustration Motif */}
        <div className="yellow-verandah-motif-wrap" aria-hidden="true">
          <MotifComponent color={currentHero.motifColor || "#c97d65"} size={84} />
        </div>

        {/* 2. Editorial Tagline */}
        <div className="yellow-verandah-tagline">
          {currentHero.tagline || "Bespoke Design Made With Love"}
        </div>

        {/* 3. Collection Headline */}
        <h1 className="yellow-verandah-heading">
          {currentHero.heading}
        </h1>

        {/* 4. Evocative Editorial Narrative */}
        <p className="yellow-verandah-description">
          {currentHero.description}
        </p>
      </div>
    </div>
  );
}
