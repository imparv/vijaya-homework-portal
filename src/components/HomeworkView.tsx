import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  FileText,
  MessageSquareText,
  Printer,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  CLASS_LEVELS,
  DEFAULT_SITE_SETTINGS,
  SECTIONS,
  SUBJECTS,
  type ClassLevel,
  type HomeworkFilters,
  type HomeworkItem,
  type Section,
  type SiteSettings,
  type Subject,
} from '../types';
import {
  buildClassBreakdown,
  buildSubjectBreakdown,
  filterHomework,
  formatDateDisplay,
  generateHomeworkHtmlWorksheet,
  generateHomeworkText,
  getTodayIso,
  groupHomeworkByDate,
  isValidSafeHttpsUrl,
  safeSlug,
  triggerFileDownload,
} from '../utils/portalLogic';

interface HomeworkViewProps {
  items: HomeworkItem[];
  loading: boolean;
  isUsingPreviewData: boolean;
  downloadedIds: string[];
  onDownloadHomework: (item: HomeworkItem) => void;
  onAskAiAboutHomework: (subject: Subject, classLevel: ClassLevel, question: string) => void;
  preferredClass: ClassLevel;
  preferredSection: Section;
  siteSettings?: SiteSettings;
}

export function HomeworkView({
  items,
  loading,
  isUsingPreviewData,
  downloadedIds,
  onDownloadHomework,
  onAskAiAboutHomework,
  preferredClass,
  siteSettings = DEFAULT_SITE_SETTINGS,
}: HomeworkViewProps) {
  const [filters, setFilters] = useState<HomeworkFilters>({
    classLevel: 'All Classes',
    section: 'All Sections',
    subject: 'All Subjects',
    date: '',
    search: '',
  });
  const [chartMode, setChartMode] = useState<'subject' | 'class'>('subject');
  const [viewMode, setViewMode] = useState<'table' | 'date'>('table');
  const [previewItem, setPreviewItem] = useState<HomeworkItem | null>(null);

  const todayIso = getTodayIso();

  const filteredItems = useMemo(() => filterHomework(items, filters), [items, filters]);
  const subjectStats = useMemo(() => buildSubjectBreakdown(items), [items]);
  const classStats = useMemo(() => buildClassBreakdown(items), [items]);
  const dateGroups = useMemo(() => groupHomeworkByDate(filteredItems), [filteredItems]);

  const totalDownloads = useMemo(
    () => items.reduce((sum, item) => sum + (item.downloadCount || 0), 0),
    [items]
  );
  const uploadedTodayCount = useMemo(
    () => items.filter((item) => item.assignedDate === todayIso).length,
    [items, todayIso]
  );
  const activeSubjectsCount = subjectStats.length;

  const activeChartStats = chartMode === 'subject' ? subjectStats : classStats;
  const maxChartCount = Math.max(1, ...activeChartStats.map((s) => s.count));

  const hasActiveFilters =
    filters.classLevel !== 'All Classes' ||
    filters.section !== 'All Sections' ||
    filters.subject !== 'All Subjects' ||
    filters.date !== '' ||
    filters.search.trim() !== '';

  const resetFilters = () => {
    setFilters({
      classLevel: 'All Classes',
      section: 'All Sections',
      subject: 'All Subjects',
      date: '',
      search: '',
    });
  };

  const handleDownloadText = (item: HomeworkItem) => {
    const content = generateHomeworkText(item);
    const filename = `${safeSlug(item.classLevel)}-${safeSlug(item.subject)}-${item.assignedDate}-${safeSlug(item.title)}.txt`;
    triggerFileDownload(content, filename, 'text/plain;charset=utf-8');
    onDownloadHomework(item);
  };

  const handleDownloadHtml = (item: HomeworkItem) => {
    const content = generateHomeworkHtmlWorksheet(item);
    const filename = `${safeSlug(item.classLevel)}-${safeSlug(item.subject)}-${item.assignedDate}-${safeSlug(item.title)}.html`;
    triggerFileDownload(content, filename, 'text/html;charset=utf-8');
    onDownloadHomework(item);
  };

  const handleViewTodaysHomework = () => {
    setFilters({
      classLevel: 'All Classes',
      section: 'All Sections',
      subject: 'All Subjects',
      date: todayIso,
      search: '',
    });
    document.getElementById('homework-directory')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-10 pb-16">
      {/* Hero Banner with snowy blue twilight library backdrop */}
      <section className="relative overflow-hidden rounded-2xl border border-[#1B2F4A] bg-[#0C1726]">
        <div className="absolute inset-0">
          <img
            src={siteSettings.heroImageUrl}
            alt={`${siteSettings.schoolName} winter banner`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-82"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#060D18]/90 via-[#08162A]/68 to-[#060D18]/22"
          />
        </div>

        <div className="relative z-10 px-6 py-12 sm:px-10 sm:py-16 lg:py-20 max-w-3xl space-y-6">
          <p className="text-xs font-medium tracking-wide text-sky-200">
            {siteSettings.heroEyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.12]">
            {siteSettings.heroTitle}
          </h1>
          <p className="text-base sm:text-lg text-slate-200/90 leading-relaxed max-w-2xl">
            {siteSettings.heroSubtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleViewTodaysHomework}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#060D18] bg-sky-300 hover:bg-sky-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Today&apos;s Homework
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                onAskAiAboutHomework(
                  'Mathematics',
                  preferredClass,
                  `Help me understand today's ${preferredClass} Mathematics homework step by step.`
                )
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-100 border border-[#2E4E75] bg-[#060D18]/65 hover:bg-[#112238] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquareText className="w-4 h-4 text-sky-200" />
              Ask AI Tutor
            </button>
          </div>
        </div>
      </section>

      {/* 4-column unboxed summary KPI row */}
      <section
        aria-label="Portal summary"
        className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#1B2F4A]"
      >
        <div className="py-5 px-4 sm:px-6 space-y-1 border-r border-b lg:border-b-0 border-[#1B2F4A]">
          <p className="text-xs font-medium text-slate-400">Active Homework Sheets</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-slate-50 tabular-nums">
            {items.length}
          </p>
        </div>
        <div className="py-5 px-4 sm:px-6 space-y-1 border-b lg:border-b-0 lg:border-r border-[#1B2F4A]">
          <p className="text-xs font-medium text-slate-400">Uploaded Today</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-sky-200 tabular-nums">
            {uploadedTodayCount}
          </p>
        </div>
        <div className="py-5 px-4 sm:px-6 space-y-1 border-r border-[#1B2F4A]">
          <p className="text-xs font-medium text-slate-400">Subjects Covered</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-slate-50 tabular-nums">
            {activeSubjectsCount}
          </p>
        </div>
        <div className="py-5 px-4 sm:px-6 space-y-1">
          <p className="text-xs font-medium text-slate-400">Total Downloads</p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-slate-50 tabular-nums">
            {totalDownloads}
          </p>
        </div>
      </section>

      {isUsingPreviewData && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#0C1726] border border-[#1B2F4A] text-xs sm:text-sm text-slate-300">
          <span>
            Showing sample homework catalog. Filter by class, section, subject, or date below.
          </span>
          <span className="text-cyan-200/90 text-xs font-medium whitespace-nowrap shrink-0">
            Snowfall Edition
          </span>
        </div>
      )}

      {/* Interactive Homework Download Chart (Subject-wise & Class-wise) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-50">
              Homework Download Chart
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Click any {chartMode === 'subject' ? 'subject' : 'class'} bar to filter downloadable sheets below.
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Chart breakdown mode"
            className="inline-flex items-center p-1 bg-[#0C1726] border border-[#1B2F4A] rounded-lg self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={chartMode === 'subject'}
              onClick={() => setChartMode('subject')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chartMode === 'subject'
                  ? 'bg-[#172E4A] text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Subject-wise
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={chartMode === 'class'}
              onClick={() => setChartMode('class')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chartMode === 'class'
                  ? 'bg-[#172E4A] text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Class-wise
            </button>
          </div>
        </div>

        <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-4">
            {activeChartStats.map((stat) => {
              const widthPct = stat.count === 0 ? 0 : Math.max(8, (stat.count / maxChartCount) * 100);
              const isSelected =
                chartMode === 'subject'
                  ? filters.subject === stat.label
                  : filters.classLevel === stat.label;

              return (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => {
                    if (chartMode === 'subject') {
                      setFilters((prev) => ({
                        ...prev,
                        subject:
                          prev.subject === stat.label ? 'All Subjects' : (stat.label as Subject),
                      }));
                    } else {
                      setFilters((prev) => ({
                        ...prev,
                        classLevel:
                          prev.classLevel === stat.label
                            ? 'All Classes'
                            : (stat.label as ClassLevel),
                      }));
                    }
                    document
                      .getElementById('homework-directory')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className={`w-full text-left group py-1.5 px-2 -mx-2 rounded-lg transition-colors cursor-pointer ${
                    isSelected ? 'bg-sky-300/10' : 'hover:bg-[#132640]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm mb-1.5">
                    <span
                      className={`font-medium truncate ${
                        isSelected ? 'text-sky-200' : 'text-slate-200 group-hover:text-white'
                      }`}
                    >
                      {stat.label}
                    </span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                      {stat.count} {stat.count === 1 ? 'sheet' : 'sheets'} · {stat.downloads} downloads
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-[#162740] rounded-sm overflow-hidden">
                    <div
                      className={`h-full rounded-sm transition-transform duration-300 origin-left ${
                        isSelected
                          ? 'bg-sky-300'
                          : 'bg-sky-400/80 group-hover:bg-[#67E8F9]'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Filter Toolbar & Homework Directory */}
      <section id="homework-directory" className="space-y-5 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-50">
              Download Homework Sheets
            </h2>
            <p className="text-sm text-slate-400 mt-1 tabular-nums">
              Showing {filteredItems.length} of {items.length} assignments
            </p>
          </div>
          <div className="inline-flex items-center p-1 bg-[#0C1726] border border-[#1B2F4A] rounded-lg self-start">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-slate-800 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Table View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('date')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'date'
                  ? 'bg-slate-800 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Date-wise View
            </button>
          </div>
        </div>

        {/* Clean Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              aria-label="Search homework"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search title, topic, or teacher..."
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#0C1726] border border-[#1B2F4A] rounded-lg text-slate-100 placeholder:text-slate-500 focus:border-sky-400/70 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by class"
            value={filters.classLevel}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                classLevel: e.target.value as ClassLevel | 'All Classes',
              }))
            }
            className="px-3 py-2.5 text-sm bg-[#0C1726] border border-[#1B2F4A] rounded-lg text-slate-100 focus:border-sky-400/70 focus:outline-none"
          >
            <option value="All Classes">All Classes</option>
            {CLASS_LEVELS.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by section"
            value={filters.section}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                section: e.target.value as Section | 'All Sections',
              }))
            }
            className="px-3 py-2.5 text-sm bg-[#0C1726] border border-[#1B2F4A] rounded-lg text-slate-100 focus:border-sky-400/70 focus:outline-none"
          >
            <option value="All Sections">All Sections</option>
            {SECTIONS.map((sec) => (
              <option key={sec} value={sec}>
                Section {sec}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by subject"
            value={filters.subject}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                subject: e.target.value as Subject | 'All Subjects',
              }))
            }
            className="px-3 py-2.5 text-sm bg-[#0C1726] border border-[#1B2F4A] rounded-lg text-slate-100 focus:border-sky-400/70 focus:outline-none"
          >
            <option value="All Subjects">All Subjects</option>
            {SUBJECTS.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          <div>
            <input
              type="date"
              aria-label="Filter by assigned date"
              value={filters.date}
              onChange={(e) => setFilters((prev) => ({ ...prev, date: e.target.value }))}
              className="w-full px-3 py-2.5 text-sm bg-[#0C1726] border border-[#1B2F4A] rounded-lg text-slate-100 focus:border-sky-400/70 focus:outline-none tabular-nums"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Filters active:
              {' '}
              {[
                filters.classLevel !== 'All Classes' ? filters.classLevel : null,
                filters.section !== 'All Sections' ? `Section ${filters.section}` : null,
                filters.subject !== 'All Subjects' ? filters.subject : null,
                filters.date ? formatDateDisplay(filters.date) : null,
                filters.search.trim() ? `"${filters.search.trim()}"` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear filters
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl divide-y divide-slate-800/80">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="p-4 flex items-center justify-between gap-4 animate-pulse">
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-2/3 bg-slate-800 rounded" />
                  <div className="h-3 w-1/3 bg-slate-800/70 rounded" />
                </div>
                <div className="h-9 w-28 bg-slate-800 rounded-lg" />
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl p-10 text-center space-y-3">
            <FileText className="w-8 h-8 text-slate-500 mx-auto" />
            <h3 className="text-base font-semibold text-slate-200">No homework matches these filters</h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Try clearing your class, subject, or date filters to view all uploaded assignments from Vijay School.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg cursor-pointer"
              >
                Show All Homework
              </button>
            )}
          </div>
        ) : viewMode === 'table' ? (
          <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1B2F4A] text-xs font-medium text-slate-400 bg-[#091321]">
                    <th className="py-3.5 px-4">Assignment</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Class</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Assigned</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Due</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Downloads</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2F4A]/70 text-sm">
                  {filteredItems.map((item) => {
                    const isDownloaded = downloadedIds.includes(item.id);
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-800/35 transition-colors"
                      >
                        <td className="py-3.5 px-4 min-w-[260px]">
                          <button
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            className="text-left font-medium text-slate-100 hover:text-sky-200 transition-colors cursor-pointer"
                          >
                            {item.title}
                          </button>
                          <div className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2">
                            <span>{item.subject}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.uploadedByName}</span>
                            {item.attachmentName && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-sky-400">{item.attachmentName}</span>
                              </>
                            )}
                            {isDownloaded && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-emerald-400">Saved</span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-slate-300">
                          <div>{item.classLevel}</div>
                          <div className="text-xs text-slate-500">
                            {item.section === 'All Sections' ? 'All Sections' : `Section ${item.section}`}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs font-mono text-slate-300 tabular-nums">
                          {formatDateDisplay(item.assignedDate)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs font-mono text-sky-200/90 tabular-nums">
                          {formatDateDisplay(item.dueDate)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap text-xs font-mono text-slate-300 tabular-nums">
                          {item.downloadCount}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewItem(item)}
                              aria-label={`Preview ${item.title}`}
                              className="p-2 text-slate-400 hover:text-slate-100 border border-slate-700/80 hover:border-slate-500 rounded-lg transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadText(item)}
                              aria-label={`Download ${item.title}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {dateGroups.map((group) => (
              <div key={group.date} className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#1B2F4A] pb-2">
                  <h3 className="font-display text-lg font-semibold text-slate-100 tabular-nums">
                    {formatDateDisplay(group.date)}
                  </h3>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {group.items.length} {group.items.length === 1 ? 'assignment' : 'assignments'}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {group.items.map((item) => (
                    <article
                      key={item.id}
                      className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors"
                    >
                      <div className="space-y-2">
                        <p className="text-xs text-slate-400">
                          {item.classLevel} · {item.section === 'All Sections' ? 'All Sections' : `Section ${item.section}`} · {item.subject}
                        </p>
                        <h4 className="font-display text-base font-semibold text-slate-50 leading-snug">
                          {item.title}
                        </h4>
                        <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed">
                          {item.instructions}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#1B2F4A]/80">
                        <span className="text-xs font-mono text-slate-400 tabular-nums">
                          Due {formatDateDisplay(item.dueDate)}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white border border-slate-700 rounded-lg transition-colors cursor-pointer"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadText(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Accessible Homework Preview Modal */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-dialog-title"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#0C1726] border border-[#243D5C] rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#1B2F4A]">
              <div className="space-y-1">
                <p className="text-xs text-sky-300 font-medium">
                  {previewItem.classLevel} · {previewItem.section === 'All Sections' ? 'All Sections' : `Section ${previewItem.section}`} · {previewItem.subject}
                </p>
                <h2
                  id="preview-dialog-title"
                  className="font-display text-xl font-semibold text-slate-50"
                >
                  {previewItem.title}
                </h2>
                <p className="text-xs text-slate-400 tabular-nums">
                  Assigned {formatDateDisplay(previewItem.assignedDate)} · Due {formatDateDisplay(previewItem.dueDate)} · {previewItem.uploadedByName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Close homework preview"
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              <pre className="whitespace-pre-wrap font-sans text-sm text-slate-200 leading-relaxed">
                {previewItem.instructions}
              </pre>

              {previewItem.attachmentUrl && isValidSafeHttpsUrl(previewItem.attachmentUrl) && (
                <div className="pt-4 border-t border-[#1B2F4A] flex items-center justify-between gap-3">
                  <div className="text-sm text-slate-300">
                    Attached Resource:{' '}
                    <span className="text-slate-100 font-medium">
                      {previewItem.attachmentName || 'External File'}
                    </span>
                  </div>
                  <a
                    href={previewItem.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap"
                  >
                    Open Attachment
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-[#060D18]/85 border-t border-[#1B2F4A] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const item = previewItem;
                  setPreviewItem(null);
                  onAskAiAboutHomework(
                    item.subject,
                    item.classLevel,
                    `I need help understanding this ${item.classLevel} ${item.subject} homework titled "${item.title}":\n${item.instructions.slice(0, 600)}`
                  );
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-sky-200 border border-sky-400/40 hover:bg-sky-400/10 rounded-lg transition-colors cursor-pointer"
              >
                <MessageSquareText className="w-3.5 h-3.5" />
                Ask AI Tutor About This
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadHtml(previewItem)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 border border-slate-700 hover:border-slate-500 rounded-lg transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Printable Sheet
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadText(previewItem)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Text
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
