
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { Link } from 'react-router-dom';

import { PageContainer } from '../components/layout/PageContainer';

type DiscoverIdea = {
  id: string;
  title: string;
  description: string;
  category: string;
  stage: string;
  status: string;
  visibility: string;
  createdAt: string;
};

type DiscoverIdeasData = {
  ideas: DiscoverIdea[];
};

type SortOption =
  | 'newest'
  | 'oldest'
  | 'title-asc'
  | 'title-desc';

const RECENT_SEARCHES_KEY = 'stat-force-recent-searches';

const DISCOVER_IDEAS_QUERY = gql`
  query DiscoverIdeas {
    ideas {
      id
      title
      description
      category
      stage
      status
      visibility
      createdAt
    }
  }
`;

const sortOptions: {
  value: SortOption;
  label: string;
}[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'title-asc', label: 'Title A–Z' },
  { value: 'title-desc', label: 'Title Z–A' },
];

export function Discover() {
  const [search, setSearch] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStage, setSelectedStage] = useState('All');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const {
    data,
    loading,
    error,
    refetch,
  } = useQuery<DiscoverIdeasData>(DISCOVER_IDEAS_QUERY, {
    fetchPolicy: 'network-only',
  });

  // The backend enforces public visibility.
  // This additional filter keeps the UI explicit.
  const ideas = (data?.ideas ?? []).filter(
    (idea) =>
      idea.status === 'PUBLISHED' &&
      idea.visibility === 'Public',
  );

  const categories = [
    'All',
    ...Array.from(
      new Set(
        ideas.map((idea) => idea.category).filter(Boolean),
      ),
    ).sort(),
  ];

  const stages = [
    'All',
    ...Array.from(
      new Set(
        ideas.map((idea) => idea.stage).filter(Boolean),
      ),
    ).sort(),
  ];

  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY);

      if (!stored) return;

      const parsed: unknown = JSON.parse(stored);

      if (Array.isArray(parsed)) {
        const valid = parsed.filter(
          (item): item is string =>
            typeof item === 'string',
        );

        setRecentSearches(valid.slice(0, 6));
      }
    } catch {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    }
  }, []);

  function saveRecentSearch(searchTerm: string) {
    const cleaned = searchTerm.trim();

    if (!cleaned) return;

    const updated = [
      cleaned,
      ...recentSearches.filter(
        (item) =>
          item.toLowerCase() !== cleaned.toLowerCase(),
      ),
    ].slice(0, 6);

    setRecentSearches(updated);

    localStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(updated),
    );
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleaned = search.trim();

    setActiveSearch(cleaned);
    saveRecentSearch(cleaned);
  }

  function handleRecentSearch(searchTerm: string) {
    setSearch(searchTerm);
    setActiveSearch(searchTerm);
    saveRecentSearch(searchTerm);
  }

  function clearRecentSearches() {
    setRecentSearches([]);
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  }

  function clearFilters() {
    setSearch('');
    setActiveSearch('');
    setSelectedCategory('All');
    setSelectedStage('All');
    setSortBy('newest');
  }

  const filteredIdeas = ideas.filter((idea) => {
    const query = activeSearch.toLowerCase();

    const matchesSearch =
      !query ||
      idea.title.toLowerCase().includes(query) ||
      idea.description.toLowerCase().includes(query) ||
      idea.category.toLowerCase().includes(query) ||
      idea.stage.toLowerCase().includes(query);

    const matchesCategory =
      selectedCategory === 'All' ||
      idea.category === selectedCategory;

    const matchesStage =
      selectedStage === 'All' ||
      idea.stage === selectedStage;

    return matchesSearch && matchesCategory && matchesStage;
  });

  const sortedIdeas = [...filteredIdeas].sort((a, b) => {
    switch (sortBy) {
      case 'oldest':
        return (
          new Date(a.createdAt).getTime() -
          new Date(b.createdAt).getTime()
        );

      case 'title-asc':
        return a.title.localeCompare(b.title);

      case 'title-desc':
        return b.title.localeCompare(a.title);

      case 'newest':
      default:
        return (
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
        );
    }
  });

  const hasActiveFilters =
    Boolean(activeSearch) ||
    selectedCategory !== 'All' ||
    selectedStage !== 'All' ||
    sortBy !== 'newest';

  return (
    <PageContainer>
      <section className="min-w-0 py-10">
        {/* PAGE HEADING */}
        <div className="max-w-3xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-emerald-600">
            Discover
          </p>

          <h1 className="wrap-break-word text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
            Discover India&apos;s emerging ideas
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
            Explore startup concepts and innovative solutions
            across technology, healthcare, education,
            agriculture, and sustainability.
          </p>
        </div>

        {/* SEARCH BAR */}
        <form
          onSubmit={handleSearch}
          className="mt-10 flex w-full max-w-3xl flex-col gap-3 sm:flex-row"
        >
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search ideas, technologies, sectors..."
            aria-label="Search startup ideas"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
          />

          <button
            type="submit"
            className="rounded-xl bg-slate-950 px-6 py-3.5 font-semibold text-white transition hover:bg-slate-800"
          >
            Search
          </button>
        </form>

        {/* RECENT SEARCHES */}
        {recentSearches.length > 0 && (
          <div className="mt-5 max-w-3xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-500">
                Recent searches
              </p>

              <button
                type="button"
                onClick={clearRecentSearches}
                className="text-sm font-medium text-slate-400 transition hover:text-slate-950"
              >
                Clear
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {recentSearches.map((searchTerm) => (
                <button
                  key={searchTerm}
                  type="button"
                  onClick={() => handleRecentSearch(searchTerm)}
                  className="max-w-full break-words [overflow-wrap:anywhere] rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  {searchTerm}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* FILTERS */}
        <div className="mt-8 space-y-6">
          {/* CATEGORY */}
          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-500">
                Category
              </p>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-sm font-medium text-emerald-700 transition hover:text-emerald-800"
                >
                  Clear filters
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((category) => {
                const isActive =
                  selectedCategory === category;

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() =>
                      setSelectedCategory(category)
                    }
                    className={[
                      'max-w-full break-words rounded-full px-4 py-2 text-sm font-medium transition',
                      isActive
                        ? 'bg-slate-950 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700',
                    ].join(' ')}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          {/* STAGE */}
          <div>
            <p className="mb-3 text-sm font-medium text-slate-500">
              Stage
            </p>

            <div className="flex flex-wrap gap-2">
              {stages.map((stage) => {
                const isActive =
                  selectedStage === stage;

                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() =>
                      setSelectedStage(stage)
                    }
                    className={[
                      'max-w-full break-words rounded-full px-4 py-2 text-sm font-medium transition',
                      isActive
                        ? 'bg-slate-950 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700',
                    ].join(' ')}
                  >
                    {stage}
                  </button>
                );
              })}
            </div>
          </div>

          {/* SORT */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-slate-500">
              Sort by
            </p>

            <select
              value={sortBy}
              onChange={(event) =>
                setSortBy(
                  event.target.value as SortOption,
                )
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 sm:w-auto"
            >
              {sortOptions.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* RESULTS HEADER */}
        <div className="mt-12 flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="break-words text-xl font-semibold text-slate-950">
              {activeSearch
                ? `Results for "${activeSearch}"`
                : selectedCategory !== 'All'
                  ? `${selectedCategory} ideas`
                  : selectedStage !== 'All'
                    ? `${selectedStage} ideas`
                    : 'Explore ideas'}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {loading
                ? 'Loading ideas...'
                : error
                  ? 'Unable to load results'
                  : `${sortedIdeas.length} ${
                      sortedIdeas.length === 1
                        ? 'idea'
                        : 'ideas'
                    } found`}
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={loading}
              className="text-sm font-medium text-slate-600 transition hover:text-emerald-700 disabled:opacity-50"
            >
              Refresh
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-medium text-emerald-700 hover:text-emerald-800"
              >
                Show all ideas
              </button>
            )}
          </div>
        </div>

        {/* RESULTS */}
        {loading ? (
          <div
            role="status"
            className="mt-8 rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center"
          >
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />

            <p className="mt-4 text-sm text-slate-600">
              Loading startup ideas...
            </p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-8 rounded-2xl border border-red-200 bg-red-50 px-6 py-10"
          >
            <h3 className="text-lg font-semibold text-red-900">
              Unable to load startup ideas
            </h3>

            <p className="mt-3 break-words [overflow-wrap:anywhere] text-sm text-red-700">
              {error.message}
            </p>

            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-5 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Try again
            </button>
          </div>
        ) : sortedIdeas.length > 0 ? (
          <div className="mt-6 grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {sortedIdeas.map((idea) => (
              <article
                key={idea.id}
                className="flex min-w-0 max-w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                {/* CARD METADATA */}
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                  <span className="max-w-full break-words [overflow-wrap:anywhere] rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    {idea.category}
                  </span>

                  <span className="max-w-full break-words text-xs font-medium text-slate-500">
                    {idea.stage}
                  </span>
                </div>

                {/* TITLE */}
                <h3 className="mt-5 min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-xl font-bold tracking-tight text-slate-950">
                  {idea.title}
                </h3>

                {/* DESCRIPTION */}
                <p className="mt-4 min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-sm leading-7 text-slate-600">
                  {idea.description ||
                    'No description provided.'}
                </p>

                {/* STATUS */}
                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                    Published
                  </span>

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                    Public
                  </span>
                </div>

                {/* DATE */}
                <div className="mt-6 border-t border-slate-100 pt-5 text-sm text-slate-500">
                  <p>
                    Added{' '}
                    {new Date(
                      idea.createdAt,
                    ).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                {/* ACTION */}
                <Link
                  to={`/idea/${idea.id}`}
                  className="mt-auto inline-flex w-full items-center justify-center rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  View idea
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
            <h3 className="text-lg font-semibold text-slate-950">
              No ideas found
            </h3>

            <p className="mt-2 text-slate-500">
              Try another search term, category, or stage.
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
    </PageContainer>
  );
}
