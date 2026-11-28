"use client";

import type { ReactNode } from "react";

/**
 * "or try a question" in the hero. On wide screens the card is already on screen,
 * so a plain #try jump looks like nothing happened: bounce it and focus the first answer.
 */
export default function TryItLink({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <a
      href="#try"
      className={className}
      onClick={(e) => {
        const card = document.getElementById("try");
        if (!card) return;
        e.preventDefault();
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-still");
        card.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
        card.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true });
        if (!calm) {
          card.animate(
            [{ transform: "scale(1)" }, { transform: "scale(1.06) rotate(-2deg)" }, { transform: "scale(0.98) rotate(1deg)" }, { transform: "scale(1)" }],
            { duration: 600, easing: "ease-in-out" },
          );
        }
      }}
    >
      {children}
    </a>
  );
}
