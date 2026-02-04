"use client";

import { useState } from "react";

export type FAQItem = {
  id: string;
  question: string;
  answer: string;
};

type FAQAccordionProps = {
  items: FAQItem[];
  /** Allow multiple items open at once. Default: false (single-open). */
  allowMultiple?: boolean;
};

export function FAQAccordion({ items, allowMultiple = false }: FAQAccordionProps) {
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (!allowMultiple) next.clear();
        next.add(id);
      }
      return next;
    });
  }

  return (
    <div
      className="space-y-2"
      role="region"
      aria-label="Frequently asked questions"
    >
      {items.map((item) => {
        const isOpen = openIds.has(item.id);
        return (
          <div
            key={item.id}
            className="rounded-lg border border-white/10 bg-white/5 overflow-hidden"
          >
            <h3>
              <button
                type="button"
                onClick={() => toggle(item.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle(item.id);
                  }
                }}
                aria-expanded={isOpen}
                aria-controls={`faq-answer-${item.id}`}
                id={`faq-question-${item.id}`}
                className="flex w-full min-h-[44px] items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-[var(--text-primary-light)] transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[var(--color-beacon-gold)]"
              >
                <span>{item.question}</span>
                <span
                  className="shrink-0 text-[var(--color-beacon-gold)] text-xl leading-none"
                  aria-hidden
                >
                  {isOpen ? "−" : "+"}
                </span>
              </button>
            </h3>
            <div
              id={`faq-answer-${item.id}`}
              role="region"
              aria-labelledby={`faq-question-${item.id}`}
              hidden={!isOpen}
              className={isOpen ? "block" : "hidden"}
            >
              <div className="border-t border-white/10 px-5 pb-4 pt-2">
                <p className="text-[var(--text-muted)] leading-relaxed">
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
