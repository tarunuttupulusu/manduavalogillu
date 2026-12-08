import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal, Check } from 'lucide-react';

const SORT_OPTIONS = [
  { label: 'Featured', value: 'default' },
  { label: 'Most relevant', value: 'relevant' },
  { label: 'Best selling', value: 'bestselling' },
  { label: 'Alphabetically, A-Z', value: 'alpha-asc' },
  { label: 'Alphabetically, Z-A', value: 'alpha-desc' },
  { label: 'Price, low to high', value: 'price-low' },
  { label: 'Price, high to low', value: 'price-high' },
  { label: 'Date, old to new', value: 'date-old' },
  { label: 'Date, new to old', value: 'date-new' }
];

export default function YellowVerandahSortBar({
  sortBy,
  onSortChange,
  activeFilterCount = 0,
  onOpenFilterDrawer,
  onCategorySelect,
  categories = []
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setFilterQuery('');
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  // Auto focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Filter sort options based on search query
  const filteredSortOptions = SORT_OPTIONS.filter((opt) =>
    opt.label.toLowerCase().includes(filterQuery.toLowerCase())
  );

  // Optional category matches when typing
  const matchingCategories = filterQuery.trim()
    ? categories.filter((cat) =>
        cat.label.toLowerCase().includes(filterQuery.toLowerCase())
      )
    : [];

  const handleSelect = (val) => {
    onSortChange(val);
    setIsOpen(false);
    setFilterQuery('');
  };

  const handleCategoryClick = (catVal) => {
    if (onCategorySelect) {
      onCategorySelect(catVal);
    }
    setIsOpen(false);
    setFilterQuery('');
  };

  const currentOption = SORT_OPTIONS.find((opt) => opt.value === sortBy);

  return (
    <div className="yv-sort-filter-wrapper" ref={dropdownRef}>
      {/* 1. Bar matching Image 1: 'Sort by' with chevron */}
      <button
        type="button"
        className={`yv-sort-trigger-bar ${isOpen ? 'active' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label="Sort and filter options"
      >
        <span className="yv-trigger-label">
          {currentOption && currentOption.value !== 'default'
            ? `Sort by: ${currentOption.label}`
            : 'Sort by'}
        </span>
        <span className="yv-trigger-chevron">
          {isOpen ? (
            <ChevronUp size={16} strokeWidth={1.4} color="#333333" />
          ) : (
            <ChevronDown size={16} strokeWidth={1.4} color="#333333" />
          )}
        </span>
      </button>

      {/* 2. Dropdown matching Image 2: 'Type to filter' with options list */}
      {isOpen && (
        <div className="yv-sort-filter-dropdown" role="listbox">
          {/* Header search input with chevron */}
          <div className="yv-dropdown-search-row">
            <input
              ref={inputRef}
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Type to filter"
              className="yv-dropdown-search-input"
              aria-label="Type to filter sort options"
            />
            <button
              type="button"
              className="yv-dropdown-close-icon"
              onClick={() => {
                setIsOpen(false);
                setFilterQuery('');
              }}
              aria-label="Close sort menu"
            >
              <ChevronDown size={16} strokeWidth={1.4} color="#333333" />
            </button>
          </div>

          {/* Options list */}
          <div className="yv-dropdown-options-list">
            {filteredSortOptions.map((opt) => {
              const isSelected = sortBy === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`yv-dropdown-option-item ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleSelect(opt.value)}
                  role="option"
                  aria-selected={isSelected}
                >
                  <span>{opt.label}</span>
                  {isSelected && <Check size={14} className="yv-option-check" />}
                </button>
              );
            })}

            {/* Category matches if typed query matches a collection */}
            {matchingCategories.length > 0 && (
              <div className="yv-dropdown-category-matches">
                <div className="yv-cat-match-header">Categories</div>
                {matchingCategories.map((c) => (
                  <button
                    key={c.val}
                    type="button"
                    className="yv-dropdown-option-item yv-cat-item"
                    onClick={() => handleCategoryClick(c.val)}
                  >
                    <span>Filter to: <strong>{c.label}</strong></span>
                  </button>
                ))}
              </div>
            )}

            {filteredSortOptions.length === 0 && matchingCategories.length === 0 && (
              <div className="yv-dropdown-no-results">
                No matching sort or filter option found
              </div>
            )}
          </div>

          {/* Optional drawer trigger for advanced filters */}
          {onOpenFilterDrawer && (
            <div className="yv-dropdown-footer">
              <button
                type="button"
                className="yv-dropdown-drawer-btn"
                onClick={() => {
                  setIsOpen(false);
                  onOpenFilterDrawer();
                }}
              >
                <SlidersHorizontal size={13} />
                <span>
                  All Filters (Price, Materials, In-Stock)
                  {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
