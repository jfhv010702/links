/**
 * Security Rules Verification Suite (Phase 0 TDD)
 * Documents the 12 adversarial payloads from security_spec.md and asserts expected rule outcomes.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Unauthenticated create on social_links',
    operation: 'create',
    path: 'social_links/link1',
    auth: null,
    payload: {
      platform: 'instagram',
      title: 'Instagram',
      subtitle: '@demo',
      url: 'https://instagram.com/demo',
      featured: true,
      visible: true,
      order: 1,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-admin signed-in update on site_profile',
    operation: 'update',
    path: 'site_profile/main',
    auth: { uid: 'visitor-1', email: 'visitor@example.com', email_verified: true },
    payload: { displayName: 'Hacked Name' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified admin email spoof update on site_profile',
    operation: 'update',
    path: 'site_profile/main',
    auth: { uid: 'spoof-1', email: 'jfhv010702@gmail.com', email_verified: false },
    payload: { displayName: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Non-admin list query on social_links without visible==true filter',
    operation: 'list',
    path: 'social_links',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Non-admin get on hidden social_links document',
    operation: 'get',
    path: 'social_links/hidden1',
    auth: { uid: 'visitor-1', email: 'visitor@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Non-admin privilege escalation write to admins collection',
    operation: 'create',
    path: 'admins/visitor-1',
    auth: { uid: 'visitor-1', email: 'visitor@example.com', email_verified: true },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Admin create with ghost/shadow field on social_links',
    operation: 'create',
    path: 'social_links/link1',
    auth: { uid: 'admin-1', email: 'jfhv010702@gmail.com', email_verified: true },
    payload: {
      platform: 'instagram',
      title: 'IG',
      subtitle: '',
      url: 'https://instagram.com/user',
      featured: false,
      visible: true,
      order: 0,
      isVerified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Admin create with javascript: XSS URL in social_links',
    operation: 'create',
    path: 'social_links/link_xss',
    auth: { uid: 'admin-1', email: 'jfhv010702@gmail.com', email_verified: true },
    payload: {
      platform: 'website',
      title: 'XSS',
      subtitle: '',
      url: 'javascript:alert(1)',
      featured: false,
      visible: true,
      order: 0,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Admin update trying to mutate immutable ownerId on social_links',
    operation: 'update',
    path: 'social_links/link1',
    auth: { uid: 'admin-1', email: 'jfhv010702@gmail.com', email_verified: true },
    payload: { ownerId: 'someone-else' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Admin create site_profile with empty displayName',
    operation: 'create',
    path: 'site_profile/main',
    auth: { uid: 'admin-1', email: 'jfhv010702@gmail.com', email_verified: true },
    payload: { displayName: '' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Admin upload invalid non-image payload to site_media',
    operation: 'create',
    path: 'site_media/avatar',
    auth: { uid: 'admin-1', email: 'jfhv010702@gmail.com', email_verified: true },
    payload: {
      dataUrl: 'data:text/html;base64,PHNjcmlwdD4=',
      mimeType: 'image/png',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Non-admin list on admins collection',
    operation: 'list',
    path: 'admins',
    auth: { uid: 'visitor-1', email: 'visitor@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
