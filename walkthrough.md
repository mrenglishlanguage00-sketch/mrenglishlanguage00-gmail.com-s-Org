# Security Summary

**Reviewed Files**: 12
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Unauthenticated Media Upload | `server.ts` | 143 | `POST /api/uploads` accepted unauthenticated uploads even when `purpose` was `question` or `logo`, allowing anonymous callers to write image files onto the server. | High | Fixed | Enforced authenticated approved-teacher session checks for all non-registration (`question` / `logo`) uploads, added a dedicated rate limiter (`25` requests / `15` min), and blocked registration `id` uploads when public registration is disabled. |
| Stored Script Injection in Rich Text & LaTeX | `src/components/RichTextEditor.tsx` | 73, 170 | `handleInsertLatex` injected raw LaTeX text directly into the visible span body without escaping `<`/`>`, and `emitChange()` returned unsanitized editor DOM HTML while `svg`/`math` tags were still allowed. | High | Fixed | Escaped both attribute and inner text in `handleInsertLatex`, stripped `svg`/`math`/`base`/`form`/`srcdoc`/`formaction`/`data:text/html` and untrusted image sources in `sanitizeHtmlForEditor`, and sanitized on every `emitChange()`. |
| Unsanitized Server Persistence & Mass Assignment | `server.ts`, `server/sanitize.ts` | 477, 752, 1094 | Multiple write endpoints (`POST/PUT /api/exams`, `POST/PUT /api/questions`, `POST /api/versions/batch`, `PUT /api/profile`, geometry, templates, admin routes) accepted raw client spreads and uncleaned HTML/SVG scene strings. | High | Fixed | Added `server/sanitize.ts` with `sanitizeRichHtmlServer`, `sanitizeMediaUrl`, `sanitizeGeometrySceneServer`, `sanitizeExamTemplateInput`, `sanitizeQuestionUpdates`, and `sanitizePlainString`; replaced raw object spreads with explicit allowlisted field mappings across all teacher and admin endpoints. |
| Cross-Origin Request Bypass on Cookie Mutations | `server/auth.ts` | 156 | `csrfOriginGuard` checked `X-Requested-With` in a way that needed strict precedence so a mismatched `Origin` header could never be bypassed on cookie-authenticated mutations. | Medium | Fixed | Updated `csrfOriginGuard` so whenever an `Origin` header is present on non-Bearer mutations, `originHost === host` is strictly required before any header fallback is considered, rejecting mismatched origins with `403`. |
| Unvalidated Batch Version Input | `server.ts` | 1097 | `POST /api/versions/batch` checked `!Array.isArray(versions)` loosely without validating empty batches, valid string `examId`, or sanitizing nested question snapshots. | Medium | Fixed | Added strict `examId` and non-empty array validation (`400`), enforced the 24-form batch cap and plan quota, checked exam lock state (`423`), and sanitized every nested question snapshot with explicit owner binding (`teacherId = user.id`). |
| Missing Security Headers & Private Cache Controls | `server.ts` | 65, 95 | Responses lacked baseline security headers and sensitive endpoints (`/api/auth`, `/api/admin`, `/api/security`, and teacher ID photos) did not explicitly forbid shared caching. | Low | Fixed | Added `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and restricted `Permissions-Policy` globally (keeping preview embedding intact), plus `Cache-Control: private, no-store` on auth, admin, security, and private ID photo routes. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Teacher Identity Document Privacy | `server.ts` | `GET /api/uploads/:filename` enforces strict filename regex, path confinement inside `UPLOADS_DIR`, magic-byte validation on upload, and restricts `id_*` photos exclusively to the owning teacher or platform admin. |
| Session Tokens & Passwords | `server/auth.ts` | Passwords use `crypto.scryptSync` with per-user 16-byte random salts and `crypto.timingSafeEqual`; session tokens use HMAC-SHA256 signatures stored in `HttpOnly; Secure; SameSite=None; Partitioned` cookies. |
| Exam Confidentiality Lock | `server.ts` | Locked exam folders reject edits, deletes, question additions/updates/reorders, and batch version regeneration with HTTP `423` unless explicitly unlocked by the owning teacher. |
| SVG & Rich Content Output | `src/lib/geometryEngine.ts`, `src/components/SafeRichContent.tsx` | Offline geometry PNG export XML-escapes all scene strings before rendering SVG; `SafeRichContent` strips scripts/event handlers and restricts `<img>` and `<span data-latex>` rendering safely. |
| Dependencies | `bun.lock` | Checked 306 packages via read-only `bun audit` with 0 reported vulnerabilities. |

---

## PoC Verification

### Unauthenticated Media Upload Rejected
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Authentication Check on File Upload |
| Impact | High |
| Affected File | `server.ts:143` |
| Test Scenario | `POST /api/uploads` with `{"purpose": "question", "dataUrl": "data:image/png;base64,..."}` sent without an `Authorization` header or session cookie |

#### How It Was Fixed
Split `POST /api/uploads` authorization logic by `purpose` so `question` and `logo` uploads require an authenticated, approved teacher (or admin) session and enforce upload rate limiting.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated `POST /api/uploads` arrives with `purpose: "question"` | `uploadLimiter` passes, enters route handler |
| 2 | Handler evaluates `normalizedPurpose !== 'id'` branch at `server.ts:154` | `getAuthenticatedUser(req)` returns `null` |
| 3 | Auth guard at `server.ts:156` checks `!requester` | Returns HTTP `401` (`Authentication required to upload media assets.`) before any base64 decoding or disk write occurs |

#### Conclusion
**Fix Verified** - Anonymous callers can no longer upload question images or institutional logos to the server.

---

### Stored Script Injection in Question & LaTeX Content Blocked
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsanitized HTML / Script Injection |
| Impact | High |
| Affected File | `src/components/RichTextEditor.tsx:170`, `server/sanitize.ts:30`, `server.ts:789` |
| Test Scenario | `POST /api/questions` containing `<p>سؤال <img src="x" onerror="alert(1)"><script>alert(1)</script></p>` and `<img src=x onerror=alert(1)>` entered into LaTeX modal |

#### How It Was Fixed
Added client-side escaping in `handleInsertLatex` + strict `sanitizeHtmlForEditor`, and backed it with server-side `sanitizeRichHtmlServer` inside `sanitizeQuestionUpdates` on all question and answer saves.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malicious markup enters `RichTextEditor.tsx` (`handleInsertLatex`) or `POST /api/questions` (`server.ts:752`) | Input reaches sanitizer |
| 2 | Client escapes `<`/`>` before DOM insertion; server executes `sanitizeQuestionUpdates(body)` -> `sanitizeRichHtmlServer` (`server/sanitize.ts:30`) | `<script>...</script>` block, `onerror=...` attribute, and untrusted `src="x"` image tag are stripped |
| 3 | Question is stored in DB and rendered through `SafeRichContent` | Only `<p>سؤال </p>` remains persisted and rendered |

#### Conclusion
**Fix Verified** - Executable HTML tags, inline event handlers, and untrusted image URIs are stripped before persistence and escaped during rich-text editing.

---

### Cross-Origin Mutation with Mismatched Origin Blocked
#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Site Request Origin Bypass |
| Impact | Medium |
| Affected File | `server/auth.ts:156` |
| Test Scenario | `POST /api/auth/login` or cookie-authenticated `POST /api/exams` sent with `Origin: https://evil.example` and `X-Requested-With: XMLHttpRequest` without a Bearer token |

#### How It Was Fixed
Enforced strict `Origin` vs `Host` verification before consulting custom request headers whenever an `Origin` header is present on non-Bearer state-changing requests.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Cross-origin `POST` reaches `csrfOriginGuard` at `server.ts:112` -> `server/auth.ts:146` | No `Bearer` header detected |
| 2 | `server/auth.ts:158` parses `new URL(origin).host` (`evil.example`) and compares with `host` (`localhost:3000`) | Hosts do not match |
| 3 | Guard returns at `server/auth.ts:165` before evaluating `X-Requested-With` | Request fails with HTTP `403` (`Request origin mismatch.`) |

#### Conclusion
**Fix Verified** - Cookie-backed mutations with a mismatched `Origin` header are always rejected with `403`.

---

### Unvalidated Batch Version Payload & Locked Folder Modification Blocked
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Input Validation & Ownership/Lock Enforcement |
| Impact | Medium |
| Affected File | `server.ts:1094` |
| Test Scenario | Authenticated `POST /api/versions/batch` with `{"examId": "exam_1", "versions": null}` or arbitrary `teacherId` override inside `questions[]` |

#### How It Was Fixed
Added explicit type checks requiring a valid string `examId` and a non-empty `versions` array (capped at `24` and plan limit), verified exam ownership and lock status, and rebuilt nested question snapshots using `sanitizeQuestionUpdates` with server-enforced `teacherId`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request enters `POST /api/versions/batch` at `server.ts:1094` | Authenticated approved teacher verified |
| 2 | Validation at `server.ts:1097` checks `!Array.isArray(versions) || versions.length === 0` | Invalid `null`/`[]` payload rejected with HTTP `400` |
| 3 | Valid batches check `targetExam.isLocked` (`423`), plan limit (`403`), and rebuild each question via `sanitizeQuestionUpdates` with `teacherId: user.id` | Forged fields or raw scripts cannot be saved |

#### Conclusion
**Fix Verified** - Malformed batch payloads are rejected cleanly and persisted exam forms cannot be altered to spoof ownership or inject HTML.
