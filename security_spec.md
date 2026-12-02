# STARK Industries HRM — Security Rules Specification

## 1. Data Invariants
1. **Verified Authentication Gate**: Every read and write operation requires `request.auth != null` and `request.auth.token.email_verified == true`.
2. **Path ID Integrity**: Every single-document operation validates `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
3. **Tenant & Admin Isolation**: Every collection isolates access to either the bootstrapped/registered Admin (`fadelmuhammadpasha@gmail.com` or `/admins/{uid}`), the workspace owner (`resource.data.ownerUid == request.auth.uid`), or the matching verified employee (`resource.data.employeeEmail == request.auth.token.email` / `resource.data.email == request.auth.token.email`).
4. **Immutable Ownership & Timestamps**: `ownerUid` and `createdAt` cannot be modified after creation (`incoming().ownerUid == existing().ownerUid`, `incoming().createdAt == existing().createdAt`). Server time `request.time` is enforced on `createdAt` and `updatedAt`.
5. **Terminal State Locking**: Once `leaveRequests.status` reaches `Disetujui` or `Ditolak`, non-admins cannot revert or alter the decision. Once `payrollRecords.status` reaches `Dibayarkan`, non-admins cannot alter the payout amount.
6. **Strict Field Allowlisting & Size Bounds**: Every `create` checks `keys().hasAll(...) && keys().hasOnly(...)` and every `update` uses `affectedKeys().hasOnly(...)` inside action branches. Selfie base64 strings are strictly capped at `<= 300000` bytes.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Reading `/employees/emp_1` without `request.auth`.
2. **Unverified Email Spoof**: Writing `/employees/emp_2` with `email_verified: false` even if email matches admin.
3. **Shadow Field Injection**: Creating `/employees/emp_3` with an extra ghost field `isSuperAdmin: true`.
4. **ID Poisoning**: Creating `/positions/` with document ID exceeding 128 chars or containing invalid symbols (`../../etc`).
5. **Owner Spoofing**: Creating `/attendance/att_1` with `ownerUid` set to another user's UID when not Admin.
6. **Self-Admin Escalation**: Non-bootstrapped user creating `/admins/{theirUid}` with `role: "super_admin"`.
7. **Timestamp Forgery**: Creating `/leaveRequests/lv_1` with a backdated `createdAt` not equal to `request.time`.
8. **State Shortcutting**: Employee creating `/leaveRequests/lv_2` with `status: "Disetujui"` directly instead of `"Menunggu"`.
9. **Terminal State Tampering**: Employee updating an already `"Disetujui"` leave request to extend `totalDays`.
10. **PII Cross-Tenant Read**: User B listing `/employees` belonging to User A (`ownerUid != B`).
11. **Oversized Selfie DoS**: Creating `/attendance/att_2` with `clockInPhoto` string > 300,000 chars.
12. **Array Unbounded Injection**: Updating `/workSchedule/default` with `activeDays` list > 7 elements or non-string element.
