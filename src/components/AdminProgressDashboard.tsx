import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Download,
  FileText,
  MessageSquare,
  TrendingUp,
} from 'lucide-react';
import type { ContactThread, DiaryEntry, HomeworkItem, TimetableSlot } from '../types';
import {
  buildAdminProgressMetrics,
  buildClassBreakdown,
  buildLast7DaysHomeworkTrend,
  buildSectionBreakdown,
  buildSubjectBreakdown,
  formatDateDisplay,
} from '../utils/portalLogic';

interface AdminProgressDashboardProps {
  homework: HomeworkItem[];
  diaryEntries: DiaryEntry[];
  timetableSlots: TimetableSlot[];
  threads: ContactThread[];
  onGoToUpload: () => void;
  onGoToMessages: (threadId?: string) => void;
}

export function AdminProgressDashboard({
  homework,
  diaryEntries,
  timetableSlots,
  threads,
  onGoToUpload,
  onGoToMessages,
}: AdminProgressDashboardProps) {
  const [breakdownMode, setBreakdownMode] = useState<'subject' | 'class'>('subject');

  const metrics = useMemo(
    () => buildAdminProgressMetrics(homework, diaryEntries.length, timetableSlots.length),
    [homework, diaryEntries.length, timetableSlots.length]
  );

  const trend = useMemo(() => buildLast7DaysHomeworkTrend(homework), [homework]);
  const maxTrendDownloads = Math.max(1, ...trend.map((p) => p.downloads));
  const maxTrendUploads = Math.max(1, ...trend.map((p) => p.uploads));

  const sectionStats = useMemo(() => buildSectionBreakdown(homework), [homework]);
  const maxSectionCount = Math.max(1, ...sectionStats.map((s) => s.count));

  const subjectStats = useMemo(() => buildSubjectBreakdown(homework), [homework]);
  const classStats = useMemo(() => buildClassBreakdown(homework), [homework]);
  const activeStats = breakdownMode === 'subject' ? subjectStats : classStats;
  const maxStatCount = Math.max(1, ...activeStats.map((s) => s.count));

  const unreadMessages = useMemo(
    () => threads.reduce((sum, t) => sum + (t.unreadForAdmin || 0), 0),
    [threads]
  );

  const topSheets = useMemo(
    () => [...homework].sort((a, b) => (b.downloadCount || 0) - (a.downloadCount || 0)).slice(0, 5),
    [homework]
  );

  return (
    <div className="space-y-8">
      {/* Live KPI Summary Grid */}
      <section aria-label="Website progress metrics" className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Published Sheets</span>
            <FileText className="w-4 h-4 text-sky-300" />
          </div>
          <p className="font-display text-2xl font-semibold text-slate-50 tabular-nums">
            {metrics.publishedHomework}
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums">
            {metrics.draftHomework} draft · {metrics.uploadedToday} today
          </p>
        </div>

        <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Total Downloads</span>
            <Download className="w-4 h-4 text-sky-300" />
          </div>
          <p className="font-display text-2xl font-semibold text-sky-200 tabular-nums">
            {metrics.totalDownloads}
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums">
            Avg {metrics.avgDownloadsPerSheet} / sheet
          </p>
        </div>

        <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Class Coverage</span>
            <TrendingUp className="w-4 h-4 text-sky-300" />
          </div>
          <p className="font-display text-2xl font-semibold text-slate-50 tabular-nums">
            {metrics.classCoveragePct}%
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums">
            {metrics.activeClassesCount} of 7 classes active
          </p>
        </div>

        <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Daily Diary</span>
            <BookOpen className="w-4 h-4 text-sky-300" />
          </div>
          <p className="font-display text-2xl font-semibold text-slate-50 tabular-nums">
            {metrics.diaryCount}
          </p>
          <p className="text-[11px] text-slate-400">All recorded entries</p>
        </div>

        <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Timetable Slots</span>
            <CalendarClock className="w-4 h-4 text-sky-300" />
          </div>
          <p className="font-display text-2xl font-semibold text-slate-50 tabular-nums">
            {metrics.timetableCount}
          </p>
          <p className="text-[11px] text-slate-400">Configured periods</p>
        </div>

        <button
          type="button"
          onClick={() => onGoToMessages()}
          className="text-left bg-[#0C1726] hover:bg-[#112238] border border-[#1B2F4A] hover:border-sky-400/50 rounded-xl p-4 space-y-1.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Inbox Messages</span>
            <MessageSquare className="w-4 h-4 text-sky-300" />
          </div>
          <p className="font-display text-2xl font-semibold text-slate-50 tabular-nums">
            {threads.length}
          </p>
          <p className={`text-[11px] tabular-nums ${unreadMessages > 0 ? 'text-sky-200 font-medium' : 'text-slate-400'}`}>
            {unreadMessages > 0 ? `${unreadMessages} unread waiting` : 'All caught up'}
          </p>
        </button>
      </section>

      {/* 7-Day Activity Trend & Section A–E Coverage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-[#0C1726] border border-[#1B2F4A] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-50">
                7-Day Upload &amp; Download Activity
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Live progress from published homework sheets assigned over the past week.
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-sky-300" />
                Downloads
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-indigo-400" />
                Uploads
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-44 pt-4">
            {trend.map((pt) => {
              const dlHeight = pt.downloads === 0 ? 4 : Math.max(12, Math.round((pt.downloads / maxTrendDownloads) * 100));
              const upHeight = pt.uploads === 0 ? 4 : Math.max(12, Math.round((pt.uploads / maxTrendUploads) * 100));
              return (
                <div key={pt.date} className="h-full flex flex-col items-center justify-end gap-2">
                  <div className="w-full flex-1 flex items-end justify-center gap-1">
                    <div
                      title={`${pt.label}: ${pt.downloads} downloads`}
                      style={{ height: `${dlHeight}%` }}
                      className="w-3 sm:w-4 rounded-t-sm bg-sky-300/90 transition-all"
                    />
                    <div
                      title={`${pt.label}: ${pt.uploads} uploads`}
                      style={{ height: `${upHeight}%` }}
                      className="w-2.5 sm:w-3.5 rounded-t-sm bg-indigo-400/85 transition-all"
                    />
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] sm:text-[11px] text-slate-300 tabular-nums whitespace-nowrap">
                      {pt.label}
                    </p>
                    <p className="text-[10px] font-mono text-slate-500 tabular-nums">
                      {pt.uploads}u · {pt.downloads}d
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Section A–E Coverage
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Sheets available per section (includes All Sections).
            </p>
          </div>
          <div className="space-y-3.5">
            {sectionStats.map((sec) => {
              const widthPct = sec.count === 0 ? 0 : Math.max(8, Math.round((sec.count / maxSectionCount) * 100));
              return (
                <div key={sec.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{sec.label}</span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      {sec.count} sheets · {sec.downloads} dl
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-[#162740] rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-sky-400/85 rounded-sm transition-all"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onGoToUpload}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#060D18] bg-sky-300 hover:bg-sky-200 rounded-lg transition-colors cursor-pointer"
          >
            Upload New Homework
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      </div>

      {/* Subject/Class Download Distribution */}
      <section className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Content Distribution
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Track sheet volume and downloads across subjects and classes.
            </p>
          </div>
          <div className="inline-flex p-1 bg-[#060D18] border border-[#1B2F4A] rounded-lg">
            <button
              type="button"
              onClick={() => setBreakdownMode('subject')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                breakdownMode === 'subject' ? 'bg-[#172E4A] text-sky-200' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              By Subject
            </button>
            <button
              type="button"
              onClick={() => setBreakdownMode('class')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                breakdownMode === 'class' ? 'bg-[#172E4A] text-sky-200' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              By Class
            </button>
          </div>
        </div>

        {activeStats.length === 0 ? (
          <p className="text-sm text-slate-400 py-4">
            No live homework uploaded yet. Upload your first sheet or click Load Starter Data above to populate progress metrics.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3.5">
            {activeStats.map((stat) => {
              const widthPct = stat.count === 0 ? 0 : Math.max(6, Math.round((stat.count / maxStatCount) * 100));
              return (
                <div key={stat.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{stat.label}</span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      {stat.count} {stat.count === 1 ? 'sheet' : 'sheets'} · {stat.downloads} downloads
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#162740] rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-cyan-300/80 rounded-sm"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom 2-Column Activity Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1B2F4A] flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-100">
              Top Downloaded Homework
            </h2>
            <span className="text-xs text-slate-400 tabular-nums">
              Top {topSheets.length}
            </span>
          </div>
          {topSheets.length === 0 ? (
            <p className="p-5 text-sm text-slate-400">
              Download rankings appear automatically once live homework is published.
            </p>
          ) : (
            <div className="divide-y divide-[#1B2F4A]/70">
              {topSheets.map((hw) => (
                <div key={hw.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate">{hw.title}</p>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {hw.classLevel} ({hw.section}) · {hw.subject} · {formatDateDisplay(hw.assignedDate)}
                    </p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-sky-200 whitespace-nowrap shrink-0 tabular-nums">
                    {hw.downloadCount} dl
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1B2F4A] flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-100">
              Recent Student Messages
            </h2>
            <button
              type="button"
              onClick={() => onGoToMessages()}
              className="text-xs font-medium text-sky-300 hover:text-sky-200 cursor-pointer"
            >
              Open Inbox
            </button>
          </div>
          {threads.length === 0 ? (
            <p className="p-5 text-sm text-slate-400">
              No Contact Us messages yet. Messages sent via the snowflake button appear here live.
            </p>
          ) : (
            <div className="divide-y divide-[#1B2F4A]/70">
              {threads.slice(0, 5).map((t) => (
                <div key={t.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate flex items-center gap-2">
                      <span>{t.studentName}</span>
                      <span className="text-[11px] text-slate-400 font-normal">
                        {t.studentClass} ({t.studentSection})
                      </span>
                    </p>
                    <p className="text-xs text-slate-400 truncate mt-0.5">{t.lastMessage}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onGoToMessages(t.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                      t.unreadForAdmin > 0
                        ? 'bg-sky-300 text-[#060D18] font-semibold'
                        : 'border border-[#243D5C] text-slate-200 hover:border-sky-400/60'
                    }`}
                  >
                    {t.unreadForAdmin > 0 ? `Reply (${t.unreadForAdmin})` : 'View'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
