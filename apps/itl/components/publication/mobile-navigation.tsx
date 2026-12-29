"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { SITE_NAVIGATION } from "@/lib/data/navigation";
import {
  isNavigationItemCurrent,
  normalizeNavigationPathname,
} from "@/lib/navigation-active";

const NAVIGATION_ID = "all-sections-navigation";

export function MobileNavigation() {
  const pathname = usePathname();
  const currentPathname = normalizeNavigationPathname(pathname);
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const disclosureRef = useRef<HTMLDivElement>(null);

  const closeNavigation = useCallback(() => {
    setIsOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeNavigation();
    };
    const handleOutsidePointer = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !disclosureRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    document.addEventListener("pointerdown", handleOutsidePointer);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("pointerdown", handleOutsidePointer);
    };
  }, [closeNavigation, isOpen]);

  return (
    <div
      ref={disclosureRef}
      className="section-disclosure"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        aria-controls={NAVIGATION_ID}
        aria-expanded={isOpen}
        aria-label={`All sections ${SITE_NAVIGATION.length}`}
        className="section-disclosure__trigger"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <span className="menu-icon" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span>All sections</span>
        <span aria-hidden="true" className="section-disclosure__count">
          {SITE_NAVIGATION.length}
        </span>
      </button>

      <nav
        aria-label="All sections"
        className="section-disclosure__panel"
        hidden={!isOpen}
        id={NAVIGATION_ID}
      >
        <ol className="section-disclosure__list">
          {SITE_NAVIGATION.map((item, index) => (
            <li key={item.id}>
              <Link
                aria-current={
                  isNavigationItemCurrent(currentPathname, item.href)
                    ? "page"
                    : undefined
                }
                href={item.href}
                onClick={closeNavigation}
              >
                <span aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{item.label}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
