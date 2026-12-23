"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { Search, ArrowRight, User, Sparkles } from "lucide-react";

export interface NavActionItem {
  label: string;
  href: string;
  group?: string;
}

interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  kind: string;
}

export function CommandPalette({
  open,
  onOpenChange,
  actions,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: NavActionItem[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setHits([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = (await res.json()) as { results?: SearchHit[] };
          setHits(data.results ?? []);
        }
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [open, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-sm pt-20 px-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Global Command Search" className="w-full">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
            <Search className="h-4 w-4 text-[var(--text-muted)]" />
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Search students, classes, or jump to module..."
              className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <kbd className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] text-[var(--text-muted)] border border-[var(--border-subtle)]">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-xs text-[var(--text-muted)]">
              {loading ? "Searching..." : "No matching pages or records."}
            </Command.Empty>

            <Command.Group heading="Quick Navigation" className="px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]">
              {actions.map((item) => (
                <Command.Item
                  key={item.href}
                  value={item.label}
                  onSelect={() => {
                    onOpenChange(false);
                    router.push(item.href);
                  }}
                  className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)] aria-selected:bg-[var(--bg-elevated)]"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    {item.label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                </Command.Item>
              ))}
            </Command.Group>

            {hits.length > 0 && (
              <Command.Group heading="Directory Matches" className="px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                {hits.map((hit) => (
                  <Command.Item
                    key={hit.id}
                    value={`${hit.title} ${hit.subtitle}`}
                    onSelect={() => {
                      onOpenChange(false);
                      router.push(hit.href);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)] aria-selected:bg-[var(--bg-elevated)]"
                  >
                    <span className="flex items-center gap-2">
                      <User className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>
                        <span className="font-medium">{hit.title}</span>
                        <span className="ml-2 text-xs text-[var(--text-muted)]">{hit.subtitle}</span>
                      </span>
                    </span>
                    <span className="text-[10px] uppercase text-[var(--accent-primary)]">{hit.kind}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
