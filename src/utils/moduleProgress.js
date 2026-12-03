// Shared module-progress definition (P4C C-5). One place for "Total Modules" and the progress percentage.
//
//   total     = modules the student can actually open: not server-locked (module.locked !== true)
//               and not beyond the plan cap (index >= moduleCap).
//   completed = completed module ids that belong to those open modules.
//   percent   = Math.round(completed / total * 100); 0 when total is 0; never above 100.
//
// Not used for the separate "N of M items done" counter (attached quizzes / assignments).

export const getOpenModules = (modules, moduleCap = null) =>
  (modules || []).filter(
    (m, i) => m?.locked !== true && !(moduleCap !== null && moduleCap !== undefined && i >= moduleCap),
  );

export const countCompletedModules = (completedIds, openModules) => {
  const done = new Set(completedIds || []);
  return (openModules || []).filter((m) => done.has(m.id)).length;
};

export const calcModulePercent = (completedIds, openModules) => {
  const total = (openModules || []).length;
  if (!total) return 0;
  const pct = Math.round((countCompletedModules(completedIds, openModules) / total) * 100);
  return Math.max(0, Math.min(pct, 100));
};

// { open, total, completed, percent } for a course's modules.
export const getModuleProgress = (modules, completedIds, moduleCap = null) => {
  const open = getOpenModules(modules, moduleCap);
  return {
    open,
    total: open.length,
    completed: countCompletedModules(completedIds, open),
    percent: calcModulePercent(completedIds, open),
  };
};
