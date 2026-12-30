import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';
import Icon from '../components/common/Icons.jsx';
import RecommendedProjects from '../components/projects/RecommendedProjects.jsx';
import ProjectSearch from '../components/projects/ProjectSearch.jsx';
import ProjectFilters from '../components/projects/ProjectFilters.jsx';
import ProjectCard from '../components/projects/ProjectCard.jsx';
import { fetchProjects, fetchRecommendedProjects } from '../services/projectService.js';
import { fetchFreelancerProposals } from '../services/proposalService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

const INITIAL_FILTERS = {
  category: '',
  skills: '',
  minBudget: '',
  maxBudget: '',
  experienceLevel: '',
  duration: '',
  projectType: '',
};

const PAGE_LIMIT = 6;

export default function DiscoverProjects() {
  const { getAccessToken } = useFreelancerAuth();

  const [recommended, setRecommended] = useState([]);
  const [hasProfile, setHasProfile] = useState(false);
  const [isLoadingRec, setIsLoadingRec] = useState(true);

  const [projects, setProjects] = useState([]);
  const [facets, setFacets] = useState({ categories: [], skills: [], durations: [] });
  const [pagination, setPagination] = useState({ page: 1, total: 0, hasMore: false });
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('recent');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [appliedProjectIds, setAppliedProjectIds] = useState(() => new Set());
  const [error, setError] = useState('');

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Load recommended projects + freelancer proposals once
  useEffect(() => {
    const controller = new AbortController();
    const token = getAccessToken?.() || undefined;

    setIsLoadingRec(true);
    Promise.all([
      fetchRecommendedProjects('current', { limit: 6, token, signal: controller.signal }),
      fetchFreelancerProposals('current', { token, signal: controller.signal }),
    ])
      .then(([recRes, propRes]) => {
        setRecommended(recRes?.data?.projects || []);
        setHasProfile(Boolean(recRes?.data?.hasProfile));
        const ids = new Set(
          (propRes?.data?.proposals || []).map((p) => String(p.projectId?._id || p.projectId))
        );
        setAppliedProjectIds(ids);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load recommendations.');
        }
      })
      .finally(() => setIsLoadingRec(false));

    return () => controller.abort();
  }, [getAccessToken]);

  const loadProjects = useCallback(
    async ({ page = 1, append = false, signal } = {}) => {
      const token = getAccessToken?.() || undefined;
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoadingProjects(true);
      }
      setError('');

      try {
        const res = await fetchProjects(
          {
            search: debouncedSearch,
            sort,
            page,
            limit: PAGE_LIMIT,
            freelancerId: 'current',
            ...filters,
          },
          { token, signal }
        );

        const nextItems = res?.data?.projects || [];
        setProjects((prev) => (append ? [...prev, ...nextItems] : nextItems));
        setPagination(res?.data?.pagination || { page: 1, total: 0, hasMore: false });
        if (res?.data?.facets) {
          setFacets(res.data.facets);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load projects.');
        }
      } finally {
        setIsLoadingProjects(false);
        setIsLoadingMore(false);
      }
    },
    [debouncedSearch, sort, filters, getAccessToken]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProjects({ page: 1, append: false, signal: controller.signal });
    return () => controller.abort();
  }, [loadProjects]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSearch('');
    setDebouncedSearch('');
    setSort('recent');
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Discover Projects"
        description="Explore open projects across industries and find opportunities matched to your profile."
        actions={
          <Link
            to="/freelancer/my-proposals"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <Icon name="fileText" className="h-4 w-4 text-indigo-600" />
            My Proposals
            {appliedProjectIds.size > 0 && (
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                {appliedProjectIds.size}
              </span>
            )}
          </Link>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Section A: Recommended for You */}
      <RecommendedProjects
        projects={recommended}
        hasProfile={hasProfile}
        isLoading={isLoadingRec}
        appliedProjectIds={appliedProjectIds}
      />

      {/* Section B: Explore All Projects */}
      <section className="space-y-4 border-t border-slate-200 pt-8">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Explore All Projects</h3>
            <p className="text-xs text-slate-500">
              {pagination.total} open project{pagination.total === 1 ? '' : 's'} available
            </p>
          </div>
        </div>

        <ProjectSearch
          value={search}
          sort={sort}
          onSearchChange={setSearch}
          onSortChange={setSort}
        />

        <ProjectFilters
          filters={filters}
          facets={facets}
          onChange={handleFilterChange}
          onClear={handleClearFilters}
        />

        {isLoadingProjects ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Icon name="compass" className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              No projects match your current filters
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try adjusting your search keywords, budget range, or category filters.
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {projects.map((project) => (
                <ProjectCard
                  key={project._id}
                  project={project}
                  showMatch={sort === 'best_match'}
                  hasApplied={appliedProjectIds.has(project._id)}
                />
              ))}
            </div>

            {pagination.hasMore && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  disabled={isLoadingMore}
                  onClick={() => loadProjects({ page: pagination.page + 1, append: true })}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-60"
                >
                  {isLoadingMore ? 'Loading more...' : 'Load More Projects'}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
