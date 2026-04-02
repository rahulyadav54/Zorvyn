import React, { createContext, useContext, useState, useEffect } from "react";

export type FilterType = "all" | "income" | "expense";
export type SortBy = "date" | "amount" | "category";
export type SortOrder = "asc" | "desc";

interface FiltersState {
  search: string;
  type: FilterType;
  sortBy: SortBy;
  sortOrder: SortOrder;
}

interface FiltersContextType extends FiltersState {
  setSearch: (search: string) => void;
  setType: (type: FilterType) => void;
  setSortBy: (sortBy: SortBy) => void;
  setSortOrder: (sortOrder: SortOrder) => void;
  toggleSort: (field: SortBy) => void;
  resetFilters: () => void;
}

const DEFAULT_FILTERS: FiltersState = {
  search: "",
  type: "all",
  sortBy: "date",
  sortOrder: "desc",
};

const FILTERS_STORAGE_KEY = "fintrack-filters";

function loadFilters(): FiltersState {
  try {
    const stored = localStorage.getItem(FILTERS_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        search: typeof parsed.search === "string" ? parsed.search : DEFAULT_FILTERS.search,
        type: ["all", "income", "expense"].includes(parsed.type) ? parsed.type : DEFAULT_FILTERS.type,
        sortBy: ["date", "amount", "category"].includes(parsed.sortBy) ? parsed.sortBy : DEFAULT_FILTERS.sortBy,
        sortOrder: ["asc", "desc"].includes(parsed.sortOrder) ? parsed.sortOrder : DEFAULT_FILTERS.sortOrder,
      };
    }
  } catch {}
  return DEFAULT_FILTERS;
}

const FiltersContext = createContext<FiltersContextType | undefined>(undefined);

export function FiltersProvider({ children }: { children: React.ReactNode }) {
  const [filters, setFilters] = useState<FiltersState>(loadFilters);

  useEffect(() => {
    try {
      localStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(filters));
    } catch {}
  }, [filters]);

  const setSearch = (search: string) => setFilters((f) => ({ ...f, search }));
  const setType = (type: FilterType) => setFilters((f) => ({ ...f, type }));
  const setSortBy = (sortBy: SortBy) => setFilters((f) => ({ ...f, sortBy }));
  const setSortOrder = (sortOrder: SortOrder) => setFilters((f) => ({ ...f, sortOrder }));

  const toggleSort = (field: SortBy) => {
    setFilters((f) => {
      if (f.sortBy === field) {
        return { ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" };
      }
      return { ...f, sortBy: field, sortOrder: "desc" };
    });
  };

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  return (
    <FiltersContext.Provider
      value={{
        ...filters,
        setSearch,
        setType,
        setSortBy,
        setSortOrder,
        toggleSort,
        resetFilters,
      }}
    >
      {children}
    </FiltersContext.Provider>
  );
}

export function useFilters() {
  const context = useContext(FiltersContext);
  if (context === undefined) {
    throw new Error("useFilters must be used within a FiltersProvider");
  }
  return context;
}
