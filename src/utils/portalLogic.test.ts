import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAdminProgressMetrics,
  buildClassBreakdown,
  buildLast7DaysHomeworkTrend,
  buildSectionBreakdown,
  buildSubjectBreakdown,
  escapeHtml,
  filterHomework,
  formatDateDisplay,
  generateDiaryDownloadText,
  generateHomeworkHtmlWorksheet,
  generateHomeworkText,
  generateTimetableCsv,
  groupHomeworkByDate,
  isValidSafeHttpsUrl,
  isValidSafeImageSrc,
  validateContactMessage,
  validateDiaryDraft,
  validateHomeworkDraft,
  validateSiteSettingsDraft,
  validateTimetableSlotDraft,
} from './portalLogic';
import type { DiaryEntry, HomeworkItem, TimetableSlot } from '../types';

const sampleHomework: HomeworkItem[] = [
  {
    id: 'hw-1',
    title: 'Quadratic Equations Practice Set 4.2',
    subject: 'Mathematics',
    classLevel: 'Class 10',
    section: 'A',
    assignedDate: '2026-12-19',
    dueDate: '2026-12-21',
    instructions: 'Solve questions 1 to 10 in your fair notebook.',
    attachmentName: '',
    attachmentUrl: '',
    downloadCount: 24,
    isPublished: true,
    uploadedByUid: 'admin-1',
    uploadedByName: 'Mr. Sharma',
  },
  {
    id: 'hw-2',
    title: 'Electricity & Ohm Law Numericals',
    subject: 'Science',
    classLevel: 'Class 10',
    section: 'All Sections',
    assignedDate: '2026-12-19',
    dueDate: '2026-12-22',
    instructions: 'Attempt all circuit diagram numericals.',
    attachmentName: 'Formula Sheet',
    attachmentUrl: 'https://example.com/ohm-law.pdf',
    downloadCount: 18,
    isPublished: true,
    uploadedByUid: 'admin-1',
    uploadedByName: 'Ms. Verma',
  },
  {
    id: 'hw-3',
    title: 'Essay on Renewable Energy',
    subject: 'English',
    classLevel: 'Class 8',
    section: 'B',
    assignedDate: '2026-12-18',
    dueDate: '2026-12-20',
    instructions: 'Write 250 words covering solar and wind energy.',
    attachmentName: '',
    attachmentUrl: '',
    downloadCount: 12,
    isPublished: true,
    uploadedByUid: 'admin-1',
    uploadedByName: 'Mrs. Nair',
  },
];

test('isValidSafeHttpsUrl accepts empty and https URLs and rejects unsafe schemes', () => {
  assert.equal(isValidSafeHttpsUrl(''), true);
  assert.equal(isValidSafeHttpsUrl('https://drive.google.com/file/d/123'), true);
  assert.equal(isValidSafeHttpsUrl('javascript:alert(1)'), false);
  assert.equal(isValidSafeHttpsUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isValidSafeHttpsUrl('http://insecure.example.com/file.pdf'), false);
});

test('validateHomeworkDraft accepts valid payloads and catches rule violations', () => {
  const valid = validateHomeworkDraft({
    title: 'Linear Equations Sheet',
    subject: 'Mathematics',
    classLevel: 'Class 9',
    section: 'A',
    assignedDate: '2026-12-19',
    dueDate: '2026-12-21',
    instructions: 'Solve exercise 3.1 completely.',
    attachmentName: '',
    attachmentUrl: '',
    uploadedByName: 'Principal',
  });
  assert.equal(valid.valid, true);

  const badUrl = validateHomeworkDraft({
    title: 'Linear Equations Sheet',
    subject: 'Mathematics',
    classLevel: 'Class 9',
    section: 'A',
    assignedDate: '2026-12-19',
    dueDate: '2026-12-21',
    instructions: 'Solve exercise 3.1 completely.',
    attachmentName: 'Bad',
    attachmentUrl: 'javascript:void(0)',
    uploadedByName: 'Principal',
  });
  assert.equal(badUrl.valid, false);

  const invertedDates = validateHomeworkDraft({
    title: 'Linear Equations Sheet',
    subject: 'Mathematics',
    classLevel: 'Class 9',
    section: 'A',
    assignedDate: '2026-12-22',
    dueDate: '2026-12-21',
    instructions: 'Solve exercise 3.1 completely.',
    attachmentName: '',
    attachmentUrl: '',
    uploadedByName: 'Principal',
  });
  assert.equal(invertedDates.valid, false);
});

test('validateDiaryDraft and validateTimetableSlotDraft enforce constraints', () => {
  assert.equal(
    validateDiaryDraft({
      classLevel: 'Class 10',
      section: 'A',
      entryDate: '2026-12-19',
      subject: 'General Notice',
      summary: 'Parent teacher meeting scheduled for Saturday.',
      homeworkNote: '',
      bringTomorrow: 'Diary signed by parents.',
      teacherName: 'Ms. Rao',
    }).valid,
    true
  );

  assert.equal(
    validateTimetableSlotDraft({
      classLevel: 'Class 10',
      section: 'A',
      dayOfWeek: 'Monday',
      periodNumber: 1,
      startTime: '08:00',
      endTime: '08:45',
      subject: 'Mathematics',
      teacherName: 'Mr. Sharma',
      room: 'Room 204',
    }).valid,
    true
  );

  assert.equal(
    validateTimetableSlotDraft({
      classLevel: 'Class 10',
      section: 'A',
      dayOfWeek: 'Monday',
      periodNumber: 9,
      startTime: '08:00',
      endTime: '08:45',
      subject: 'Mathematics',
      teacherName: 'Mr. Sharma',
      room: 'Room 204',
    }).valid,
    false
  );
});

test('filterHomework matches All Sections for specific section filters and sorts newest first', () => {
  const result = filterHomework(sampleHomework, {
    classLevel: 'Class 10',
    section: 'A',
    subject: 'All Subjects',
    date: '',
    search: '',
  });
  assert.equal(result.length, 2);
  assert.equal(result[0].id, 'hw-2');
  assert.equal(result[1].id, 'hw-1');

  const sectionB = filterHomework(sampleHomework, {
    classLevel: 'Class 10',
    section: 'B',
    subject: 'All Subjects',
    date: '',
    search: '',
  });
  assert.equal(sectionB.length, 1);
  assert.equal(sectionB[0].id, 'hw-2');
});

test('breakdown and date grouping compute accurate totals', () => {
  const subjects = buildSubjectBreakdown(sampleHomework);
  assert.equal(subjects[0].downloads, 24);
  const classes = buildClassBreakdown(sampleHomework);
  const c10 = classes.find((c) => c.label === 'Class 10');
  assert.equal(c10?.count, 2);
  assert.equal(c10?.downloads, 42);

  const grouped = groupHomeworkByDate(sampleHomework);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].date, '2026-12-19');
  assert.equal(grouped[0].items.length, 2);
});

test('download generators escape HTML safely and include expected sections', () => {
  assert.equal(escapeHtml('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
  const html = generateHomeworkHtmlWorksheet({
    ...sampleHomework[0],
    instructions: '<img src=x onerror=alert(1)>',
  });
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes('&lt;img src=x'));

  const text = generateHomeworkText(sampleHomework[1]);
  assert.ok(text.includes('VIJAY SCHOOL'));
  assert.ok(text.includes('https://example.com/ohm-law.pdf'));

  const diaryEntries: DiaryEntry[] = [
    {
      id: 'd-1',
      classLevel: 'Class 10',
      section: 'A',
      entryDate: '2026-12-19',
      subject: 'Science',
      summary: 'Completed Ohm Law lab.',
      homeworkNote: 'Complete worksheet.',
      bringTomorrow: 'Lab coat',
      teacherName: 'Ms. Verma',
      isPublished: true,
      uploadedByUid: 'admin-1',
    },
  ];
  const diaryText = generateDiaryDownloadText(diaryEntries, 'Class 10', 'A', '2026-12-19');
  assert.ok(diaryText.includes('Lab coat'));
  assert.equal(formatDateDisplay('2026-12-19'), '19 Dec 2026');

  const slots: TimetableSlot[] = [
    {
      id: 't-1',
      classLevel: 'Class 10',
      section: 'A',
      dayOfWeek: 'Monday',
      periodNumber: 1,
      startTime: '08:00',
      endTime: '08:45',
      subject: 'Mathematics',
      teacherName: 'Mr. Sharma',
      room: '204',
      isBreak: false,
      isPublished: true,
      uploadedByUid: 'admin-1',
    },
  ];
  const csv = generateTimetableCsv(slots, 'Class 10', 'A');
  assert.ok(csv.includes('Monday,Period 1,08:00,08:45,Mathematics,Mr. Sharma,204'));
});

test('sections D and E are valid and dashboard metrics compute accurately', () => {
  assert.equal(
    validateHomeworkDraft({
      title: 'Section E Physics Worksheet',
      subject: 'Physics',
      classLevel: 'Class 11',
      section: 'E',
      assignedDate: '2026-12-19',
      dueDate: '2026-12-21',
      instructions: 'Complete numericals 1 to 5.',
      attachmentName: '',
      attachmentUrl: '',
      uploadedByName: 'Parv',
    }).valid,
    true
  );

  assert.equal(
    validateDiaryDraft({
      classLevel: 'Class 8',
      section: 'D',
      entryDate: '2026-12-19',
      subject: 'Mathematics',
      summary: 'Completed chapter revision.',
      homeworkNote: '',
      bringTomorrow: 'Graph book',
      teacherName: 'Parv',
    }).valid,
    true
  );

  assert.equal(validateContactMessage('   ').valid, false);
  assert.equal(validateContactMessage('Hello Parv, please upload Class 10 E maths notes.').valid, true);
  assert.equal(validateContactMessage('a'.repeat(1201)).valid, false);

  const sectionStats = buildSectionBreakdown(sampleHomework);
  assert.equal(sectionStats.length, 5);
  assert.equal(sectionStats[0].label, 'Section A');
  assert.equal(sectionStats[4].label, 'Section E');
  // Section E matches the All Sections item (hw-2)
  assert.equal(sectionStats[4].count, 1);

  const trend = buildLast7DaysHomeworkTrend(sampleHomework);
  assert.equal(trend.length, 7);

  const metrics = buildAdminProgressMetrics(sampleHomework, 4, 48, '2026-12-19');
  assert.equal(metrics.publishedHomework, 3);
  assert.equal(metrics.totalDownloads, 54);
  assert.equal(metrics.uploadedToday, 2);
  assert.equal(metrics.diaryCount, 4);
  assert.equal(metrics.timetableCount, 48);
});

test('site settings image and text validation accept safe values and reject unsafe URLs', () => {
  assert.equal(isValidSafeImageSrc('/assets/aistudio/image_6040add7.png'), true);
  assert.equal(isValidSafeImageSrc('https://example.com/logo.png'), true);
  assert.equal(isValidSafeImageSrc('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isValidSafeImageSrc('javascript:alert(1)'), false);
  assert.equal(isValidSafeImageSrc('/../secret.png'), false);

  assert.equal(
    validateSiteSettingsDraft({
      schoolName: 'Vijay School',
      logoUrl: '/assets/aistudio/image_6040add7.png',
      heroEyebrow: 'Winter Season 2026',
      heroTitle: 'Daily homework hub.',
      heroSubtitle: 'Download sheets and ask doubts easily.',
      heroImageUrl: '/src/assets/images/hero_snowy_library_1797687424762.jpg',
      footerText: 'Vijay School Portal',
    }).valid,
    true
  );

  assert.equal(
    validateSiteSettingsDraft({
      schoolName: 'Vijay School',
      logoUrl: 'javascript:evil()',
      heroEyebrow: 'Winter',
      heroTitle: 'Daily homework hub.',
      heroSubtitle: 'Download sheets and ask doubts easily.',
      heroImageUrl: '/src/assets/images/hero_snowy_library_1797687424762.jpg',
      footerText: 'Vijay School Portal',
    }).valid,
    false
  );
});


