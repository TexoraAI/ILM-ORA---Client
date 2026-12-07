// Sub-sidebar (second sidebar). The main sidebar belongs to your existing superadmin layout.
export const BASE_PATH = '/superadmin/workshops-management';

export const SUB_NAV = [
  {
    group: 'MAIN',
    items: [{ key: 'overview', label: 'Overview', icon: 'home' }],
  },
  {
    group: 'PUBLIC WORKSHOPS PAGE',
    items: [
      { key: 'page-sections', label: 'Page Sections', icon: 'layers' },
      { key: 'workshops-cohorts', label: 'Workshops & Cohorts', icon: 'cal' },
      { key: 'media', label: 'Media', icon: 'image' },
    ],
  },
  {
    group: 'MANAGE',
    items: [
      { key: 'payments', label: 'Payments', icon: 'card' },
      { key: 'refunds-coupons', label: 'Refunds & Coupons', icon: 'tag' },
      { key: 'registrations', label: 'Registrations', icon: 'users' },
      { key: 'enrollments', label: 'Enrollments', icon: 'users' },
      { key: 'certificates', label: 'Certificates', icon: 'award' },
    ],
  },
  {
    group: 'CONFIGURATION',
    items: [
      { key: 'roles-permissions', label: 'Roles & Permissions', icon: 'shield' },
      { key: 'settings', label: 'Settings', icon: 'sliders' },
      { key: 'reports', label: 'Reports', icon: 'chart' },
      { key: 'audit-log', label: 'Audit Log', icon: 'lock' },
    ],
  },
];

// URL slug -> key in SAMPLE_PAGES (generic table/chart pages)
export const DATA_PAGES = {
  overview: 'overview',
  payments: 'payments',
  'refunds-coupons': 'refunds',
  certificates: 'certs',
  'roles-permissions': 'roles',
  settings: 'settings',
  reports: 'reports',
  'audit-log': 'audit',
};

// Slugs that are CMS pages (draft / publish)
export const CMS_SLUGS = ['page-sections', 'workshops-cohorts', 'media'];
