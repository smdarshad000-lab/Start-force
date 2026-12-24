/**
 * @file Research.tsx
 * @description Start-Force public Research Hub.
 *
 * Displays research evidence attached to published, public startup ideas.
 * Reuses the existing GraphQL `ideas` and `Idea.research` fields, so no
 * additional backend resolver or database migration is needed for this page.
 *
 * @security
 * The backend must enforce visibility rules. The frontend also filters out
 * non-public ideas as a defensive display measure, not as authorization.
 */

import { useMemo, useState } from 'react';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { Link } from 'react-router-dom';

import { PageContainer } from '../components/layout/PageContainer';

/** One request retrieves public projects and their associated research. */
const PUBLIC_RESEARCH_QUERY = gql`
  query PublicResearchHub {
    ideas {
      id
      title
      category
      status
      visibility
      research {
        id
        type
        title
        url
        source
        year
        relevance
      }
    }
  }
`;

/** Match the GraphQL response without assuming every optional field exists. */
type ResearchEvidence = {
  id: string;
  type: string;
  title: string;
  url: string | null;
  source: string | null;
  year: number | null;
  relevance: string;
};

type PublicIdea = {
  id: string;
  title: string;
  category: string;
  status: string;
  visibility: string;
  research: ResearchEvidence[];
};

type PublicResearchData = {
  ideas: PublicIdea[];
};

type ResearchRecord = ResearchEvidence & {
  ideaId: string;
  ideaTitle: string;
  category: string;
};

/** Prevent unsafe URL protocols from becoming clickable external links. */
function getSafeUrl(value: string | null): string | null {
  if (!value) return null;

  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

/** A complete, read-only research library using existing project data. */
export function Research() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [year, setYear] = useState('All');

  // The server is the source of truth for which ideas are discoverable.
  const { data, loading, error, refetch } = useQuery<PublicResearchData>(
    PUBLIC_RESEARCH_QUERY,
    { fetchPolicy: 'network-only' },
  );

  /** Flatten nested research items into records suitable for paper cards. */
  const records = useMemo<ResearchRecord[]>(() => {
    const publicIdeas = (data?.ideas ?? []).filter(
      (idea) => idea.status === 'PUBLISHED' && idea.visibility === 'Public',
    );

    return publicIdeas.flatMap((idea) =>
      (idea.research ?? []).map((item) => ({
        ...item,
        ideaId: idea.id,
        ideaTitle: idea.title,
        category: idea.category,
      })),
    );
  }, [data]);

  /** Create filter options from actual records, never from dummy data. */
  const categories = useMemo(
    () => [
      'All',
      ...Array.from(new Set(records.map((item) => item.category).filter(Boolean)))
        .sort((a, b) => a.localeCompare(b)),
    ],
    [records],
  );

  const years = useMemo(() => {
    const validYears = records
      .map((item) => item.year)
      .filter((value): value is number => value !== null && Number.isFinite(value));

    const uniqueYears = Array.from(new Set(validYears)).sort((a, b) => b - a);
    return ['All', ...uniqueYears.map(String)];
  }, [records]);

  /** Search title, type, source, relevance, category, and related project. */
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return records
      .filter((item) => {
        const searchable = [
          item.title,
          item.type,
          item.source ?? '',
          item.relevance,
          item.ideaTitle,
          item.category,
        ].join(' ').toLowerCase();

        return (
          (!term || searchable.includes(term)) &&
          (category === 'All' || item.category === category) &&
          (year === 'All' || String(item.year) === year)
        );
      })
      .sort((a, b) =>
        (b.year ?? 0) - (a.year ?? 0) || a.title.localeCompare(b.title),
      );
  }, [records, search, category, year]);

  /** Reset the search controls without changing database records. */
  function clearFilters() {
    setSearch('');
    setCategory('All');
    setYear('All');
  }

  return (
    <PageContainer>
      <section className="min-w-0 py-10 sm:py-14">
        {/* Page introduction */}
        <div className="max-w-3xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-emerald-600">
            Start-Force / Research Hub
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
            Research that powers innovation.
          </h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            Explore research evidence connected to published startup projects,
            and discover how ideas are being developed into solutions.
          </p>
        </div>

        {/* Search and filter controls */}
        <div className="mt-10 grid gap-3 md:grid-cols-[minmax(0,1fr)_190px_150px]">
          <input
            type="search"
            aria-label="Search research evidence"
            placeholder="Search papers, topics, sources, projects..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-emerald-500"
          />
          <select
            aria-label="Filter research by category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900"
          >
            {categories.map((option) => (
              <option key={option} value={option}>
                {option === 'All' ? 'All categories' : option}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter research by year"
            value={year}
            onChange={(event) => setYear(event.target.value)}
            className="min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900"
          >
            {years.map((option) => (
              <option key={option} value={option}>
                {option === 'All' ? 'All years' : option}
              </option>
            ))}
          </select>
        </div>

        {/* Results count and working controls */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-950">Research library</h2>
            <p className="mt-1 text-sm text-slate-500">
              {loading
                ? 'Loading research...'
                : error
                  ? 'Unable to load research'
                  : `${filtered.length} of ${records.length} research records`}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear filters
            </button>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={loading}
              className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Loading, error, empty, and success states */}
        {loading ? (
          <div role="status" className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-600">
            Loading research from public projects...
          </div>
        ) : error ? (
          <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
            <p className="font-semibold">Research could not be loaded.</p>
            <p className="mt-2 wrap-break-words text-sm">{error.message}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h3 className="text-lg font-semibold text-slate-950">No research found</h3>
            <p className="mt-2 text-sm text-slate-600">
              {records.length === 0
                ? 'No research evidence has been attached to publicly published ideas yet.'
                : 'Try a different search term or clear the filters.'}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => {
              const externalUrl = getSafeUrl(item.url);

              return (
                <article
                  key={`${item.ideaId}-${item.id}`}
                  className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
                      {item.type}
                    </span>
                    {item.year !== null && (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">
                        {item.year}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 wrap-break-words text-xl font-bold text-slate-950">
                    {item.title}
                  </h3>
                  {item.source && (
                    <p className="mt-2 text-sm text-slate-500">Source: {item.source}</p>
                  )}
                  <p className="mt-4 whitespace-pre-wrap wrap-break-words text-sm leading-7 text-slate-600">
                    {item.relevance || 'No relevance notes provided.'}
                  </p>
                  <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Related startup project
                  </p>
                  <p className="mt-1 wrap-break-word text-sm font-medium text-slate-800">
                    {item.ideaTitle}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{item.category}</p>

                  {/* Link to the idea and, when valid, the original source. */}
                  <div className="mt-auto flex flex-wrap gap-3 pt-6">
                    <Link
                      to={`/idea/${encodeURIComponent(item.ideaId)}`}
                      className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      View project
                    </Link>
                    {externalUrl && (
                      <a
                        href={externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                      >
                        Open source
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </PageContainer>
  );
}
