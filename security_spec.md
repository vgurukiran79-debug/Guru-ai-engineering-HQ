# Security Specification — GURU AI ENGINEERING HQ

## 1. Data Invariants
1. Every document lives strictly under `/users/{userId}` or one of its private subcollections.
2. No user can read, list, create, update, or delete another user's profile or private learning data.
3. Unauthenticated users and users without verified email (`request.auth.token.email_verified == true`) have zero access to Firestore.
4. `ownerId` inside every document must equal both `request.auth.uid` and the `{userId}` path wildcard on create and remain immutable on update.
5. `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on create and update.
6. Every document ID (`userId`, `topicId`, `taskId`, `projectId`, etc.) must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
7. Every string and list has explicit `.size()` bounds; unknown/shadow fields are rejected with `keys().hasOnly(...)` on create and `diff().affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Cross-user read: Authenticated user A requests `GET /users/userB/notes/n1` → `PERMISSION_DENIED`.
2. User collection enumeration: Authenticated user A runs `LIST /users` → `PERMISSION_DENIED`.
3. Unverified email spoof: User with `email_verified: false` writes `/users/userA/tasks/t1` → `PERMISSION_DENIED`.
4. Owner spoofing: User A creates `/users/userA/notes/n1` with `ownerId: "userB"` → `PERMISSION_DENIED`.
5. Shadow field injection: User A creates `/users/userA/tasks/t1` with extra `isAdmin: true` → `PERMISSION_DENIED`.
6. Owner mutation on update: User A updates `/users/userA/projects/p1` changing `ownerId` to `"userB"` → `PERMISSION_DENIED`.
7. Timestamp spoofing: User A creates `/users/userA/studySessions/s1` with client-forged `createdAt` != `request.time` → `PERMISSION_DENIED`.
8. Oversized string poisoning: User A creates `/users/userA/notes/n1` with 20,000-char `title` → `PERMISSION_DENIED`.
9. Unbounded array attack: User A creates `/users/userA/notes/n1` with 50 tags (limit 12) → `PERMISSION_DENIED`.
10. ID poisoning: User A writes `/users/userA/tasks/bad..id$$$` → `PERMISSION_DENIED`.
11. Invalid enum state: User A sets `topicProgress.status` to `"hacked_master"` → `PERMISSION_DENIED`.
12. Value poisoning on update: User A updates `task.estimatedMinutes` to `-999` or string `"lots"` → `PERMISSION_DENIED`.

## 3. Rules Coverage
All 14 paths in `firebase-blueprint.json` are explicitly matched under `/users/{userId}` with a global default-deny catch-all at the top of `firestore.rules`. List queries require `isOwner(userId) && resource.data.ownerId == request.auth.uid`.
