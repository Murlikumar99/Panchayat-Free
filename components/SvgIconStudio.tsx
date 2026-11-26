'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  Copy,
  Check,
  Download,
  Code2,
  Sun,
  Moon,
  FileCode2,
} from 'lucide-react';
import {
  SVG_ICON_CATALOG,
  serializeSvgMarkup,
  serializeJsxComponent,
  type SvgIconAsset,
  type SvgIconCategory,
} from '@/lib/svg-icons';
import { PrimeVectorIcon } from '@/components/PrimeVectorIcon';

interface SvgIconStudioProps {
  externalSearchQuery?: string;
}

const CATEGORY_FILTERS: Array<'All' | SvgIconCategory> = [
  'All',
  'Extracted HTML',
  'Navigation',
  'Playback',
  'Actions',
  'Media Badges',
  'Brand',
];

const SIZE_OPTIONS = [20, 24, 32, 48] as const;

const COLOR_SWATCHES = [
  { label: 'White', value: '#ffffff', onLight: false },
  { label: 'Prime Blue', value: '#1a98ff', onLight: false },
  { label: 'Cobalt', value: '#0578ff', onLight: true },
  { label: 'Dark Navy', value: '#0f172a', onLight: true },
  { label: 'Muted Slate', value: '#9aa5b1', onLight: false },
];

export function SvgIconStudio({ externalSearchQuery = '' }: SvgIconStudioProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | SvgIconCategory>('All');
  const [localQuery, setLocalQuery] = useState('');
  const [previewSize, setPreviewSize] = useState<number>(32);
  const [surfaceMode, setSurfaceMode] = useState<'dark' | 'light'>('dark');
  const [iconColor, setIconColor] = useState<string>('#ffffff');
  const [selectedIcon, setSelectedIcon] = useState<SvgIconAsset>(SVG_ICON_CATALOG[0]);
  const [codeTab, setCodeTab] = useState<'svg' | 'jsx'>('svg');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const effectiveQuery = (localQuery || externalSearchQuery).trim().toLowerCase();

  const filteredIcons = useMemo(() => {
    return SVG_ICON_CATALOG.filter((icon) => {
      const matchesCat =
        selectedCategory === 'All' || icon.category === selectedCategory;
      const matchesQuery =
        !effectiveQuery ||
        icon.name.toLowerCase().includes(effectiveQuery) ||
        icon.id.toLowerCase().includes(effectiveQuery) ||
        icon.description.toLowerCase().includes(effectiveQuery) ||
        icon.category.toLowerCase().includes(effectiveQuery);
      return matchesCat && matchesQuery;
    });
  }, [selectedCategory, effectiveQuery]);

  const activeColor =
    surfaceMode === 'light' && iconColor === '#ffffff' ? '#0f172a' : iconColor;

  const handleSurfaceSwitch = (mode: 'dark' | 'light') => {
    setSurfaceMode(mode);
    if (mode === 'light' && iconColor === '#ffffff') {
      setIconColor('#0f172a');
    } else if (mode === 'dark' && iconColor === '#0f172a') {
      setIconColor('#ffffff');
    }
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => {
        setCopiedId((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const handleDownloadSingleSvg = (icon: SvgIconAsset) => {
    const svgCode = serializeSvgMarkup(icon, previewSize, activeColor);
    const blob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${icon.id}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSprite = () => {
    const symbols = SVG_ICON_CATALOG.map((icon) => {
      const inner = serializeSvgMarkup(icon, 24, 'currentColor')
        .replace(/^<svg[^>]*>\n?/, '')
        .replace(/\n?<\/svg>$/, '');
      return `  <symbol id="icon-${icon.id}" viewBox="${icon.viewBox}">\n${inner}\n  </symbol>`;
    }).join('\n');

    const sprite = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n${symbols}\n</svg>\n`;
    const blob = new Blob([sprite], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prime-video-svg-sprite.svg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const selectedMarkup =
    codeTab === 'svg'
      ? serializeSvgMarkup(selectedIcon, previewSize, activeColor)
      : serializeJsxComponent(selectedIcon);

  return (
    <div className="space-y-8">
      {/* Studio Header & Export Action */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-white">
            SVG Icon Library &amp; Vector Inspector
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#9aa5b1]">
            Includes all 8 exact Prime Video SVG vectors extracted from your source HTML
            alongside {SVG_ICON_CATALOG.length - 8} matching streaming icons. Click any
            icon to inspect, recolor, copy SVG/JSX, or download.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadSprite}
          className="inline-flex h-10 items-center gap-2 self-start whitespace-nowrap rounded-lg border border-white/15 bg-[#0f171e] px-4 text-sm font-medium text-white transition-colors hover:bg-[#19232f] focus-visible:outline-2 focus-visible:outline-[#1a98ff] md:self-auto"
        >
          <Download className="h-4 w-4 text-[#1a98ff]" strokeWidth={2} />
          <span>Download All {SVG_ICON_CATALOG.length} SVG Sprite</span>
        </button>
      </div>

      {/* Filter & Preview Controls Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#0f171e] p-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Category Segmented Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_FILTERS.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#1a98ff] ${
                  active
                    ? 'bg-[#1a98ff] text-white'
                    : 'bg-white/5 text-[#b5c0cc] hover:bg-white/10 hover:text-white'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Search + Preview Tweakers */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c8b99]"
              strokeWidth={2}
            />
            <input
              type="search"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Filter icons..."
              aria-label="Filter SVG icons"
              className="h-9 w-full rounded-lg border border-white/12 bg-[#00050d] pl-9 pr-3 text-xs text-white placeholder-[#7c8b99] focus:border-[#1a98ff] focus:outline-none"
            />
          </div>

          {/* Size Segmented Control */}
          <div className="flex items-center rounded-lg border border-white/10 bg-[#00050d] p-0.5">
            {SIZE_OPTIONS.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setPreviewSize(sz)}
                className={`rounded-md px-2 py-1 font-mono text-[11px] tabular-nums transition-colors ${
                  previewSize === sz
                    ? 'bg-white/15 font-semibold text-white'
                    : 'text-[#8c9baa] hover:text-white'
                }`}
              >
                {sz}px
              </button>
            ))}
          </div>

          {/* Color Swatches */}
          <div className="flex items-center gap-1.5" role="group" aria-label="Icon preview color">
            {COLOR_SWATCHES.map((swatch) => (
              <button
                key={swatch.value}
                type="button"
                onClick={() => setIconColor(swatch.value)}
                title={swatch.label}
                aria-label={`Set icon color to ${swatch.label}`}
                className={`h-6 w-6 rounded-full border transition-transform ${
                  activeColor === swatch.value
                    ? 'scale-110 border-[#1a98ff] ring-2 ring-[#1a98ff]/50'
                    : 'border-white/25 hover:scale-105'
                }`}
                style={{ backgroundColor: swatch.value }}
              />
            ))}
          </div>

          {/* Dark / White Surface Toggle */}
          <div className="flex items-center rounded-lg border border-white/10 bg-[#00050d] p-0.5">
            <button
              type="button"
              onClick={() => handleSurfaceSwitch('dark')}
              aria-label="Preview on dark surface"
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                surfaceMode === 'dark'
                  ? 'bg-white/15 text-white'
                  : 'text-[#8c9baa] hover:text-white'
              }`}
            >
              <Moon className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => handleSurfaceSwitch('light')}
              aria-label="Preview on clean white surface"
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                surfaceMode === 'light'
                  ? 'bg-white text-[#0f172a]'
                  : 'text-[#8c9baa] hover:text-white'
              }`}
            >
              <Sun className="h-3.5 w-3.5" strokeWidth={2} />
              <span>White</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Grid: Icon Grid + Live Code Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Icon Cards Grid */}
        <div className="lg:col-span-7 xl:col-span-8">
          {filteredIcons.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#0f171e] px-6 py-12 text-center">
              <p className="text-sm font-medium text-white">No SVG icons match your filter</p>
              <p className="mt-1 text-xs text-[#8c9baa]">
                Try clearing the search term or switching back to All categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setLocalQuery('');
                  setSelectedCategory('All');
                }}
                className="mt-4 rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/16"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {filteredIcons.map((icon) => {
                const isSelected = selectedIcon.id === icon.id;
                const isCopied = copiedId === `card-${icon.id}`;
                return (
                  <div
                    key={icon.id}
                    onClick={() => setSelectedIcon(icon)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedIcon(icon);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    className={`group relative flex flex-col justify-between rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#1a98ff] ${
                      surfaceMode === 'light'
                        ? isSelected
                          ? 'border-[#0578ff] bg-white text-[#0f172a] ring-1 ring-[#0578ff]'
                          : 'border-slate-200 bg-white text-[#0f172a] hover:border-slate-300'
                        : isSelected
                          ? 'border-[#1a98ff] bg-[#132030] text-white'
                          : 'border-white/10 bg-[#0f171e] text-white hover:border-white/25 hover:bg-[#141f2c]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-[11px] font-medium ${
                          icon.source === 'Extracted from HTML'
                            ? surfaceMode === 'light'
                              ? 'text-[#0578ff]'
                              : 'text-[#66b8ff]'
                            : surfaceMode === 'light'
                              ? 'text-slate-500'
                              : 'text-[#8c9baa]'
                        }`}
                      >
                        {icon.source === 'Extracted from HTML' ? 'HTML SVG' : icon.category}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(
                            serializeSvgMarkup(icon, previewSize, activeColor),
                            `card-${icon.id}`
                          );
                        }}
                        aria-label={`Copy ${icon.name} SVG`}
                        title="Copy SVG markup"
                        className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                          surfaceMode === 'light'
                            ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                            : 'text-[#8c9baa] hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" strokeWidth={2.2} />
                        ) : (
                          <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                        )}
                      </button>
                    </div>

                    <div className="my-5 flex h-14 items-center justify-center">
                      <PrimeVectorIcon
                        icon={icon}
                        size={previewSize}
                        color={activeColor}
                        preserveBrandColors={icon.defaultStyle === 'brand'}
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{icon.name}</p>
                      <p
                        className={`mt-0.5 truncate font-mono text-[11px] ${
                          surfaceMode === 'light' ? 'text-slate-500' : 'text-[#7c8b99]'
                        }`}
                      >
                        {icon.viewBox}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Live Vector Inspector Panel */}
        <aside className="rounded-xl border border-white/12 bg-[#0f171e] p-5 lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#66b8ff]">
                {selectedIcon.source} · {selectedIcon.category}
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-white">
                {selectedIcon.name}
              </h3>
            </div>
            <span className="font-mono text-xs text-[#8c9baa] tabular-nums">
              {selectedIcon.viewBox}
            </span>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[#9aa5b1]">
            {selectedIcon.description}
          </p>

          {/* Multi-scale preview canvas */}
          <div
            className={`mt-5 flex flex-col items-center justify-center rounded-xl border p-6 ${
              surfaceMode === 'light'
                ? 'border-slate-200 bg-white text-[#0f172a]'
                : 'border-white/10 bg-[#00050d] text-white'
            }`}
          >
            <PrimeVectorIcon
              icon={selectedIcon}
              size={64}
              color={activeColor}
              preserveBrandColors={selectedIcon.defaultStyle === 'brand'}
            />
            <div className="mt-6 flex items-end gap-5 border-t border-current/10 pt-4">
              {[16, 20, 24, 32].map((sc) => (
                <div key={sc} className="flex flex-col items-center gap-1.5">
                  <PrimeVectorIcon
                    icon={selectedIcon}
                    size={sc}
                    color={activeColor}
                    preserveBrandColors={selectedIcon.defaultStyle === 'brand'}
                  />
                  <span className="font-mono text-[10px] opacity-60 tabular-nums">
                    {sc}px
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Code Tabs: Raw SVG vs React TSX */}
          <div className="mt-5 flex items-center justify-between gap-2">
            <div className="flex items-center rounded-lg border border-white/10 bg-[#00050d] p-0.5">
              <button
                type="button"
                onClick={() => setCodeTab('svg')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  codeTab === 'svg'
                    ? 'bg-white/15 text-white'
                    : 'text-[#8c9baa] hover:text-white'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" strokeWidth={2} />
                <span>SVG</span>
              </button>
              <button
                type="button"
                onClick={() => setCodeTab('jsx')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  codeTab === 'jsx'
                    ? 'bg-white/15 text-white'
                    : 'text-[#8c9baa] hover:text-white'
                }`}
              >
                <FileCode2 className="h-3.5 w-3.5" strokeWidth={2} />
                <span>React TSX</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(selectedMarkup, 'inspector-code')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1a98ff] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0f84e5] focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
              >
                {copiedId === 'inspector-code' ? (
                  <>
                    <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Copy {codeTab.toUpperCase()}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleDownloadSingleSvg(selectedIcon)}
                aria-label={`Download ${selectedIcon.id}.svg`}
                title={`Download ${selectedIcon.id}.svg`}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-[#d6dee6] transition-colors hover:bg-white/12 hover:text-white focus-visible:outline-2 focus-visible:outline-[#1a98ff]"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>
          </div>

          <pre className="mt-3 max-h-56 overflow-auto rounded-lg border border-white/10 bg-[#00050d] p-3 font-mono text-[11px] leading-relaxed text-[#b8c7d8]">
            <code>{selectedMarkup}</code>
          </pre>
        </aside>
      </div>
    </div>
  );
}
