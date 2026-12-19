import type { User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Database,
  FileUp,
  Lock,
  Trash2,
} from 'lucide-react';
import { ADMIN_EMAIL, isQuotaExceededError } from '../firebase';
import {
  createDiaryEntry,
  createHomework,
  fetchAllDiaryEntriesForAdmin,
  fetchAllTimetableSlotsForAdmin,
  removeDiaryEntry,
  removeHomework,
  removeTimetableSlot,
  seedClass10ATimetable,
  seedSampleSchoolData,
  subscribeAllContactThreads,
  upsertTimetableSlot,
} from '../services/firestoreService';
import {
  CLASS_LEVELS,
  DAYS_OF_WEEK,
  DIARY_SUBJECTS,
  HOMEWORK_SECTIONS,
  SECTIONS,
  SUBJECTS,
  type ClassLevel,
  type ContactThread,
  type DayOfWeek,
  type DiaryEntry,
  type DiarySubject,
  type HomeworkItem,
  type HomeworkSection,
  type Section,
  type SiteSettings,
  type Subject,
  type TimetableSlot,
} from '../types';
import { AdminMessagesPanel } from './AdminMessagesPanel';
import { AdminProgressDashboard } from './AdminProgressDashboard';
import { AdminSiteEditor } from './AdminSiteEditor';
import {
  formatDateDisplay,
  getOffsetDateIso,
  getTodayIso,
  validateDiaryDraft,
  validateHomeworkDraft,
  validateTimetableSlotDraft,
} from '../utils/portalLogic';

type AdminSubTab = 'dashboard' | 'appearance' | 'messages' | 'homework' | 'diary' | 'timetable' | 'manage';

interface AdminViewProps {
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => void;
  onBackToPortal: () => void;
  liveHomework: HomeworkItem[];
  liveDiary: DiaryEntry[];
  liveTimetable: TimetableSlot[];
  siteSettings: SiteSettings;
  onRefreshAll: () => Promise<void>;
}

export function AdminView({
  user,
  isAdmin,
  onSignIn,
  onBackToPortal,
  liveHomework,
  liveDiary,
  liveTimetable,
  siteSettings,
  onRefreshAll,
}: AdminViewProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('dashboard');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [threads, setThreads] = useState<ContactThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [allAdminDiary, setAllAdminDiary] = useState<DiaryEntry[]>([]);
  const [allAdminTimetable, setAllAdminTimetable] = useState<TimetableSlot[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!user || !isAdmin) return;
    const unsub = subscribeAllContactThreads(
      (nextThreads) => setThreads(nextThreads),
      () => {
        // Ignore transient offline errors
      }
    );
    return () => unsub();
  }, [user, isAdmin]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    let active = true;
    void Promise.all([
      fetchAllDiaryEntriesForAdmin().catch(() => [] as DiaryEntry[]),
      fetchAllTimetableSlotsForAdmin().catch(() => [] as TimetableSlot[]),
    ]).then(([diaryList, slotList]) => {
      if (!active) return;
      setAllAdminDiary(diaryList);
      setAllAdminTimetable(slotList);
    });
    return () => {
      active = false;
    };
  }, [user, isAdmin, liveDiary.length, liveTimetable.length]);

  const unreadMessagesCount = threads.reduce((sum, t) => sum + (t.unreadForAdmin || 0), 0);
  const dashboardDiary = allAdminDiary.length > 0 ? allAdminDiary : liveDiary;
  const dashboardTimetable = allAdminTimetable.length > 0 ? allAdminTimetable : liveTimetable;

  // Homework form state
  const [hwTitle, setHwTitle] = useState('');
  const [hwSubject, setHwSubject] = useState<Subject>('Mathematics');
  const [hwClass, setHwClass] = useState<ClassLevel>('Class 10');
  const [hwSection, setHwSection] = useState<HomeworkSection>('All Sections');
  const [hwAssignedDate, setHwAssignedDate] = useState(getTodayIso());
  const [hwDueDate, setHwDueDate] = useState(getOffsetDateIso(2));
  const [hwTeacher, setHwTeacher] = useState(user?.displayName || 'Vijay School Admin');
  const [hwInstructions, setHwInstructions] = useState('');
  const [hwAttachmentName, setHwAttachmentName] = useState('');
  const [hwAttachmentUrl, setHwAttachmentUrl] = useState('');
  const [hwPublished, setHwPublished] = useState(true);

  // Diary form state
  const [diaryClass, setDiaryClass] = useState<ClassLevel>('Class 10');
  const [diarySection, setDiarySection] = useState<Section>('A');
  const [diaryDate, setDiaryDate] = useState(getTodayIso());
  const [diarySubject, setDiarySubject] = useState<DiarySubject>('Mathematics');
  const [diarySummary, setDiarySummary] = useState('');
  const [diaryHomeworkNote, setDiaryHomeworkNote] = useState('');
  const [diaryBringTomorrow, setDiaryBringTomorrow] = useState('');
  const [diaryTeacher, setDiaryTeacher] = useState(user?.displayName || 'Class Teacher');
  const [diaryPublished, setDiaryPublished] = useState(true);

  // Timetable form state
  const [ttClass, setTtClass] = useState<ClassLevel>('Class 10');
  const [ttSection, setTtSection] = useState<Section>('A');
  const [ttDay, setTtDay] = useState<DayOfWeek>('Monday');
  const [ttPeriod, setTtPeriod] = useState(1);
  const [ttStart, setTtStart] = useState('08:00');
  const [ttEnd, setTtEnd] = useState('08:45');
  const [ttSubject, setTtSubject] = useState('Mathematics');
  const [ttTeacher, setTtTeacher] = useState('');
  const [ttRoom, setTtRoom] = useState('Room 204');
  const [ttIsBreak, setTtIsBreak] = useState(false);

  const showError = (err: unknown, fallback: string) => {
    if (isQuotaExceededError(err)) {
      setFeedback({
        type: 'error',
        text: 'Daily database quota exceeded. Quota resets at midnight Pacific.',
      });
      return;
    }
    const msg = err instanceof Error ? err.message : '';
    setFeedback({ type: 'error', text: msg && !msg.startsWith('{') ? msg : fallback });
  };

  if (!user || !isAdmin) {
    return (
      <div className="max-w-xl mx-auto py-16">
        <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-sky-300/10 border border-sky-300/30 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-sky-200" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold text-slate-50">
              Admin Login
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Sign in with an authorized Vijay School administrator account to upload daily homework, post diary entries, and update the school timetable.
            </p>
          </div>
          {!user ? (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={onSignIn}
                className="px-5 py-2.5 text-sm font-semibold text-[#060D18] bg-sky-300 hover:bg-sky-200 rounded-lg transition-colors cursor-pointer"
              >
                Sign In with Google
              </button>
              <button
                type="button"
                onClick={onBackToPortal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-300 border border-[#284466] hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Student Portal
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-xs text-slate-300 bg-[#060D18] border border-[#1B2F4A] rounded-xl p-4 space-y-1">
                <p>
                  Signed in as <span className="font-medium text-white">{user.email}</span>
                </p>
                <p className="text-slate-400">
                  Admin upload access is currently assigned to <span className="font-mono text-sky-200">{ADMIN_EMAIL}</span> (or UIDs listed in the school admins collection).
                </p>
              </div>
              <button
                type="button"
                onClick={onBackToPortal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-sky-200 hover:text-sky-100 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Return to Student Portal
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const handleLoadTextWorksheet = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > 100_000) {
      setFeedback({ type: 'error', text: 'Please select a text/markdown worksheet under 100 KB.' });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (!content.trim()) {
        setFeedback({ type: 'error', text: 'The selected file appears to be empty.' });
        return;
      }
      setHwInstructions(content.slice(0, 15000));
      if (!hwAttachmentName) setHwAttachmentName(file.name.slice(0, 120));
      if (!hwTitle) {
        setHwTitle(file.name.replace(/\.[^/.]+$/, '').slice(0, 140));
      }
      setFeedback({ type: 'success', text: `Loaded worksheet text from "${file.name}".` });
    };
    reader.readAsText(file);
  };

  const handleHomeworkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const validation = validateHomeworkDraft({
      title: hwTitle,
      subject: hwSubject,
      classLevel: hwClass,
      section: hwSection,
      assignedDate: hwAssignedDate,
      dueDate: hwDueDate,
      instructions: hwInstructions,
      attachmentName: hwAttachmentName,
      attachmentUrl: hwAttachmentUrl,
      uploadedByName: hwTeacher,
    });

    if (!validation.valid) {
      setFeedback({ type: 'error', text: validation.error || 'Please check the homework fields.' });
      return;
    }

    setBusy(true);
    try {
      await createHomework({
        title: hwTitle,
        subject: hwSubject,
        classLevel: hwClass,
        section: hwSection,
        assignedDate: hwAssignedDate,
        dueDate: hwDueDate,
        instructions: hwInstructions,
        attachmentName: hwAttachmentName,
        attachmentUrl: hwAttachmentUrl,
        isPublished: hwPublished,
        uploadedByUid: user.uid,
        uploadedByName: hwTeacher,
      });
      setHwTitle('');
      setHwInstructions('');
      setHwAttachmentName('');
      setHwAttachmentUrl('');
      await onRefreshAll();
      setFeedback({
        type: 'success',
        text: hwPublished
          ? 'Homework uploaded and published for students to download.'
          : 'Homework saved as draft.',
      });
    } catch (err) {
      showError(err, 'Could not upload homework. Please verify your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleDiarySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const validation = validateDiaryDraft({
      classLevel: diaryClass,
      section: diarySection,
      entryDate: diaryDate,
      subject: diarySubject,
      summary: diarySummary,
      homeworkNote: diaryHomeworkNote,
      bringTomorrow: diaryBringTomorrow,
      teacherName: diaryTeacher,
    });

    if (!validation.valid) {
      setFeedback({ type: 'error', text: validation.error || 'Please check the diary fields.' });
      return;
    }

    setBusy(true);
    try {
      await createDiaryEntry({
        classLevel: diaryClass,
        section: diarySection,
        entryDate: diaryDate,
        subject: diarySubject,
        summary: diarySummary,
        homeworkNote: diaryHomeworkNote,
        bringTomorrow: diaryBringTomorrow,
        teacherName: diaryTeacher,
        isPublished: diaryPublished,
        uploadedByUid: user.uid,
      });
      setDiarySummary('');
      setDiaryHomeworkNote('');
      setDiaryBringTomorrow('');
      await onRefreshAll();
      setFeedback({
        type: 'success',
        text: `Daily diary entry posted for ${diaryClass} — Section ${diarySection}.`,
      });
    } catch (err) {
      showError(err, 'Could not post diary entry. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleTimetableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const validation = validateTimetableSlotDraft({
      classLevel: ttClass,
      section: ttSection,
      dayOfWeek: ttDay,
      periodNumber: ttPeriod,
      startTime: ttStart,
      endTime: ttEnd,
      subject: ttSubject,
      teacherName: ttTeacher,
      room: ttRoom,
    });

    if (!validation.valid) {
      setFeedback({ type: 'error', text: validation.error || 'Please check the timetable slot fields.' });
      return;
    }

    setBusy(true);
    const slotId = `tt-${ttClass.toLowerCase().replace(/\s+/g, '')}-${ttSection.toLowerCase()}-${ttDay.toLowerCase()}-${ttPeriod}`;
    try {
      await upsertTimetableSlot(slotId, {
        classLevel: ttClass,
        section: ttSection,
        dayOfWeek: ttDay,
        periodNumber: ttPeriod,
        startTime: ttStart,
        endTime: ttEnd,
        subject: ttSubject,
        teacherName: ttTeacher,
        room: ttRoom,
        isBreak: ttIsBreak,
        isPublished: true,
        uploadedByUid: user.uid,
      });
      await onRefreshAll();
      setFeedback({
        type: 'success',
        text: `Saved ${ttClass} (${ttSection}) ${ttDay} Period ${ttPeriod}.`,
      });
    } catch (err) {
      showError(err, 'Could not save timetable period. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedStarterContent = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const count = await seedSampleSchoolData(user.uid);
      await onRefreshAll();
      setFeedback({
        type: 'success',
        text:
          count > 0
            ? `Added ${count} starter homework and diary records to your live database.`
            : 'Starter homework and diary records are already published.',
      });
    } catch (err) {
      showError(err, 'Could not populate starter content.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedTimetable = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const count = await seedClass10ATimetable(user.uid);
      await onRefreshAll();
      setFeedback({
        type: 'success',
        text:
          count > 0
            ? `Added ${count} period slots for Class 10 Section A.`
            : 'Class 10 Section A timetable is already populated.',
      });
    } catch (err) {
      showError(err, 'Could not populate Class 10 A timetable.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteHomework = async (id: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await removeHomework(id);
      setConfirmDeleteId(null);
      await onRefreshAll();
      setFeedback({ type: 'success', text: 'Homework sheet deleted.' });
    } catch (err) {
      showError(err, 'Failed to delete homework sheet.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDiary = async (id: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await removeDiaryEntry(id);
      setConfirmDeleteId(null);
      await onRefreshAll();
      setFeedback({ type: 'success', text: 'Diary entry deleted.' });
    } catch (err) {
      showError(err, 'Failed to delete diary entry.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSlot = async (id: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await removeTimetableSlot(id);
      setConfirmDeleteId(null);
      await onRefreshAll();
      setFeedback({ type: 'success', text: 'Timetable slot deleted.' });
    } catch (err) {
      showError(err, 'Failed to delete timetable slot.');
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2.5 text-sm bg-[#060D18] border border-[#243D5C] rounded-lg text-slate-100 placeholder:text-slate-500 focus:border-sky-300/80 focus:outline-none';

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#1B2F4A]">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-200 hover:text-sky-100 mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Student Portal
          </button>
          <h1 className="font-display text-3xl font-semibold text-slate-50">
            Upload &amp; Manage School Portal
          </h1>
          <p className="text-sm text-slate-400">
            Signed in as {user.email}. Changes publish live to all Vijay School students.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleSeedStarterContent()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-200 border border-slate-700 hover:border-sky-400/60 hover:text-sky-200 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer disabled:opacity-50"
        >
          <Database className="w-3.5 h-3.5" />
          Load Starter Data
        </button>
      </div>

      {/* Sub-navigation */}
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Admin sections">
        {(
          [
            { id: 'dashboard', label: 'Progress Dashboard' },
            { id: 'appearance', label: 'Edit Banner & Logo' },
            {
              id: 'messages',
              label:
                unreadMessagesCount > 0
                  ? `Messages (${unreadMessagesCount} new)`
                  : `Messages (${threads.length})`,
            },
            { id: 'homework', label: 'Upload Homework' },
            { id: 'diary', label: 'Post Daily Diary' },
            { id: 'timetable', label: 'Manage Timetable' },
            { id: 'manage', label: `Manage Records (${liveHomework.length + liveDiary.length})` },
          ] as Array<{ id: AdminSubTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={subTab === tab.id}
            onClick={() => {
              setSubTab(tab.id);
              setFeedback(null);
            }}
            className={`px-4 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              subTab === tab.id
                ? 'bg-sky-400 text-slate-950 font-semibold'
                : 'bg-[#0C1726] text-slate-300 border border-[#1B2F4A] hover:border-sky-400/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 px-4 py-3 rounded-xl text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-800/70 text-emerald-200'
              : 'bg-red-950/50 border-red-800/70 text-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Website Progress Dashboard */}
      {subTab === 'dashboard' && (
        <AdminProgressDashboard
          homework={liveHomework}
          diaryEntries={dashboardDiary}
          timetableSlots={dashboardTimetable}
          threads={threads}
          onGoToUpload={() => setSubTab('homework')}
          onGoToMessages={(threadId) => {
            if (threadId) setSelectedThreadId(threadId);
            setSubTab('messages');
          }}
        />
      )}

      {/* Edit Site Banner & Logo */}
      {subTab === 'appearance' && (
        <AdminSiteEditor settings={siteSettings} onFeedback={setFeedback} />
      )}

      {/* Student Messages Inbox */}
      {subTab === 'messages' && (
        <AdminMessagesPanel
          adminUser={user}
          threads={threads}
          selectedThreadId={selectedThreadId}
          onSelectThread={setSelectedThreadId}
          onFeedback={setFeedback}
        />
      )}

      {/* Upload Homework Form */}
      {subTab === 'homework' && (
        <form
          onSubmit={(e) => void handleHomeworkSubmit(e)}
          className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl p-6 space-y-5 max-w-4xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              New Daily Homework Sheet
            </h2>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.csv"
                onChange={handleLoadTextWorksheet}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-300 border border-sky-700/60 hover:bg-sky-950/40 rounded-lg transition-colors cursor-pointer"
              >
                <FileUp className="w-3.5 h-3.5" />
                Import .txt / .md File
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5 md:col-span-2">
              <span className="block text-xs font-medium text-slate-400">Homework Title</span>
              <input
                type="text"
                required
                value={hwTitle}
                onChange={(e) => setHwTitle(e.target.value)}
                placeholder="e.g., Quadratic Equations — Exercise 4.2"
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">Subject</span>
              <select
                value={hwSubject}
                onChange={(e) => setHwSubject(e.target.value as Subject)}
                className={inputClass}
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-400">Class</span>
                <select
                  value={hwClass}
                  onChange={(e) => setHwClass(e.target.value as ClassLevel)}
                  className={inputClass}
                >
                  {CLASS_LEVELS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-400">Section</span>
                <select
                  value={hwSection}
                  onChange={(e) => setHwSection(e.target.value as HomeworkSection)}
                  className={inputClass}
                >
                  {HOMEWORK_SECTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">Assigned Date</span>
              <input
                type="date"
                required
                value={hwAssignedDate}
                onChange={(e) => setHwAssignedDate(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">Due Date</span>
              <input
                type="date"
                required
                value={hwDueDate}
                onChange={(e) => setHwDueDate(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </label>

            <label className="space-y-1.5 md:col-span-2">
              <span className="block text-xs font-medium text-slate-400">Teacher / Admin Name</span>
              <input
                type="text"
                required
                value={hwTeacher}
                onChange={(e) => setHwTeacher(e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5 md:col-span-2">
              <span className="block text-xs font-medium text-slate-400">
                Homework Questions &amp; Instructions
              </span>
              <textarea
                rows={7}
                required
                value={hwInstructions}
                onChange={(e) => setHwInstructions(e.target.value)}
                placeholder="Write the full homework questions or import a .txt/.md worksheet above. Students can download this as a clean text or printable sheet."
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">
                Attachment Label (optional)
              </span>
              <input
                type="text"
                value={hwAttachmentName}
                onChange={(e) => setHwAttachmentName(e.target.value)}
                placeholder="e.g., Chapter 4 PDF Worksheet"
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">
                External PDF / Drive Link (optional, https://)
              </span>
              <input
                type="url"
                value={hwAttachmentUrl}
                onChange={(e) => setHwAttachmentUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className={inputClass}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#1B2F4A]">
            <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={hwPublished}
                onChange={(e) => setHwPublished(e.target.checked)}
                className="w-4 h-4 accent-sky-400"
              />
              Publish immediately for students
            </label>

            <button
              type="submit"
              disabled={busy}
              className="px-6 py-2.5 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 disabled:bg-slate-700 disabled:text-slate-400 rounded-lg transition-colors cursor-pointer"
            >
              {busy ? 'Uploading...' : 'Upload Homework'}
            </button>
          </div>
        </form>
      )}

      {/* Post Daily Diary Form */}
      {subTab === 'diary' && (
        <form
          onSubmit={(e) => void handleDiarySubmit(e)}
          className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl p-6 space-y-5 max-w-4xl"
        >
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Post Daily Diary Entry
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">Class</span>
              <select
                value={diaryClass}
                onChange={(e) => setDiaryClass(e.target.value as ClassLevel)}
                className={inputClass}
              >
                {CLASS_LEVELS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">Section</span>
              <select
                value={diarySection}
                onChange={(e) => setDiarySection(e.target.value as Section)}
                className={inputClass}
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    Section {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">Date</span>
              <input
                type="date"
                required
                value={diaryDate}
                onChange={(e) => setDiaryDate(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">Subject / Category</span>
              <select
                value={diarySubject}
                onChange={(e) => setDiarySubject(e.target.value as DiarySubject)}
                className={inputClass}
              >
                {DIARY_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 md:col-span-2">
              <span className="block text-xs font-medium text-slate-400">Classwork Summary</span>
              <textarea
                rows={3}
                required
                value={diarySummary}
                onChange={(e) => setDiarySummary(e.target.value)}
                placeholder="What was covered in class today..."
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5 md:col-span-2">
              <span className="block text-xs font-medium text-slate-400">
                Homework Note (optional)
              </span>
              <input
                type="text"
                value={diaryHomeworkNote}
                onChange={(e) => setDiaryHomeworkNote(e.target.value)}
                placeholder="Short reminder of today's assignment"
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">
                Bring Tomorrow (optional)
              </span>
              <input
                type="text"
                value={diaryBringTomorrow}
                onChange={(e) => setDiaryBringTomorrow(e.target.value)}
                placeholder="e.g., Geometry box, Lab manual"
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">Teacher Name</span>
              <input
                type="text"
                required
                value={diaryTeacher}
                onChange={(e) => setDiaryTeacher(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#1B2F4A]">
            <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={diaryPublished}
                onChange={(e) => setDiaryPublished(e.target.checked)}
                className="w-4 h-4 accent-sky-400"
              />
              Publish immediately
            </label>
            <button
              type="submit"
              disabled={busy}
              className="px-6 py-2.5 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors cursor-pointer"
            >
              {busy ? 'Posting...' : 'Post Diary Entry'}
            </button>
          </div>
        </form>
      )}

      {/* Manage Timetable Form */}
      {subTab === 'timetable' && (
        <div className="space-y-6 max-w-4xl">
          <form
            onSubmit={(e) => void handleTimetableSubmit(e)}
            className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Add or Update Period Slot
              </h2>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSeedTimetable()}
                className="px-3 py-1.5 text-xs font-medium text-sky-300 border border-sky-700/60 hover:bg-sky-950/40 rounded-lg transition-colors cursor-pointer"
              >
                Populate Class 10-A Template
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-400">Class</span>
                <select
                  value={ttClass}
                  onChange={(e) => setTtClass(e.target.value as ClassLevel)}
                  className={inputClass}
                >
                  {CLASS_LEVELS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-400">Section</span>
                <select
                  value={ttSection}
                  onChange={(e) => setTtSection(e.target.value as Section)}
                  className={inputClass}
                >
                  {SECTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-400">Day</span>
                <select
                  value={ttDay}
                  onChange={(e) => setTtDay(e.target.value as DayOfWeek)}
                  className={inputClass}
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-400">Period (1–8)</span>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={ttPeriod}
                  onChange={(e) => setTtPeriod(Number(e.target.value))}
                  className={`${inputClass} tabular-nums`}
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-400">Start Time</span>
                <input
                  type="time"
                  value={ttStart}
                  onChange={(e) => setTtStart(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-400">End Time</span>
                <input
                  type="time"
                  value={ttEnd}
                  onChange={(e) => setTtEnd(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </label>

              <label className="space-y-1.5 sm:col-span-2">
                <span className="block text-xs font-medium text-slate-400">Subject / Activity</span>
                <input
                  type="text"
                  required
                  value={ttSubject}
                  onChange={(e) => setTtSubject(e.target.value)}
                  placeholder="e.g., Mathematics or Lunch Break"
                  className={inputClass}
                />
              </label>

              <label className="space-y-1.5 sm:col-span-2">
                <span className="block text-xs font-medium text-slate-400">Teacher Name</span>
                <input
                  type="text"
                  value={ttTeacher}
                  onChange={(e) => setTtTeacher(e.target.value)}
                  placeholder="e.g., Mr. R. K. Sharma"
                  className={inputClass}
                />
              </label>

              <label className="space-y-1.5 sm:col-span-2">
                <span className="block text-xs font-medium text-slate-400">Room</span>
                <input
                  type="text"
                  value={ttRoom}
                  onChange={(e) => setTtRoom(e.target.value)}
                  placeholder="e.g., Room 204"
                  className={inputClass}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#1B2F4A]">
              <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ttIsBreak}
                  onChange={(e) => setTtIsBreak(e.target.checked)}
                  className="w-4 h-4 accent-sky-400"
                />
                Mark as recess / break period
              </label>

              <button
                type="submit"
                disabled={busy}
                className="px-6 py-2.5 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors cursor-pointer"
              >
                {busy ? 'Saving...' : 'Save Period Slot'}
              </button>
            </div>
          </form>

          {liveTimetable.length > 0 && (
            <div className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#1B2F4A] text-xs font-medium text-slate-400">
                Active Timetable Slots ({liveTimetable.length})
              </div>
              <div className="divide-y divide-[#1B2F4A]/70 max-h-80 overflow-y-auto text-sm">
                {liveTimetable.map((slot) => (
                  <div key={slot.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-medium text-slate-100">{slot.subject}</span>
                      <span className="text-xs text-slate-400 ml-2 tabular-nums">
                        {slot.classLevel} {slot.section} · {slot.dayOfWeek} P{slot.periodNumber} ({slot.startTime}–{slot.endTime})
                      </span>
                    </div>
                    {confirmDeleteId === slot.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDeleteSlot(slot.id)}
                        className="px-2.5 py-1 text-xs font-medium bg-red-600 text-white rounded-md cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(slot.id)}
                        aria-label={`Delete ${slot.dayOfWeek} period ${slot.periodNumber}`}
                        className="p-1.5 text-slate-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Manage Records Tab */}
      {subTab === 'manage' && (
        <div className="space-y-8">
          <section className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1B2F4A] flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-100">
                Uploaded Homework ({liveHomework.length})
              </h2>
            </div>
            {liveHomework.length === 0 ? (
              <p className="p-6 text-sm text-slate-400">
                No live homework uploaded yet. Use the Upload Homework tab or click Load Starter Data above.
              </p>
            ) : (
              <div className="divide-y divide-[#1B2F4A]/70">
                {liveHomework.map((hw) => (
                  <div
                    key={hw.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium text-slate-100">{hw.title}</p>
                      <p className="text-xs text-slate-400 tabular-nums">
                        {hw.classLevel} ({hw.section}) · {hw.subject} · {formatDateDisplay(hw.assignedDate)} · {hw.downloadCount} downloads · {hw.isPublished ? 'Published' : 'Draft'}
                      </p>
                    </div>
                    {confirmDeleteId === hw.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 text-xs text-slate-300 border border-slate-700 rounded-md cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteHomework(hw.id)}
                          className="px-2.5 py-1 text-xs font-medium bg-red-600 text-white rounded-md cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(hw.id)}
                        aria-label={`Delete homework ${hw.title}`}
                        className="p-2 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-800 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1B2F4A]">
              <h2 className="font-display text-base font-semibold text-slate-100">
                Daily Diary Entries ({liveDiary.length})
              </h2>
            </div>
            {liveDiary.length === 0 ? (
              <p className="p-6 text-sm text-slate-400">
                No live diary entries for the currently selected class/date yet.
              </p>
            ) : (
              <div className="divide-y divide-[#1B2F4A]/70">
                {liveDiary.map((entry) => (
                  <div
                    key={entry.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 max-w-2xl">
                      <p className="text-sm font-medium text-slate-100">
                        {entry.subject} — {entry.classLevel} ({entry.section})
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {formatDateDisplay(entry.entryDate)} · {entry.summary}
                      </p>
                    </div>
                    {confirmDeleteId === entry.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 text-xs text-slate-300 border border-slate-700 rounded-md cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteDiary(entry.id)}
                          className="px-2.5 py-1 text-xs font-medium bg-red-600 text-white rounded-md cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(entry.id)}
                        aria-label={`Delete diary entry ${entry.subject}`}
                        className="p-2 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-800 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
