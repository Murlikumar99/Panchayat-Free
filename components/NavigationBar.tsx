'use client';

import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  User,
  Check,
  X,
  Plus,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { PrimeVectorIcon } from '@/components/PrimeVectorIcon';

interface NavigationBarProps {
  activeNav: string;
  onSelectNav: (nav: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  watchlistCount: number;
  activeProfile: string;
  onProfileChange: (profile: string) => void;
  onOpenJoinPrime: () => void;
  onOpenAppModal: () => void;
  onOpenIconStudio: () => void;
}

const MENU_BROWSE_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'free', label: 'Free to me' },
  { id: 'movies', label: 'Movies' },
  { id: 'tv', label: 'TV shows' },
  { id: 'live', label: 'Live TV' },
  { id: 'store', label: 'Store' },
];

const PROFILES = [
  { id: 'Murli Kumar', label: 'Murli Kumar', initials: 'MK' },
  { id: 'Murli kumar', label: 'Murli kumar', initials: 'MK' },
  { id: 'Kids', label: 'Kids', initials: 'KD' },
];

export function NavigationBar({
  activeNav,
  onSelectNav,
  searchQuery,
  onSearchChange,
  watchlistCount,
  activeProfile,
  onProfileChange,
  onOpenJoinPrime,
  onOpenAppModal,
  onOpenIconStudio,
}: NavigationBarProps) {
  const [openPopover, setOpenPopover] = useState<
    'menu' | 'search' | 'profile' | 'mystuff' | null
  >(null);
  const navRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenPopover(null);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenPopover(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (openPopover === 'search') {
      searchInputRef.current?.focus();
    }
  }, [openPopover]);

  const togglePopover = (name: 'menu' | 'search' | 'profile' | 'mystuff') => {
    setOpenPopover((prev) => (prev === name ? null : name));
  };

  return (
    <div ref={navRef} className="sticky top-0 z-40 w-full bg-[#00050d]/96 backdrop-blur-md">
      <header className="border-b border-white/8">
          <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-16 lg:px-10">
            {/* Left Slot: Mobile "Menu v" Trigger / Desktop Wordmark + Links */}
            <div className="flex items-center gap-6">
              {/* Mobile Menu Dropdown Trigger */}
              <button
                type="button"
                onClick={() => togglePopover('menu')}
                aria-expanded={openPopover === 'menu'}
                aria-label="Menu"
                className="flex h-11 items-center gap-1 whitespace-nowrap text-[16px] font-semibold text-white transition-colors hover:text-[#66b8ff] focus-visible:outline-2 focus-visible:outline-[#1a98ff] lg:hidden"
              >
                <span>Menu</span>
                <PrimeVectorIcon
                  iconId="caret-down"
                  size={18}
                  className={`transition-transform duration-150 ${
                    openPopover === 'menu' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* Desktop Brand Wordmark */}
              <button
                type="button"
                onClick={() => {
                  onSelectNav('tv');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hidden whitespace-nowrap font-display text-[21px] font-bold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-[#1a98ff] lg:block"
              >
                prime video
              </button>

              {/* Desktop Single-Line Primary Nav Links */}
              <nav
                aria-label="Primary Navigation"
                className="hidden items-center gap-1 lg:flex"
              >
                {MENU_BROWSE_LINKS.slice(0, 5).map((item) => {
                  const active = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectNav(item.id)}
                      className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-white/10 text-white'
                          : 'text-[#b8c3ce] hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={onOpenIconStudio}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-[#66b8ff] transition-colors hover:bg-white/8 hover:text-white"
                >
                  <Layers className="h-4 w-4" strokeWidth={2} />
                  <span>SVG Icons</span>
                </button>
              </nav>
            </div>

            {/* Center Slot (Mobile Only): Centered "prime video" Wordmark matching screenshots */}
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="whitespace-nowrap font-display text-[20px] font-bold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-[#1a98ff] lg:hidden"
            >
              prime video
            </button>

            {/* Right Slot: Search Icon + Desktop Utilities + Blue Gradient Profile Avatar */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Search Button */}
              <button
                type="button"
                onClick={() => togglePopover('search')}
                aria-label="Search Prime Video"
                aria-expanded={openPopover === 'search'}
                className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
              >
                <PrimeVectorIcon iconId="search-lens" size={22} />
              </button>

              {/* Desktop Categories & My Stuff Icons */}
              <button
                type="button"
                onClick={() => togglePopover('menu')}
                aria-label="Categories"
                className="hidden h-10 w-10 items-center justify-center rounded-full text-[#dce3ea] transition-colors hover:bg-white/10 hover:text-white lg:flex"
              >
                <PrimeVectorIcon iconId="categories-remaster" size={20} />
              </button>

              <div className="relative hidden lg:block">
                <button
                  type="button"
                  onClick={() => togglePopover('mystuff')}
                  aria-label="My Stuff"
                  className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#dce3ea] transition-colors hover:bg-white/10 hover:text-white"
                >
                  <PrimeVectorIcon iconId="bookmark-mystuff" size={20} />
                  {watchlistCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1a98ff] px-1 text-[10px] font-bold text-white tabular-nums">
                      {watchlistCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {openPopover === 'mystuff' && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-52 rounded-xl border border-white/12 bg-[#121922] p-2.5 shadow-2xl"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenPopover(null)}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-white hover:bg-white/8"
                      >
                        <span>Watchlist</span>
                        <span className="font-mono text-xs text-[#66b8ff] tabular-nums">
                          {watchlistCount}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenPopover(null);
                          onOpenIconStudio();
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-[#c8d2dc] hover:bg-white/8 hover:text-white"
                      >
                        <span>SVG Icon Studio</span>
                        <ChevronRight className="h-4 w-4" strokeWidth={2} />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Profile Avatar (Exact Blue-Teal Circular Profile Sphere from Screenshots) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => togglePopover('profile')}
                  aria-label="Profile and Account"
                  aria-expanded={openPopover === 'profile'}
                  className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-b from-[#69bfd6] to-[#266a88] text-[#e7f8fc] shadow-inner ring-1 ring-white/15">
                    <User className="h-[18px] w-[18px] fill-current" strokeWidth={1.8} />
                  </span>
                </button>

                <AnimatePresence>
                  {openPopover === 'profile' && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-64 rounded-xl border border-white/12 bg-[#121922] p-3 shadow-2xl"
                    >
                      <p className="px-2.5 pb-1.5 text-xs font-semibold text-[#8c9baa]">
                        Profiles
                      </p>
                      <div className="space-y-1 border-b border-white/10 pb-2.5">
                        {PROFILES.map((profile) => {
                          const selected = activeProfile === profile.id;
                          return (
                            <button
                              key={profile.id}
                              type="button"
                              onClick={() => {
                                onProfileChange(profile.id);
                                setOpenPopover(null);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm text-white hover:bg-white/8"
                            >
                              <span className="flex items-center gap-2.5">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-b from-[#69bfd6] to-[#266a88] text-[10px] font-bold text-white">
                                  {profile.initials}
                                </span>
                                <span>{profile.label}</span>
                              </span>
                              {selected && (
                                <Check className="h-4 w-4 text-[#1a98ff]" strokeWidth={2.2} />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="pt-2 space-y-0.5 text-sm">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenPopover(null);
                            onOpenAppModal();
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[#c8d2dc] hover:bg-white/8 hover:text-white"
                        >
                          <span>Watch Anywhere</span>
                          <ChevronRight className="h-4 w-4 text-[#7c8b99]" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenPopover(null)}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[#c8d2dc] hover:bg-white/8 hover:text-white"
                        >
                          <Plus className="h-4 w-4" strokeWidth={2} />
                          <span>Add new profile</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Desktop Join Prime Button */}
              <button
                type="button"
                onClick={onOpenJoinPrime}
                className="hidden whitespace-nowrap rounded-lg bg-[#1a98ff] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0f84e5] lg:inline-flex"
              >
                Join Prime
              </button>
            </div>
          </div>

          {/* Expandable Search Bar */}
          <AnimatePresence>
            {openPopover === 'search' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.16 }}
                className="overflow-hidden border-t border-white/10 bg-[#10161f]"
              >
                <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
                  <PrimeVectorIcon iconId="search-lens" size={20} className="shrink-0 text-[#9aa5b1]" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search episodes, cast, or seasons..."
                    className="w-full bg-transparent text-sm text-white placeholder-[#7c8b99] focus:outline-none sm:text-base"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => onSearchChange('')}
                      className="whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-[#b5c0cc] hover:bg-white/10 hover:text-white"
                    >
                      Clear
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setOpenPopover(null)}
                      aria-label="Close search"
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[#9aa5b1] hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-4 w-4" strokeWidth={2} />
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Menu Dropdown Panel (Matches Prime Video HTML Menu Structure) */}
          <AnimatePresence>
            {openPopover === 'menu' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18 }}
                className="overflow-hidden border-t border-white/10 bg-[#10161f]"
              >
                <div className="mx-auto max-w-[1400px] px-4 py-4 sm:px-6 lg:px-10">
                  <p className="px-3 pb-1.5 text-xs font-semibold text-[#8c9baa]">
                    Browse
                  </p>
                  <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-2 lg:grid-cols-3">
                    {MENU_BROWSE_LINKS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectNav(item.id);
                          setOpenPopover(null);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                          activeNav === item.id
                            ? 'bg-white/12 text-white'
                            : 'text-[#d2dbe4] hover:bg-white/8 hover:text-white'
                        }`}
                      >
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
      </header>
    </div>
  );
}
