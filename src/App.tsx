/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { AdminView } from './components/AdminView';
import { ChristmasMelodyControl } from './components/ChristmasMelodyControl';
import { ContactSnowflakeWidget } from './components/ContactSnowflakeWidget';
import { DiaryView } from './components/DiaryView';
import { DoubtSolverView } from './components/DoubtSolverView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeworkView } from './components/HomeworkView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SnowfallOverlay } from './components/SnowfallOverlay';
import { TimetableView } from './components/TimetableView';
import { TopHeader } from './components/TopHeader';
import {
  generateDefaultTimetableForClass,
  SAMPLE_DIARY,
  SAMPLE_HOMEWORK,
} from './data/sampleData';
import {
  auth,
  isPrimaryAdminUser,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import {
  checkUserIsAdmin,
  fetchDiaryEntries,
  fetchHomeworkList,
  fetchTimetableSlots,
  incrementHomeworkDownload,
  loadUserPreferences,
  saveUserPreferences,
  subscribeSiteSettings,
} from './services/firestoreService';
import {
  DEFAULT_SITE_SETTINGS,
  type ClassLevel,
  type DiaryEntry,
  type HomeworkItem,
  type PortalTab,
  type Section,
  type SiteSettings,
  type Subject,
  type TimetableSlot,
} from './types';
import { getTodayIso } from './utils/portalLogic';

const DOWNLOADED_STORAGE_KEY = 'vijay_school_downloaded_ids_v1';

function isAdminRoute(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '');
  return clean === '/admin';
}

function readStoredDownloads(): string[] {
  try {
    const raw = localStorage.getItem(DOWNLOADED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function PortalShell() {
  const [activeTab, setActiveTab] = useState<PortalTab>(() =>
    typeof window !== 'undefined' && isAdminRoute(window.location.pathname) ? 'admin' : 'homework'
  );
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [selectedClass, setSelectedClass] = useState<ClassLevel>('Class 10');
  const [selectedSection, setSelectedSection] = useState<Section>('A');
  const [selectedDiaryDate, setSelectedDiaryDate] = useState<string>(getTodayIso());

  const [liveHomework, setLiveHomework] = useState<HomeworkItem[]>([]);
  const [liveDiary, setLiveDiary] = useState<DiaryEntry[]>([]);
  const [liveTimetable, setLiveTimetable] = useState<TimetableSlot[]>([]);

  const [homeworkLoading, setHomeworkLoading] = useState(true);
  const [diaryLoading, setDiaryLoading] = useState(false);
  const [timetableLoading, setTimetableLoading] = useState(false);

  const [downloadedIds, setDownloadedIds] = useState<string[]>(() => readStoredDownloads());
  const [previewDownloadCounts, setPreviewDownloadCounts] = useState<Record<string, number>>({});

  // Cross-tab shortcut for asking AI Tutor about a specific homework sheet
  const [aiSubject, setAiSubject] = useState<Subject>('Mathematics');
  const [aiClass, setAiClass] = useState<ClassLevel>('Class 10');
  const [aiPrefill, setAiPrefill] = useState('');
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    const unsub = subscribeSiteSettings((next) => setSiteSettings(next));
    return () => unsub();
  }, []);

  // Keep /admin route synced with browser history (Back/Forward)
  useEffect(() => {
    const onPopState = () => {
      if (isAdminRoute(window.location.pathname)) {
        setActiveTab('admin');
      } else {
        setActiveTab((prev) => (prev === 'admin' ? 'homework' : prev));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToStudentTab = (tab: Exclude<PortalTab, 'admin'>) => {
    if (typeof window !== 'undefined' && isAdminRoute(window.location.pathname)) {
      window.history.pushState({}, '', '/');
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        const primary = isPrimaryAdminUser(nextUser);
        if (primary) {
          setIsAdmin(true);
        } else {
          const roleDocExists = await checkUserIsAdmin(nextUser.uid);
          setIsAdmin(roleDocExists);
        }
        const prefs = await loadUserPreferences(nextUser.uid);
        if (prefs) {
          setSelectedClass(prefs.preferredClass);
          setSelectedSection(prefs.preferredSection);
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadHomework = useCallback(async () => {
    setHomeworkLoading(true);
    try {
      const list = await fetchHomeworkList(isAdmin);
      setLiveHomework(list);
    } catch {
      setLiveHomework([]);
    } finally {
      setHomeworkLoading(false);
    }
  }, [isAdmin]);

  const loadDiary = useCallback(async () => {
    setDiaryLoading(true);
    try {
      const list = await fetchDiaryEntries(
        selectedClass,
        selectedSection,
        selectedDiaryDate,
        isAdmin
      );
      setLiveDiary(list);
    } catch {
      setLiveDiary([]);
    } finally {
      setDiaryLoading(false);
    }
  }, [selectedClass, selectedSection, selectedDiaryDate, isAdmin]);

  const loadTimetable = useCallback(async () => {
    setTimetableLoading(true);
    try {
      const list = await fetchTimetableSlots(selectedClass, selectedSection, isAdmin);
      setLiveTimetable(list);
    } catch {
      setLiveTimetable([]);
    } finally {
      setTimetableLoading(false);
    }
  }, [selectedClass, selectedSection, isAdmin]);

  useEffect(() => {
    if (!authReady) return;
    void loadHomework();
  }, [authReady, loadHomework]);

  useEffect(() => {
    if (!authReady) return;
    void loadDiary();
  }, [authReady, loadDiary]);

  useEffect(() => {
    if (!authReady) return;
    void loadTimetable();
  }, [authReady, loadTimetable]);

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([loadHomework(), loadDiary(), loadTimetable()]);
  }, [loadHomework, loadDiary, loadTimetable]);

  const handleChangeClass = (nextClass: ClassLevel) => {
    setSelectedClass(nextClass);
    setAiClass(nextClass);
    if (user && user.emailVerified && user.email) {
      void saveUserPreferences(user.uid, user.email, user.displayName || 'Student', {
        preferredClass: nextClass,
        preferredSection: selectedSection,
      }).catch(() => {});
    }
  };

  const handleChangeSection = (nextSection: Section) => {
    setSelectedSection(nextSection);
    if (user && user.emailVerified && user.email) {
      void saveUserPreferences(user.uid, user.email, user.displayName || 'Student', {
        preferredClass: selectedClass,
        preferredSection: nextSection,
      }).catch(() => {});
    }
  };

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in was interrupted. Please try again.');
      }
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
  };

  const handleDownloadHomework = (item: HomeworkItem) => {
    setDownloadedIds((prev) => {
      if (prev.includes(item.id)) return prev;
      const next = [...prev, item.id];
      try {
        localStorage.setItem(DOWNLOADED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });

    if (item.isSample) {
      setPreviewDownloadCounts((prev) => ({
        ...prev,
        [item.id]: (prev[item.id] ?? item.downloadCount) + 1,
      }));
      return;
    }

    if (user && user.emailVerified) {
      setLiveHomework((prev) =>
        prev.map((hw) =>
          hw.id === item.id ? { ...hw, downloadCount: (hw.downloadCount || 0) + 1 } : hw
        )
      );
      void incrementHomeworkDownload(item.id).catch(() => {});
    }
  };

  const handleAskAiAboutHomework = (
    subject: Subject,
    classLevel: ClassLevel,
    question: string
  ) => {
    setAiSubject(subject);
    setAiClass(classLevel);
    setAiPrefill(question);
    navigateToStudentTab('doubt-solver');
  };

  // Decide between live Firestore records vs launch-ready preview catalog
  const isUsingPreviewHomework = liveHomework.length === 0;
  const displayedHomework: HomeworkItem[] = isUsingPreviewHomework
    ? SAMPLE_HOMEWORK.map((item) => ({
        ...item,
        downloadCount: previewDownloadCounts[item.id] ?? item.downloadCount,
      }))
    : liveHomework;

  const isUsingPreviewDiary = liveDiary.length === 0;
  const displayedDiary: DiaryEntry[] = isUsingPreviewDiary
    ? SAMPLE_DIARY.filter(
        (d) =>
          d.classLevel === selectedClass &&
          d.section === selectedSection &&
          d.entryDate === selectedDiaryDate
      )
    : liveDiary;

  const isUsingPreviewTimetable = liveTimetable.length === 0;
  const displayedTimetable: TimetableSlot[] = isUsingPreviewTimetable
    ? generateDefaultTimetableForClass(selectedClass, selectedSection, true)
    : liveTimetable;

  return (
    <div className="relative min-h-screen bg-[#060D18] text-slate-100 flex flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[520px] z-0 bg-[radial-gradient(ellipse_at_top,_rgba(56,189,248,0.14),_rgba(14,165,233,0.04)_45%,_transparent_75%)]"
      />
      <SnowfallOverlay />

      <div className="relative z-10 flex flex-col min-h-screen">
        <TopHeader
          activeTab={activeTab}
          onSelectTab={navigateToStudentTab}
          user={user}
          authLoading={!authReady}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          schoolName={siteSettings.schoolName}
          logoUrl={siteSettings.logoUrl}
        />

        {authError && (
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
            <div className="px-4 py-2.5 rounded-lg bg-red-950/60 border border-red-800/70 text-xs text-red-200 flex items-center justify-between gap-4">
              <span>{authError}</span>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                className="text-red-300 hover:text-white font-medium cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
          {activeTab === 'homework' && (
            <HomeworkView
              items={displayedHomework}
              loading={homeworkLoading && !authReady}
              isUsingPreviewData={isUsingPreviewHomework}
              downloadedIds={downloadedIds}
              onDownloadHomework={handleDownloadHomework}
              onAskAiAboutHomework={handleAskAiAboutHomework}
              preferredClass={selectedClass}
              preferredSection={selectedSection}
              siteSettings={siteSettings}
            />
          )}

          {activeTab === 'diary' && (
            <DiaryView
              entries={displayedDiary}
              loading={diaryLoading}
              isUsingPreviewData={isUsingPreviewDiary}
              selectedClass={selectedClass}
              selectedSection={selectedSection}
              selectedDate={selectedDiaryDate}
              onChangeClass={handleChangeClass}
              onChangeSection={handleChangeSection}
              onChangeDate={setSelectedDiaryDate}
            />
          )}

          {activeTab === 'timetable' && (
            <TimetableView
              slots={displayedTimetable}
              loading={timetableLoading}
              isUsingPreviewData={isUsingPreviewTimetable}
              selectedClass={selectedClass}
              selectedSection={selectedSection}
              onChangeClass={handleChangeClass}
              onChangeSection={handleChangeSection}
            />
          )}

          {activeTab === 'doubt-solver' && (
            <DoubtSolverView
              initialSubject={aiSubject}
              initialClass={aiClass}
              prefillQuestion={aiPrefill}
              onConsumePrefill={() => setAiPrefill('')}
            />
          )}

          {activeTab === 'admin' && (
            <AdminView
              user={user}
              isAdmin={isAdmin}
              onSignIn={() => void handleSignIn()}
              onBackToPortal={() => navigateToStudentTab('homework')}
              liveHomework={liveHomework}
              liveDiary={liveDiary}
              liveTimetable={liveTimetable}
              siteSettings={siteSettings}
              onRefreshAll={handleRefreshAll}
            />
          )}
        </main>

        <footer className="border-t border-[#1B2F4A] py-6 mt-auto bg-[#060D18]/90">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <span>{siteSettings.footerText}</span>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => navigateToStudentTab('homework')}
                className="hover:text-sky-200 transition-colors cursor-pointer"
              >
                Homework
              </button>
              <button
                type="button"
                onClick={() => navigateToStudentTab('diary')}
                className="hover:text-sky-200 transition-colors cursor-pointer"
              >
                Daily Diary
              </button>
              <button
                type="button"
                onClick={() => navigateToStudentTab('timetable')}
                className="hover:text-sky-200 transition-colors cursor-pointer"
              >
                Timetable
              </button>
              <button
                type="button"
                onClick={() => navigateToStudentTab('doubt-solver')}
                className="hover:text-sky-200 transition-colors cursor-pointer"
              >
                AI Tutor
              </button>
            </div>
          </div>
        </footer>
      </div>

      <ChristmasMelodyControl enabled={siteSettings.melodyEnabled} />
      <OfflineIndicator />

      {activeTab !== 'admin' && (
        <ContactSnowflakeWidget
          user={user}
          selectedClass={selectedClass}
          selectedSection={selectedSection}
          onSignIn={() => void handleSignIn()}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalShell />
    </ErrorBoundary>
  );
}
