# Security Specification — Social Link Hub

## 1. Data Invariants
1. **Public Read-Only vs. Admin Write Separation**: Unauthenticated visitors and non-admin signed-in users can read `site_profile/main`, `site_media/{mediaId}`, and `social_links` / `gallery_items` where `visible == true`. Only verified admins may create, update, or delete any document.
2. **Hidden Item Protection**: Links or gallery items with `visible == false` must never be readable (`get` or `list`) by non-admin users.
3. **Verified Admin Identity**: Email-based admin bootstrapping (`jfhv010702@gmail.com`) strictly requires `request.auth.token.email_verified == true`.
4. **Immutable Ownership & Creation Timestamps**: `ownerId` and `createdAt` on `social_links` and `gallery_items` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Strict Schema & Size Boundaries**: Every write validates exact keys (`hasAll` / `hasOnly` on create; `affectedKeys().hasOnly(...)` on update), types, and string/number bounds, including URL protocol validation (`https://`, `http://`, `mailto:`, `tel:`, or `/src/assets/` / `media:` for local/slot media).
6. **Path Variable Hardening**: All document IDs (`profileId`, `linkId`, `itemId`, `mediaId`, `adminId`) must match `^[a-zA-Z0-9_-]+$` and be `<= 128` chars.

## 2. The "Dirty Dozen" Attack Payloads (All Expected: `PERMISSION_DENIED`)
1. Unauthenticated `create` on `/social_links/link1` -> Rejected (`request.auth == null`).
2. Signed-in non-admin `update` on `/site_profile/main` -> Rejected (`!isAdmin()`).
3. Signed-in user with unverified email matching admin email (`email_verified == false`) `update` on `/site_profile/main` -> Rejected (`email_verified != true`).
4. Non-admin `list` query on `/social_links` without `where('visible', '==', true)` -> Rejected (`resource.data.visible == true` fails for hidden links).
5. Non-admin `get` on hidden `/social_links/hidden1` (`visible == false`) -> Rejected.
6. Non-admin `create` on `/admins/<uid>` (self-escalation to admin) -> Rejected (`!isBootstrappedAdmin()`).
7. Admin `create` on `/social_links/link1` with extra shadow field `{ isVerified: true }` -> Rejected (`hasOnly` check fails).
8. Admin `create` on `/social_links/link1` with `javascript:alert(1)` URL -> Rejected (URL regex guard fails).
9. Admin `update` on `/social_links/link1` trying to mutate `createdAt` or `ownerId` -> Rejected (`affectedKeys().hasOnly` + immutability check).
10. Admin `create` on `/site_profile/main` with `bio` > 600 chars or `displayName` empty -> Rejected (length check fails).
11. Admin `create` on `/site_media/avatar` with non-image data URL or > 350KB payload -> Rejected (size & regex guard fails).
12. Non-admin `list` on `/admins` -> Rejected (`!isBootstrappedAdmin()`).
