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
  { id: 'Viewer', label: 'Viewer', initials: 'VW' },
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
    <div
      ref={navRef}
      className="sticky top-0 z-40 w-full bg-[rgba(0,5,13,0.78)] backdrop-blur-[16px]"
    >
      <header className="border-b border-white/[0.08]">
        <div className="mx-auto flex h-[clamp(52px,6.5dvh,64px)] max-w-[1920px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-[clamp(24px,3vw,64px)]">
          {/* Left Slot: Mobile "Menu v" Trigger / Desktop Wordmark + Links */}
          <div className="flex min-w-0 items-center gap-4 xl:gap-6">
            {/* Mobile Menu Dropdown Trigger */}
            <button
              type="button"
              onClick={() => togglePopover('menu')}
              aria-expanded={openPopover === 'menu'}
              aria-label="Menu"
              className="flex h-10 items-center gap-1 whitespace-nowrap text-[15px] font-semibold text-white transition-colors hover:text-white/80 focus-visible:outline-2 focus-visible:outline-white lg:hidden"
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
              className="hidden shrink-0 whitespace-nowrap font-display text-[19px] font-bold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-white lg:block xl:text-[21px]"
            >
              prime video
            </button>

            {/* Desktop Single-Line Primary Nav Links */}
            <nav
              aria-label="Primary Navigation"
              className="hidden min-w-0 items-center gap-0.5 lg:flex xl:gap-1"
            >
              {MENU_BROWSE_LINKS.slice(0, 5).map((item) => {
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectNav(item.id)}
                    className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13.5px] font-semibold transition-colors xl:px-3 xl:text-sm ${
                      active
                        ? 'bg-white/10 text-white'
                        : 'text-[#b8c3ce] hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onOpenIconStudio}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-white/[0.08] hover:text-white xl:px-3 xl:text-sm"
              >
                <Layers className="h-4 w-4 shrink-0" strokeWidth={2} />
                <span>SVG Icons</span>
              </button>
            </nav>
          </div>

          {/* Center Slot (Mobile Only): Centered "prime video" Wordmark */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="whitespace-nowrap font-display text-[19px] font-bold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-white lg:hidden"
          >
            prime video
          </button>

          {/* Right Slot: Search Icon + Desktop Utilities + Profile Avatar */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {/* Search Button */}
            <button
              type="button"
              onClick={() => togglePopover('search')}
              aria-label="Search Prime Video"
              aria-expanded={openPopover === 'search'}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white xl:h-10 xl:w-10"
            >
              <PrimeVectorIcon iconId="search-lens" size={20} />
            </button>

            {/* Desktop Categories & My Stuff Icons */}
            <button
              type="button"
              onClick={() => togglePopover('menu')}
              aria-label="Categories"
              className="hidden h-9 w-9 items-center justify-center rounded-full text-[#dce3ea] transition-colors hover:bg-white/10 hover:text-white lg:flex xl:h-10 xl:w-10"
            >
              <PrimeVectorIcon iconId="categories-remaster" size={19} />
            </button>

            <div className="relative hidden lg:block">
              <button
                type="button"
                onClick={() => togglePopover('mystuff')}
                aria-label="My Stuff"
                className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#dce3ea] transition-colors hover:bg-white/10 hover:text-white xl:h-10 xl:w-10"
              >
                <PrimeVectorIcon iconId="bookmark-mystuff" size={19} />
                {watchlistCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-[#00050d] tabular-nums">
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
                        <span className="font-mono text-xs text-white tabular-nums">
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

              {/* Profile Avatar */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => togglePopover('profile')}
                  aria-label="Profile and Account"
                  aria-expanded={openPopover === 'profile'}
                  className="flex h-9 w-9 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-white xl:h-10 xl:w-10"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white shadow-inner ring-1 ring-white/25">
                    <User className="h-[17px] w-[17px] fill-current" strokeWidth={1.8} />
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
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-[10px] font-bold text-white ring-1 ring-white/20">
                                  {profile.initials}
                                </span>
                                <span>{profile.label}</span>
                              </span>
                              {selected && (
                                <Check className="h-4 w-4 text-white" strokeWidth={2.2} />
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
                className="hidden h-9 items-center whitespace-nowrap rounded-lg bg-white px-3.5 text-[13.5px] font-semibold text-[#00050d] transition-colors hover:bg-white/90 lg:inline-flex xl:px-4 xl:text-sm"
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
                <div className="mx-auto flex max-w-[1920px] items-center gap-3 px-4 py-2.5 sm:px-6 lg:px-[clamp(24px,3vw,64px)]">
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
                <div className="mx-auto max-w-[1920px] px-4 py-4 sm:px-6 lg:px-[clamp(24px,3vw,64px)]">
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
