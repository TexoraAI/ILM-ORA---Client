'use client';
import { useWmActions } from '../context/wmActions';
import Collapse from './Collapse';
import { WorkshopsTable, CohortsTable } from './wmTables';

/** Workshops & Cohorts list page: two tables with add / edit / delete / activate / bulk actions / CSV export. */
export default function WorkshopsCohorts() {
  const A = useWmActions();
  return (
    <div className="wc">
      <Collapse id="workshops" title="Workshops" badge={A.workshops.length}
        sub={`${A.workshops.filter((w) => w.status === 'Active').length} active · click a workshop name to open its page`}
        actions={<button type="button" className="wm-btn primary" onClick={A.addWorkshop}>+ Add workshop</button>}>
        <WorkshopsTable A={A} />
      </Collapse>
      <Collapse id="cohorts" title="Cohorts" badge={A.cohorts.length}
        sub={`${A.cohorts.filter((c) => c.status !== 'Inactive').length} active · click a cohort name to see its students`}
        actions={<button type="button" className="wm-btn primary" onClick={() => A.addCohort()}>+ Add cohort</button>}>
        <CohortsTable A={A} />
      </Collapse>
    </div>
  );
}
