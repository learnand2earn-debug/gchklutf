"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { FilterFacets } from "@/lib/catalog";

export interface SearchFilterValues {
  q: string;
  genre: string;
  status: string;
  type: string;
  studio: string;
  year: string;
  orderby: string;
  watch: boolean;
  available: boolean;
}

interface SearchFilterSidebarProps {
  facets: FilterFacets;
  initial: SearchFilterValues;
}

export function SearchFilterSidebar({ facets, initial }: SearchFilterSidebarProps) {
  const router = useRouter();

  const [keyword, setKeyword] = useState(initial.q);
  const [genre, setGenre] = useState(initial.genre);
  const [status, setStatus] = useState(initial.status);
  const [type, setType] = useState(initial.type);
  const [studio, setStudio] = useState(initial.studio);
  const [year, setYear] = useState(initial.year);
  const [orderby, setOrderby] = useState(initial.orderby);
  const [onlyWatch, setOnlyWatch] = useState(initial.watch);
  const [onlyAvailable, setOnlyAvailable] = useState(initial.available);

  useEffect(() => {
    setKeyword(initial.q);
    setGenre(initial.genre);
    setStatus(initial.status);
    setType(initial.type);
    setStudio(initial.studio);
    setYear(initial.year);
    setOrderby(initial.orderby);
    setOnlyWatch(initial.watch);
    setOnlyAvailable(initial.available);
  }, [
    initial.q,
    initial.genre,
    initial.status,
    initial.type,
    initial.studio,
    initial.year,
    initial.orderby,
    initial.watch,
    initial.available,
  ]);

  const hasActiveFilters = Boolean(
    keyword.trim() ||
      genre ||
      status ||
      type ||
      studio ||
      year ||
      (orderby && orderby !== "popular") ||
      onlyWatch ||
      onlyAvailable
  );

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const u = new URLSearchParams();
    if (keyword.trim()) u.set("q", keyword.trim());
    if (genre) u.set("genre", genre);
    if (status) u.set("status", status);
    if (type) u.set("type", type);
    if (studio) u.set("studio", studio);
    if (year) u.set("year", year);
    if (orderby && orderby !== "popular") u.set("orderby", orderby);
    if (onlyWatch) u.set("watch", "1");
    if (onlyAvailable) u.set("available", "1");
    router.push(`/search${u.toString() ? `?${u.toString()}` : ""}`);
  };

  const handleReset = () => {
    setKeyword("");
    setGenre("");
    setStatus("");
    setType("");
    setStudio("");
    setYear("");
    setOrderby("popular");
    setOnlyWatch(false);
    setOnlyAvailable(false);
    router.push("/search");
  };

  return (
    <aside className="filter-box">
      <form onSubmit={handleApply}>
        <h3>Filter Catalog</h3>
        <label htmlFor="f-keyword">Keyword</label>
        <input
          id="f-keyword"
          type="text"
          placeholder="Title, genre, keyword..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />

        <label htmlFor="f-genre">Genre</label>
        <select
          id="f-genre"
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
        >
          <option value="">All Genres</option>
          {facets.genres.map(([name, count]) => (
            <option key={name} value={name}>
              {name} ({count})
            </option>
          ))}
        </select>

        <label htmlFor="f-status">Status</label>
        <select
          id="f-status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All Statuses</option>
          {facets.statuses.map(([name, count]) => (
            <option key={name} value={name}>
              {name} ({count})
            </option>
          ))}
        </select>

        <label htmlFor="f-type">Category / Type</label>
        <select
          id="f-type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">All Categories</option>
          {facets.types.map(([name, count]) => {
            const label =
              name === "Hindi Dubbed Anime"
                ? "Anime"
                : name === "MOVIE"
                ? "Movies"
                : name === "Cartoon"
                ? "Cartoon"
                : name;
            return (
              <option key={name} value={name}>
                {label} ({count})
              </option>
            );
          })}
        </select>

        <label htmlFor="f-studio">Studio</label>
        <select
          id="f-studio"
          value={studio}
          onChange={(e) => setStudio(e.target.value)}
        >
          <option value="">All Studios</option>
          {facets.studios.map(([name, count]) => (
            <option key={name} value={name}>
              {name} ({count})
            </option>
          ))}
        </select>

        <label htmlFor="f-year">Year</label>
        <select
          id="f-year"
          value={year}
          onChange={(e) => setYear(e.target.value)}
        >
          <option value="">All Years</option>
          {facets.years.map(([name, count]) => (
            <option key={name} value={name}>
              {name} ({count})
            </option>
          ))}
        </select>

        <label htmlFor="f-orderby">Sort by</label>
        <select
          id="f-orderby"
          value={orderby}
          onChange={(e) => setOrderby(e.target.value)}
        >
          <option value="popular">Most Popular</option>
          <option value="date">Latest Added</option>
          <option value="score">Highest Rated</option>
          <option value="az">Name A-Z</option>
          <option value="za">Name Z-A</option>
        </select>

        <label className="chk-row">
          <input
            id="f-watch"
            type="checkbox"
            checked={onlyWatch}
            onChange={(e) => setOnlyWatch(e.target.checked)}
          />
          Live Watch Available Only
        </label>

        <label className="chk-row">
          <input
            id="f-available"
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
          />
          Watch or Download Available
        </label>

        <button
          className="btn-primary"
          id="f-apply"
          type="submit"
          style={{ width: "100%", justifyContent: "center", marginTop: 16 }}
        >
          Apply Filters
        </button>

        {hasActiveFilters ? (
          <button
            className="btn-secondary"
            id="f-reset"
            type="button"
            onClick={handleReset}
            style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
          >
            Reset Filters
          </button>
        ) : null}
      </form>
    </aside>
  );
}
