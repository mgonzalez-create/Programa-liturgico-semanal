# Security Specification (Phase 0)

## Data Invariants
1. A `SchedulerConfig` or `WeeklySchedule` document cannot exist without a parent `/users/{userId}` workspace document belonging to the authenticated, email-verified user (`request.auth.uid == userId`).
2. `ownerId` is immutable after creation and must always equal `request.auth.uid`.
3. `createdAt` is immutable after creation (`request.time` on create); `updatedAt` must equal `request.time` on every write.
4. All document IDs (`userId`, `configId`, `scheduleId`) must match `^[a-zA-Z0-9_\-]+$` with length <= 128.
5. `items` and `massSchedule` arrays are strictly bounded (`<= 120` and `<= 30`), and `gifts` is strictly bounded (`<= 5`).
6. No PII fields (`email`, `phone`, `address`) are stored in Firestore documents; `/users` root collection does not allow `list`.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated write to `/users/uid1/schedules/2026-12-14` -> PERMISSION_DENIED.
2. Unverified email user writing to `/users/uid1/configs/rules` -> PERMISSION_DENIED.
3. Cross-user read/write (`/users/uid2/schedules/s1` by `uid1`) -> PERMISSION_DENIED.
4. Shadow field injection (`isAdmin: true`) on `UserWorkspace` create -> PERMISSION_DENIED.
5. Identity spoofing (`ownerId: "uid2"` inside `/users/uid1/configs/roster`) -> PERMISSION_DENIED.
6. Orphan subcollection write when `/users/uid1` does not exist -> PERMISSION_DENIED.
7. Oversized `userId` / `scheduleId` (>128 chars or invalid characters like `../`) -> PERMISSION_DENIED.
8. Client-spoofed `createdAt` or `updatedAt` not equal to `request.time` -> PERMISSION_DENIED.
9. Immutable field mutation (`ownerId` or `createdAt` changed on update) -> PERMISSION_DENIED.
10. Unbounded array poisoning (`items.size() > 120` or `massSchedule.size() > 30`) -> PERMISSION_DENIED.
11. Invalid enum value (`weekType: "deacons"` or `configType: "secrets"`) -> PERMISSION_DENIED.
12. Root collection list scraping (`list` on `/users`) -> PERMISSION_DENIED.
