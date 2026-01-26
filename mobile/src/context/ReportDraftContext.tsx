import React, { createContext, useContext, useMemo, useState } from "react";
import { CoarseLocation } from "../lib/location/coarseLocation";
import { ExactLocation, MediaItem, ReportDraft } from "../types/report";

type ReportDraftContextValue = {
  draft: ReportDraft;
  resetDraft: () => void;
  setCategory: (category: string) => void;
  setSummary: (summary: string) => void;
  setNarrative: (narrative: string) => void;
  addMedia: (item: MediaItem) => void;
  clearMedia: () => void;
  setExactLocation: (location: ExactLocation) => void;
  setCoarseLocation: (location: CoarseLocation) => void;
};

const defaultDraft: ReportDraft = {
  category: "",
  summary: "",
  narrative: "",
  media: [],
};

const ReportDraftContext = createContext<ReportDraftContextValue | undefined>(
  undefined
);

export const ReportDraftProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [draft, setDraft] = useState<ReportDraft>(defaultDraft);

  const value = useMemo<ReportDraftContextValue>(
    () => ({
      draft,
      resetDraft: () => setDraft(defaultDraft),
      setCategory: (category) =>
        setDraft((prev) => ({ ...prev, category })),
      setSummary: (summary) => setDraft((prev) => ({ ...prev, summary })),
      setNarrative: (narrative) =>
        setDraft((prev) => ({ ...prev, narrative })),
      addMedia: (item) =>
        setDraft((prev) => ({ ...prev, media: [...prev.media, item] })),
      clearMedia: () => setDraft((prev) => ({ ...prev, media: [] })),
      setExactLocation: (location) =>
        setDraft((prev) => ({ ...prev, exactLocation: location })),
      setCoarseLocation: (location) =>
        setDraft((prev) => ({ ...prev, coarseLocation: location })),
    }),
    [draft]
  );

  return (
    <ReportDraftContext.Provider value={value}>
      {children}
    </ReportDraftContext.Provider>
  );
};

export const useReportDraft = () => {
  const ctx = useContext(ReportDraftContext);
  if (!ctx) {
    throw new Error("useReportDraft must be used within ReportDraftProvider");
  }
  return ctx;
};
