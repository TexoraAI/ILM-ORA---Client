import { plain } from './DataStore';

const NEEDNOTE = ['Reject', 'Revoke', 'Delete', 'Block', 'Changes'];
const STATUS = {
  Approve: '#g Approved', Reject: '#r Rejected', Hide: '#n Hidden', Publish: '#g Published',
  Issue: '#g Issued', Revoke: '#r Revoked', Restore: '#g Valid', Block: '#r Blocked',
  Close: '#n Closed', Override: '#g Approved', Changes: '#y Changes requested',
  Check: '#g Success', 'Enroll manually': '#g Enrolled',
};
const isAct = (c) => String(c)[0] === '!';

/** Row buttons of a table (Edit, Delete, Approve ...). */
export function runRowAction(store, pageKey, bi, ri, L) {
  const { pages, update, openDrawer, toast, addAudit } = store;
  const p = pages[pageKey];
  const blk = p.blocks[bi];
  const row = blk.rows[ri];
  const name = plain(row[0]);

  if (['Download', 'Receipt'].includes(L)) return toast('Download started (demo)');
  if (['Watch', 'Join link'].includes(L)) return toast('Opening (demo)');

  if (L === 'View') {
    return openDrawer({
      title: name,
      intro: p.title,
      fields: blk.head
        .map((h, i) => [h, plain(row[i]), 'text', '', 0, 1])
        .filter((f, i) => !isAct(row[i])),
    });
  }

  if (L === 'Move' || L === 'Transfer') {
    const ci = blk.head.indexOf('Cohort');
    const opts = [...new Set(blk.rows.map((r) => plain(r[ci])))];
    ['Java Batch 1', 'Java Batch 2', 'Security Batch 1'].forEach((o) => {
      if (!opts.includes(o)) opts.push(o);
    });
    return openDrawer({
      title: `${L}: ${name}`,
      fields: [['New cohort', plain(row[ci]), 'select', opts], ['Reason', '', 'textarea']],
      btn: L,
      onSubmit: (v) => {
        update((n) => { n[pageKey].blocks[bi].rows[ri][ci] = v[0]; });
        addAudit(`${L} ${name}`, v[0]);
        toast(`${name} moved to ${v[0]}`);
      },
    });
  }

  if (L === 'Edit') {
    const cols = blk.head.map((h, i) => i).filter((i) => !isAct(row[i]));
    return openDrawer({
      title: `Edit: ${name}`,
      fields: cols.map((i) => [blk.head[i], plain(row[i])]),
      btn: 'Save changes',
      onSubmit: (v) => {
        update((n) => {
          const r = n[pageKey].blocks[bi].rows[ri];
          cols.forEach((ci, k) => {
            const c = String(r[ci]);
            r[ci] = c[0] === '#' ? c.slice(0, 3) + v[k] : v[k];
          });
        });
        addAudit(`Edited ${name}`, p.title);
        toast('Changes saved');
      },
    });
  }

  const need = NEEDNOTE.includes(L);
  return openDrawer({
    title: `${L}? ${name}`,
    intro: 'This action will be recorded in the audit log.',
    fields: [[`Note${need ? ' (required)' : ' (optional)'}`, '', 'textarea', '', need ? 1 : 0]],
    btn: L,
    onSubmit: (v) => {
      if (L === 'Delete' || L === 'Remove') {
        update((n) => { n[pageKey].blocks[bi].rows.splice(ri, 1); });
      } else {
        update((n) => {
          const r = n[pageKey].blocks[bi].rows[ri];
          let si = -1;
          r.forEach((c, i) => { if (String(c)[0] === '#') si = i; });
          if (STATUS[L] && si >= 0) r[si] = STATUS[L];
          const ai = r.findIndex(isAct);
          if (ai >= 0) r[ai] = '!View';
        });
      }
      addAudit(`${L} ${name}`, v[0] || p.title);
      toast(`${L} done: ${name}`);
    },
  });
}

/** The "+ Add ..." button in the page header */
export function runAdd(store, pageKey) {
  const { pages, update, openDrawer, toast, addAudit } = store;
  const p = pages[pageKey];
  const ad = p.add;
  if (!ad) return toast('Demo: this will work once the backend is connected');
  openDrawer({
    title: ad.title,
    fields: ad.fields,
    btn: 'Add',
    onSubmit: (v) => {
      const bi = ad.t || 0;
      const row = ad.row.map((k) => k.replace(/\{(\d+)\}/g, (m, n) => v[n] || '-'));
      update((n) => { n[pageKey].blocks[bi].rows.unshift(row); });
      addAudit(`Added ${v[0] || p.title}`, p.title);
      toast(ad.ok || 'Added');
    },
  });
}

/** Form block shown in the side panel (opened by a button) */
export function runForm(store, pageKey, bi) {
  const { pages, openDrawer, toast, addAudit } = store;
  const b = pages[pageKey].blocks[bi];
  openDrawer({
    title: b.title,
    intro: b.sub,
    fields: b.fields,
    btn: b.btn,
    onSubmit: (v) => {
      if (b.link && b.link[v[0]]) window.open(b.link[v[0]], '_blank');
      addAudit(b.title, v[0]);
      toast(b.ok || 'Saved');
    },
  });
}

/** Save button of an inline form block */
export function runInline(store, pageKey, bi, values) {
  const { pages, toast, addAudit } = store;
  const b = pages[pageKey].blocks[bi];
  if (b.link && b.link[values[0]]) return window.open(b.link[values[0]], '_blank');
  addAudit(`Updated ${b.title}`, pages[pageKey].title);
  toast(b.ok || 'Changes saved');
}
