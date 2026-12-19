import { BookOpen, Download } from 'lucide-react';
import {
  CLASS_LEVELS,
  SECTIONS,
  type ClassLevel,
  type DiaryEntry,
  type Section,
} from '../types';
import {
  formatDateDisplay,
  generateDiaryDownloadText,
  safeSlug,
  triggerFileDownload,
} from '../utils/portalLogic';

interface DiaryViewProps {
  entries: DiaryEntry[];
  loading: boolean;
  isUsingPreviewData: boolean;
  selectedClass: ClassLevel;
  selectedSection: Section;
  selectedDate: string;
  onChangeClass: (cls: ClassLevel) => void;
  onChangeSection: (sec: Section) => void;
  onChangeDate: (date: string) => void;
}

export function DiaryView({
  entries,
  loading,
  isUsingPreviewData,
  selectedClass,
  selectedSection,
  selectedDate,
  onChangeClass,
  onChangeSection,
  onChangeDate,
}: DiaryViewProps) {
  const handleDownloadDiary = () => {
    const content = generateDiaryDownloadText(entries, selectedClass, selectedSection, selectedDate);
    const filename = `vijay-school-diary-${safeSlug(selectedClass)}-${selectedSection.toLowerCase()}-${selectedDate}.txt`;
    triggerFileDownload(content, filename, 'text/plain;charset=utf-8');
  };

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#1B2F4A]">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-sky-300">Daily Communication</p>
          <h1 className="font-display text-3xl font-semibold text-slate-50">
            Student Daily Diary
          </h1>
          <p className="text-sm text-slate-400 max-w-xl">
            Check classwork covered, subject homework notes, and items to bring tomorrow for your exact class and section.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadDiary}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Download Diary Sheet
        </button>
      </div>

      {/* Selector bar */}
      <div className="flex flex-wrap items-end gap-4">
        <label className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-400">Class</span>
          <select
            value={selectedClass}
            onChange={(e) => onChangeClass(e.target.value as ClassLevel)}
            className="min-w-[140px] px-3 py-2.5 text-sm bg-[#0C1726] border border-[#1B2F4A] rounded-lg text-slate-100 focus:border-sky-400/70 focus:outline-none"
          >
            {CLASS_LEVELS.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </label>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-400">Section</span>
          <div className="inline-flex flex-wrap p-1 bg-[#0C1726] border border-[#1B2F4A] rounded-lg">
            {SECTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onChangeSection(sec)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  selectedSection === sec
                    ? 'bg-slate-800 text-sky-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
        </div>

        <label className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-400">Date</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => onChangeDate(e.target.value)}
            className="px-3 py-2.5 text-sm bg-[#0C1726] border border-[#1B2F4A] rounded-lg text-slate-100 tabular-nums focus:border-sky-400/70 focus:outline-none"
          />
        </label>
      </div>

      {isUsingPreviewData && (
        <p className="text-xs text-slate-400">
          Showing preview diary entries for {selectedClass} — Section {selectedSection}. Switch to Class 10 (A or B) or Class 9 (A) to preview more records.
        </p>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 rounded-xl bg-[#0C1726] border border-[#1B2F4A] animate-pulse"
            />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl p-12 text-center space-y-3">
          <BookOpen className="w-8 h-8 text-slate-500 mx-auto" />
          <h2 className="text-base font-semibold text-slate-200">
            No diary entries for {selectedClass} — Section {selectedSection}
          </h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Nothing has been posted for {formatDateDisplay(selectedDate)}. Check another date or section above.
          </p>
        </div>
      ) : (
        <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl divide-y divide-slate-800/80">
          {entries.map((entry) => (
            <article key={entry.id} className="p-6 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-slate-50">
                  {entry.subject}
                </h2>
                <span className="text-xs text-slate-400">
                  {entry.teacherName} · {formatDateDisplay(entry.entryDate)}
                </span>
              </div>

              <p className="text-sm text-slate-200 leading-relaxed max-w-3xl">
                {entry.summary}
              </p>

              {(entry.homeworkNote || entry.bringTomorrow) && (
                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 text-sm">
                  {entry.homeworkNote && (
                    <div>
                      <dt className="text-xs font-medium text-sky-300 mb-1">Homework Given</dt>
                      <dd className="text-slate-300 leading-relaxed">{entry.homeworkNote}</dd>
                    </div>
                  )}
                  {entry.bringTomorrow && (
                    <div>
                      <dt className="text-xs font-medium text-sky-400 mb-1">Bring Tomorrow</dt>
                      <dd className="text-slate-300 leading-relaxed">{entry.bringTomorrow}</dd>
                    </div>
                  )}
                </dl>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
