"use client";

import React, { useEffect, useRef, useState } from "react";

/**
 * Admin Guide. Interactive practice walkthrough for organization admins:
 * 3 phases, 7 hands-on scenarios with error cases, an Access Control demo and a "Know every page" map.
 * Practice screens only. It makes no API calls and changes no real data.
 *
 * Usage: <AdminGuide />                 follows the dashboard theme (html.dark or data-theme="dark")
 *        <AdminGuide theme="light" />   or theme="dark" to force one
 *
 * All styles are scoped under .ilm-guide and the script only touches elements inside this component,
 * so nothing here can affect, or be affected by, the rest of the dashboard.
 */

const GUIDE_CSS = `@import url("https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Figtree:wght@400;500;600;700&display=swap");
.ilm-guide{border-radius:20px;min-height:100%}
.ilm-guide{
--bg:#f4f1ff;--cd:#fff;--sf:#f6f4fc;--tx:#1b1446;--mu:#5f5a80;--ln:#ddd8f3;--ac:#6d28d9;--a2:#4f46e5;--at:#efe8ff;--hi:rgba(109,40,217,.25);
--ok:#0b7a43;--ob:#e3f6ec;--er:#c0173c;--eb:#fde8ed;--wy:#8a5a00;--wb:#fff3d6;--sh:rgba(60,30,140,.18);color-scheme:light}@media(prefers-color-scheme:dark){.ilm-guide:not([data-theme=light]){--bg:#0f0c24;--cd:#191436;--sf:#211b45;--tx:#ece9ff;--mu:#a49fcb;--ln:#322b63;--ac:#a78bfa;--a2:#818cf8;--at:#2a2159;--ok:#7be0a6;--ob:#10301f;--er:#ff8fa8;--eb:#3a1424;--wy:#ffd37a;--wb:#35280a;--sh:rgba(0,0,0,.5);color-scheme:dark}}.ilm-guide[data-theme=dark]{--bg:#0f0c24;--cd:#191436;--sf:#211b45;--tx:#ece9ff;--mu:#a49fcb;--ln:#322b63;--ac:#a78bfa;--a2:#818cf8;--at:#2a2159;--ok:#7be0a6;--ob:#10301f;--er:#ff8fa8;--eb:#3a1424;--wy:#ffd37a;--wb:#35280a;--sh:rgba(0,0,0,.5);color-scheme:dark}.ilm-guide, .ilm-guide *{box-sizing:border-box}.ilm-guide{color:var(--tx);font:16px/1.55 Figtree,"Segoe UI",Arial,sans-serif;background:radial-gradient(900px 500px at 8% -5%,rgba(139,92,246,.30),transparent 60%),radial-gradient(800px 500px at 100% 10%,rgba(56,189,248,.22),transparent 60%),radial-gradient(700px 600px at 50% 105%,rgba(251,191,36,.16),transparent 60%),var(--bg);overflow-x:hidden}.ilm-guide .w{max-width:1180px;margin:0 auto;padding:0 20px}.ilm-guide h1,.ilm-guide h2,.ilm-guide h3,.ilm-guide .dsp{font-family:"Bricolage Grotesque",Figtree,sans-serif;letter-spacing:-.025em}.ilm-guide .hero{position:relative;padding:34px 0 30px;perspective:900px}.ilm-guide .logo{font:800 24px "Bricolage Grotesque";letter-spacing:-.03em}.ilm-guide .logo b{background:linear-gradient(90deg,var(--ac),#0ea5e9);-webkit-background-clip:text;background-clip:text;color:transparent}.ilm-guide h1{font-size:clamp(34px,5.6vw,66px);line-height:1.02;margin:22px 0 14px;font-weight:800;max-width:16ch}.ilm-guide .lead{color:var(--mu);max-width:58ch;font-size:18px;margin:0}.ilm-guide .floor{position:absolute;right:-5%;bottom:-10px;width:55%;height:230px;transform:rotateX(62deg);transform-origin:bottom;background:linear-gradient(var(--ln) 1.5px,transparent 1.5px) 0 0/44px 44px,linear-gradient(90deg,var(--ln) 1.5px,transparent 1.5px) 0 0/44px 44px;-webkit-mask-image:linear-gradient(transparent,#000);mask-image:linear-gradient(transparent,#000);pointer-events:none}.ilm-guide .tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;perspective:1000px;margin:6px 0 26px}.ilm-guide .tab{font:inherit;text-align:left;color:var(--tx);background:var(--cd);border:1px solid var(--ln);border-radius:18px;padding:16px 18px;cursor:pointer;transform:rotateX(14deg) translateZ(0);transform-origin:50% 100%;transition:transform .45s cubic-bezier(.2,.8,.2,1),box-shadow .45s,border-color .3s;box-shadow:0 2px 0 var(--ln)}.ilm-guide .tab:hover{transform:rotateX(6deg) translateY(-3px)}.ilm-guide .tab[aria-selected=true]{transform:rotateX(0) translateY(-8px);border-color:var(--ac);box-shadow:0 22px 40px -12px var(--sh),0 0 0 3px var(--hi);background:linear-gradient(160deg,var(--cd),var(--at))}.ilm-guide .tab .n{font:800 34px "Bricolage Grotesque";line-height:1;background:linear-gradient(135deg,var(--ac),#0ea5e9);-webkit-background-clip:text;background-clip:text;color:transparent}.ilm-guide .tab h3{margin:4px 0 2px;font-size:19px}.ilm-guide .tab p{margin:0;color:var(--mu);font-size:14px}.ilm-guide .tab:focus-visible,.ilm-guide .ch:focus-visible,.ilm-guide .rl button:focus-visible,.ilm-guide .ctl button:focus-visible,.ilm-guide .sw:focus-visible,.ilm-guide .pc:focus-visible{outline:3px solid var(--hi);outline-offset:2px}.ilm-guide .pane{animation:ig-flip .7s cubic-bezier(.2,.8,.2,1) both;transform-origin:50% 0;perspective:1400px}@keyframes ig-flip{from{opacity:0;transform:perspective(1400px) rotateX(-14deg) translateY(30px)}}.ilm-guide .tour{display:grid;grid-template-columns:230px 1fr;gap:24px;align-items:start}.ilm-guide .rl{list-style:none;margin:0;padding:0;position:sticky;top:12px;display:grid;gap:8px}.ilm-guide .rl button{width:100%;display:flex;gap:10px;align-items:center;text-align:left;font:600 15px Figtree;color:var(--mu);background:var(--cd);border:1px solid var(--ln);border-radius:12px;padding:10px 12px;cursor:pointer;transition:.3s}.ilm-guide .rl i{font-style:normal;width:26px;height:26px;border-radius:9px;background:var(--sf);display:grid;place-items:center;font-size:13px;flex:none}.ilm-guide .rl .on button{color:var(--tx);border-color:var(--ac);box-shadow:0 10px 24px -10px var(--sh);transform:translateX(6px)}.ilm-guide .rl .on i{background:var(--ac);color:#fff}.ilm-guide .rl .dn i{background:var(--ob);color:var(--ok)}.ilm-guide .deck{perspective:1800px}.ilm-guide .tilt{position:relative;transform:rotateY(-5deg) rotateX(2.5deg);transform-origin:70% 50%;transition:transform 1s cubic-bezier(.2,.8,.2,1)}.ilm-guide .tilt.play{transform:rotateY(0) rotateX(0)}.ilm-guide .tilt:before,.ilm-guide .tilt:after{content:"";position:absolute;inset:14px -12px -14px 12px;border-radius:18px;background:var(--at);border:1px solid var(--ln);z-index:-1;transform:translateZ(-30px)}.ilm-guide .tilt:after{inset:28px -24px -28px 24px;opacity:.6;transform:translateZ(-60px)}.ilm-guide .mock{background:var(--cd);border:1px solid var(--ln);border-radius:16px;overflow:hidden;position:relative;box-shadow:0 30px 60px -24px var(--sh)}.ilm-guide .bar{display:flex;gap:6px;align-items:center;padding:9px 14px;background:var(--sf);border-bottom:1px solid var(--ln);font-size:12.5px;color:var(--mu)}.ilm-guide .bar i{width:10px;height:10px;border-radius:50%;background:#f87171}.ilm-guide .bar i+i{background:#fbbf24}.ilm-guide .bar i+i+i{background:#34d399}.ilm-guide .bar span{margin-left:10px;background:var(--cd);border:1px solid var(--ln);border-radius:8px;padding:2px 12px}.ilm-guide .app{display:grid;grid-template-columns:152px 1fr;min-height:430px}.ilm-guide .side{background:var(--sf);border-right:1px solid var(--ln);padding:12px 8px;font-size:13.5px}.ilm-guide .side p{margin:0 0 10px 8px;font:800 16px "Bricolage Grotesque";color:var(--ac)}.ilm-guide .side div{padding:7px 10px;border-radius:8px;color:var(--mu);transition:.3s;margin-bottom:2px}.ilm-guide .side div.on{background:var(--at);color:var(--ac);font-weight:700;box-shadow:inset 3px 0 0 var(--ac)}.ilm-guide .main{padding:20px;position:relative}.ilm-guide .dlg{max-width:440px;margin:0 auto;background:var(--cd);border:1px solid var(--ln);border-radius:14px;padding:18px;box-shadow:0 14px 30px -18px var(--sh);animation:ig-up .45s cubic-bezier(.2,.8,.2,1)}@keyframes ig-up{from{opacity:0;transform:translateY(14px) scale(.98)}}.ilm-guide .dlg h2{margin:0 0 12px;font-size:20px}.ilm-guide .dlg h3{margin:0 0 6px;font-size:17px}.ilm-guide .f{margin-bottom:10px}.ilm-guide .f label{display:block;font-weight:600;font-size:13px;margin-bottom:3px}.ilm-guide .f label i{font-style:normal;color:var(--mu);font-weight:400}.ilm-guide .in{border:1px solid var(--ln);border-radius:8px;padding:7px 10px;min-height:36px;font-size:14px;background:var(--cd);transition:.25s}.ilm-guide .in.sel:after{content:"▾";float:right;color:var(--mu)}.ilm-guide .in.fo{border-color:var(--ac);box-shadow:0 0 0 3px var(--hi)}.ilm-guide .in.bd{border-color:var(--er);background:var(--eb)}.ilm-guide .ph2{color:var(--mu)}.ilm-guide .h{margin:3px 0 0;font-size:12.5px;color:var(--mu)}.ilm-guide .e2{margin:3px 0 0;font-size:12.5px;color:var(--er);font-weight:700;animation:ig-sh .4s}@keyframes ig-sh{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}.ilm-guide .act{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}.ilm-guide .bt{display:inline-block;padding:7px 15px;border-radius:9px;border:1px solid var(--ln);font-weight:600;font-size:14px;background:var(--cd)}.ilm-guide .bt.p{background:linear-gradient(135deg,var(--ac),var(--a2));color:#fff;border-color:transparent}.ilm-guide .bt.x{color:var(--er);border-color:var(--er);padding:3px 9px;font-size:12px}.ilm-guide .bt.d{opacity:.4}.ilm-guide .ok2{background:var(--ob);color:var(--ok);padding:9px 12px;border-radius:9px;font-weight:700;margin:0 0 8px;font-size:14px}.ilm-guide .er2{background:var(--eb);color:var(--er);padding:9px 12px;border-radius:9px;font-weight:700;margin:0 0 10px;font-size:14px;animation:ig-sh .4s}.ilm-guide .cols{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}.ilm-guide .cd{border:1px solid var(--ln);border-radius:10px;padding:9px 11px;font-size:13.5px}.ilm-guide .rw{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-top:1px solid var(--sf)}.ilm-guide .chip{font-size:12px;font-weight:700;padding:2px 9px;border-radius:99px;background:var(--wb);color:var(--wy)}.ilm-guide .chip.r{background:var(--eb);color:var(--er)}.ilm-guide .pg{height:8px;border-radius:5px;background:var(--sf);overflow:hidden;margin-top:6px}.ilm-guide .pg b{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--ac),#0ea5e9);transition:width 2.2s linear}.ilm-guide .cur{position:absolute;left:0;top:0;width:24px;height:24px;pointer-events:none;z-index:5;transition:transform .85s cubic-bezier(.4,0,.2,1);filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}.ilm-guide .cur.k:after{content:"";position:absolute;left:-6px;top:-6px;width:22px;height:22px;border-radius:50%;border:2px solid var(--ac);animation:ig-rp .5s}@keyframes ig-rp{from{transform:scale(.3);opacity:1}to{transform:scale(1.8);opacity:0}}.ilm-guide .strip{display:grid;grid-template-columns:1fr 1.4fr 1.4fr;gap:12px;margin:26px 0 12px}.ilm-guide .cell{background:var(--cd);border:1px solid var(--ln);border-radius:14px;padding:13px 15px;min-height:96px}.ilm-guide .cell h4{margin:0 0 5px;font:700 14px Figtree;color:var(--ac)}.ilm-guide .cell p,.ilm-guide .cell li{margin:0;font-size:14.5px}.ilm-guide .cell ul{margin:0;padding:0;list-style:none}.ilm-guide .cell li b{color:var(--ac)}.ilm-guide .cell.g.ok{background:var(--ob)}.ilm-guide .cell.g.ok h4,.ilm-guide .cell.g.ok p{color:var(--ok)}.ilm-guide .cell.g.bad{background:var(--eb)}.ilm-guide .cell.g.bad h4,.ilm-guide .cell.g.bad p{color:var(--er)}.ilm-guide .ctl{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:12px 0}.ilm-guide .ctl button{font:600 14px Figtree;padding:9px 16px;border-radius:10px;border:1px solid var(--ln);background:var(--cd);color:var(--tx);cursor:pointer}.ilm-guide .ctl .p{background:linear-gradient(135deg,var(--ac),var(--a2));color:#fff;border:0}.ilm-guide .nx{margin-left:auto;color:var(--mu);font-size:14px;font-weight:600}.ilm-guide .why{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.ilm-guide .wc{background:var(--cd);border:1px solid var(--ln);border-radius:14px;padding:14px;animation:ig-up .5s both}.ilm-guide .wc:nth-child(2){animation-delay:.08s}.ilm-guide .wc:nth-child(3){animation-delay:.16s}.ilm-guide .wc:nth-child(4){animation-delay:.24s}.ilm-guide .wc h4{margin:0 0 6px;font:800 15px "Bricolage Grotesque"}.ilm-guide .wc p{margin:0;font-size:14px;color:var(--mu)}.ilm-guide .wc.a{border-top:4px solid var(--ac)}.ilm-guide .wc.b{border-top:4px solid var(--er)}.ilm-guide .wc.c{border-top:4px solid #f59e0b}.ilm-guide .wc.d{border-top:4px solid var(--ok)}.ilm-guide .ml{font:800 15px "Bricolage Grotesque";margin:18px 0 8px}.ilm-guide .chs{display:flex;gap:8px;flex-wrap:wrap}.ilm-guide .ch{font:600 13.5px Figtree;border:1px solid var(--er);color:var(--er);background:var(--eb);border-radius:99px;padding:7px 14px;cursor:pointer}.ilm-guide .ch.on{background:var(--er);color:#fff}.ilm-guide .ac3{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}.ilm-guide .ac3 .cd{padding:14px}.ilm-guide .sr{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-top:1px solid var(--sf);font-size:14.5px}.ilm-guide .sw{width:46px;height:26px;border-radius:99px;border:0;background:var(--ln);position:relative;cursor:pointer;transition:.3s}.ilm-guide .sw:after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.3s;box-shadow:0 1px 3px rgba(0,0,0,.3)}.ilm-guide .sw[aria-checked=true]{background:var(--ok)}.ilm-guide .sw[aria-checked=true]:after{transform:translateX(20px)}.ilm-guide .note{background:var(--wb);color:var(--wy);border-radius:12px;padding:12px 14px;font-weight:600;margin-bottom:18px;transition:.3s}.ilm-guide .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;perspective:1200px}.ilm-guide .pc{text-align:left;font:inherit;color:inherit;background:var(--cd);border:1px solid var(--ln);border-radius:16px;padding:15px;cursor:pointer;transition:transform .4s cubic-bezier(.2,.8,.2,1),box-shadow .4s,border-color .3s}.ilm-guide .pc:hover,.ilm-guide .pc.o{transform:rotateX(4deg) translateY(-6px);box-shadow:0 22px 34px -18px var(--sh);border-color:var(--ac)}.ilm-guide .pc h3{margin:0;font-size:18px}.ilm-guide .pc small{color:var(--mu);font-size:12.5px}.ilm-guide .pc p{margin:6px 0 0;font-size:14.5px}.ilm-guide .pc .more{display:none;margin-top:9px;padding-top:9px;border-top:1px dashed var(--ln);font-size:13.5px;color:var(--mu)}.ilm-guide .pc.o .more{display:block;animation:ig-up .4s}.ilm-guide .viz{display:flex;gap:4px;align-items:flex-end;height:28px;margin:8px 0 2px}.ilm-guide .viz b{width:10px;background:linear-gradient(var(--ac),#0ea5e9);border-radius:3px;animation:ig-gr 2.2s ease-in-out infinite alternate}.ilm-guide .viz b:nth-child(2){animation-delay:.3s}.ilm-guide .viz b:nth-child(3){animation-delay:.6s}.ilm-guide .viz b:nth-child(4){animation-delay:.9s}@keyframes ig-gr{from{height:18%}to{height:100%}}.ilm-guide h2.s{font-size:30px;margin:6px 0 4px}.ilm-guide .foot{text-align:center;color:var(--mu);font-size:13.5px;padding:44px 0 30px}@media(max-width:860px){.ilm-guide .tabs{grid-template-columns:1fr}.ilm-guide .tab{transform:none}.ilm-guide .tour{grid-template-columns:1fr}.ilm-guide .rl{position:static;display:flex;overflow-x:auto}.ilm-guide .rl button{white-space:nowrap}.ilm-guide .strip,.ilm-guide .why,.ilm-guide .ac3{grid-template-columns:1fr}.ilm-guide .app{grid-template-columns:1fr}.ilm-guide .side{display:none}.ilm-guide .cols{grid-template-columns:1fr}.ilm-guide .tilt{transform:none}.ilm-guide .tilt:before,.ilm-guide .tilt:after{display:none}.ilm-guide .floor{display:none}}@media(prefers-reduced-motion:reduce){.ilm-guide, .ilm-guide *{animation:none!important;transition:none!important}}`;

const GUIDE_MARKUP = `<div class="w">
<header class="hero"><div class="floor"></div><div class="logo">ILM <b>ORA</b></div>
<h1>Run your whole organization from one screen</h1>
<p class="lead">Learn it by watching it. Every step shows where to go, what to type, what you get, and what happens behind the scenes. Every mistake shows why it happened and how to fix it. Practice screens only: nothing here changes real data.</p></header>
<div class="tabs" id="tabs" role="tablist"></div>
<div id="out"></div>
<div class="foot">ILM ORA Admin Guide · ilmora.texora.ai</div>
</div>`;

// The walkthrough engine. Runs against one root element and returns a stop function.
function startGuide(root) {
  const $ = (i) => root.querySelector("#" + i),
    RM = matchMedia("(prefers-reduced-motion:reduce)").matches,
    sl = (ms) => new Promise((r) => setTimeout(r, RM ? 20 : ms));
  const AS = [
      "Batches",
      "Members",
      "Course Management",
      "Assessment System",
      "Access Control",
      "Video Management",
      "File Management",
    ],
    TS = [
      "Batches",
      "Course Management",
      "Upload Videos",
      "Assessments",
      "Attendance",
      "Live",
    ],
    SS = [
      "My Courses",
      "Video Lectures",
      "Documents",
      "Assignments",
      "Assessments",
      "Attendance",
      "Live Classes",
    ];
  const BT = "Java Basics January (BATCH-3DDE7A)";
  const mem = () => ({
    side: AS,
    menu: "Members",
    url: "/admin/members",
    t: "Add member",
    go: "Add member",
    F: [
      ["email", "Email", "x", { ph: "name@company.com" }],
      [
        "name",
        "Name (optional)",
        "x",
        { h: "Required for a person who does not have an account yet" },
      ],
      ["role", "Role", "s", { d: "Employee" }],
      [
        "batch",
        "Batch (optional)",
        "s",
        { d: "No batch", h: "Leave it on ‘No batch’ to add no batch." },
      ],
    ],
  });
  const pick = (t, h, rows, cb, go) =>
    `<div class="dlg"><h2>${t}</h2><div class="in ph2">Search by name or email</div><p class="h">${h}</p>${rows.map((r) => `<div class="rw"><span>${cb ? (r[2] ? "☑" : "☐") : r[2] ? "◉" : "○"} ${r[0]} <span class="ph2">${r[1]}</span></span></div>`).join("")}<div class="act"><span class="bt">Cancel</span><span class="bt p" id="tg">${go}</span></div></div>`;
  const ppl = (n, tr, sh, st) =>
    `<div class="dlg" style="max-width:560px"><h3>People in this batch</h3><p class="h">Add the trainer first. Then add the employees.</p>${n ? `<p class="ok2">${n}</p>` : ""}<div class="cols"><div class="cd"><b>Trainer</b>${tr}</div><div class="cd"><b>${sh}</b>${st}</div></div></div>`;
  const W = (a, b, c, d) => ({ a, b, c, d });
  const SC = [
    {
      p: 1,
      n: "Create a batch",
      side: AS,
      menu: "Batches",
      url: "/admin/batches",
      t: "Create batch",
      go: "Create batch",
      F: [
        ["name", "Batch name", "x", { r: 1, ph: "Enter batch name" }],
        [
          "course",
          "Course",
          "s",
          { o: 1, d: "No course yet", h: "You can add the course later." },
        ],
        ["start", "Start date", "x", { r: 1, ph: "dd/mm/yyyy" }],
        ["end", "End date", "x", { r: 1, ph: "dd/mm/yyyy" }],
        ["mode", "Mode", "s", { r: 1, d: "Select a mode" }],
        ["cap", "Capacity", "x", { o: 1, ph: "For example 30" }],
      ],
      S: [
        ["name", "Java Basics January"],
        ["start", "12/01/2027"],
        ["end", "12/03/2027"],
        ["mode", "Online"],
        ["cap", "30"],
      ],
      ok: "Batch created. Code: BATCH-3DDE7A",
      next: "Add a trainer",
      bg: "ILM ORA saves the batch to your organization only and creates its own code, BATCH-3DDE7A. The status follows your dates: Upcoming until 12 January, Running until 12 March, then Ended.",
      errs: [
        {
          n: "Save with nothing filled",
          S: [],
          er: {
            name: "Enter a batch name",
            start: "Pick a start date",
            end: "Pick an end date",
            mode: "Choose a mode",
          },
          get: "Four red messages, one under each required field.",
          why: "A batch needs a name, both dates and a mode. Without them ILM ORA cannot work out its status or its schedule.",
          after:
            "Nothing is saved. No code is made and no plan limit is used. The form stays open with your entries.",
          fix: "Fill the four marked fields and click Create batch again.",
        },
        {
          n: "Plan limit reached",
          S: [
            ["name", "Java Basics January"],
            ["start", "12/01/2027"],
            ["end", "12/03/2027"],
            ["mode", "Online"],
          ],
          er0: "Your plan limits the number of batches.",
          get: "A red banner at the top of the form.",
          why: "Every plan has a maximum number of batches, and your organization has used all of them.",
          after: "The batch is not created. Existing batches are not touched.",
          fix: "Delete a batch you no longer use, or contact ILM ORA to raise the limit.",
        },
      ],
    },
    {
      p: 1,
      n: "Add a trainer",
      ...mem(),
      S: [
        ["email", "ravi.kumar@company.com"],
        ["name", "Ravi Kumar"],
        ["role", "Trainer"],
        ["batch", BT],
      ],
      ok: "Account created. A set-password email was sent.",
      next: "Add an employee",
      bg: "A trainer account is created inside your organization and one trainer seat is used. Ravi gets an email to set a password, and is placed in the chosen batch automatically. If the email already has an ILM ORA account, an invitation is sent instead and the seat stays held until it is accepted.",
      errs: [
        {
          n: "Email typed wrongly",
          S: [["email", "ravi.kumar"]],
          er0: "Please enter a valid email address.",
          get: "A red message under the Email field.",
          why: "The text has no @ or domain, so no email could be sent to it.",
          after: "No account is made and no seat is used.",
          fix: "Type the full address, such as ravi.kumar@company.com.",
        },
        {
          n: "Email belongs elsewhere",
          S: [
            ["email", "admin@othercompany.com"],
            ["name", "Admin"],
          ],
          er0: "This email cannot be added.",
          get: "A red banner: This email cannot be added.",
          why: "The email already belongs to another organization or to a different type of account. ILM ORA keeps organizations separate for privacy.",
          after: "Nothing is created and nobody is notified.",
          fix: "Use a different email address for this person.",
        },
        {
          n: "No seats left",
          S: [
            ["email", "meena@company.com"],
            ["name", "Meena Iyer"],
            ["role", "Trainer"],
          ],
          er0: "No seats are available.",
          get: "A red banner: No seats are available.",
          why: "All trainer seats in your plan are used by members or pending invitations.",
          after: "The person is not added. Nothing else changes.",
          fix: "Remove an unused member, cancel a pending invitation, or contact ILM ORA to add seats.",
        },
      ],
    },
    {
      p: 1,
      n: "Add an employee",
      ...mem(),
      S: [
        ["email", "asha.rao@company.com"],
        ["name", "Asha Rao"],
        ["role", "Employee"],
        ["batch", BT],
      ],
      ok: "Account created. A set-password email was sent.",
      next: "Put people in a batch",
      bg: "One employee seat is used. If you chose a batch, ILM ORA places the employee there on its own, normally within 30 seconds. If that batch has no trainer yet, the employee waits and joins the moment a trainer is added.",
      errs: [
        {
          n: "Batch is full",
          S: [
            ["email", "dev@company.com"],
            ["name", "Dev Patel"],
            ["role", "Employee"],
            ["batch", "Python Evening (BATCH-91AC20)"],
          ],
          er0: "This batch is full.",
          get: "A red banner: This batch is full.",
          why: "The batch has reached its capacity, for example 30 of 30 employees.",
          after:
            "The employee is not placed. Check the account and seat state in Members.",
          fix: "Raise the capacity under Edit details, or choose another batch.",
        },
        {
          n: "Batch has no trainer",
          ok: "Saved. The employee is waiting for a trainer.",
          S: [
            ["email", "kiran@company.com"],
            ["name", "Kiran Rao"],
            ["role", "Employee"],
            ["batch", "Go Basics (BATCH-5BB210)"],
          ],
          er0: "",
          get: "Saved, with Waiting for trainer in Batch assignments.",
          why: "A batch needs its trainer before employees can join. This is not a failure.",
          after:
            "The employee is queued and attaches automatically about 30 seconds after a trainer is added.",
          fix: "Add the trainer to that batch. Nothing else is needed.",
        },
      ],
    },
    {
      p: 1,
      n: "Put people in a batch",
      side: AS,
      menu: "Batches",
      url: "/admin/batches",
      next: "Create the course",
      R: [
        {
          h: ppl(
            "",
            '<p class="ph2">No trainer yet. Add the trainer first.</p><span class="bt p" id="tg">Add trainer</span>',
            "Employees (0 of 30)",
            '<p class="ph2">No employees yet.</p><span class="bt d">Add employees</span>',
          ),
          e: "Open the batch, click Add trainer",
          g: "Add employees stays disabled until a trainer is in.",
        },
        {
          h: pick(
            "Add trainer",
            "Trainers who are already in this batch are not listed.",
            [
              ["Ravi Kumar", "ravi.kumar@company.com", 1],
              ["Meena Iyer", "meena@company.com", 0],
            ],
            0,
            "Add trainer",
          ),
          e: "Choose Ravi Kumar, click Add trainer",
          g: "Trainer added.",
        },
        {
          h: ppl(
            "Trainer added.",
            '<div class="rw"><span>ravi.kumar@company.com</span><span class="bt x">Remove trainer</span></div>',
            "Employees (0 of 30)",
            '<span class="bt p" id="tg">Add employees</span>',
          ),
          e: "Click Add employees",
          g: "Now the employees can be chosen.",
        },
        {
          h: pick(
            "Add employees",
            "Only employees who are not in any batch are listed.",
            [
              ["Asha Rao", "asha.rao@company.com", 1],
              ["Karan Shah", "karan@company.com", 1],
              ["Dev Patel", "dev@company.com", 0],
            ],
            1,
            "Add employees",
          ),
          e: "Tick Asha Rao and Karan Shah, click Add employees",
          g: "2 employees added.",
        },
        {
          h: ppl(
            "2 employees added.",
            '<div class="rw"><span>ravi.kumar@company.com</span></div>',
            "Employees (2 of 30)",
            '<div class="rw"><span>asha.rao@company.com</span></div><div class="rw"><span>karan@company.com</span></div>',
          ),
          e: "Nothing more to enter",
          g: "2 of 30 batch seats are used.",
        },
      ],
      bg: "Each batch holds one trainer and many employees, and an employee can be in one batch at a time. Removing the trainer also removes that batch's employees, and the confirmation tells you how many.",
      errs: [
        {
          n: "Add employees is greyed out",
          h: ppl(
            "",
            '<p class="ph2">No trainer yet.</p>',
            "Employees (0 of 30)",
            '<span class="bt d">Add employees</span>',
          ),
          get: "The button is disabled and cannot be clicked.",
          why: "Employees are placed under a trainer, so the batch must have one first.",
          after: "Nothing is lost. Employees you add on Members will wait.",
          fix: "Click Add trainer and choose a trainer.",
        },
        {
          n: "Placement timed out",
          h: `<div class="dlg" style="max-width:520px"><h3>Batch assignments</h3><div class="rw"><span>dev@company.com</span><span class="chip r">Timed out</span><span class="bt p" id="tg">Retry</span></div></div>`,
          get: "A Timed out status with a Retry button.",
          why: "No answer came back within 5 minutes, often a short network or service delay.",
          after:
            "The person stays in your organization, but is not yet in the batch.",
          fix: "Click Retry on the Batch assignments tab of Members.",
        },
      ],
    },
    {
      p: 2,
      n: "Create the course",
      side: AS,
      menu: "Course Management",
      url: "/admin/courses",
      t: "Create Course",
      go: "Create Course",
      F: [
        ["name", "Course Name", "x", { r: 1, ph: "e.g. React for Beginners" }],
        ["cat", "Category", "x", { r: 1, ph: "e.g. Web Development" }],
        ["desc", "Description", "x", { ph: "Brief course description…" }],
        [
          "tr",
          "Assign Trainer",
          "s",
          {
            r: 1,
            d: "Select a trainer…",
            h: "The selected trainer will own and manage this course.",
          },
        ],
      ],
      S: [
        ["name", "Java Basics"],
        ["cat", "Development"],
        ["desc", "Core Java for beginners"],
        ["tr", "Ravi Kumar"],
      ],
      ok: "Course created and assigned successfully!",
      next: "Trainer adds a lecture",
      bg: "The course is saved with Ravi as its owner and appears in his Course Management. To use it, open Batches, click the batch, choose Edit details, and pick this course.",
      errs: [
        {
          n: "Create with nothing filled",
          S: [],
          er0: "Course name is required",
          get: "Messages for the course name, category and trainer.",
          why: "A course needs a name and a category to be listed, and a trainer to own and manage it.",
          after: "No course is created, and no trainer receives anything.",
          fix: "Fill Course Name and Category, choose a trainer, and click Create Course.",
        },
      ],
    },
    {
      p: 2,
      n: "Trainer adds a lecture",
      side: TS,
      menu: "Upload Videos",
      url: "/trainer/upload-videos",
      t: "Upload Video",
      go: "Publish",
      F: [
        [
          "title",
          "Title",
          "x",
          { r: 1, ph: "Add a title that describes your video" },
        ],
        ["desc", "Description", "x", { ph: "Tell viewers about your video" }],
        ["cat", "Category", "s", { d: "Select Category" }],
        ["batch", "Batch", "s", { d: "Select Batch" }],
        [
          "vis",
          "Visibility",
          "s",
          { d: "Public", h: "Private: only enrolled batch employees can view." },
        ],
      ],
      S: [
        ["title", "Introduction to Java"],
        ["desc", "Setting up and first program"],
        ["cat", "Development"],
        ["batch", "Java Basics January"],
        ["vis", "Private"],
      ],
      ok: "Published. The batch employees can now open this lecture.",
      next: "See what the employee gets",
      bg: "The video is stored and attached to the batch. With Private, only employees enrolled in that batch can play it. The admin sees it in Video Management as well.",
      errs: [
        {
          n: "Published without a batch",
          S: [["title", "Introduction to Java"]],
          er0: "Select a batch before you publish, or the lecture is saved as a private draft.",
          get: "A warning that the lecture is a private draft.",
          why: "A lecture reaches employees only through a batch. With none chosen there is nobody to show it to.",
          after: "The video is saved, but no employee can see it.",
          fix: "Choose the batch and publish again.",
        },
      ],
    },
    {
      p: 2,
      n: "Employee learns",
      side: SS,
      menu: "My Courses",
      url: "/student/courses",
      next: "Explore every admin page",
      R: [
        {
          h: `<div class="dlg" style="max-width:520px"><h3>My Courses</h3><div class="cd"><b>Java Basics</b><div class="ph2">Ravi Kumar · Java Basics January</div><div class="pg"><b style="width:0"></b></div><div class="act"><span class="bt p" id="tg">Open course</span></div></div></div>`,
          e: "Click the course",
          g: "The course opens.",
        },
        {
          h: `<div class="dlg" style="max-width:520px"><h3>Java Basics</h3><div class="cd"><b>Introduction to Java</b><div class="ph2">Video</div><div class="act"><span class="bt p" id="tg">Play Video</span><span class="bt">Transcript</span></div></div></div>`,
          e: "Click Play Video",
          g: "The lecture plays inside the page.",
        },
        {
          h: `<div class="dlg" style="max-width:520px"><h3>Introduction to Java</h3><div class="cd" style="background:var(--sf)"><b>▶ Playing</b><div class="ph2">Keep watching… (80% needed)</div><div class="pg"><b class="run"></b></div></div></div>`,
          e: "Watch the lecture. There is no Mark as Watched button",
          g: "Progress is saved automatically after 80% of the video.",
        },
        {
          h: `<div class="dlg" style="max-width:520px"><h3>Java Basics</h3><div class="cd"><b>Introduction to Java</b><div class="ok2" style="margin-top:6px">Done</div><div class="act"><span class="bt">Replay Video</span></div></div></div>`,
          e: "Nothing more to enter",
          g: "The module shows Done and course progress goes up.",
        },
      ],
      bg: "Access is checked by membership: the employee must be in the batch, and the batch must be linked to the course. Progress is saved per employee, and no one else sees it.",
      errs: [
        {
          n: "Employee sees no course",
          h: `<div class="dlg" style="max-width:520px"><h3>My Courses</h3><p class="ph2" style="padding:26px 0;text-align:center">No courses yet.</p></div>`,
          get: "An empty My Courses list.",
          why: "Either the employee is not in a batch, or the batch has no course linked.",
          after: "Nothing is broken. The course appears once both are true.",
          fix: "Check Batches › People in this batch, then Edit details to confirm the course is linked.",
        },
      ],
    },
  ];
  const GD = [
    [
      "Course Management",
      "/admin/courses",
      "Create, assign and manage all courses.",
      "Open it to create a course and choose its trainer. Fields: Course Name, Category, Description, Assign Trainer.",
    ],
    [
      "Assessment System",
      "/admin/assessment-system",
      "Review every quiz, assignment, coding problem and study plan.",
      "Open it to see what trainers created and how employees did. Open a quiz for attempts, an assignment for submissions.",
    ],
    [
      "Access Control",
      "/admin/access-control",
      "Switch features on or off for trainers and employees.",
      "Open it when a role should or should not do something, such as create quizzes or mark attendance.",
    ],
    [
      "Video Management",
      "/admin/videos",
      "All lecture videos your trainers uploaded.",
      "Check what is published and find a video by title or trainer.",
    ],
    [
      "File Management",
      "/admin/files",
      "All documents your trainers uploaded.",
      "Check published files and storage used.",
    ],
    [
      "Live & Recorded Control",
      "/admin/live-sessions",
      "Watch and manage live sessions and recordings.",
      "See who is live now, and edit or delete a session.",
    ],
    [
      "Certificates",
      "/admin/certificates",
      "Issue certificates to employees.",
      "Open it when an employee completes a course. Fields: Employee Email, Employee Name, Course Name, Certificate Type, Certificate File.",
    ],
    [
      "Reports",
      "/admin/reports",
      "Drill from trainers to batches to employees.",
      "See progress for any trainer, batch or employee.",
    ],
    [
      "Usage Analytics",
      "/admin/usage",
      "How people use the platform.",
      "Find peak hours and activity trends to plan around.",
    ],
    [
      "Skill Analytics",
      "/admin/skill-analytics",
      "Skill strength across all batches.",
      "Find employees scoring below 50% who need attention.",
    ],
    [
      "Attendance",
      "/admin/attendance",
      "Attendance for every batch.",
      "Check sessions marked and download reports for a day, week, month or custom range.",
    ],
    [
      "Feedback Review",
      "/admin/feedback-review",
      "What employees say about sessions.",
      "Spot batches or trainers that need help, and set alerts for a batch.",
    ],
    [
      "Settings",
      "/admin/settings",
      "Your organization profile.",
      "Open it once at the start: Organisation Name, Support Email, Contact Number, Branding.",
    ],
  ];
  const PH = [
    [1, "Set up your people", "Batch, trainer, employee"],
    [2, "Deliver the content", "Course, lecture, employee view"],
    [3, "Stay in control", "Access, reports, every page"],
  ];
  let ph = 1,
    si = 0,
    run = 0,
    done = new Set(),
    cur,
    mk;
  $("tabs").innerHTML = PH.map(
    (p) =>
      `<button class="tab" role="tab" data-p="${p[0]}"><div class="n">${p[0]}</div><h3>${p[1]}</h3><p>${p[2]}</p></button>`,
  ).join("");
  root
    .querySelectorAll(".tab")
    .forEach((b) => (b.onclick = () => show(+b.dataset.p)));
  function show(p) {
    ph = p;
    run++;
    root
      .querySelectorAll(".tab")
      .forEach((b) => b.setAttribute("aria-selected", +b.dataset.p == p));
    const o = $("out");
    o.innerHTML = p < 3 ? stage() : guide();
    o.firstElementChild.className += " pane";
    if (p < 3) {
      cur = $("cur");
      mk = $("main");
      root
        .querySelectorAll(".rl button")
        .forEach((b) => (b.onclick = () => pl(+b.dataset.i, -1)));
      $("rep").onclick = () => pl(si, -1);
      pl(
        SC.findIndex((s) => s.p == p),
        -1,
      );
    } else {
      root
        .querySelectorAll(".pc")
        .forEach((c) => (c.onclick = () => c.classList.toggle("o")));
      root.querySelectorAll(".sw").forEach(
        (s) =>
          (s.onclick = () => {
            const on = s.getAttribute("aria-checked") != "true";
            s.setAttribute("aria-checked", on);
            $("nt").textContent =
              s.dataset.t +
              (on
                ? " is switched on. The option is available again."
                : " is switched off. They cannot use it until you switch it back on.");
          }),
      );
    }
  }
  function stage() {
    return `<div class="tour"><ul class="rl" id="rl">${SC.map((s, i) => (s.p == ph ? `<li id="r${i}"><button data-i="${i}"><i>${SC.filter((x) => x.p == ph).indexOf(s) + 1}</i>${s.n}</button></li>` : "")).join("")}</ul><div><div class="deck"><div class="tilt" id="tilt"><div class="mock"><div class="bar"><i></i><i></i><i></i><span id="url"></span></div><div class="app"><div class="side" id="side"></div><div class="main" id="main"></div></div>
  <svg class="cur" id="cur" viewBox="0 0 22 22"><path d="M3 2l14 8-6 1.5L8.5 18z" fill="#1b1446" stroke="#fff" stroke-width="1.5"/></svg></div></div></div>
  <div class="strip"><div class="cell"><h4>1 · Go to</h4><p id="g1"></p></div><div class="cell"><h4>2 · Enter</h4><ul id="g2"></ul></div><div class="cell g" id="g3c"><h4 id="g3t">3 · You get</h4><p id="g3"></p></div></div>
  <div class="ctl"><button class="p" id="rep">Replay</button><span class="nx" id="nx"></span></div>
  <div class="ml">What can go wrong here? Choose one to watch it happen.</div><div class="chs" id="chs"></div>
  <div class="ml" id="wt">Behind the scenes</div><div class="why" id="why"></div></div></div>`;
  }
  function guide() {
    return `<div><h2 class="s dsp">Control who can do what</h2><p class="lead" style="margin-bottom:16px">Try the switches. This is the idea behind Access Control.</p><div class="note" id="nt">Switch a feature off to see what happens.</div>
  <div class="ac3">${[
    ["Trainers", ["Create & manage quizzes", "Mark employee attendance"]],
    ["Employees", ["Attempt quizzes", "Submit assignments"]],
  ]
    .map(
      (g) =>
        `<div class="cd"><b>${g[0]}</b>${g[1].map((f) => `<div class="sr"><span>${f}</span><button class="sw" role="switch" aria-checked="true" aria-label="${f}" data-t="${g[0]} › ${f}"></button></div>`).join("")}</div>`,
    )
    .join("")}</div>
  <h2 class="s dsp">Know every page</h2><p class="lead" style="margin-bottom:16px">Everything in your admin menu, what it is for, and when to open it. Click a card.</p>
  <div class="grid">${GD.map((g) => `<button class="pc"><h3>${g[0]}</h3><small>${g[1]}</small><div class="viz"><b></b><b></b><b></b><b></b></div><p>${g[2]}</p><div class="more"><b>When to open:</b> ${g[3]}</div></button>`).join("")}</div></div>`;
  }
  const pos = (el) => {
    let x = 0,
      y = 0,
      n = el,
      m = $("main").offsetParent;
    while (n && n !== m) {
      x += n.offsetLeft;
      y += n.offsetTop;
      n = n.offsetParent;
    }
    return [x + Math.min(el.offsetWidth * 0.4, 60), y + el.offsetHeight * 0.55];
  };
  const mv = (el) => {
    const [x, y] = pos(el);
    cur.style.transform = `translate(${x}px,${y}px)`;
  };
  const clk = async () => {
    cur.classList.remove("k");
    void cur.offsetWidth;
    cur.classList.add("k");
    await sl(450);
  };
  async function typ(sp, t, sel) {
    if (sel) {
      sp.textContent = t;
      return;
    }
    for (const c of t) {
      sp.textContent += c;
      await sl(42);
    }
  }
  function form(s, vals, er, er0) {
    let h = `<div class="dlg"><h2>${s.t}</h2>${er0 ? `<p class="er2">${er0}</p>` : ""}`;
    s.F.forEach((f) => {
      const o = f[3] || {};
      h += `<div class="f"><label>${f[1]}${o.r ? " *" : ""}${o.o ? " <i>(optional)</i>" : ""}</label><div class="in ${f[2] == "s" ? "sel" : ""} ${er && er[f[0]] ? "bd" : ""}" id="f-${f[0]}">${vals[f[0]] || `<span class="ph2">${o.d || o.ph || ""}</span>`}</div>${o.h ? `<p class="h">${o.h}</p>` : ""}${er && er[f[0]] ? `<p class="e2">${er[f[0]]}</p>` : ""}</div>`;
    });
    return (
      h +
      `<div class="act"><span class="bt">Cancel</span><span class="bt p" id="go">${s.go}</span></div></div>`
    );
  }
  function info(go, en, ge, bad) {
    $("g1").textContent = go;
    $("g2").innerHTML = en.map((x) => `<li>${x}</li>`).join("");
    $("g3").textContent = ge;
    $("g3c").className = "cell g " + (ge ? (bad ? "bad" : "ok") : "");
    $("g3t").textContent = bad ? "3 · You get an error" : "3 · You get";
  }
  function whyc(e, s) {
    $("wt").textContent = e
      ? "Why it happened, and what next"
      : "Behind the scenes";
    $("why").innerHTML = e
      ? `<div class="wc a"><h4>What was done</h4><p>${e.n}</p></div><div class="wc b"><h4>Why the error appears</h4><p>${e.why}</p></div><div class="wc c"><h4>What happens after</h4><p>${e.after}</p></div><div class="wc d"><h4>How to fix it</h4><p>${e.fix}</p></div>`
      : `<div class="wc a" style="grid-column:1/-1"><h4>What ILM ORA does for you</h4><p>${s.bg}</p></div>`;
  }
  async function pl(i, ei) {
    si = i;
    const my = ++run,
      s = SC[i],
      ok = () => my == run,
      E = ei >= 0 ? s.errs[ei] : null;
    root.querySelectorAll(".rl li").forEach((l) => (l.className = ""));
    $("r" + i).className = "on";
    SC.forEach((x, k) => {
      if (done.has(k) && k != i) $("r" + k) && ($("r" + k).className = "dn");
    });
    $("tilt").classList.add("play");
    $("url").textContent = "ilmora.texora.ai" + s.url;
    $("nx").textContent = s.next ? "Next up: " + s.next : "";
    $("chs").innerHTML = s.errs
      .map(
        (e, k) =>
          `<button class="ch ${k == ei ? "on" : ""}" data-k="${k}">${e.n}</button>`,
      )
      .join("");
    root
      .querySelectorAll(".ch")
      .forEach((b) => (b.onclick = () => pl(si, +b.dataset.k)));
    whyc(E, s);
    const side = (on) => {
      $("side").innerHTML =
        `<p>ILM ORA</p>` +
        s.side
          .map(
            (m) =>
              `<div data-m="${m}" class="${on && m == s.menu ? "on" : ""}">${m}</div>`,
          )
          .join("");
    };
    side(0);
    mk.innerHTML =
      '<p class="ph2" style="text-align:center;padding:50px 0">Dashboard</p>';
    info("", [], "", 0);
    cur.style.transform = "translate(560px,380px)";
    await sl(700);
    if (!ok()) return;
    mv(
      [...root.querySelectorAll("#side div")].find(
        (d) => d.dataset.m == s.menu,
      ),
    );
    info("Menu › " + s.menu, [], "", 0);
    await sl(900);
    if (!ok()) return;
    await clk();
    side(1);
    if (E && E.h) {
      mk.innerHTML = E.h;
      await sl(1300);
      if (!ok()) return;
      const t = $("tg");
      if (t) {
        mv(t);
        await sl(900);
        if (!ok()) return;
        await clk();
      }
      info("Menu › " + s.menu, ["Nothing to enter"], E.get, 1);
      return;
    }
    if (s.R) {
      const en = [];
      for (let k = 0; k < s.R.length; k++) {
        mk.innerHTML = s.R[k].h;
        mk.querySelectorAll(".run").forEach((b) =>
          setTimeout(() => (b.style.width = "80%"), 50),
        );
        info("Menu › " + s.menu, [s.R[k].e], "", 0);
        await sl(1300);
        if (!ok()) return;
        const t = $("tg");
        if (t) {
          mv(t);
          await sl(1000);
          if (!ok()) return;
          await clk();
        }
        info("Menu › " + s.menu, [s.R[k].e], s.R[k].g, 0);
        await sl(k == 2 && i == 6 ? 2800 : 1500);
        if (!ok()) return;
      }
      done.add(i);
      return;
    }
    const vals = {},
      B = E || s,
      en = [];
    mk.innerHTML = form(s, vals, 0, "");
    await sl(600);
    for (const [k, v] of B.S) {
      if (!ok()) return;
      const f = s.F.find((x) => x[0] == k),
        el = $("f-" + k);
      el.classList.add("fo");
      mv(el);
      await sl(800);
      if (!ok()) return;
      if (f[2] == "s") await clk();
      el.innerHTML = "";
      const sp = root.ownerDocument.createElement("span");
      el.appendChild(sp);
      await typ(sp, v, f[2] == "s");
      if (!ok()) return;
      vals[k] = v;
      en.push(f[1] + ": <b>" + v + "</b>");
      info("Menu › " + s.menu, en, "", 0);
      el.classList.remove("fo");
      await sl(350);
    }
    mv($("go"));
    await sl(900);
    if (!ok()) return;
    await clk();
    if (E && !E.ok) {
      mk.innerHTML = form(s, vals, E.er || {}, E.er0 || "");
      info("Menu › " + s.menu, en.length ? en : ["Nothing entered"], E.get, 1);
    } else {
      const m = E ? E.ok : s.ok;
      mk.innerHTML = `<div class="dlg"><h2>${s.t}</h2><p class="ok2">${m}</p><div class="act"><span class="bt p">Done</span></div></div>`;
      info("Menu › " + s.menu, en, E ? E.get : s.ok, 0);
      done.add(i);
    }
  }
  show(1);
  return () => {
    run++;
  };
}

// The dashboard marks dark mode with html.dark or data-theme="dark" on <html>.
const readDashboardTheme = () => {
  if (typeof document === "undefined") return "light";
  const el = document.documentElement;
  return el.classList.contains("dark") ||
    el.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
};

const AdminGuide = ({ theme }) => {
  const rootRef = useRef(null);
  const [auto, setAuto] = useState("light");

  useEffect(() => {
    if (theme === "light" || theme === "dark") return undefined;
    setAuto(readDashboardTheme());
    const obs = new MutationObserver(() => setAuto(readDashboardTheme()));
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    return () => obs.disconnect();
  }, [theme]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    let stop;
    try {
      stop = startGuide(root);
    } catch (err) {
      console.error("[admin-guide] failed to start", err);
    }
    return () => {
      if (typeof stop === "function") stop();
    };
  }, []);

  return (
    <div
      className="ilm-guide"
      data-theme={theme === "light" || theme === "dark" ? theme : auto}
    >
      <style>{GUIDE_CSS}</style>
      <div ref={rootRef} dangerouslySetInnerHTML={{ __html: GUIDE_MARKUP }} />
    </div>
  );
};

export default AdminGuide;
