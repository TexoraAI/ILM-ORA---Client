"use client";
import { useState, useEffect } from "react";
import PublicLayout, { openSignupModal } from "./components/PublicLayout";

/* Same structure as the marketing HTML. All media is WebP in /public/images/projectmanagement.
   Animated WebP plays like a video. Replace any file with a real recording using the same name. */
const I = "/images/projectmanagement/";
const PARTNERS = ["voltra", "northgate", "meridian", "linkwise", "aurelia", "bastion", "keystone", "learnly"];


const TAB = {
  Projects: ["Every project, one view", "Track owners, deadlines, budget and progress across all projects.", ["Grid, table and board views", "Health status on every project", "Duplicate, archive and delete"], "projects.webp", "projects", "dash"],
  Tasks: ["Tasks with clear owners", "Assign people, set priority and due dates, and track hours.", ["Multiple assignees and subtasks", "Estimated versus actual hours", "Comments and attachments"], "tasks.webp", "tasks", "task"],
  Kanban: ["Drag work through stages", "Move cards across Backlog, To Do, In Progress, In Review, Blocked and Completed.", ["Drag and drop", "Quick create in a column", "Filter by person and priority"], "kanban.webp", "board", "kanban"],
  Timeline: ["See the schedule at a glance", "Gantt bars show start, end, delays and critical tasks.", ["Daily to quarterly zoom", "Milestones and dependencies", "Late tasks in red"], "timeline.webp", "timeline", "gantt"],
  Calendar: ["Deadlines in one calendar", "Deadlines, meetings and milestones for every project.", ["Day, week, month, agenda", "Create and edit events", "Filter by project"], "calendar.webp", "calendar", "cal"],
  Analytics: ["Know how projects perform", "Progress, workload and hours in live charts.", ["Completion trends", "Planned versus actual hours", "Export to CSV, Excel, PDF"], "analytics.webp", "reports", "chart"],
};
const UC = [["Project Management", "dash", "#f97316", "Plan and deliver projects with clear owners and deadlines.", ["Portfolio health", "Budget tracking", "Milestones"], "projects.webp"], ["Software Development", "code", "#2563eb", "Run sprints, bugs and releases on one board.", ["Sprint board", "Bug tracking", "Release plan"], "kanban.webp"], ["Marketing Campaigns", "mega", "#db2777", "Plan posts and campaigns and track results.", ["Content calendar", "Approvals", "Campaign timeline"], "calendar.webp"], ["Product Management", "rocket", "#7c3aed", "Turn ideas into a roadmap the team follows.", ["Roadmap", "Prioritization", "Feedback"], "timeline.webp"], ["Team Operations", "users", "#16a34a", "Keep recurring work and workloads in balance.", ["Workload view", "Recurring tasks", "Time tracking"], "team.webp"], ["IT Service Management", "server", "#0891b2", "Handle requests and incidents with clear status.", ["Request queue", "Priorities", "Reports"], "tasks.webp"], ["Business Management", "brief", "#ca8a04", "Track goals and initiatives across departments.", ["Goals", "Dashboards", "Reports"], "analytics.webp"], ["Client Projects", "contact", "#dc2626", "Share progress and deliverables with clients.", ["Guest access", "Approvals", "Status updates"], "projects.webp"]];
const ST = [["Plan", "Create the project", "Add owner, team, dates and budget.", ["Template based setup", "Owner and team in one step"], "projects.webp"], ["Assign", "Assign the work", "Give every task an owner and a deadline.", ["Multiple assignees", "Priority and due date"], "tasks.webp"], ["Work", "Track the progress", "Move tasks and log hours as work happens.", ["Kanban and timeline", "Hours versus estimate"], "kanban.webp"], ["Review", "Review and approve", "Reviewers see what changed and what is blocked.", ["Comments and files", "Activity history"], "calendar.webp"], ["Deliver", "Deliver on time", "Close milestones and share the final report.", ["Milestone tracking", "Export reports"], "analytics.webp"]];
const COL = ["#f59e0b", "#ea580c", "#6366f1", "#7c3aed", "#16a34a"];
const FC = [["eye", "Project Visibility", "See every project and its status in one place."], ["user", "Task Ownership", "Every task has a clear owner and a due date."], ["clock", "Deadline Management", "Reminders before work becomes late."], ["key", "Team Permissions", "Five roles plus client and guest access."], ["flow", "Workflow Automation", "Triggers and actions that run on their own."], ["trend", "Performance Tracking", "Hours, progress and workload per person."]];
const EN = [["shield", "Role-Based Access Control", "Permissions per role, enforced on the server."], ["db", "Secure Data Management", "Project data stays under your control."], ["key", "Permission Management", "Decide who can view, edit or delete."], ["eye", "Project Visibility", "Private, team or workspace visibility."], ["history", "Activity History", "A log of changes with time and person."], ["building", "Team Administration", "Manage members, departments and roles."]];
const AL = [["Build Your Own Workflow", "Create statuses, priorities and fields that match how your team works.", "kanban.webp", "workflow"], ["Use Your Favorite Tools", "Connect the tools your team already uses. Integrations are planned.", null, "integrations"], ["Automate Repetitive Tasks", "Notify, assign and remind without manual steps.", "timeline.webp", "automation"], ["Connect Your Entire Team", "Comments, mentions and files stay with the task.", "team.webp", "team"], ["Manage Multiple Projects", "Switch between projects without losing context.", "projects.webp", "portfolio"], ["Scale Without Limits", "Start with one team and grow to the whole organization.", "analytics.webp", "scale"]];
const WF = ["Task created", "Assign member", "Set priority", "Send notification", "Track deadline", "Notify manager"];
const PLANS = [["Free", 0, 0, "3 projects", "5 users", "1 GB", "Basic", "Community"], ["Starter", 8, 6, "20 projects", "15 users", "20 GB", "Basic", "Email"], ["Professional", 16, 13, "Unlimited", "50 users", "100 GB", "Standard", "Priority"], ["Business", 28, 23, "Unlimited", "200 users", "500 GB", "Extended", "Dedicated"], ["Enterprise", null, null, "Unlimited", "Unlimited", "Custom", "Custom", "24/7"]];
const CATS = ["Business Partners", "Technology Partners", "Strategic Partners", "Integration Partners", "Consulting Partners", "Enterprise Partners", "Solution Partners", "Training Partners"];

const ICONS = {
 eye:'<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
 user:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
 clock:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/><path d="M6.4 18.7 4 21"/><path d="m17.6 18.7 2.4 2.3"/>',
 shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
 flow:'<rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/>',
 trend:'<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
 db:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
 key:'<path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
 history:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
 building:'<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4M10 10h4M10 14h4M10 18h4"/>',
 dash:'<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
 code:'<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
 mega:'<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
 rocket:'<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
 users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
 server:'<rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6 6h.01M6 18h.01"/>',
 brief:'<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
 contact:'<path d="M16 2v2M8 2v2"/><path d="M7 22v-2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"/><circle cx="12" cy="11" r="3"/><rect x="3" y="4" width="18" height="18" rx="2"/>',
 task:'<path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
 kanban:'<path d="M6 5v11M12 5v6M18 5v14"/>',
 gantt:'<path d="M8 6h10M6 12h9M11 18h7"/>',
 cal:'<path d="M8 2v4M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
 chart:'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
 check:'<path d="M20 6 9 17l-5-5"/>',
 chev:'<path d="m9 18 6-6-6-6"/>',
 spark:'<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0L14.06 8.5a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96L15.5 14.06a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/>'
};
const Ic = ({ n, s = 20 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[n] }} />;

const css = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
.pm{--o:#f97316;--g:#16a34a;--i:#6366f1;--t:#111827;--m:#5b6475;--b:#e6e8ef;--lav:#eef0ff;--card:#fff;--soft:var(--soft);--grid:#e3e6ef;--bg:#f6f7fb;--h:#1f2937;--lead:#4b5563;--alt:rgba(255,255,255,.72);--lavbg:rgba(238,240,255,.72);--g1:var(--g1);--g2:var(--g2);font-size:16px;line-height:1.6;color:var(--t);background-color:var(--bg);background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);background-size:32px 32px;overflow-x:hidden}
.pm[data-theme="dark"]{--t:#e8ebf3;--m:#9aa4b8;--b:#2a3347;--lav:#1d2340;--card:#171d2c;--soft:#1f2637;--grid:#1a2132;--bg:#0f1420;--h:#f3f5fa;--lead:#b4bccd;--alt:rgba(23,29,44,.72);--lavbg:rgba(29,35,64,.7);--g1:#232a55;--g2:#3a2418}
.pm h1,.pm-pv{font-family:'Plus Jakarta Sans',system-ui,sans-serif}
.pm *{box-sizing:border-box}.pm a{color:inherit;text-decoration:none}.pm :where(h1,h2,h3,h4,p,ul){margin:0;padding:0}
.pm-btn{display:inline-block;line-height:1.4;margin:0 4px 6px 0;border-radius:11px;padding:11px 22px;font-weight:700;font-size:15px;font-family:inherit;background:var(--o);color:#fff!important;border:1px solid var(--o);cursor:pointer;transition:transform .15s,box-shadow .15s}
.pm-btn:hover{transform:translateY(-1px);box-shadow:0 10px 24px rgba(249,115,22,.32)}.pm-btn.o{background:var(--card);color:var(--t)!important;border-color:var(--b)}.pm-btn.d{background:#1b2336;border-color:#1b2336}
.pm-sec{padding:84px 5vw}.pm-alt{background:var(--alt)}.pm-lav{background:var(--lavbg)}.pm-in{max-width:1300px;margin:0 auto}.pm-c{text-align:center}
.pm h1{font-size:clamp(38px,5vw,66px);line-height:1.04;font-weight:800;letter-spacing:-.03em}.pm h1 em{font-style:normal;color:var(--o)}
.pm h2{font-family:inherit;font-size:clamp(26px,2.8vw,36px);line-height:1.2;font-weight:500;letter-spacing:-.01em;margin-bottom:8px;color:var(--h)}.pm h2 span{color:var(--o)}.pm-cta h2{color:#fff}.pm h3{font-size:18px;font-weight:700}
.pm-lead{font-family:inherit;color:var(--lead);font-size:15px;line-height:1.6;max-width:640px;margin:0 0 22px}.pm-c .pm-lead{margin:0 auto 30px}
.pm-tag{display:inline-block;background:var(--lav);color:var(--o);border-radius:99px;padding:5px 14px;font-size:13px;font-weight:700;margin-bottom:16px}
.pm-note{color:var(--m);font-size:13px;margin-top:14px}.pm-mini{display:inline-block;background:#ffedd5;color:#c2410c;border-radius:99px;padding:1px 9px;font-size:11px;font-weight:700;margin-left:8px}
.pm-hero{display:grid;grid-template-columns:.9fr 1.3fr;gap:48px;align-items:center;max-width:1360px;margin:0 auto;padding:64px 5vw}
.pm-two{display:grid;grid-template-columns:.85fr 1.2fr;gap:56px;align-items:center;text-align:left}.pm-two.r{grid-template-columns:1.2fr .85fr}.pm-two.r>:first-child{order:2}
.pm-chk{list-style:none;margin-bottom:24px}.pm-chk li{border-top:1px solid var(--b);padding:11px 0 11px 32px;position:relative;max-width:500px}.pm-chk li:before{content:"";position:absolute;left:4px;top:15px;width:16px;height:16px;background:var(--o);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E") center/contain no-repeat}
.pm-stage{position:relative;border-radius:26px;padding:30px;background:radial-gradient(circle at 15% 10%,var(--g1),transparent 55%),radial-gradient(circle at 90% 95%,var(--g2),transparent 55%),#fff;border:1px solid var(--b);box-shadow:0 30px 70px -30px rgba(40,50,90,.35)}
.pm-win{background:var(--card);border:1px solid var(--b);border-radius:14px;overflow:hidden;box-shadow:0 24px 50px -22px rgba(30,40,80,.4)}
.pm-bar{display:flex;gap:6px;align-items:center;padding:9px 12px;background:var(--soft);border-bottom:1px solid var(--b);font-size:11.5px;color:var(--m);font-weight:600}
.pm-bar i{width:9px;height:9px;border-radius:50%;background:#ff5f57}.pm-bar i:nth-child(2){background:#febc2e}.pm-bar i:nth-child(3){background:#28c840;margin-right:8px}
.pm-win img{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover}
.pm-chip{display:flex;gap:7px;align-items:center;position:absolute;left:14px;bottom:-16px;background:var(--card);border:1px solid var(--b);border-radius:12px;padding:9px 14px;font-weight:700;font-size:14px;box-shadow:0 14px 30px -10px rgba(30,40,80,.35)}
.pm-cap{color:var(--m);font-size:14px;margin:26px 4px 0;max-width:620px}
.pm-lt{overflow:hidden;mask-image:linear-gradient(90deg,transparent,#000 10%,#000 90%,transparent)}.pm-lt div{display:flex;gap:16px;width:max-content;animation:pmsc 30s linear infinite}
@keyframes pmsc{to{transform:translateX(-50%)}}.pm-lg{background:#fff;border:1px solid var(--b);border-radius:16px;padding:12px 18px;display:grid;place-items:center}.pm-lg img{height:44px;width:auto}
.pm-hv{position:relative;padding-bottom:96px}
.pm-kb{position:absolute;left:-34px;bottom:0;width:54%;background:var(--card);border:1px solid var(--b);border-radius:16px;box-shadow:0 30px 60px -20px rgba(30,40,80,.45);overflow:hidden}
.pm-kcols{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:10px}.pm-kc{background:var(--soft);border-radius:10px;padding:7px;min-height:112px}.pm-kc h5{margin:0 0 6px;font-size:11px;color:var(--m)}
.pm-tk{background:var(--card);border:1px solid var(--b);border-left:3px solid var(--o);border-radius:8px;padding:6px 8px;font-size:11px;font-weight:600;margin-bottom:6px}.pm-tk.g{border-left-color:var(--g)}.pm-tk.p{border-left-color:var(--i)}
.pm-mv1{animation:pmm1 7s ease-in-out infinite}.pm-mv2{animation:pmm2 7s ease-in-out infinite}
@keyframes pmm1{0%,15%{transform:none}40%,85%{transform:translateX(calc(100% + 16px))}100%{transform:none}}
@keyframes pmm2{0%,45%{transform:none}70%,90%{transform:translateX(calc(100% + 16px))}100%{transform:none}}
.pm-fl{position:absolute;z-index:3;background:var(--card);border:1px solid var(--b);border-radius:14px;padding:10px 14px;box-shadow:0 14px 34px rgba(15,23,42,.18);font-size:13px;display:flex;gap:10px;align-items:center;animation:pmfl 5s ease-in-out infinite}
.pm-fl i{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:700;font-size:11px;font-style:normal}.pm-fl small{display:block;color:var(--m)}
.pm-fl1{left:-18px;top:46px}.pm-fl2{right:-10px;bottom:34px;animation-delay:-2s}@keyframes pmfl{50%{transform:translateY(-8px)}}
.pm-tabs{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:40px}.pm-tabs button{border:1px solid var(--b);background:var(--card);border-radius:99px;padding:9px 18px;font-weight:600;font-size:14px;font-family:inherit;cursor:pointer;color:var(--t);display:flex;gap:8px;align-items:center}
.pm-tabs button.on{background:var(--o);border-color:var(--o);color:#fff}.pm-tabs i{flex:none;width:22px;height:22px;border-radius:7px;color:#fff;font-weight:700;font-size:10px;font-family:inherit;font-style:normal;display:grid;place-items:center}
.pm-stp{list-style:none}.pm-stp li{display:flex;gap:14px;padding:12px 0;cursor:pointer;border-top:1px solid #d9dcf0}.pm-stp .dt{width:30px;height:30px;border-radius:50%;border:2px solid;display:grid;place-items:center;font-weight:800;font-size:13px;flex:none;background:var(--card)}
.pm-stp li.on .dt{background:var(--o);border-color:var(--o);color:#fff}.pm-stp small{display:block;color:var(--m);font-size:12px}.pm-stp .pm-chk{margin:8px 0 0;font-size:14px}
.pm-g3{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;text-align:left}.pm-fc{background:var(--card);border:1px solid var(--b);border-radius:18px;padding:24px}.pm-fc .ic{color:var(--o);width:46px;height:46px;border-radius:13px;background:var(--lav);display:grid;place-items:center;font-size:21px;margin-bottom:14px}.pm-fc p{color:var(--m);font-size:15px;margin-top:6px}
.pm-wf{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center;margin:0 0 34px}.pm-nd{background:var(--card);border:1px solid var(--b);border-radius:12px;padding:11px 16px;font-weight:700;font-size:14px;transition:.3s}.pm-nd.on{background:var(--o);color:#fff;border-color:var(--o);transform:scale(1.07)}.pm-ar{color:var(--m);display:inline-flex}
.pm-ph{background:var(--card);border:1px dashed #c9cde0;border-radius:18px;padding:24px}.pm-ph p{color:var(--m);font-size:15px;margin-top:6px}
.pm-fm{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:16px;font-size:13px}.pm-fm .w{grid-column:1/-1}.pm-fm label{display:block;font-weight:600;margin-bottom:4px}.pm-fm input,.pm-fm select,.pm-fm textarea{background:var(--card);color:var(--t);width:100%;border:1px solid var(--b);border-radius:9px;padding:9px 11px;font:inherit;font-family:inherit}.pm-er{color:#b91c1c;min-height:18px}
.pm-sts{display:flex;gap:8px;padding:0 16px 16px}.pm-sts span{flex:1;text-align:center;padding:6px;border-radius:9px;background:var(--soft);font-size:12px;font-weight:700;color:var(--m)}.pm-sts .on{background:#dcfce7;color:#15803d}
.pm-pgd{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:34px}
.pm-tg{display:inline-flex;background:var(--card);border:1px solid var(--b);border-radius:99px;padding:4px;margin-bottom:34px}.pm-tg button{border:0;background:none;border-radius:99px;padding:8px 20px;font-weight:700;font-size:14px;font-family:inherit;cursor:pointer}.pm-tg .on{background:var(--o);color:#fff}
.pm-pr{display:grid;grid-template-columns:repeat(5,1fr);gap:14px;text-align:left}.pm-pn{background:var(--card);border:1px solid var(--b);border-radius:18px;padding:22px;display:flex;flex-direction:column}.pm-pn.hl{border:2px solid var(--o);box-shadow:0 20px 40px -20px rgba(249,115,22,.5)}
.pm-pv{font-size:32px;font-weight:800;margin:8px 0 0}.pm-pn ul{list-style:none;margin:14px 0;font-size:14px;flex:1}.pm-pn li{padding:5px 0;border-top:1px solid var(--b)}
.pm-cta{margin:0 5vw;border-radius:28px;padding:72px 6vw;text-align:center;background:linear-gradient(135deg,#1b2336,#2a3556);color:#fff}.pm-cta p{opacity:.8;margin:6px 0 26px}
@media(prefers-reduced-motion:reduce){.pm-mv1,.pm-mv2,.pm-fl{animation:none}.pm-lt div{animation:none}}
/* flat full-width sections, no shades */
.pm-alt,.pm-lav{background:transparent}
.pm-hero+.pm-sec,.pm-sec+.pm-sec,.pm-sec+.pm-cta{border-top:1px solid var(--b)}
.pm-sec{padding:56px 5vw}.pm-hero{padding:40px 5vw 44px;gap:40px}
.pm-lt{-webkit-mask-image:none;mask-image:none;margin:22px -5vw 0}.pm-lt div{gap:12px}.pm-lg{padding:8px 16px;border-radius:12px}.pm-lg img{height:34px}
.pm-stage{background:var(--card);border-radius:16px;padding:12px;box-shadow:none}
.pm-win{border-radius:10px;box-shadow:0 1px 2px rgba(15,23,42,.06)}
.pm-two{grid-template-columns:minmax(0,.9fr) minmax(0,1fr);gap:40px}.pm-two.r{grid-template-columns:minmax(0,1fr) minmax(0,.9fr)}
.pm-two .pm-stage{max-width:620px;margin-left:auto}.pm-two.r .pm-stage{margin-left:0;margin-right:auto}
.pm-chip{bottom:10px;left:10px;padding:6px 10px;border-radius:9px;font-size:12px;box-shadow:0 4px 14px rgba(15,23,42,.14)}
/* headings like "Explore more on ILM ORA" */
.pm h2{font-size:clamp(20px,1.9vw,26px);line-height:1.3;font-weight:500;letter-spacing:0;margin-bottom:4px}
.pm-lead{font-size:13.5px;line-height:1.55;margin:0 0 16px;max-width:620px}.pm-c .pm-lead{margin:0 auto 18px}
.pm[data-theme="dark"]{--lead:#9fb2cc}
.pm h1{font-size:clamp(32px,4.2vw,54px)}
.pm-tag{font-size:12px;padding:4px 12px;margin-bottom:12px}.pm-note{font-size:12px;margin-top:10px}
.pm-btn{padding:9px 18px;font-size:14px;border-radius:10px}
.pm-tabs{margin-bottom:24px}.pm-tabs button{padding:6px 12px;font-size:13px}
.pm-chk li{padding:8px 0 8px 28px;font-size:14px}.pm-chk li:before{top:11px;width:15px;height:15px}.pm-chk{margin-bottom:16px}
.pm-stp li{padding:9px 0}.pm-stp .dt{width:26px;height:26px;font-size:12px}
/* compact pro cards */
.pm-g3{gap:12px}.pm-fc{padding:16px;border-radius:12px;transition:transform .2s,border-color .2s}.pm-fc:hover,.pm-pn:hover{transform:translateY(-3px);border-color:var(--o)}
.pm-fc .ic{width:36px;height:36px;border-radius:10px;margin-bottom:10px}.pm h3{font-size:15px}.pm-fc p,.pm-ph p{font-size:13px;margin-top:3px}
.pm-ph{padding:16px;border-radius:12px}.pm-pn{padding:16px;border-radius:12px;transition:transform .2s,border-color .2s}.pm-pv{font-size:26px}.pm-pn ul{font-size:13px;margin:10px 0}.pm-pr{gap:10px}
.pm-nd{padding:7px 12px;font-size:13px;border-radius:10px}.pm-wf{margin-bottom:22px}
.pm-cta{border-radius:18px;padding:44px 6vw}.pm-cta p{font-size:14px;margin:4px 0 18px}
.pm-fl{padding:8px 12px;border-radius:12px;font-size:12px;box-shadow:0 6px 18px rgba(15,23,42,.14)}.pm-kb{border-radius:12px;box-shadow:0 8px 24px rgba(15,23,42,.18)}
.pm-rv{opacity:0;transform:translateY(14px);transition:opacity .5s ease,transform .5s ease}.pm-rv.in{opacity:1;transform:none}
@media(prefers-reduced-motion:reduce){.pm-rv{opacity:1;transform:none;transition:none}}
/* heading strip: white bar, full width, thin lines (like "Explore the ILM ORA Platform") */
.pm-sec{padding:0 5vw 40px}.pm-hero+.pm-sec,.pm-sec+.pm-sec,.pm-sec+.pm-cta{border-top:0}
.pm-hd{background:var(--card);border-top:1px solid var(--b);border-bottom:1px solid var(--b);margin:0 -5vw 26px;padding:14px 5vw 12px;text-align:center}
.pm-hd h2{margin:0}.pm-hd .pm-lead{margin:2px auto 0}.pm-hd+.pm-in>.pm-tabs{margin-top:0}
.pm-tx{background:var(--card);border:1px solid var(--b);border-radius:12px;padding:18px 20px}
/* nothing bold in headings */
.pm h1,.pm h2,.pm h3,.pm h4{font-weight:400}.pm-stp b,.pm-fc b,.pm-pt b{font-weight:500}.pm-pv{font-weight:600}
@media(min-width:1700px){.pm{font-size:18px}.pm-in,.pm-hero,.pm-fg{max-width:1560px}}
@media(min-width:2200px){.pm{font-size:21px}.pm-in,.pm-hero{max-width:1900px}}
@media(max-width:1200px){.pm-pr{grid-template-columns:repeat(3,1fr)}.pm-hero,.pm-two{gap:36px}.pm-kb{left:-12px}.pm-fl1{left:-8px}.pm-fl2{right:-4px}}
@media(max-width:900px){.pm-two,.pm-two.r{grid-template-columns:1fr;gap:24px}.pm-hero{padding:28px 5vw}.pm-hero,.pm-two,.pm-two.r{grid-template-columns:1fr;gap:34px}.pm-two.r>:first-child{order:0}.pm-hero{padding-top:36px}.pm-g3,.pm-pr{grid-template-columns:repeat(2,1fr)}.pm-sec{padding:0 5vw 28px}.pm-hv{padding-bottom:0}.pm-kb{position:static;width:100%;margin-top:18px}.pm-fl{position:static;margin:12px 10px 0 0;animation:none}.pm-two .pm-stage,.pm-two.r .pm-stage{margin:0 auto;max-width:100%}}
@media(max-width:600px){.pm-g3,.pm-pr,.pm-fm{grid-template-columns:1fr}.pm-pgd{grid-template-columns:repeat(2,1fr)}.pm-stage{padding:12px;border-radius:18px}.pm-sec{padding:0 5vw 24px}.pm-hd{padding:10px 5vw 9px;margin-bottom:18px}.pm-tx{padding:14px}.pm-cta{margin:0 4vw;padding:48px 5vw}.pm-btn{padding:11px 18px;font-size:14px}.pm-tabs{gap:6px}.pm-tabs button{padding:8px 12px;font-size:13px}.pm-kcols{gap:5px;padding:6px}.pm-tk{font-size:10px;padding:5px}.pm-chip{font-size:12px;left:8px}.pm-lg img{height:36px}.pm-two .pm-chk li{max-width:none}.pm-fl{font-size:12px}}
@media(max-width:380px){.pm h1{font-size:32px}.pm h2{font-size:24px}.pm-tabs button{font-size:12px;padding:7px 10px}.pm-pv{font-size:28px}.pm-lead{font-size:14px}}
`;

function Win({ src, title, chip, children }) {
  return (
    <div className="pm-stage">
      <div className="pm-win">
        <div className="pm-bar"><i /><i /><i />ilmora.texora.ai/{title}</div>
        {src ? <img src={I + src} alt={title} loading="lazy" /> : children}
      </div>
      {chip && <div className="pm-chip"><Ic n="spark" s={15} />{chip}</div>}
    </div>
  );
}
const Logo = ({ k }) => <div className="pm-lg"><img src={I + "partners/" + k + ".webp"} alt={k} loading="lazy" /></div>;
const Checks = ({ a }) => <ul className="pm-chk">{a.map(x => <li key={x}>{x}</li>)}</ul>;
const Hd = ({ h }) => <div className="pm-hd"><h2>{h[0]} <span>{h[1]}</span></h2>{h[2] && <p className="pm-lead">{h[2]}</p>}</div>;
const Sec = ({ id, cls = "", h, children }) => <section className={"pm-sec " + cls} id={id}>{h && <Hd h={h} />}<div className="pm-in">{children}</div></section>;

export default function ProjectManagement() {
  const [theme, setTheme] = useState("light");
  useEffect(() => { try { const t = localStorage.getItem("theme"); if (t === "dark" || t === "light") setTheme(t); } catch (e) {} }, []);
  useEffect(() => { try { localStorage.setItem("theme", theme); } catch (e) {} document.documentElement.classList.toggle("dark", theme === "dark"); document.documentElement.setAttribute("data-theme", theme); }, [theme]);
  const [tab, setTab] = useState("Projects");
  const [uc, setUc] = useState(0);
  const [st, setSt] = useState(0);
  const [bill, setBill] = useState("m");
  const [wi, setWi] = useState(0);
  const [pe, setPe] = useState("");
  const [sent, setSent] = useState(false);
  useEffect(() => { const t = setInterval(() => setWi(w => (w + 1) % WF.length), 900); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.08 });
    document.querySelectorAll(".pm .pm-two, .pm .pm-g3 > div, .pm .pm-pr > div, .pm .pm-pgd, .pm .pm-wf, .pm .pm-tabs, .pm-ph").forEach(el => { el.classList.add("pm-rv"); io.observe(el); });
    return () => io.disconnect();
  }, []);
  const T = TAB[tab], U = UC[uc], S = ST[st];
  const submit = e => {
    e.preventDefault(); const f = e.target;
    if (!f.co.value.trim()) return setPe("Enter your company name");
    if (!/^\S+@\S+\.\S+$/.test(f.em.value.trim())) return setPe("Enter a valid business email");
    setPe(""); setSent(true); f.reset();
  };
  const cards = (a) => <div className="pm-g3">{a.map(f => <div className="pm-fc" key={f[1]}><div className="ic"><Ic n={f[0]} s={22} /></div><h3>{f[1]}</h3><p>{f[2]}</p></div>)}</div>;

  return (
    <PublicLayout theme={theme} toggleTheme={() => setTheme(t => (t === "dark" ? "light" : "dark"))}>
    <div className="pm" data-theme={theme}>
      <style>{css}</style>


      <section className="pm-hero" id="top">
        <div>
          <span className="pm-tag">ILM ORA Project Management</span>
          <h1>Manage Every Project. <em>Empower</em> Every Team.</h1>
          <p className="pm-lead" style={{ marginTop: 20 }}>Bring your projects, people, tasks, and workflows together with one intelligent workspace built to help your team plan better, collaborate faster, and deliver exceptional results.</p>
          <button type="button" className="pm-btn" onClick={openSignupModal}>Get Started Free</button> <a className="pm-btn o" href="#showcase">Explore the Platform</a>
          <p className="pm-note">One workspace. Every project. Complete visibility.</p>
        </div>
        <div className="pm-hv">
          <Win src="hero.webp" title="projectmanagement" />
          <div className="pm-kb">
            <div className="pm-bar"><i /><i /><i />ilmora.texora.ai/projects/board</div>
            <div className="pm-kcols">
              <div className="pm-kc"><h5>To Do</h5><div className="pm-tk pm-mv1">Design review</div><div className="pm-tk g">Write release notes</div></div>
              <div className="pm-kc"><h5>In Progress</h5><div className="pm-tk p pm-mv2">API contract</div><div className="pm-tk">QA checklist</div></div>
              <div className="pm-kc"><h5>Done</h5><div className="pm-tk g">Kickoff deck</div></div>
            </div>
          </div>
          <div className="pm-fl pm-fl1"><i style={{ background: "#16a34a" }}><Ic n="spark" s={15} /></i><span><b>Project insight</b><small>2 tasks at risk this week</small></span></div>
          <div className="pm-fl pm-fl2"><i style={{ background: "#f97316" }}>72%</i><span><b>Texora Internal</b><small>On track</small></span></div>
        </div>
      </section>

      <section className="pm-sec pm-c" id="partners">
        <Hd h={["Built for Teams That", "Aim Higher.", "Partner identity concepts below are original design concepts, not real customers or approved partners."]} />
        <div className="pm-lt"><div>{[...PARTNERS, ...PARTNERS].map((k, i) => <Logo k={k} key={i} />)}</div></div>
      </section>

      <Sec id="showcase" h={["Everything Your Team Needs to", "Get More Done.", "From planning projects to completing tasks, ILM ORA gives your team the tools to manage every stage of work."]} cls="pm-c">
        <div className="pm-tabs">{Object.keys(TAB).map(k => <button key={k} className={k === tab ? "on" : ""} onClick={() => setTab(k)}><Ic n={TAB[k][5]} s={16} />{k}</button>)}</div>
        <div className="pm-two">
          <div className="pm-tx"><h2>{T[0]}</h2><p className="pm-lead">{T[1]}</p><Checks a={T[2]} /></div>
          <Win key={tab} src={T[3]} title={T[4]} chip={T[2][0]} />
        </div>
      </Sec>

      <Sec id="usecases" h={["One Workspace.", "Endless Possibilities.", "Pick a use case to see how teams run it."]} cls="pm-lav pm-c">
        <div className="pm-tabs">{UC.map((u, i) => <button key={u[0]} className={i === uc ? "on" : ""} onClick={() => setUc(i)}><i style={{ background: u[2] }}><Ic n={u[1]} s={14} /></i>{u[0]}</button>)}</div>
        <div className="pm-two">
          <div className="pm-tx"><h2>{U[0]}</h2><p className="pm-lead">{U[3]}</p><Checks a={U[4]} /></div>
          <Win key={uc} src={U[5]} title={"solutions/" + U[0].toLowerCase().replace(/ /g, "-")} chip={U[4][0]} />
        </div>
      </Sec>

      <Sec id="context" h={["Keep Every Project", "in Context.", "Connect projects, people, conversations, files, and deadlines in one place."]} cls="pm-lav">
        <div className="pm-two">
          <div>
            <ul className="pm-stp">{ST.map((s, j) => (
              <li key={s[0]} className={j === st ? "on" : ""} onClick={() => setSt(j)}>
                <span className="dt" style={j === st ? {} : { borderColor: COL[j], color: COL[j] }}>{j < st ? <Ic n="check" s={14} /> : j + 1}</span>
                <span><small>{s[0]}</small><b>{s[1]}</b>{j === st && <><p style={{ color: "var(--m)", marginTop: 4 }}>{s[2]}</p><Checks a={s[3]} /></>}</span>
              </li>))}</ul>
          </div>
          <div><Win key={st} src={S[4]} title="projects" chip={S[1]} /><p className="pm-cap">Each project shows its stage as work moves, from planned to delivered. Tasks, files and comments sit on the same page.</p></div>
        </div>
      </Sec>

      <Sec id="control" h={["Full Control.", "Complete Visibility.", "See who owns what, what is due, and where every project stands."]} cls="pm-alt pm-c">
        {cards(FC)}
      </Sec>

      <Sec id="limitless" h={["Your Workflow.", "Your Rules."]}>
        {AL.map((a, i) => (
          <div className={"pm-two " + (i % 2 ? "r" : "")} style={{ marginTop: 28 }} key={a[0]}>
            <div className="pm-tx"><h2>{a[0]}</h2><p className="pm-lead">{a[1]}</p></div>
            <Win src={a[2]} title={a[3]} chip={a[0]}>
              <div className="pm-pgd" style={{ margin: 0, padding: 18 }}>{PARTNERS.map(k => <Logo k={k} key={k} />)}</div>
            </Win>
          </div>))}
      </Sec>

      <Sec id="ai" h={["Work Smarter", "with AI.", "Turn project data into actionable insights with an intelligent project assistant."]} cls="pm-lav">
        <div className="pm-two">
          <div>
            <span className="pm-tag">AI-powered project management</span>
            <ul className="pm-chk">{["AI project summary", "Project risk identification", "Deadline prediction", "Automated progress reports"].map(x => <li key={x}>{x}<span className="pm-mini">Planned</span></li>)}</ul>
            <p className="pm-note">The panel shows an integration-ready preview. Features marked Planned are not live yet.</p>
          </div>
          <div><Win src="ai-assistant.webp" title="assistant" chip="Analyse with AI" /><p className="pm-cap">Insights are generated from sample data in this preview.</p></div>
        </div>
      </Sec>

      <Sec id="auto" h={["Let Your Work Flow", "Automatically.", "When something happens, ILM ORA does the next step for you."]} cls="pm-c">
        <div className="pm-wf">{WF.map((w, i) => <span key={w} style={{ display: "contents" }}><span className={"pm-nd " + (i === wi ? "on" : "")}>{w}</span>{i < WF.length - 1 && <span className="pm-ar"><Ic n="chev" s={18} /></span>}</span>)}</div>
        
      </Sec>

      <Sec id="stories" h={["Helping Teams", "Achieve More.", "Placeholder content until verified stories and results are provided."]} cls="pm-alt pm-c">
        <div className="pm-g3">{[["Customer quote", "Add a verified quote from a real team here."], ["Case study", "Add a verified case study with real project results."], ["Productivity statistic", "Add a measured result once you have one."]].map(x => <div className="pm-ph" key={x[0]}><span className="pm-mini" style={{ marginLeft: 0 }}>Placeholder</span><h3 style={{ marginTop: 10 }}>{x[0]}</h3><p>{x[1]}</p></div>)}</div>
      </Sec>

      <Sec id="enterprise" h={["Built for Teams.", "Ready for Enterprise."]} cls="pm-c">
        <div style={{ marginTop: 30 }}>{cards(EN)}</div>
      </Sec>

      <Sec id="partnership" cls="pm-lav">
        <div className="pm-two">
          <div className="pm-tx"><h2>Grow Together with <span>ILM ORA.</span></h2><p className="pm-lead">Build stronger business relationships, expand your capabilities, and create new opportunities through the ILM ORA partnership ecosystem.</p><span className="pm-mini" style={{ marginLeft: 0 }}>Design concepts, not real partners</span></div>
          <div className="pm-stage" style={{ padding: 0 }}>
            <div className="pm-bar"><i /><i /><i />ilmora.texora.ai/partnerships/apply</div>
            <form className="pm-fm" onSubmit={submit} noValidate>
              <div><label>Company name *</label><input name="co" /></div><div><label>Business email *</label><input name="em" type="email" /></div>
              <div><label>Contact person</label><input name="cp" /></div><div><label>Website</label><input name="web" placeholder="https://" /></div>
              <div className="w"><label>Partnership category</label><select name="cat">{CATS.map(c => <option key={c}>{c}</option>)}</select></div>
              <div className="w"><label>Business description</label><textarea name="ds" rows={2} /></div>
              <div className="w pm-er">{pe}</div><div className="w"><button className="pm-btn" type="submit">Submit application</button></div>
            </form>
            <div className="pm-sts"><span className="on">Submitted</span><span className={sent ? "on" : ""}>{sent ? "Under review" : "Under review"}</span><span>Approved</span></div>
            <p className="pm-note" style={{ padding: "0 16px 16px", margin: 0 }}>Demo only. Applications are not sent anywhere until a backend is connected.</p>
          </div>
        </div>
        <div className="pm-pgd">{PARTNERS.map(k => <Logo k={k} key={k} />)}</div>
      </Sec>

      <Sec id="pricing" h={["Simple Plans for", "Every Team", "Sample structure only. Prices and limits are configurable in the PLANS array."]} cls="pm-c">
        <div className="pm-tg"><button className={bill === "m" ? "on" : ""} onClick={() => setBill("m")}>Monthly</button><button className={bill === "a" ? "on" : ""} onClick={() => setBill("a")}>Annual</button></div>
        <div className="pm-pr">{PLANS.map((p, i) => { const v = bill === "m" ? p[1] : p[2]; return (
          <div className={"pm-pn " + (i === 2 ? "hl" : "")} key={p[0]}>
            <h3>{p[0]}</h3><div className="pm-pv">{v === null ? "Contact us" : v === 0 ? "Free" : "$" + v}</div>
            <small style={{ color: "var(--m)" }}>{v ? "per user / month, sample" : v === 0 ? "sample" : "\u00a0"}</small>
            <ul><li>{p[3]}</li><li>{p[4]}</li><li>{p[5]} storage</li><li>AI usage: {p[6]}</li><li>Support: {p[7]}</li></ul>
            <button type="button" className={"pm-btn " + (i === 2 ? "" : "o")} onClick={openSignupModal}>{v === null ? "Contact sales" : "Get started"}</button>
          </div>); })}</div>
      </Sec>

      <section className="pm-cta">
        <h2>Bring Your Entire Team <span>Together.</span></h2>
        <p>Start managing projects with more clarity, collaboration, and confidence.</p>
        <button type="button" className="pm-btn" onClick={openSignupModal}>Get Started</button> <a className="pm-btn o" href="#partnership">Book a Demo</a>
      </section>

    </div>
    </PublicLayout>
  );
}