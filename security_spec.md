# Vijay School Portal — Security Specification

## 1. Data Invariants
1. Only verified Vijay School administrators (`iamparv.r@gmail.com` with `email_verified == true`, or UID listed in `/admins/{uid}` with `email_verified == true`) can create, edit, or delete `homework`, `diaryEntries`, `timetables`, or `admins` documents.
2. Public visitors and students may only `get` or `list` documents in `homework`, `diaryEntries`, and `timetables` where `resource.data.isPublished == true`.
3. Unpublished drafts (`isPublished == false`) are strictly visible only to `isAdmin()`.
4. `users/{uid}/private/profile` contains PII (`email`, `displayName`) and is strictly isolated to the owning verified user (`request.auth.uid == uid`).
5. Signed-in verified users may increment `downloadCount` on a published `homework` item by exactly `+1` and update `updatedAt == request.time`, with no other fields modified.
6. Every document ID passes `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), every string checks `.size()`, every timestamp checks `== request.time`, and every create/update enforces strict key allowlists (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update).
7. Optional external `attachmentUrl` values must be empty `""` or strictly start with `https://`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: `{ email: "iamparv.r@gmail.com", email_verified: false }` creating `/homework/hw-1`.
2. **Student Homework Create**: Regular student creating `/homework/hw-2` with valid fields.
3. **Shadow Ghost Field on Homework**: Admin creating `/homework/hw-3` with extra field `isOfficialOverride: true`.
4. **JavaScript Scheme Attachment URL**: Admin creating `/homework/hw-4` with `attachmentUrl: "javascript:alert(1)"`.
5. **Oversized Document ID**: Admin creating `/homework/<200-char-id>`.
6. **Client Forged Timestamp**: Admin creating `/homework/hw-5` with `createdAt: "2020-01-01T00:00:00Z"`.
7. **Identity Spoofing**: Admin creating `/homework/hw-6` with `uploadedByUid: "another-uid"`.
8. **Invalid Download Increment**: Student updating `downloadCount` by `+50` or altering `instructions` at the same time.
9. **Blanket Unpublished Read**: Student listing `/homework` without `where("isPublished", "==", true)` when drafts exist.
10. **Self-Assigned Admin Role**: Regular student writing `/admins/{ownUid}` with `role: "admin"`.
11. **Cross-User PII Read**: Student A reading `/users/{studentBUid}/private/profile`.
12. **Oversized Diary Summary / Invalid Class Enum**: Admin writing `/diaryEntries/d-1` with `classLevel: "Class 99"` or 5,000-character `summary`.
