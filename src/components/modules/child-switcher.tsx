"use client";

import React, { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Check, Users } from "lucide-react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";

export interface LinkedChild {
  id: string;
  name: string;
  admissionNo: string;
  classSection: string;
}

export function ChildSwitcher({
  childrenList,
  selectedChildId,
}: {
  childrenList: LinkedChild[];
  selectedChildId: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const active = childrenList.find((c) => c.id === selectedChildId) || childrenList[0];
  if (!active) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold hover:border-[var(--accent-primary)] transition-colors min-h-10"
      >
        <Users className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
        <span>{active.name}</span>
        <span className="text-[var(--text-muted)]">({active.classSection})</span>
        <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
      </button>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <div className="space-y-3">
            <DrawerTitle>Switch Child</DrawerTitle>
            <div className="space-y-2">
              {childrenList.map((child) => {
                const isSelected = child.id === active.id;
                return (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      router.push(`${pathname}?child=${child.id}`);
                    }}
                    className={`w-full flex items-center justify-between rounded-2xl border p-4 text-left transition-colors ${
                      isSelected
                        ? "border-[var(--accent-primary)] bg-[var(--accent-glow)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-sm">{child.name}</p>
                      <p className="text-xs text-[var(--text-muted)] font-mono-num">
                        {child.classSection} • {child.admissionNo}
                      </p>
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-[var(--accent-primary)]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
