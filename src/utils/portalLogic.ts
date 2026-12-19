import {
  CLASS_LEVELS,
  DAYS_OF_WEEK,
  DIARY_SUBJECTS,
  HOMEWORK_SECTIONS,
  SECTIONS,
  SUBJECTS,
  type ClassLevel,
  type DayOfWeek,
  type DiaryEntry,
  type DiarySubject,
  type HomeworkFilters,
  type HomeworkItem,
  type HomeworkSection,
  type Section,
  type Subject,
  type TimetableSlot,
} from '../types';

export const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const TIME_REGEX = /^[0-9]{2}:[0-9]{2}$/;
export const HTTPS_URL_REGEX = /^https:\/\/[^\s]+$/;

export const LIMITS = {
  homeworkTitleMin: 2,
  homeworkTitleMax: 140,
  homeworkInstructionsMin: 4,
  homeworkInstructionsMax: 15000,
  attachmentNameMax: 120,
  attachmentUrlMax: 500,
  teacherNameMax: 80,
  diarySummaryMin: 2,
  diarySummaryMax: 600,
  diaryHomeworkNoteMax: 800,
  diaryBringTomorrowMax: 300,
  timetableSubjectMax: 60,
  timetableRoomMax: 40,
} as const;

export function getTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getOffsetDateIso(daysOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateDisplay(isoDate: string): string {
  if (!DATE_REGEX.test(isoDate)) return isoDate;
  const [year, month, day] = isoDate.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(day).padStart(2, '0')} ${months[month - 1] ?? ''} ${year}`;
}

export function isValidSafeHttpsUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed === '') return true;
  if (trimmed.length > LIMITS.attachmentUrlMax) return false;
  return HTTPS_URL_REGEX.test(trimmed);
}

export function safeSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'vijay-school';
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateHomeworkDraft(input: {
  title: string;
  subject: string;
  classLevel: string;
  section: string;
  assignedDate: string;
  dueDate: string;
  instructions: string;
  attachmentName: string;
  attachmentUrl: string;
  uploadedByName: string;
}): ValidationResult {
  const title = input.title.trim();
  if (title.length < LIMITS.homeworkTitleMin || title.length > LIMITS.homeworkTitleMax) {
    return { valid: false, error: 'Title must be between 2 and 140 characters.' };
  }
  if (!SUBJECTS.includes(input.subject as Subject)) {
    return { valid: false, error: 'Please select a valid subject.' };
  }
  if (!CLASS_LEVELS.includes(input.classLevel as ClassLevel)) {
    return { valid: false, error: 'Please select a valid class.' };
  }
  if (!HOMEWORK_SECTIONS.includes(input.section as HomeworkSection)) {
    return { valid: false, error: 'Please select a valid section.' };
  }
  if (!DATE_REGEX.test(input.assignedDate) || !DATE_REGEX.test(input.dueDate)) {
    return { valid: false, error: 'Assigned and due dates must use YYYY-MM-DD format.' };
  }
  if (input.dueDate < input.assignedDate) {
    return { valid: false, error: 'Due date cannot be earlier than the assigned date.' };
  }
  const instructions = input.instructions.trim();
  if (
    instructions.length < LIMITS.homeworkInstructionsMin ||
    instructions.length > LIMITS.homeworkInstructionsMax
  ) {
    return {
      valid: false,
      error: `Instructions must be between ${LIMITS.homeworkInstructionsMin} and ${LIMITS.homeworkInstructionsMax.toLocaleString()} characters.`,
    };
  }
  if (input.attachmentName.trim().length > LIMITS.attachmentNameMax) {
    return { valid: false, error: 'Attachment name must be 120 characters or fewer.' };
  }
  if (!isValidSafeHttpsUrl(input.attachmentUrl)) {
    return {
      valid: false,
      error: 'External attachment link must start with https:// (or be left blank).',
    };
  }
  if (input.uploadedByName.trim().length < 1 || input.uploadedByName.trim().length > LIMITS.teacherNameMax) {
    return { valid: false, error: 'Teacher or admin name is required (max 80 characters).' };
  }
  return { valid: true };
}

export function validateDiaryDraft(input: {
  classLevel: string;
  section: string;
  entryDate: string;
  subject: string;
  summary: string;
  homeworkNote: string;
  bringTomorrow: string;
  teacherName: string;
}): ValidationResult {
  if (!CLASS_LEVELS.includes(input.classLevel as ClassLevel)) {
    return { valid: false, error: 'Please select a valid class.' };
  }
  if (!SECTIONS.includes(input.section as Section)) {
    return { valid: false, error: 'Please select a valid section (A to E).' };
  }
  if (!DATE_REGEX.test(input.entryDate)) {
    return { valid: false, error: 'Date must use YYYY-MM-DD format.' };
  }
  if (!DIARY_SUBJECTS.includes(input.subject as DiarySubject)) {
    return { valid: false, error: 'Please select a valid subject.' };
  }
  const summary = input.summary.trim();
  if (summary.length < LIMITS.diarySummaryMin || summary.length > LIMITS.diarySummaryMax) {
    return { valid: false, error: 'Classwork summary must be between 2 and 600 characters.' };
  }
  if (input.homeworkNote.trim().length > LIMITS.diaryHomeworkNoteMax) {
    return { valid: false, error: 'Homework note must be 800 characters or fewer.' };
  }
  if (input.bringTomorrow.trim().length > LIMITS.diaryBringTomorrowMax) {
    return { valid: false, error: 'Bring tomorrow note must be 300 characters or fewer.' };
  }
  if (input.teacherName.trim().length < 1 || input.teacherName.trim().length > LIMITS.teacherNameMax) {
    return { valid: false, error: 'Teacher name is required (max 80 characters).' };
  }
  return { valid: true };
}

export function validateTimetableSlotDraft(input: {
  classLevel: string;
  section: string;
  dayOfWeek: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacherName: string;
  room: string;
}): ValidationResult {
  if (!CLASS_LEVELS.includes(input.classLevel as ClassLevel)) {
    return { valid: false, error: 'Please select a valid class.' };
  }
  if (!SECTIONS.includes(input.section as Section)) {
    return { valid: false, error: 'Please select a valid section.' };
  }
  if (!DAYS_OF_WEEK.includes(input.dayOfWeek as DayOfWeek)) {
    return { valid: false, error: 'Please select a valid day of the week.' };
  }
  if (!Number.isInteger(input.periodNumber) || input.periodNumber < 1 || input.periodNumber > 8) {
    return { valid: false, error: 'Period number must be an integer between 1 and 8.' };
  }
  if (!TIME_REGEX.test(input.startTime) || !TIME_REGEX.test(input.endTime)) {
    return { valid: false, error: 'Times must use 24-hour HH:MM format.' };
  }
  if (input.endTime <= input.startTime) {
    return { valid: false, error: 'End time must be later than start time.' };
  }
  const subject = input.subject.trim();
  if (subject.length < 1 || subject.length > LIMITS.timetableSubjectMax) {
    return { valid: false, error: 'Subject or activity name must be 1 to 60 characters.' };
  }
  if (input.teacherName.trim().length > LIMITS.teacherNameMax) {
    return { valid: false, error: 'Teacher name must be 80 characters or fewer.' };
  }
  if (input.room.trim().length > LIMITS.timetableRoomMax) {
    return { valid: false, error: 'Room label must be 40 characters or fewer.' };
  }
  return { valid: true };
}

export function filterHomework(items: HomeworkItem[], filters: HomeworkFilters): HomeworkItem[] {
  const query = filters.search.trim().toLowerCase();
  return items
    .filter((item) => {
      if (filters.classLevel !== 'All Classes' && item.classLevel !== filters.classLevel) {
        return false;
      }
      if (
        filters.section !== 'All Sections' &&
        item.section !== 'All Sections' &&
        item.section !== filters.section
      ) {
        return false;
      }
      if (filters.subject !== 'All Subjects' && item.subject !== filters.subject) {
        return false;
      }
      if (filters.date && item.assignedDate !== filters.date) {
        return false;
      }
      if (query) {
        const haystack = [
          item.title,
          item.subject,
          item.classLevel,
          item.section,
          item.instructions,
          item.uploadedByName,
          item.attachmentName,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.assignedDate !== b.assignedDate) {
        return b.assignedDate.localeCompare(a.assignedDate);
      }
      return a.title.localeCompare(b.title);
    });
}

export interface BreakdownStat {
  label: string;
  count: number;
  downloads: number;
}

export function buildSubjectBreakdown(items: HomeworkItem[]): BreakdownStat[] {
  const map = new Map<string, { count: number; downloads: number }>();
  for (const item of items) {
    const prev = map.get(item.subject) ?? { count: 0, downloads: 0 };
    map.set(item.subject, {
      count: prev.count + 1,
      downloads: prev.downloads + (item.downloadCount || 0),
    });
  }
  return Array.from(map.entries())
    .map(([label, stat]) => ({ label, ...stat }))
    .sort((a, b) => b.count - a.count || b.downloads - a.downloads || a.label.localeCompare(b.label));
}

export function buildClassBreakdown(items: HomeworkItem[]): BreakdownStat[] {
  const map = new Map<string, { count: number; downloads: number }>();
  for (const cls of CLASS_LEVELS) {
    map.set(cls, { count: 0, downloads: 0 });
  }
  for (const item of items) {
    const prev = map.get(item.classLevel) ?? { count: 0, downloads: 0 };
    map.set(item.classLevel, {
      count: prev.count + 1,
      downloads: prev.downloads + (item.downloadCount || 0),
    });
  }
  return CLASS_LEVELS.map((cls) => ({
    label: cls,
    ...(map.get(cls) ?? { count: 0, downloads: 0 }),
  }));
}

export function groupHomeworkByDate(items: HomeworkItem[]): Array<{ date: string; items: HomeworkItem[] }> {
  const map = new Map<string, HomeworkItem[]>();
  for (const item of items) {
    const list = map.get(item.assignedDate) ?? [];
    list.push(item);
    map.set(item.assignedDate, list);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, list]) => ({ date, items: list }));
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateHomeworkText(item: HomeworkItem): string {
  const lines = [
    '================================================',
    '            VIJAY SCHOOL — DAILY HOMEWORK',
    '================================================',
    '',
    `Title         : ${item.title}`,
    `Class         : ${item.classLevel} (${item.section})`,
    `Subject       : ${item.subject}`,
    `Assigned Date : ${formatDateDisplay(item.assignedDate)}`,
    `Due Date      : ${formatDateDisplay(item.dueDate)}`,
    `Faculty       : ${item.uploadedByName}`,
    '',
    '------------------------------------------------',
    'INSTRUCTIONS & ASSIGNMENT SHEET',
    '------------------------------------------------',
    '',
    item.instructions,
  ];
  if (item.attachmentUrl && isValidSafeHttpsUrl(item.attachmentUrl)) {
    lines.push('', 'Reference Attachment:', `${item.attachmentName || 'Download Link'}: ${item.attachmentUrl}`);
  }
  lines.push('', '------------------------------------------------', 'Generated via Vijay School Portal');
  return lines.join('\n');
}

export function generateHomeworkHtmlWorksheet(item: HomeworkItem): string {
  const attachmentSection =
    item.attachmentUrl && isValidSafeHttpsUrl(item.attachmentUrl)
      ? `<p style="margin-top:20px;padding:12px 16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;">
          <strong>Reference Attachment:</strong>
          <a href="${escapeHtml(item.attachmentUrl)}" target="_blank" rel="noopener noreferrer" style="color:#1d4ed8;">
            ${escapeHtml(item.attachmentName || item.attachmentUrl)}
          </a>
        </p>`
      : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(item.title)} — Vijay School</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; max-width: 780px; margin: 32px auto; padding: 0 24px; line-height: 1.6; }
    header { border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; }
    h1 { font-size: 24px; margin: 0 0 6px; }
    .meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 24px; font-size: 14px; background: #f8fafc; padding: 14px 16px; border: 1px solid #e2e8f0; border-radius: 6px; margin-bottom: 24px; }
    .content { white-space: pre-wrap; font-size: 15px; }
    footer { margin-top: 40px; padding-top: 12px; border-top: 1px solid #cbd5e1; font-size: 12px; color: #475569; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <header>
    <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#475569;">Vijay School — Official Homework Sheet</div>
    <h1>${escapeHtml(item.title)}</h1>
  </header>
  <div class="meta">
    <div><strong>Class &amp; Section:</strong> ${escapeHtml(item.classLevel)} (${escapeHtml(item.section)})</div>
    <div><strong>Subject:</strong> ${escapeHtml(item.subject)}</div>
    <div><strong>Assigned:</strong> ${escapeHtml(formatDateDisplay(item.assignedDate))}</div>
    <div><strong>Due Date:</strong> ${escapeHtml(formatDateDisplay(item.dueDate))}</div>
    <div><strong>Uploaded By:</strong> ${escapeHtml(item.uploadedByName)}</div>
  </div>
  <section class="content">${escapeHtml(item.instructions)}</section>
  ${attachmentSection}
  <footer>
    <span>Vijay School Portal · Complete neatly in your subject notebook before the due date.</span>
  </footer>
</body>
</html>`;
}

export function generateDiaryDownloadText(
  entries: DiaryEntry[],
  classLevel: ClassLevel,
  section: Section,
  entryDate: string
): string {
  const lines = [
    '================================================',
    '             VIJAY SCHOOL — DAILY DIARY',
    '================================================',
    `Class & Section : ${classLevel} - ${section}`,
    `Date            : ${formatDateDisplay(entryDate)}`,
    '------------------------------------------------',
    '',
  ];
  if (entries.length === 0) {
    lines.push('No diary entries recorded for this selection.');
  } else {
    for (const entry of entries) {
      lines.push(`[${entry.subject}] (${entry.teacherName})`);
      lines.push(`Classwork : ${entry.summary}`);
      if (entry.homeworkNote) lines.push(`Homework  : ${entry.homeworkNote}`);
      if (entry.bringTomorrow) lines.push(`Bring     : ${entry.bringTomorrow}`);
      lines.push('');
    }
  }
  lines.push('------------------------------------------------', 'Parent / Guardian Signature: ___________________');
  return lines.join('\n');
}

function escapeCsvCell(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function generateTimetableCsv(
  slots: TimetableSlot[],
  classLevel: ClassLevel,
  section: Section
): string {
  const header = ['Day', 'Period', 'Start Time', 'End Time', 'Subject', 'Teacher', 'Room'].join(',');
  const sorted = [...slots].sort((a, b) => {
    const dayDiff = DAYS_OF_WEEK.indexOf(a.dayOfWeek) - DAYS_OF_WEEK.indexOf(b.dayOfWeek);
    if (dayDiff !== 0) return dayDiff;
    return a.periodNumber - b.periodNumber;
  });
  const rows = sorted.map((s) =>
    [
      s.dayOfWeek,
      s.isBreak ? 'Break' : `Period ${s.periodNumber}`,
      s.startTime,
      s.endTime,
      s.subject,
      s.teacherName || '-',
      s.room || '-',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [`# Vijay School Timetable — ${classLevel} Section ${section}`, header, ...rows].join('\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const CONTACT_MESSAGE_MAX = 1200;

export function validateContactMessage(text: string): ValidationResult {
  const trimmed = text.trim();
  if (trimmed.length < 1) {
    return { valid: false, error: 'Please enter a message before sending.' };
  }
  if (trimmed.length > CONTACT_MESSAGE_MAX) {
    return {
      valid: false,
      error: `Messages must be ${CONTACT_MESSAGE_MAX} characters or fewer.`,
    };
  }
  return { valid: true };
}

export function buildSectionBreakdown(items: HomeworkItem[]): BreakdownStat[] {
  return SECTIONS.map((sec) => {
    const matching = items.filter((item) => item.section === sec || item.section === 'All Sections');
    const direct = items.filter((item) => item.section === sec);
    return {
      label: `Section ${sec}`,
      count: matching.length,
      downloads: direct.reduce((sum, item) => sum + (item.downloadCount || 0), 0),
    };
  });
}

export interface DailyTrendPoint {
  date: string;
  label: string;
  uploads: number;
  downloads: number;
}

export function buildLast7DaysHomeworkTrend(items: HomeworkItem[]): DailyTrendPoint[] {
  const points: DailyTrendPoint[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const date = getOffsetDateIso(offset);
    const [year, month, day] = date.split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dayItems = items.filter((item) => item.assignedDate === date);
    points.push({
      date,
      label: `${day} ${months[(month || 1) - 1] ?? ''}`,
      uploads: dayItems.length,
      downloads: dayItems.reduce((sum, item) => sum + (item.downloadCount || 0), 0),
    });
  }
  return points;
}

export interface AdminProgressMetrics {
  publishedHomework: number;
  draftHomework: number;
  totalDownloads: number;
  uploadedToday: number;
  activeClassesCount: number;
  classCoveragePct: number;
  activeSubjectsCount: number;
  diaryCount: number;
  timetableCount: number;
  avgDownloadsPerSheet: number;
}

export function buildAdminProgressMetrics(
  homework: HomeworkItem[],
  diaryCount: number,
  timetableCount: number,
  todayIso: string = getTodayIso()
): AdminProgressMetrics {
  const published = homework.filter((h) => h.isPublished);
  const drafts = homework.filter((h) => !h.isPublished);
  const totalDownloads = homework.reduce((sum, h) => sum + (h.downloadCount || 0), 0);
  const uploadedToday = homework.filter((h) => h.assignedDate === todayIso).length;
  const activeClasses = new Set(published.map((h) => h.classLevel));
  const activeSubjects = new Set(published.map((h) => h.subject));
  const classCoveragePct =
    CLASS_LEVELS.length > 0 ? Math.round((activeClasses.size / CLASS_LEVELS.length) * 100) : 0;
  const avgDownloadsPerSheet =
    published.length > 0 ? Math.round((totalDownloads / published.length) * 10) / 10 : 0;

  return {
    publishedHomework: published.length,
    draftHomework: drafts.length,
    totalDownloads,
    uploadedToday,
    activeClassesCount: activeClasses.size,
    classCoveragePct,
    activeSubjectsCount: activeSubjects.size,
    diaryCount,
    timetableCount,
    avgDownloadsPerSheet,
  };
}

export const SITE_IMAGE_MAX_LEN = 180_000;

export function isValidSafeImageSrc(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > SITE_IMAGE_MAX_LEN) return false;
  if (/^https:\/\/[^\s]+$/.test(trimmed)) return true;
  if (/^\/[a-zA-Z0-9_./\-]+$/.test(trimmed) && !trimmed.includes('..')) return true;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return true;
  return false;
}

export function validateSiteSettingsDraft(input: {
  schoolName: string;
  logoUrl: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  footerText: string;
}): ValidationResult {
  const schoolName = input.schoolName.trim();
  if (schoolName.length < 2 || schoolName.length > 60) {
    return { valid: false, error: 'School name must be between 2 and 60 characters.' };
  }
  if (!isValidSafeImageSrc(input.logoUrl)) {
    return {
      valid: false,
      error: 'Logo must be a valid https:// URL, local /assets path, or small uploaded PNG/JPG/WebP image.',
    };
  }
  const eyebrow = input.heroEyebrow.trim();
  if (eyebrow.length < 2 || eyebrow.length > 120) {
    return { valid: false, error: 'Hero top label must be between 2 and 120 characters.' };
  }
  const title = input.heroTitle.trim();
  if (title.length < 4 || title.length > 140) {
    return { valid: false, error: 'Hero headline must be between 4 and 140 characters.' };
  }
  const subtitle = input.heroSubtitle.trim();
  if (subtitle.length < 4 || subtitle.length > 420) {
    return { valid: false, error: 'Hero description must be between 4 and 420 characters.' };
  }
  if (!isValidSafeImageSrc(input.heroImageUrl)) {
    return {
      valid: false,
      error: 'Banner background must be a valid https:// URL, local /assets path, or small uploaded PNG/JPG/WebP image.',
    };
  }
  const footerText = input.footerText.trim();
  if (footerText.length < 2 || footerText.length > 140) {
    return { valid: false, error: 'Footer text must be between 2 and 140 characters.' };
  }
  return { valid: true };
}


