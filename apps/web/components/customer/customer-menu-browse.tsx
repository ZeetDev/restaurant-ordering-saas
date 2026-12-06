"use client";

import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

type MenuBrowse = {
  category: string | null;
  query: string;
  vegetarian: boolean;
  view: "photos" | "compact";
};
type ItemDraft = {
  selections?: Record<string, string[]>;
  quantity?: number;
  instructions?: string;
};
const emptyItemDraft: ItemDraft = {};

const defaultBrowse: MenuBrowse = { category: null, query: "", vegetarian: false, view: "photos" };
const BrowseContext = createContext<{
  browse: MenuBrowse;
  changeBrowse: (update: Partial<MenuBrowse>) => void;
  scrollPosition: RefObject<number | null>;
} | null>(null);
const ItemDraftContext = createContext<{
  drafts: Record<string, ItemDraft>;
  updateDraft: (key: string, draft: Partial<ItemDraft>) => void;
  clearDraft: (key: string) => void;
} | null>(null);

export function CustomerMenuBrowseProvider({ children }: { children: ReactNode }) {
  const [browse, setBrowse] = useState(defaultBrowse);
  const [drafts, setDrafts] = useState<Record<string, ItemDraft>>({});
  const scrollPosition = useRef<number | null>(null);
  return (
    <BrowseContext
      value={{
        browse,
        changeBrowse: (update) => setBrowse((current) => ({ ...current, ...update })),
        scrollPosition,
      }}
    >
      <ItemDraftContext
        value={{
          drafts,
          updateDraft: (key, draft) =>
            setDrafts((current) => ({ ...current, [key]: { ...current[key], ...draft } })),
          clearDraft: (key) =>
            setDrafts((current) => {
              const next = { ...current };
              delete next[key];
              return next;
            }),
        }}
      >
        {children}
      </ItemDraftContext>
    </BrowseContext>
  );
}

export function useCustomerItemDraft(key: string) {
  const context = useContext(ItemDraftContext);
  if (!context) throw new Error("Customer dish must be inside its restaurant layout.");
  return {
    draft: context.drafts[key] ?? emptyItemDraft,
    updateDraft: (draft: Partial<ItemDraft>) => context.updateDraft(key, draft),
    clearDraft: () => context.clearDraft(key),
  };
}

export function useCustomerMenuBrowse(restaurantSlug: string) {
  const context = useContext(BrowseContext);
  if (!context) throw new Error("Customer menu must be inside its restaurant layout.");
  const { scrollPosition } = context;

  useEffect(() => {
    const handleAnchor = () => {
      if (window.location.hash === "#menu-search") {
        document.getElementById("menu-search")?.focus();
      }
    };
    const frame = requestAnimationFrame(() => {
      if (window.location.hash) handleAnchor();
      else if (scrollPosition.current !== null) {
        window.scrollTo({ top: scrollPosition.current, behavior: "instant" });
      }
    });
    const saveScroll = () => {
      if (window.location.pathname === `/r/${restaurantSlug}`) {
        scrollPosition.current = window.scrollY;
      }
    };
    window.addEventListener("scroll", saveScroll, { passive: true });
    window.addEventListener("hashchange", handleAnchor);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", saveScroll);
      window.removeEventListener("hashchange", handleAnchor);
    };
  }, [restaurantSlug, scrollPosition]);

  return context;
}
