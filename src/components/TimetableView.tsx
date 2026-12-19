import { useMemo, useState } from 'react';
import { Clock, Download } from 'lucide-react';
import {
  CLASS_LEVELS,
  DAYS_OF_WEEK,
  SECTIONS,
  type ClassLevel,
  type DayOfWeek,
  type Section,
  type TimetableSlot,
} from '../types';
import { generateTimetableCsv, safeSlug, triggerFileDownload } from '../utils/portalLogic';

function getTodayDayName(): DayOfWeek {
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  if (jsDay >= 1 && jsDay <= 6) {
    return DAYS_OF_WEEK[jsDay - 1];
  }
  return 'Monday';
}

interface TimetableViewProps {
  slots: TimetableSlot[];
  loading: boolean;
  isUsingPreviewData: boolean;
  selectedClass: ClassLevel;
  selectedSection: Section;
  onChangeClass: (cls: ClassLevel) => void;
  onChangeSection: (sec: Section) => void;
}

export function TimetableView({
  slots,
  loading,
  isUsingPreviewData,
  selectedClass,
  selectedSection,
  onChangeClass,
  onChangeSection,
}: TimetableViewProps) {
  const todayDay = getTodayDayName();
  const [mobileDay, setMobileDay] = useState<DayOfWeek>(todayDay);

  const periodRows = useMemo(() => {
    const map = new Map<
      number,
      { periodNumber: number; startTime: string; endTime: string; isBreak: boolean }
    >();
    for (const slot of slots) {
      if (!map.has(slot.periodNumber)) {
        map.set(slot.periodNumber, {
          periodNumber: slot.periodNumber,
          startTime: slot.startTime,
          endTime: slot.endTime,
          isBreak: slot.isBreak,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.periodNumber - b.periodNumber);
  }, [slots]);

  const slotLookup = useMemo(() => {
    const map = new Map<string, TimetableSlot>();
    for (const slot of slots) {
      map.set(`${slot.dayOfWeek}-${slot.periodNumber}`, slot);
    }
    return map;
  }, [slots]);

  const mobileDaySlots = useMemo(
    () =>
      slots
        .filter((s) => s.dayOfWeek === mobileDay)
        .sort((a, b) => a.periodNumber - b.periodNumber),
    [slots, mobileDay]
  );

  const handleDownloadCsv = () => {
    const csv = generateTimetableCsv(slots, selectedClass, selectedSection);
    const filename = `vijay-school-timetable-${safeSlug(selectedClass)}-${selectedSection.toLowerCase()}.csv`;
    triggerFileDownload(csv, filename, 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#1B2F4A]">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-sky-300">Weekly Schedule</p>
          <h1 className="font-display text-3xl font-semibold text-slate-50">
            School Timetable
          </h1>
          <p className="text-sm text-slate-400 max-w-xl">
            Official Monday through Saturday period timings, rooms, and faculty assignments followed at Vijay School.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Download Timetable CSV
        </button>
      </div>

      {/* Selector Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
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
        </div>

        <p className="text-xs text-slate-400 tabular-nums">
          Today: <span className="text-sky-300 font-medium">{todayDay}</span> · School Hours 08:00 – 13:40
        </p>
      </div>

      {isUsingPreviewData && (
        <p className="text-xs text-slate-400">
          Displaying the current Vijay School winter timetable for {selectedClass} — Section {selectedSection}.
        </p>
      )}

      {loading ? (
        <div className="h-96 rounded-xl bg-[#0C1726] border border-[#1B2F4A] animate-pulse" />
      ) : slots.length === 0 ? (
        <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl p-12 text-center space-y-3">
          <Clock className="w-8 h-8 text-slate-500 mx-auto" />
          <h2 className="text-base font-semibold text-slate-200">No timetable uploaded yet</h2>
          <p className="text-sm text-slate-400">
            Ask an administrator to add periods for {selectedClass} — Section {selectedSection}.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Day Selector & Vertical List */}
          <div className="md:hidden space-y-4">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {DAYS_OF_WEEK.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setMobileDay(day)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    mobileDay === day
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-[#0C1726] text-slate-300 border border-[#1B2F4A]'
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>

            <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-xl divide-y divide-[#1B2F4A]/80">
              {mobileDaySlots.map((slot) => (
                <div
                  key={slot.id}
                  className={`p-4 flex items-center justify-between gap-4 ${
                    slot.isBreak ? 'bg-[#091321]' : ''
                  }`}
                >
                  <div className="space-y-0.5">
                    <p className="text-xs font-mono text-slate-400 tabular-nums">
                      {slot.isBreak ? 'Break' : `Period ${slot.periodNumber}`} · {slot.startTime}–{slot.endTime}
                    </p>
                    <p className={`text-sm font-semibold ${slot.isBreak ? 'text-sky-200' : 'text-slate-100'}`}>
                      {slot.subject}
                    </p>
                    {slot.teacherName && (
                      <p className="text-xs text-slate-400">{slot.teacherName}</p>
                    )}
                  </div>
                  {slot.room && (
                    <span className="text-xs font-mono text-slate-400 whitespace-nowrap shrink-0">
                      {slot.room}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Desktop Full Weekly Matrix */}
          <div className="hidden md:block bg-[#0C1726] border border-[#1B2F4A] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#091321] border-b border-[#1B2F4A] text-xs font-medium text-slate-400">
                    <th className="py-3.5 px-4 whitespace-nowrap w-32">Period / Time</th>
                    {DAYS_OF_WEEK.map((day) => (
                      <th
                        key={day}
                        className={`py-3.5 px-3 whitespace-nowrap ${
                          day === todayDay ? 'text-sky-300' : ''
                        }`}
                      >
                        {day}
                        {day === todayDay ? ' · Today' : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2F4A]/70 text-xs">
                  {periodRows.map((row) => (
                    <tr
                      key={row.periodNumber}
                      className={row.isBreak ? 'bg-[#091321]' : 'hover:bg-[#132640]/50'}
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-200">
                          {row.isBreak ? 'Break' : `Period ${row.periodNumber}`}
                        </div>
                        <div className="font-mono text-slate-400 tabular-nums mt-0.5">
                          {row.startTime}–{row.endTime}
                        </div>
                      </td>
                      {DAYS_OF_WEEK.map((day) => {
                        const slot = slotLookup.get(`${day}-${row.periodNumber}`);
                        if (!slot) {
                          return (
                            <td key={day} className="py-3.5 px-3 text-slate-600">
                              —
                            </td>
                          );
                        }
                        return (
                          <td
                            key={day}
                            className={`py-3.5 px-3 align-top ${
                              day === todayDay && !slot.isBreak ? 'bg-sky-400/[0.04]' : ''
                            }`}
                          >
                            <div
                              className={`font-medium ${
                                slot.isBreak ? 'text-sky-200/90' : 'text-slate-100'
                              }`}
                            >
                              {slot.subject}
                            </div>
                            {slot.teacherName && (
                              <div className="text-slate-400 mt-0.5 truncate max-w-[140px]">
                                {slot.teacherName}
                              </div>
                            )}
                            {slot.room && !slot.isBreak && (
                              <div className="text-slate-500 font-mono mt-0.5">{slot.room}</div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
