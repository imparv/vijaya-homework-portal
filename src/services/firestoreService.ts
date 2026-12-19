import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  SAMPLE_DIARY,
  SAMPLE_HOMEWORK,
  SAMPLE_TIMETABLE_10A,
} from '../data/sampleData';
import {
  DEFAULT_SITE_SETTINGS,
  type ClassLevel,
  type ContactChatMessage,
  type ContactThread,
  type DiaryEntry,
  type HomeworkItem,
  type Section,
  type SiteSettings,
  type TimetableSlot,
  type UserPreferences,
} from '../types';

export async function checkUserIsAdmin(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchHomeworkList(isAdmin: boolean): Promise<HomeworkItem[]> {
  const colPath = 'homework';
  try {
    const q = isAdmin
      ? query(collection(db, colPath), limit(150))
      : query(collection(db, colPath), where('isPublished', '==', true), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<HomeworkItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function createHomework(
  data: Omit<HomeworkItem, 'id' | 'downloadCount' | 'createdAt' | 'updatedAt' | 'isSample'>
): Promise<string> {
  const colPath = 'homework';
  try {
    const ref = await addDoc(collection(db, colPath), {
      title: data.title.trim(),
      subject: data.subject,
      classLevel: data.classLevel,
      section: data.section,
      assignedDate: data.assignedDate,
      dueDate: data.dueDate,
      instructions: data.instructions.trim(),
      attachmentName: data.attachmentName.trim(),
      attachmentUrl: data.attachmentUrl.trim(),
      downloadCount: 0,
      isPublished: data.isPublished,
      uploadedByUid: data.uploadedByUid,
      uploadedByName: data.uploadedByName.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colPath);
  }
}

export async function removeHomework(id: string): Promise<void> {
  const path = `homework/${id}`;
  try {
    await deleteDoc(doc(db, 'homework', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function incrementHomeworkDownload(id: string): Promise<void> {
  const path = `homework/${id}`;
  try {
    await updateDoc(doc(db, 'homework', id), {
      downloadCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchDiaryEntries(
  classLevel: ClassLevel,
  section: Section,
  entryDate: string,
  isAdmin: boolean
): Promise<DiaryEntry[]> {
  const colPath = 'diaryEntries';
  try {
    const constraints = [
      where('classLevel', '==', classLevel),
      where('section', '==', section),
      where('entryDate', '==', entryDate),
      limit(40),
    ];
    if (!isAdmin) {
      constraints.push(where('isPublished', '==', true));
    }
    const q = query(collection(db, colPath), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<DiaryEntry, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function createDiaryEntry(
  data: Omit<DiaryEntry, 'id' | 'createdAt' | 'updatedAt' | 'isSample'>
): Promise<string> {
  const colPath = 'diaryEntries';
  try {
    const ref = await addDoc(collection(db, colPath), {
      classLevel: data.classLevel,
      section: data.section,
      entryDate: data.entryDate,
      subject: data.subject,
      summary: data.summary.trim(),
      homeworkNote: data.homeworkNote.trim(),
      bringTomorrow: data.bringTomorrow.trim(),
      teacherName: data.teacherName.trim(),
      isPublished: data.isPublished,
      uploadedByUid: data.uploadedByUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colPath);
  }
}

export async function removeDiaryEntry(id: string): Promise<void> {
  const path = `diaryEntries/${id}`;
  try {
    await deleteDoc(doc(db, 'diaryEntries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchTimetableSlots(
  classLevel: ClassLevel,
  section: Section,
  isAdmin: boolean
): Promise<TimetableSlot[]> {
  const colPath = 'timetables';
  try {
    const constraints = [
      where('classLevel', '==', classLevel),
      where('section', '==', section),
      limit(60),
    ];
    if (!isAdmin) {
      constraints.push(where('isPublished', '==', true));
    }
    const q = query(collection(db, colPath), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<TimetableSlot, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function upsertTimetableSlot(
  slotId: string,
  data: Omit<TimetableSlot, 'id' | 'createdAt' | 'updatedAt' | 'isSample'>
): Promise<void> {
  const path = `timetables/${slotId}`;
  try {
    const ref = doc(db, 'timetables', slotId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        classLevel: data.classLevel,
        section: data.section,
        dayOfWeek: data.dayOfWeek,
        periodNumber: data.periodNumber,
        startTime: data.startTime,
        endTime: data.endTime,
        subject: data.subject.trim(),
        teacherName: data.teacherName.trim(),
        room: data.room.trim(),
        isBreak: data.isBreak,
        isPublished: data.isPublished,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        classLevel: data.classLevel,
        section: data.section,
        dayOfWeek: data.dayOfWeek,
        periodNumber: data.periodNumber,
        startTime: data.startTime,
        endTime: data.endTime,
        subject: data.subject.trim(),
        teacherName: data.teacherName.trim(),
        room: data.room.trim(),
        isBreak: data.isBreak,
        isPublished: data.isPublished,
        uploadedByUid: data.uploadedByUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeTimetableSlot(id: string): Promise<void> {
  const path = `timetables/${id}`;
  try {
    await deleteDoc(doc(db, 'timetables', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserPreferences(uid: string): Promise<UserPreferences | null> {
  const path = `users/${uid}/private/profile`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      preferredClass: data.preferredClass as ClassLevel,
      preferredSection: data.preferredSection as Section,
    };
  } catch {
    return null;
  }
}

export async function saveUserPreferences(
  uid: string,
  email: string,
  displayName: string,
  prefs: UserPreferences
): Promise<void> {
  const path = `users/${uid}/private/profile`;
  try {
    const ref = doc(db, 'users', uid, 'private', 'profile');
    await setDoc(ref, {
      uid,
      email: email.slice(0, 160),
      displayName: (displayName || 'Student').slice(0, 80),
      preferredClass: prefs.preferredClass,
      preferredSection: prefs.preferredSection,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedSampleSchoolData(adminUid: string): Promise<number> {
  try {
    const batch = writeBatch(db);
    let written = 0;

    for (const item of SAMPLE_HOMEWORK.slice(0, 5)) {
      const id = item.id.replace('sample-', 'vs-');
      const ref = doc(db, 'homework', id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        batch.set(ref, {
          title: item.title,
          subject: item.subject,
          classLevel: item.classLevel,
          section: item.section,
          assignedDate: item.assignedDate,
          dueDate: item.dueDate,
          instructions: item.instructions,
          attachmentName: item.attachmentName,
          attachmentUrl: item.attachmentUrl,
          downloadCount: 0,
          isPublished: true,
          uploadedByUid: adminUid,
          uploadedByName: item.uploadedByName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        written += 1;
      }
    }

    for (const entry of SAMPLE_DIARY.slice(0, 4)) {
      const id = entry.id.replace('sample-', 'vs-');
      const ref = doc(db, 'diaryEntries', id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        batch.set(ref, {
          classLevel: entry.classLevel,
          section: entry.section,
          entryDate: entry.entryDate,
          subject: entry.subject,
          summary: entry.summary,
          homeworkNote: entry.homeworkNote,
          bringTomorrow: entry.bringTomorrow,
          teacherName: entry.teacherName,
          isPublished: true,
          uploadedByUid: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        written += 1;
      }
    }

    if (written > 0) {
      await batch.commit();
    }
    return written;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'homework/diaryEntries');
  }
}

export async function seedClass10ATimetable(adminUid: string): Promise<number> {
  try {
    const batch = writeBatch(db);
    let written = 0;
    for (const slot of SAMPLE_TIMETABLE_10A) {
      const id = slot.id.replace('sample-', 'vs-');
      const ref = doc(db, 'timetables', id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        batch.set(ref, {
          classLevel: slot.classLevel,
          section: slot.section,
          dayOfWeek: slot.dayOfWeek,
          periodNumber: slot.periodNumber,
          startTime: slot.startTime,
          endTime: slot.endTime,
          subject: slot.subject,
          teacherName: slot.teacherName,
          room: slot.room,
          isBreak: slot.isBreak,
          isPublished: true,
          uploadedByUid: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        written += 1;
      }
    }
    if (written > 0) {
      await batch.commit();
    }
    return written;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'timetables');
  }
}

export async function fetchAllDiaryEntriesForAdmin(): Promise<DiaryEntry[]> {
  const colPath = 'diaryEntries';
  try {
    const q = query(collection(db, colPath), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<DiaryEntry, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function fetchAllTimetableSlotsForAdmin(): Promise<TimetableSlot[]> {
  const colPath = 'timetables';
  try {
    const q = query(collection(db, colPath), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<TimetableSlot, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export function subscribeMyContactThread(
  studentUid: string,
  onData: (thread: ContactThread | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const ref = doc(db, 'contactThreads', studentUid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData({ id: snap.id, ...(snap.data() as Omit<ContactThread, 'id'>) });
    },
    (err) => onError?.(err)
  );
}

export function subscribeAllContactThreads(
  onData: (threads: ContactThread[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'contactThreads'), orderBy('updatedAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ContactThread, 'id'>),
        }))
      );
    },
    (err) => onError?.(err)
  );
}

export function subscribeThreadMessages(
  threadId: string,
  onData: (messages: ContactChatMessage[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'contactThreads', threadId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ContactChatMessage, 'id'>),
        }))
      );
    },
    (err) => onError?.(err)
  );
}

export async function sendStudentContactMessage(params: {
  studentUid: string;
  studentName: string;
  studentEmail: string;
  studentClass: ClassLevel;
  studentSection: Section;
  text: string;
}): Promise<void> {
  const cleanText = params.text.trim();
  const safeName = (params.studentName.trim() || 'Student').slice(0, 80);
  const safeEmail = (params.studentEmail || '').slice(0, 160);
  const preview = cleanText.slice(0, 500);
  const threadRef = doc(db, 'contactThreads', params.studentUid);
  const msgCol = collection(db, 'contactThreads', params.studentUid, 'messages');

  try {
    const snap = await getDoc(threadRef);
    const batch = writeBatch(db);
    if (!snap.exists()) {
      batch.set(threadRef, {
        studentUid: params.studentUid,
        studentName: safeName,
        studentEmail: safeEmail,
        studentClass: params.studentClass,
        studentSection: params.studentSection,
        lastMessage: preview,
        lastSenderRole: 'student',
        unreadForAdmin: 1,
        unreadForStudent: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(threadRef, {
        studentName: safeName,
        studentClass: params.studentClass,
        studentSection: params.studentSection,
        lastMessage: preview,
        lastSenderRole: 'student',
        unreadForAdmin: increment(1),
        unreadForStudent: 0,
        updatedAt: serverTimestamp(),
      });
    }
    const newMsgRef = doc(msgCol);
    batch.set(newMsgRef, {
      senderUid: params.studentUid,
      senderName: safeName,
      senderRole: 'student',
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `contactThreads/${params.studentUid}`);
  }
}

export async function sendAdminContactReply(params: {
  threadId: string;
  adminUid: string;
  adminName: string;
  text: string;
}): Promise<void> {
  const cleanText = params.text.trim();
  const safeName = (params.adminName.trim() || 'Parv').slice(0, 80);
  const preview = cleanText.slice(0, 500);
  const threadRef = doc(db, 'contactThreads', params.threadId);
  const msgCol = collection(db, 'contactThreads', params.threadId, 'messages');

  try {
    const batch = writeBatch(db);
    batch.update(threadRef, {
      lastMessage: preview,
      lastSenderRole: 'admin',
      unreadForStudent: increment(1),
      unreadForAdmin: 0,
      updatedAt: serverTimestamp(),
    });
    const newMsgRef = doc(msgCol);
    batch.set(newMsgRef, {
      senderUid: params.adminUid,
      senderName: safeName,
      senderRole: 'admin',
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `contactThreads/${params.threadId}`);
  }
}

export async function markThreadReadByStudent(studentUid: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'contactThreads', studentUid), {
      unreadForStudent: 0,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-critical read receipt update
  }
}

export async function markThreadReadByAdmin(threadId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'contactThreads', threadId), {
      unreadForAdmin: 0,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-critical read receipt update
  }
}

export async function removeContactThread(threadId: string): Promise<void> {
  try {
    const msgs = await getDocs(query(collection(db, 'contactThreads', threadId, 'messages'), limit(200)));
    const batch = writeBatch(db);
    msgs.docs.forEach((m) => batch.delete(m.ref));
    batch.delete(doc(db, 'contactThreads', threadId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `contactThreads/${threadId}`);
  }
}

export function subscribeSiteSettings(
  onData: (settings: SiteSettings) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const ref = doc(db, 'siteSettings', 'home');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_SITE_SETTINGS);
        return;
      }
      const data = snap.data() as Partial<SiteSettings>;
      onData({
        schoolName: data.schoolName || DEFAULT_SITE_SETTINGS.schoolName,
        logoUrl: data.logoUrl || DEFAULT_SITE_SETTINGS.logoUrl,
        heroEyebrow: data.heroEyebrow || DEFAULT_SITE_SETTINGS.heroEyebrow,
        heroTitle: data.heroTitle || DEFAULT_SITE_SETTINGS.heroTitle,
        heroSubtitle: data.heroSubtitle || DEFAULT_SITE_SETTINGS.heroSubtitle,
        heroImageUrl: data.heroImageUrl || DEFAULT_SITE_SETTINGS.heroImageUrl,
        footerText: data.footerText || DEFAULT_SITE_SETTINGS.footerText,
        melodyEnabled:
          typeof data.melodyEnabled === 'boolean'
            ? data.melodyEnabled
            : DEFAULT_SITE_SETTINGS.melodyEnabled,
        updatedAt: data.updatedAt,
      });
    },
    (err) => {
      onData(DEFAULT_SITE_SETTINGS);
      onError?.(err);
    }
  );
}

export async function saveSiteSettings(
  settings: Omit<SiteSettings, 'updatedAt'>
): Promise<void> {
  const path = 'siteSettings/home';
  try {
    await setDoc(doc(db, 'siteSettings', 'home'), {
      schoolName: settings.schoolName.trim(),
      logoUrl: settings.logoUrl.trim(),
      heroEyebrow: settings.heroEyebrow.trim(),
      heroTitle: settings.heroTitle.trim(),
      heroSubtitle: settings.heroSubtitle.trim(),
      heroImageUrl: settings.heroImageUrl.trim(),
      footerText: settings.footerText.trim(),
      melodyEnabled: Boolean(settings.melodyEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}


