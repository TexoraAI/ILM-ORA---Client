'use client';
import { useWmActions } from '../context/wmActions';
import Collapse from './Collapse';
import { StudentsTable } from './wmTables';

/** Enrollments: every student of every cohort. Same data as the cohort pages. */
export default function Enrollments() {
  const A = useWmActions();
  const n = A.students.length, paid = A.students.filter((s) => s.payment === 'Paid').length;
  return (
    <div className="wc">
      <div className="head">
        <div><h1>Enrollments</h1><p className="sub">All students, all batches.</p></div>
      </div>
      <div className="stats">
        {[['Students', n], ['Paid', paid], ['Payment pending', n - paid], ['Blocked', A.students.filter((s) => s.status === 'Blocked').length]].map((x) => (
          <div key={x[0]} className="st"><div><b>{x[1]}</b><span>{x[0]}</span></div></div>
        ))}
      </div>
      <Collapse id="enrollments" title="Students" badge={n}
        actions={<button type="button" className="wm-btn primary" onClick={() => A.addStudent()}>+ Add student</button>}>
        <StudentsTable A={A} />
      </Collapse>
    </div>
  );
}
