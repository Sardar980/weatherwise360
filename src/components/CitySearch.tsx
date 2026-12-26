"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LoaderCircle, MapPin, Navigation, Search, X, AlertCircle, RefreshCw } from "lucide-react";
import { CitySuggestion, searchCities } from "@/lib/location";

type CitySearchProps = {
  onSelectCity: (city: CitySuggestion) => void;
  onSubmitQuery: (query: string) => void;
  onUseMyLocation?: () => void;
  gpsLoading?: boolean;
  autoLocationEnabled?: boolean;
  placeholder?: string;
  compact?: boolean;
};

type DropdownCoords = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

export default function CitySearch({
  onSelectCity,
  onSubmitQuery,
  onUseMyLocation,
  gpsLoading = false,
  autoLocationEnabled = false,
  placeholder = "Search any city worldwide...",
  compact = false,
}: CitySearchProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [suggestions, setSuggestions] = useState<CitySuggestion[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [coords, setCoords] = useState<DropdownCoords | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const updateDropdownPosition = useCallback(() => {
    const anchor = containerRef.current;
    if (!anchor || typeof window === "undefined") return;
    const rect = anchor.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 12;
    const desiredWidth = Math.max(rect.width, Math.min(380, viewportW - margin * 2));
    const clampedWidth = Math.min(desiredWidth, viewportW - margin * 2);
    let left = rect.left;
    if (left + clampedWidth > viewportW - margin) {
      left = Math.max(margin, viewportW - margin - clampedWidth);
    }
    if (left < margin) left = margin;

    const spaceBelow = viewportH - rect.bottom - margin - 8;
    const maxHeight = Math.max(180, Math.min(360, spaceBelow));

    setCoords({
      top: rect.bottom + 8,
      left,
      width: clampedWidth,
      maxHeight,
    });
  }, []);

  // Debounced city search with AbortController to avoid stale results and duplicate requests.
  useEffect(() => {
    const term = query.trim();
    if (!term) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setSearchError("");
      try {
        const list = await searchCities(term, 10, controller.signal);
        if (!controller.signal.aborted) {
          setSuggestions(list);
          setHighlightedIndex(list.length > 0 ? 0 : -1);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setHighlightedIndex(-1);
          setSearchError("City search is temporarily unavailable. Check your connection and retry.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, retryToken]);

  // Reposition portal dropdown on scroll/resize while open.
  useEffect(() => {
    if (!open || !query.trim()) return;
    const raf = window.requestAnimationFrame(updateDropdownPosition);
    const onReposition = () => updateDropdownPosition();
    window.addEventListener("resize", onReposition, { passive: true });
    window.addEventListener("scroll", onReposition, { passive: true, capture: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open, query, updateDropdownPosition]);

  // Outside click and Escape key dismissal.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (containerRef.current?.contains(target)) return;
      if (dropdownRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown, { passive: true });
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleSelect = (place: CitySuggestion) => {
    setQuery("");
    setSuggestions([]);
    setSearchError("");
    setHighlightedIndex(-1);
    setOpen(false);
    onSelectCity(place);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;

    if (highlightedIndex >= 0 && suggestions[highlightedIndex]) {
      handleSelect(suggestions[highlightedIndex]);
      return;
    }

    if (suggestions.length > 0) {
      handleSelect(suggestions[0]);
      return;
    }

    setOpen(false);
    setQuery("");
    setSuggestions([]);
    onSubmitQuery(term);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    }
  };

  const showDropdown = open && query.trim().length > 0 && coords !== null;

  return (
    <div ref={containerRef} className="ww-city-search-wrap relative w-full min-w-0">
      <form onSubmit={handleSubmit} className="ww-city-search-form flex w-full min-w-0 items-center gap-1.5" role="search">
        <div className="relative flex-1 min-w-0">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={14}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => {
              setOpen(true);
              updateDropdownPosition();
            }}
            onChange={(event) => {
              const nextValue = event.target.value;
              setQuery(nextValue);
              if (!nextValue.trim()) {
                setSuggestions([]);
                setSearchError("");
                setLoading(false);
                setHighlightedIndex(-1);
                setOpen(false);
              } else {
                setOpen(true);
                updateDropdownPosition();
              }
            }}
            onKeyDown={handleInputKeyDown}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck={false}
            role="combobox"
            aria-label="Search worldwide cities"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls="ww-city-search-listbox"
            className={`w-full min-w-0 rounded-lg border border-sky-300/25 bg-[#061326] text-white placeholder:text-slate-400 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/25 ${
              compact ? "h-9 pl-8 pr-7 text-xs" : "h-10 pl-8 pr-8 text-sm"
            }`}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSuggestions([]);
                setSearchError("");
                setOpen(false);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <button
          type="submit"
          aria-label="Search city"
          title="Search city"
          className={`inline-flex shrink-0 items-center justify-center rounded-lg border border-sky-300/30 bg-sky-600/80 text-white transition hover:bg-sky-500 ${
            compact ? "h-9 w-9" : "h-10 px-3 text-xs font-semibold"
          }`}
        >
          <Search size={14} />
        </button>

        {onUseMyLocation && (
          <button
            type="button"
            onClick={onUseMyLocation}
            disabled={gpsLoading}
            aria-label="Use my current GPS location"
            title="Use My Location (GPS)"
            className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition disabled:opacity-60 ${
              autoLocationEnabled
                ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
                : "border-sky-300/30 bg-[#15355a] text-sky-100 hover:bg-[#1e4a7c]"
            } ${compact ? "h-9 px-2.5" : "h-10 px-3"}`}
          >
            {gpsLoading ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : (
              <Navigation size={14} />
            )}
            <span className="hidden sm:inline">{gpsLoading ? "Locating..." : "My Location"}</span>
          </button>
        )}
      </form>

      {showDropdown &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={dropdownRef}
            id="ww-city-search-listbox"
            role="listbox"
            aria-label="City search suggestions"
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              maxHeight: `${coords.maxHeight}px`,
              zIndex: 9500,
            }}
            className="overflow-y-auto overscroll-contain rounded-2xl border border-sky-300/40 bg-[#081529]/98 p-2 text-left shadow-[0_24px_65px_rgba(0,0,0,0.85)] backdrop-blur-xl"
          >
            {loading && (
              <div className="flex items-center gap-2.5 px-3 py-3 text-xs text-sky-200">
                <LoaderCircle size={15} className="shrink-0 animate-spin text-sky-400" />
                <span>Searching worldwide cities for &ldquo;{query.trim()}&rdquo;...</span>
              </div>
            )}

            {!loading && searchError && (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-100">
                <div className="flex items-start gap-2">
                  <AlertCircle size={15} className="mt-0.5 shrink-0 text-amber-300" />
                  <span>{searchError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRetryToken((prev) => prev + 1)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-300/30 bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-400/25"
                >
                  <RefreshCw size={11} /> Retry
                </button>
              </div>
            )}

            {!loading && !searchError && suggestions.length === 0 && (
              <div className="px-3 py-3 text-xs text-slate-300">
                No matching cities found for <strong className="text-white">&ldquo;{query.trim()}&rdquo;</strong>. Try checking the spelling or searching a nearby major city.
              </div>
            )}

            {!loading && !searchError && suggestions.length > 0 && (
              <ul className="space-y-1">
                {suggestions.map((place, index) => {
                  const isActive = index === highlightedIndex;
                  const metaLine = [place.region, place.country].filter(Boolean).join(", ");
                  return (
                    <li key={place.id} role="option" aria-selected={isActive}>
                      <button
                        type="button"
                        onMouseEnter={() => setHighlightedIndex(index)}
                        onClick={() => handleSelect(place)}
                        className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition ${
                          isActive
                            ? "border border-sky-400/40 bg-sky-500/20 text-white"
                            : "border border-transparent bg-transparent text-slate-200 hover:bg-white/[0.07]"
                        }`}
                      >
                        <MapPin size={15} className="mt-0.5 shrink-0 text-sky-400" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13px] font-semibold leading-snug text-white">
                              {place.name}
                            </span>
                            {place.countryCode && (
                              <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-sky-200">
                                {place.countryCode}
                              </span>
                            )}
                          </div>
                          {metaLine && (
                            <div className="mt-0.5 truncate text-[11px] leading-snug text-slate-300">
                              {metaLine}
                            </div>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
