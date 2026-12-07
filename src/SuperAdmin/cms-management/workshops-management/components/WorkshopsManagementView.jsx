'use client';
import Link from 'next/link';
import { DATA_PAGES, BASE_PATH } from '../data/nav';
import DataPage from './DataPage';
import CmsHeader from './CmsHeader';
import PageSections from './PageSections';
import WorkshopsCohorts from './WorkshopsCohorts';
import WorkshopDetail from './WorkshopDetail';
import CohortDetail from './CohortDetail';
import Enrollments from './Enrollments';
import Registrations from './Registrations';
import MediaLibrary from './MediaLibrary';

export default function WorkshopsManagementView({ section = 'overview', rest = [] }) {
  switch (section) {
    case 'page-sections':
      return <><CmsHeader title="Page Sections" sub="Manage the pages and sections of the public Workshops page: add, edit, show or hide, and reorder. Changes stay private until you publish." /><PageSections /></>;
    case 'workshops-cohorts': {
      const header = <CmsHeader title="Workshops & Cohorts" sub="Create and manage workshops, their cohorts and students: price, seats, trainer and status." />;
      if (rest[0] === 'w' && rest[1]) return <>{header}<WorkshopDetail slug={rest[1]} /></>;
      if (rest[0] === 'c' && rest[1]) return <>{header}<CohortDetail id={rest[1]} /></>;
      return <>{header}<WorkshopsCohorts /></>;
    }
    case 'registrations':
      return <Registrations />;
    case 'enrollments':
      return <Enrollments />;
    case 'media':
      return (
        <>
          <CmsHeader title="Media" sub="Upload and manage images and videos used on the public Workshops page." />
          <div className="wm-card">
            <div className="wm-ed-h"><div>
              <h2 className="wm-h2">Media library</h2>
              <p className="wm-help">Hero, banners, mentor photos, videos, gallery, logos, certificate images.</p>
            </div></div>
            <MediaLibrary />
          </div>
        </>
      );
    default:
      if (DATA_PAGES[section]) return <DataPage pageKey={DATA_PAGES[section]} />;
      return (
        <div className="wm-card">
          <h2 className="wm-h2">Page not found</h2>
          <p className="wm-help">This section does not exist.</p>
          <Link className="wm-btn sm" href={BASE_PATH}>Back to Overview</Link>
        </div>
      );
  }
}
