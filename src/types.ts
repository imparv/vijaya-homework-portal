export const CLASS_LEVELS = [
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
] as const;

export type ClassLevel = (typeof CLASS_LEVELS)[number];

export const SECTIONS = ['A', 'B', 'C', 'D', 'E'] as const;
export type Section = (typeof SECTIONS)[number];

export const HOMEWORK_SECTIONS = ['All Sections', 'A', 'B', 'C', 'D', 'E'] as const;
export type HomeworkSection = (typeof HOMEWORK_SECTIONS)[number];

export const SUBJECTS = [
  'Mathematics',
  'Science',
  'English',
  'Social Studies',
  'Hindi',
  'Computer Science',
  'Physics',
  'Chemistry',
  'Biology',
] as const;
export type Subject = (typeof SUBJECTS)[number];

export const DIARY_SUBJECTS = [...SUBJECTS, 'General Notice'] as const;
export type DiarySubject = (typeof DIARY_SUBJECTS)[number];

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;
export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export type PortalTab = 'homework' | 'diary' | 'timetable' | 'doubt-solver' | 'admin';

export interface HomeworkItem {
  id: string;
  title: string;
  subject: Subject;
  classLevel: ClassLevel;
  section: HomeworkSection;
  assignedDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  instructions: string;
  attachmentName: string;
  attachmentUrl: string;
  downloadCount: number;
  isPublished: boolean;
  uploadedByUid: string;
  uploadedByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isSample?: boolean;
}

export interface DiaryEntry {
  id: string;
  classLevel: ClassLevel;
  section: Section;
  entryDate: string; // YYYY-MM-DD
  subject: DiarySubject;
  summary: string;
  homeworkNote: string;
  bringTomorrow: string;
  teacherName: string;
  isPublished: boolean;
  uploadedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isSample?: boolean;
}

export interface TimetableSlot {
  id: string;
  classLevel: ClassLevel;
  section: Section;
  dayOfWeek: DayOfWeek;
  periodNumber: number;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  subject: string;
  teacherName: string;
  room: string;
  isBreak: boolean;
  isPublished: boolean;
  uploadedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isSample?: boolean;
}

export interface UserPreferences {
  preferredClass: ClassLevel;
  preferredSection: Section;
}

export interface HomeworkFilters {
  classLevel: ClassLevel | 'All Classes';
  section: Section | 'All Sections';
  subject: Subject | 'All Subjects';
  date: string; // '' for all dates, or YYYY-MM-DD
  search: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  subject: Subject;
  classLevel: ClassLevel;
  timestamp: string;
  imagePreview?: string;
}

export interface ContactThread {
  id: string; // equals studentUid
  studentUid: string;
  studentName: string;
  studentEmail: string;
  studentClass: ClassLevel;
  studentSection: Section;
  lastMessage: string;
  lastSenderRole: 'student' | 'admin';
  unreadForAdmin: number;
  unreadForStudent: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  senderRole: 'student' | 'admin';
  text: string;
  createdAt?: unknown;
}

export interface SiteSettings {
  schoolName: string;
  logoUrl: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  footerText: string;
  melodyEnabled: boolean;
  updatedAt?: unknown;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  schoolName: 'Vijay School',
  logoUrl: '/assets/aistudio/image_6040add7.png',
  heroEyebrow: 'Vijay School · Winter Snow Season 2026–27',
  heroTitle: 'Daily homework, organized for every class and section.',
  heroSubtitle:
    "Wishing you a joyful winter season. Download worksheets by subject, date, or class, review today's diary remarks, check your weekly timetable, and ask the AI tutor whenever you need help.",
  heroImageUrl: '/src/assets/images/hero_snowy_library_1797687424762.jpg',
  footerText: "Vijay School · Season's Greetings & Happy Learning",
  melodyEnabled: true,
};


