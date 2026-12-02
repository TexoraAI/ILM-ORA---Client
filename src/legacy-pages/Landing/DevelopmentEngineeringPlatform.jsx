"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "@/lib/routerCompat";

// Shared shell used by every other public page.
import PublicLayout from "./components/PublicLayout";

// ── Assets: src/assets/development-engineering-platform/{images,videos}
// Works with Vite (string url) and Next (object with .src).
const asset = (m) => (typeof m === "string" ? m : (m && m.src) || "");
import img_hero_poster from "../../assets/development-engineering-platform/images/hero-poster.webp";
import img_discussion_poster from "../../assets/development-engineering-platform/images/discussion-poster.webp";
import img_track_ui_dev from "../../assets/development-engineering-platform/images/track-ui-dev.webp";
import img_track_database from "../../assets/development-engineering-platform/images/track-database.webp";
import img_track_backend_dev from "../../assets/development-engineering-platform/images/track-backend-dev.webp";
import img_track_rest_api from "../../assets/development-engineering-platform/images/track-rest-api.webp";
import img_track_graphql from "../../assets/development-engineering-platform/images/track-graphql.webp";
import img_track_api_soap from "../../assets/development-engineering-platform/images/track-api-soap.webp";
import img_gallery_1 from "../../assets/development-engineering-platform/images/gallery-1.webp";
import img_gallery_2 from "../../assets/development-engineering-platform/images/gallery-2.webp";
import img_gallery_3 from "../../assets/development-engineering-platform/images/gallery-3.webp";
import img_gallery_4 from "../../assets/development-engineering-platform/images/gallery-4.webp";
import img_gallery_5 from "../../assets/development-engineering-platform/images/gallery-5.webp";
import logo_java from "../../assets/development-engineering-platform/images/logos/Java.webp";
import logo_springboot from "../../assets/development-engineering-platform/images/logos/springboot.webp";
import logo_nodedotjs from "../../assets/development-engineering-platform/images/logos/nodedotjs.webp";
import logo_postgresql from "../../assets/development-engineering-platform/images/logos/postgresql.webp";
import logo_mysql from "../../assets/development-engineering-platform/images/logos/mysql.webp";
import logo_graphql from "../../assets/development-engineering-platform/images/logos/graphql.webp";
import logo_postman from "../../assets/development-engineering-platform/images/logos/postman.webp";
import logo_figma from "../../assets/development-engineering-platform/images/logos/figma.webp";
import logo_html5 from "../../assets/development-engineering-platform/images/logos/html5.webp";
import logo_css from "../../assets/development-engineering-platform/images/logos/css.webp";
import logo_javascript from "../../assets/development-engineering-platform/images/logos/javascript.webp";
import logo_apollographql from "../../assets/development-engineering-platform/images/logos/apollographql.webp";
import heroVideo from "../../assets/development-engineering-platform/videos/real student -real learner.mp4";
// Discussion_collge.mp4 abhi available nahi hai, hero video reuse ho rahi hai.
// Jab file mil jaye, ye line hata ke upar wala import wapas laga dena.
const discussionVideo = heroVideo;

const IMG = {
  "hero-poster": asset(img_hero_poster),
  "discussion-poster": asset(img_discussion_poster),
  "track-ui-dev": asset(img_track_ui_dev),
  "track-database": asset(img_track_database),
  "track-backend-dev": asset(img_track_backend_dev),
  "track-rest-api": asset(img_track_rest_api),
  "track-graphql": asset(img_track_graphql),
  "track-api-soap": asset(img_track_api_soap),
  "gallery-1": asset(img_gallery_1),
  "gallery-2": asset(img_gallery_2),
  "gallery-3": asset(img_gallery_3),
  "gallery-4": asset(img_gallery_4),
  "gallery-5": asset(img_gallery_5),
};
const LOGO = {
  java: asset(logo_java),
  springboot: asset(logo_springboot),
  nodedotjs: asset(logo_nodedotjs),
  postgresql: asset(logo_postgresql),
  mysql: asset(logo_mysql),
  graphql: asset(logo_graphql),
  postman: asset(logo_postman),
  figma: asset(logo_figma),
  html5: asset(logo_html5),
  css: asset(logo_css),
  javascript: asset(logo_javascript),
  apollographql: asset(logo_apollographql),
};

// ═════════ DATA ═════════
const TRACKS=[
{id:"ui-dev",n:"UI Development",lv:"Beginner",wk:8,stage:"Foundation",pop:1,bf:1,img:"track-ui-dev",d:"Learn to build clean, responsive, modern user interfaces for web applications.",out:"Frontend Developer / UI Developer",who:"Students and beginners who want to build beautiful web pages and frontend screens.",roles:["Engineering"],tools:["HTML","CSS","JavaScript","Responsive Design","Figma Basics"],req:[],next:["backend-dev"],syl:["Web fundamentals and browser basics","HTML structure and semantic tags","CSS styling, box model, flexbox and grid","Responsive design for mobile and desktop","JavaScript basics for UI interactions","Forms, validation and accessibility basics","Landing page and dashboard UI project","Portfolio-ready final UI project"]},
{id:"database",n:"Database",lv:"Beginner",wk:6,stage:"Foundation",bf:1,img:"track-database",d:"Learn database design, SQL queries, relationships, indexing and data management.",out:"Database Developer / Backend Support Engineer",who:"Students who want a strong SQL and database foundation.",roles:["Engineering","Data & Analytics"],tools:["SQL","PostgreSQL","MySQL","ER Diagrams"],req:[],next:["backend-dev"],syl:["Database fundamentals and DBMS concepts","Tables, rows, columns, keys and constraints","SQL SELECT, INSERT, UPDATE, DELETE","Joins, grouping, sorting and filtering","Relationships and normalization","Indexes and query optimization basics","Transactions and data integrity","Mini database design project"]},
{id:"backend-dev",n:"Backend Development",lv:"Intermediate",wk:10,stage:"Core",pop:1,img:"track-backend-dev",d:"Learn backend architecture, APIs, authentication, business logic and database integration.",out:"Backend Developer / Full Stack Developer",who:"Learners who want to build server-side applications and APIs.",roles:["Engineering"],tools:["Java","Spring Boot","Node.js Basics","REST APIs","JWT","PostgreSQL"],req:["database"],next:["rest-api"],syl:["Backend fundamentals and client-server architecture","REST API design and HTTP methods","Controllers, services, repositories and DTOs","Authentication and authorization basics","Database integration and transactions","Error handling and validation","File upload and notification basics","Complete backend API project"]},
{id:"rest-api",n:"REST API",lv:"Beginner to Intermediate",wk:7,stage:"API Layer",pop:1,bf:1,img:"track-rest-api",d:"Learn to design RESTful APIs using HTTP methods, status codes, resources and clean endpoints.",out:"Backend Developer / API Developer",who:"Frontend, backend and full-stack learners.",roles:["Engineering"],tools:["REST","HTTP","Postman","JSON","Java/Spring Boot"],req:["backend-dev"],next:["graphql","api-soap"],syl:["REST architecture basics","HTTP methods and status codes","Request body, query params and path variables","API response structure and error format","CRUD API development","Authentication and protected endpoints","API testing with Postman","REST API final project"]},
{id:"graphql",n:"GraphQL API",lv:"Intermediate",wk:6,stage:"API Layer",img:"track-graphql",d:"Learn GraphQL schemas, queries, mutations, resolvers and optimized data fetching.",out:"API Developer / Full Stack Developer",who:"Developers who want modern API skills beyond REST.",roles:["Engineering"],tools:["GraphQL","JavaScript","Node.js","Apollo Basics"],req:["rest-api"],next:[],syl:["GraphQL fundamentals","Schema, types and fields","Queries and mutations","Resolvers and data sources","Nested data and relationships","Error handling and validation","GraphQL vs REST comparison","GraphQL API mini project"]},
{id:"api-soap",n:"API - SOAP",lv:"Intermediate",wk:5,stage:"API Layer",img:"track-api-soap",d:"Learn SOAP APIs, XML-based services, WSDL and enterprise integration concepts.",out:"Integration Developer / Backend Developer",who:"Learners working with enterprise or legacy service integrations.",roles:["Engineering"],tools:["SOAP","XML","WSDL","Postman","Java"],req:["rest-api"],next:[],syl:["SOAP API fundamentals","XML request and response structure","WSDL and service contracts","SOAP headers and body","Error handling in SOAP services","Testing SOAP APIs using tools","Enterprise integration patterns","SOAP service mini project"]}];

const QUESTIONS=[
["ui-dev","CSS Grid","Which CSS layout system is built for rows AND columns together?",["Float","Grid","Inline-block","Table-layout"],1,"CSS Grid lays out two dimensions at once. Flexbox handles one dimension."],
["ui-dev","Semantic HTML","Which tag should wrap the main navigation links of a page?",["<div>","<span>","<nav>","<b>"],2,"Semantic tags like <nav> help accessibility and SEO."],
["database","SQL filtering","Which clause filters groups AFTER GROUP BY is applied?",["WHERE","HAVING","ORDER BY","LIMIT"],1,"WHERE filters rows before grouping. HAVING filters grouped results."],
["database","Keys","A primary key in a table must be:",["Unique and not null","Allowed to repeat","Text only","Optional"],0,"A primary key uniquely identifies each row and cannot be null."],
["backend-dev","Layered design","In a Spring Boot app, where does business logic usually live?",["Controller","Service","DTO","Static HTML"],1,"Controllers take requests, services hold business rules, repositories talk to the database."],
["backend-dev","Authentication","What is a JWT mainly used for?",["Styling pages","Indexing tables","Authentication and authorization","Compressing images"],2,"A JWT carries signed identity claims so the server can trust the caller."],
["rest-api","Status codes","Which HTTP status code fits a newly created resource?",["200","201","204","404"],1,"201 Created tells the client a new resource now exists."],
["rest-api","HTTP methods","Which method replaces a resource and is idempotent?",["POST","PUT","CONNECT","TRACE"],1,"Sending the same PUT many times gives the same result."],
["graphql","Operations","Which GraphQL operation changes data on the server?",["Query","Fragment","Mutation","Schema"],2,"Queries read data. Mutations create, update or delete it."],
["graphql","GraphQL vs REST","What is a main benefit of GraphQL over REST?",["It needs no server","Client asks for exactly the fields it needs","It has no types","It is always faster"],1,"The client picks the fields, which avoids over-fetching."],
["api-soap","Service contract","What file describes a SOAP service contract?",["WSDL","CSS","package.json","README"],0,"WSDL defines operations, messages and endpoints of a SOAP service."],
["api-soap","Message format","SOAP messages are written in which format?",["CSV","Markdown","XML","YAML only"],2,"SOAP uses an XML envelope with header and body."]];

const NEXTSTEP={"ui-dev":"Build 2 responsive pages (landing page and a dashboard) and practise flexbox and grid daily.","database":"Solve 20 SQL problems on joins and GROUP BY, then design a 4-table ER diagram.","backend-dev":"Build a small CRUD API with login using controller, service and repository layers.","rest-api":"Design 5 endpoints with correct methods and status codes and test them in Postman.","graphql":"Write a schema with 2 types, one query and one mutation, and test them in Apollo.","api-soap":"Read a sample WSDL and call one SOAP operation from Postman."};

// ═════════ STYLES (scoped under .dep, injected like the other pages) ═════════
const cssText = `
.dep{--bg:#f8fafc;--s:#fff;--s2:#f8fafc;--d:#0f172a;--m:#334155;--mu:#64748b;--b:#e2e8f0;--o:#f97316;--od:#ea6c0a;--ol:#ffffff;--om:#fdba74;--g:#16a34a;--gl:rgba(100,116,139,.11)}
.dep[data-theme="dark"]{--bg:#0f1117;--s:#1a1f2e;--s2:#0f1117;--d:#f1f5f9;--m:#cbd5e1;--mu:#94a3b8;--b:#2a3244;--ol:#1a1f2e;--om:#9a4a14;--gl:rgba(148,163,184,.08)}
.dep *{box-sizing:border-box}
.dep{scroll-behavior:smooth;scroll-padding-top:70px}
.dep{margin:0;font:15px/1.6 'Segoe UI',system-ui,sans-serif;background:var(--bg);color:var(--d);padding-top:env(safe-area-inset-top)}
.dep h1,.dep h2,.dep h3,.dep h4,.dep p{margin:0}
.dep h1,.dep h2,.dep h3{font-family:Georgia,serif}
.dep img,.dep video{max-width:100%;display:block}
.dep .w{max-width:1200px;margin:0 auto;padding:0 24px}
.dep section{padding:64px 0}
.dep .alt{background:var(--s);border-block:1px solid var(--b)}
.dep .hd{text-align:center;margin-bottom:32px}
.dep .hd h2{font-size:clamp(1.5rem,3vw,2.2rem)}
.dep .hd p{color:var(--mu);max-width:560px;margin:8px auto 0}
.dep nav{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--s) 94%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--b)}
.dep nav .w{display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none;min-height:54px}
.dep nav b{font:700 1.1rem Georgia,serif;color:var(--o);margin-right:14px;white-space:nowrap}
.dep nav a{padding:7px 12px;border-radius:8px;color:var(--m);text-decoration:none;font-size:.85rem;white-space:nowrap}
.dep nav a:hover{background:var(--ol);color:var(--o)}
.dep .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 22px;border-radius:10px;border:1.5px solid var(--o);background:var(--o);color:#fff;text-decoration:none;font-weight:700;font-size:.9rem;cursor:pointer}
.dep .btn:hover{background:var(--od)}
.dep .btn.o{background:none;color:var(--o)}
.dep .chip{display:inline-block;font-size:.72rem;font-weight:700;padding:2px 10px;border-radius:999px;border:1.5px solid var(--b);background:var(--s2);color:var(--mu)}
.dep .chip.B{color:#16a34a;border-color:#bbf7d0;background:rgba(22,163,74,.08)}
.dep .chip.I{color:var(--o);border-color:var(--om);background:var(--ol)}
.dep .chip.A{color:#e11d48;border-color:#fecdd3;background:rgba(225,29,72,.07)}
.dep .hero{padding:56px 0 48px}
.dep .hero .w{display:grid;grid-template-columns:1fr 1.05fr;gap:44px;align-items:center}
.dep .crumb{font-size:.8rem;color:var(--mu);margin-bottom:14px}
.dep .crumb a{color:var(--o);text-decoration:none}
.dep .hero h1{font-size:clamp(2rem,4.4vw,3.3rem);line-height:1.12;letter-spacing:-.5px;margin-bottom:16px}
.dep .hero h1 span{color:var(--o)}
.dep .hero p{color:var(--mu);max-width:500px;margin-bottom:22px}
.dep .stats{display:flex;gap:30px;margin-top:30px;flex-wrap:wrap}
.dep .stats div{font:700 1.7rem Georgia,serif}
.dep .stats small{display:block;font:500 .75rem 'Segoe UI',sans-serif;color:var(--mu)}
.dep .media{position:relative;border-radius:18px;overflow:hidden;aspect-ratio:16/10;background:linear-gradient(135deg,#0f172a,#7c2d12);box-shadow:0 24px 60px rgba(15,23,42,.2);border:1px solid var(--b)}
.dep .media video,.dep .media>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.dep .media i{position:absolute;left:14px;bottom:14px;z-index:2;color:#fff;font:normal 700 .75rem sans-serif;background:rgba(15,23,42,.78);padding:6px 13px;border-radius:999px}
.dep .rm{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;position:relative}
.dep .rc{background:var(--s);border:1.5px solid var(--b);border-radius:14px;padding:18px}
.dep .rc small{color:var(--o);font-weight:700}
.dep .rc h3{font-size:1.05rem;margin:2px 0 4px}
.dep .rc p{font-size:.8rem;color:var(--mu);margin-bottom:8px}
.dep .rc button{display:block;width:100%;text-align:left;background:none;border:0;border-top:1px dashed var(--b);padding:7px 0;color:var(--m);cursor:pointer;font-size:.84rem}
.dep .rc button:hover{color:var(--o)}
.dep .rc.cap{border-style:dashed;background:var(--ol)}
.dep .filters{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:26px}
.dep .filters button{min-height:40px;padding:0 16px;border-radius:999px;border:1.5px solid var(--b);background:var(--s);color:var(--mu);font-weight:600;cursor:pointer}
.dep .filters button.on{background:var(--o);border-color:var(--o);color:#fff}
.dep .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.dep .card{background:var(--s);border:1.5px solid var(--b);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.dep .card.hl{box-shadow:0 0 0 3px var(--om)}
.dep .card .ph{aspect-ratio:16/8;background:linear-gradient(135deg,#1e293b,#7c2d12);position:relative}
.dep .card .ph img{width:100%;height:100%;object-fit:cover}
.dep .card .ph em{position:absolute;top:10px;left:10px;font:700 .7rem sans-serif;background:var(--o);color:#fff;padding:3px 10px;border-radius:999px;font-style:normal}
.dep .card .bd{padding:18px;display:flex;flex-direction:column;gap:12px;flex:1}
.dep .card h3{font-size:1.2rem}
.dep .card .ds{color:var(--mu);font-size:.86rem}
.dep .row{display:flex;gap:6px;flex-wrap:wrap}
.dep .lab{font-size:.72rem;font-weight:700;color:var(--o);margin-bottom:3px}
.dep .val{font-size:.84rem;color:var(--m)}
.dep .tl{display:flex;gap:6px;flex-wrap:wrap}
.dep .tl span{font-size:.74rem;padding:3px 10px;border-radius:999px;background:var(--s2);border:1px solid var(--b);color:var(--m)}
.dep .card details{border-top:1px solid var(--b);padding-top:10px}
.dep .card summary{cursor:pointer;font-weight:700;font-size:.88rem;color:var(--o);min-height:32px}
.dep .card ol{margin:10px 0 0;padding:0;list-style:none;counter-reset:n}
.dep .card li{counter-increment:n;display:flex;gap:10px;padding:7px 0;border-top:1px solid var(--b);font-size:.82rem;color:var(--m)}
.dep .card li:before{content:counter(n);flex:none;width:21px;height:21px;border-radius:50%;background:var(--o);color:#fff;font-size:.68rem;font-weight:700;display:grid;place-items:center;margin-top:2px}
.dep .jr{font-size:.78rem;background:var(--s2);border:1px solid var(--b);border-radius:10px;padding:9px 12px;color:var(--m)}
.dep .jr b{color:var(--d)}
.dep .logos{display:grid;grid-template-columns:repeat(6,1fr);gap:14px}
.dep .lg{background:var(--s);border:1.5px solid var(--b);border-radius:14px;padding:18px 10px;text-align:center}
.dep .lg .ic{height:44px;display:grid;place-items:center;margin-bottom:8px}
.dep .lg img{height:38px;width:38px;object-fit:contain}
.dep .lg span{font-size:.8rem;font-weight:600;color:var(--m)}
.dep .dk .lg img{filter:none}
.dep .gal{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:190px;gap:14px}
.dep .gal figure{margin:0;position:relative;border-radius:16px;overflow:hidden;background:linear-gradient(135deg,#1e293b,#7c2d12)}
.dep .gal figure:first-child{grid-column:span 2;grid-row:span 2}
.dep .gal img{width:100%;height:100%;object-fit:cover}
.dep .gal figcaption{position:absolute;inset:auto 0 0;padding:26px 14px 12px;color:#fff;font-size:.82rem;font-weight:600;background:linear-gradient(transparent,rgba(15,23,42,.85))}
.dep .vids{display:grid;grid-template-columns:1.4fr 1fr;gap:20px;margin-top:20px}
.dep .vids .media{aspect-ratio:16/9}
.dep .pts{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.dep .pt{background:var(--s);border:1.5px solid var(--b);border-radius:14px;padding:22px}
.dep .pt h3{font-size:1.02rem;margin-bottom:6px}
.dep .pt p{font-size:.84rem;color:var(--mu)}
.dep form{max-width:760px;margin:0 auto;display:grid;grid-template-columns:1fr 1fr;gap:14px}
.dep form .f{grid-column:1/-1}
.dep label{font-size:.78rem;color:var(--mu);display:block;margin-bottom:3px}
.dep input,.dep select,.dep textarea{width:100%;min-height:44px;padding:9px 12px;border:1.5px solid var(--b);border-radius:10px;background:var(--s);color:var(--d);font:inherit}
.dep #ok{display:none;text-align:center;color:var(--g);font-weight:700}
.dep footer{text-align:center;color:var(--mu);font-size:.8rem;padding:26px 0 40px}
.dep :focus-visible{outline:2px solid var(--o);outline-offset:2px}
@media(max-width:1000px){.dep .hero .w,.dep .vids{grid-template-columns:1fr}
.dep .grid,.dep .pts{grid-template-columns:1fr 1fr}
.dep .rm{grid-template-columns:1fr 1fr}
.dep .logos{grid-template-columns:repeat(3,1fr)}
.dep .gal{grid-template-columns:1fr 1fr}}
@media(max-width:600px){.dep .w{padding:0 16px}
.dep section{padding:46px 0}
.dep .grid,.dep .pts,.dep .rm,.dep form{grid-template-columns:1fr}
.dep .logos{grid-template-columns:repeat(2,1fr)}
.dep .gal{grid-auto-rows:150px}
.dep .hero{text-align:center}
.dep .hero p{margin-inline:auto}
.dep .stats{justify-content:center}}
@media(prefers-reduced-motion:reduce){.dep{scroll-behavior:auto}}
.dep .steps{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.dep .steps a{background:var(--bg);border:1.5px solid var(--b);border-radius:14px;padding:20px;text-decoration:none;color:inherit;display:block}
.dep .steps a:hover{border-color:var(--o)}
.dep .steps b{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--o);color:#fff;margin-bottom:10px}
.dep .steps h3{font-size:1.05rem;margin-bottom:4px}
.dep .steps p{font-size:.84rem;color:var(--mu);margin-bottom:8px}
.dep .steps small{color:var(--o);font-weight:700}
.dep .q{max-width:720px;margin:0 auto;background:var(--s);border:1.5px solid var(--b);border-radius:16px;padding:26px}
.dep .q.empty{text-align:center;color:var(--mu)}
.dep .bar{height:6px;background:var(--b);border-radius:9px;margin:8px 0 20px;overflow:hidden}
.dep .bar i{display:block;height:100%;background:var(--o);transition:width .3s}
.dep .qm{display:flex;justify-content:space-between;font-size:.8rem;color:var(--mu)}
.dep .q h3{font-size:1.2rem;margin:4px 0 16px;line-height:1.35}
.dep .opt{display:block;width:100%;text-align:left;padding:13px 16px;margin-bottom:10px;border:1.5px solid var(--b);border-radius:10px;background:var(--bg);color:var(--m);cursor:pointer;font:inherit;min-height:44px}
.dep .opt:hover{border-color:var(--om)}
.dep .opt.on{border-color:var(--o);background:var(--ol);color:var(--d);font-weight:600}
.dep .qn{display:flex;justify-content:space-between;gap:10px;margin-top:14px}
.dep .btn:disabled{opacity:.45;cursor:not-allowed}
.dep .sc{display:grid;grid-template-columns:auto 1fr;gap:24px;align-items:center;margin-bottom:20px}
.dep .ring{width:130px;height:130px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--o) calc(var(--p)*1%),var(--b) 0)}
.dep .ring div{width:100px;height:100px;border-radius:50%;background:var(--s);display:grid;place-items:center;text-align:center;font:700 1.7rem Georgia,serif}
.dep .ring small{display:block;font:500 .7rem sans-serif;color:var(--mu)}
.dep .rp{max-width:960px;margin:0 auto;display:grid;gap:18px}
.dep .rb{background:var(--s);border:1.5px solid var(--b);border-radius:16px;padding:22px}
.dep .rb h3{font-size:1.1rem;margin-bottom:12px}
.dep .tr{display:grid;grid-template-columns:150px 1fr 120px;gap:12px;align-items:center;padding:8px 0;border-top:1px solid var(--b);font-size:.85rem}
.dep .tr .bar{margin:0}
.dep .tr .bar i.G{background:var(--g)}
.dep .tr .bar i.R{background:#e11d48}
.dep .pf{background:var(--ol);border:2px solid var(--o)}
.dep .wk{padding:10px 0;border-top:1px solid var(--b);font-size:.85rem;color:var(--m)}
.dep .wk b{color:var(--d)}
.dep .wk span{display:block;color:var(--mu);font-size:.8rem}
.dep .acts{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
.dep .pl{margin:0;padding-left:20px;font-size:.88rem;color:var(--m)}
.dep .pl li{margin-bottom:6px}
@media(max-width:1000px){.dep .steps{grid-template-columns:1fr 1fr}}
@media(max-width:600px){.dep .steps{grid-template-columns:1fr}
.dep .sc{grid-template-columns:1fr;justify-items:center;text-align:center}
.dep .tr{grid-template-columns:1fr}
.dep .q{padding:18px}}
@media print{.dep nav,.dep .acts,.dep .hero,.dep section:not(#report){display:none!important}}
.dep *,.dep *::before,.dep *::after{font-weight:400!important}
.dep .w{max-width:1280px}
.dep section{padding:0 0 28px!important;background:var(--bg)}
.dep section.alt{background:var(--s2)}
.dep .hero{background:var(--s);padding:26px 0 30px!important;border-bottom:1px solid var(--b)}
.dep .hd{background:var(--s);text-align:center;margin:0 0 22px;padding:20px 0 18px;border-bottom:1px solid var(--b);box-shadow:0 0 0 100vmax var(--s);clip-path:inset(0 -100vmax)}
.dep .hd h2{font-size:clamp(1.35rem,2.6vw,1.9rem)}
.dep .hd p{margin-top:4px;font-size:.9rem}
.dep nav{border-bottom:1px solid var(--b)}
.dep .hero h1{margin-bottom:10px}
.dep .hero p{margin-bottom:16px}
.dep .stats{margin-top:18px;gap:24px}
.dep .stats div{font-size:1.5rem}
.dep .crumb{margin-bottom:8px}
.dep .steps{gap:12px}
.dep .steps a{padding:14px 16px}
.dep .steps b{margin-bottom:6px}
.dep .steps p{margin-bottom:4px}
.dep .rm{gap:12px}
.dep .rc{padding:14px}
.dep .grid{gap:14px}
.dep .filters{margin-bottom:16px}
.dep .card .bd{padding:14px;gap:9px}
.dep .card .ph{aspect-ratio:16/6}
.dep .logos{gap:10px}
.dep .lg{padding:12px 8px}
.dep .lg .ic{margin-bottom:4px}
.dep .gal{grid-auto-rows:150px;gap:10px}
.dep .vids{margin-top:12px;gap:12px}
.dep .pts{gap:12px}
.dep .p4{grid-template-columns:repeat(4,1fr)}
.dep .pt{padding:16px}
.dep .q{padding:20px}
.dep .q h3{margin:2px 0 12px}
.dep .opt{padding:11px 14px;margin-bottom:8px}
.dep .qn{margin-top:8px;align-items:center}
.dep .hint{font-size:.8rem;color:var(--mu)}
.dep .rb{padding:16px}
.dep .rp{gap:12px}
.dep .sc{margin-bottom:12px}
.dep .faq{max-width:860px;margin:0 auto;display:grid;gap:8px}
.dep .faq details{background:var(--s);border:1.5px solid var(--b);border-radius:12px;padding:4px 16px}
.dep .faq summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--d)}
.dep .faq p{color:var(--mu);font-size:.88rem;padding:0 0 12px}
.dep form{gap:10px}
.dep footer{padding:18px 0 26px;background:var(--s);border-top:1px solid var(--b)}
@media(max-width:1000px){.dep .p4{grid-template-columns:1fr 1fr}}
@media(max-width:600px){.dep .p4{grid-template-columns:1fr}
.dep .hd{padding:16px 0 14px}
.dep section{padding-bottom:20px!important}}
.dep{background:var(--bg) linear-gradient(var(--gl) 1px,transparent 1px),linear-gradient(90deg,var(--gl) 1px,transparent 1px);background-size:30px 30px}
.dep section,.dep section.alt{background:transparent}
.dep nav{background:#27272a;border-bottom:0}
.dep nav a{color:#e5e7eb}
.dep nav a:hover{background:#3f3f46;color:#fb923c}
.dep nav b{font-size:1.3rem;color:var(--o)}
.dep nav b::first-letter{color:#22c55e}
.dep .chip,.dep .tl span,.dep .jr,.dep .lg,.dep .card,.dep .rc,.dep .pt,.dep .steps a,.dep .q,.dep .rb,.dep .faq details{background:var(--s)}
.dep .chip{background:var(--bg)}
.dep .opt{background:var(--s)}
.dep .opt.on{background:#fff7ed;color:#0f172a}
.dep[data-theme="dark"] .opt.on{background:#2a1a0d;color:#f1f5f9}
.dep .pf{background:var(--s)}
.dep .tl span,.dep .jr{background:var(--bg)}
.dep{--sec1:#e9eef5;--sec2:#dde5f0}
.dep[data-theme="dark"]{--sec1:#131826;--sec2:#0e1220}
.dep{background:var(--sec1)}
.dep section:nth-of-type(odd),.dep section.alt:nth-of-type(odd){background:var(--sec1)}
.dep section:nth-of-type(even),.dep section.alt:nth-of-type(even){background:var(--sec2)}
.dep section.hero{background:var(--s)}
.dep .card,.dep .rc,.dep .pt,.dep .steps a,.dep .q,.dep .rb,.dep .faq details,.dep .lg,.dep .gal figure{background:var(--s);border-color:#cbd5e1;box-shadow:0 1px 3px rgba(15,23,42,.06)}
.dep[data-theme="dark"] .card,.dep[data-theme="dark"] .rc,.dep[data-theme="dark"] .pt,.dep[data-theme="dark"] .steps a,.dep[data-theme="dark"] .q,.dep[data-theme="dark"] .rb,.dep[data-theme="dark"] .faq details,.dep[data-theme="dark"] .lg{border-color:var(--b)}
.dep .chip,.dep .tl span,.dep .jr{background:var(--bg)}
.dep .rc.cap{background:var(--s);border-style:dashed}
.dep{--gc:rgba(100,150,200,.16)}
.dep[data-theme="dark"]{--gc:rgba(148,163,184,.09)}
.dep,.dep section:nth-of-type(odd),.dep section:nth-of-type(even),.dep section.alt:nth-of-type(odd),.dep section.alt:nth-of-type(even){
background-color:var(--bg);
background-image:linear-gradient(var(--gc) 1px,transparent 1px),linear-gradient(90deg,var(--gc) 1px,transparent 1px);
background-size:30px 30px}
.dep section.hero{background-color:var(--s)}
.dep{-webkit-text-size-adjust:100%;text-size-adjust:100%}
.dep{overflow-x:hidden;overflow-x:clip;padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}
.dep .card,.dep .rc,.dep .pt,.dep .steps a,.dep .q,.dep .rb,.dep .tl span,.dep .val,.dep .ds,.dep .hero h1,.dep .tr span,.dep .wk{min-width:0;overflow-wrap:anywhere}
.dep video,.dep img{height:auto}
.dep .media video,.dep .media>img{height:100%}
.dep .card .ph img,.dep .gal img{height:100%}
@media(min-width:1600px){.dep .w{max-width:1440px}
.dep{font-size:16px}
.dep .hero h1{font-size:3.6rem}}
@media(min-width:2200px){.dep .w{max-width:1760px}
.dep{font-size:19px}
.dep .hero h1{font-size:4.2rem}
.dep .gal{grid-auto-rows:240px}
.dep .logos{grid-template-columns:repeat(12,1fr)}}
@media(min-width:3000px){.dep .w{max-width:2200px}
.dep{font-size:23px}}
@media(max-width:1280px) and (min-width:1001px){.dep .grid{grid-template-columns:repeat(3,1fr);gap:12px}
.dep .logos{grid-template-columns:repeat(6,1fr)}}
@media(max-width:1000px){.dep .hero .w{gap:22px}
.dep .media{max-width:640px;margin:0 auto;width:100%}
.dep .vids{grid-template-columns:1fr}
.dep .tr{grid-template-columns:130px 1fr 110px}}
@media(max-width:820px){.dep .logos{grid-template-columns:repeat(3,1fr)}
.dep .rm{grid-template-columns:1fr 1fr}}
@media(max-width:744px){.dep .pts,.dep .p4,.dep .steps{grid-template-columns:1fr 1fr}
.dep .gal{grid-template-columns:1fr 1fr}
.dep .gal figure:first-child{grid-column:span 2;grid-row:span 1}}
@media(max-width:640px){.dep .grid{grid-template-columns:1fr}
.dep .q{padding:16px}
.dep .sc{grid-template-columns:1fr}
.dep .tr{grid-template-columns:1fr;gap:4px}}
@media(max-width:480px){.dep .hero .btn{width:100%;margin-bottom:8px}
.dep .pts,.dep .p4,.dep .steps,.dep .rm,.dep .logos{grid-template-columns:1fr 1fr}
.dep .pts,.dep .p4,.dep .steps,.dep .rm{grid-template-columns:1fr}
.dep .stats{gap:14px 20px}
.dep .hero h1{font-size:1.85rem}
.dep .filters button{flex:1 1 auto}
.dep .acts .btn{width:100%}
.dep .qn{flex-direction:column;align-items:stretch}
.dep .qn .btn{width:100%}}
@media(max-width:375px){.dep .w{padding:0 12px}
.dep .logos{grid-template-columns:1fr 1fr;gap:8px}
.dep .card .bd{padding:12px}
.dep .opt{padding:10px 12px;font-size:.88rem}
.dep .hero h1{font-size:1.65rem}}
@media(max-width:340px){.dep{font-size:14px}
.dep .logos{grid-template-columns:1fr}
.dep .stats div{font-size:1.25rem}}
@media(max-height:480px) and (orientation:landscape){.dep .hero{padding:16px 0 20px!important}
.dep nav .w{min-height:44px}}
@media(hover:none){.dep .steps a:hover{border-color:var(--b)}}
.dep{--nav-offset:70px;--nav-pull:-14px;margin-top:var(--nav-pull)}
.dep nav{top:var(--nav-offset)}
.dep section{scroll-margin-top:calc(var(--nav-offset) + 60px)}
.dep nav b{color:var(--o)}
.dep .hd{margin-left:0;margin-right:0}

/* Assessment: full width + side image */
.dep .asx{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.7fr);gap:14px;align-items:stretch}
.dep .asp{position:relative;border-radius:16px;overflow:hidden;min-height:340px;background:linear-gradient(135deg,#1e293b,#7c2d12);border:1px solid var(--b)}
.dep .asp img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.dep .asp .asc{position:absolute;inset:auto 0 0;padding:44px 18px 18px;color:#fff;background:linear-gradient(transparent,rgba(15,23,42,.92))}
.dep .asp .asc h3{font-size:1.15rem;margin-bottom:8px;color:#fff}
.dep .asp .asc span{display:inline-block;font-size:.72rem;padding:3px 10px;margin:0 6px 6px 0;border-radius:999px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28)}
.dep .asm{min-width:0}
.dep .q{max-width:none;margin:0}
.dep .asm .q{height:100%}
.dep .asm .q:not(.empty){display:flex;flex-direction:column;justify-content:center}
.dep .asm .q.empty{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px}
.dep .rp{max-width:none}

/* FAQ (left) + Contact (right) */
.dep .split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start}
.dep .split .sh{font-size:1.15rem;margin:0 0 10px}
.dep .split .faq{max-width:none;margin:0}
.dep .split .fc{background:var(--s);border:1.5px solid #cbd5e1;border-radius:16px;padding:18px;box-shadow:0 1px 3px rgba(15,23,42,.06)}
.dep[data-theme="dark"] .split .fc{border-color:var(--b)}
.dep .split form{max-width:none;margin:0}
.dep #faq,.dep #contact{scroll-margin-top:calc(var(--nav-offset) + 60px)}
@media(max-width:900px){.dep .asx,.dep .split{grid-template-columns:1fr}
.dep .asp{min-height:170px}}
@media(max-width:600px){.dep .asp{min-height:140px}}
/* Sub navbar: links centered, no brand */
.dep nav .w{justify-content:safe center}

/* Tracks: compact auto-moving carousel */
.dep .railw{position:relative}
.dep .rail{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:4px 2px 10px;align-items:flex-start}
.dep .rail::-webkit-scrollbar{display:none}
.dep .rail .card{flex:0 0 min(300px,82vw);scroll-snap-align:start}
.dep .rail .card .ph{aspect-ratio:16/5}
.dep .rail .card .bd{padding:12px;gap:8px}
.dep .rail .card h3{font-size:1.02rem}
.dep .rail .card .ds{font-size:.8rem;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dep .rail .card .val{font-size:.78rem}
.dep .rail .card .val b{color:var(--d)}
.dep .rail .card .tl span{font-size:.7rem;padding:2px 8px}
.dep .rail .card .chip{font-size:.68rem;padding:1px 8px}
.dep .rail .card .more{display:grid;gap:8px;margin-top:8px}
.dep .rail .card summary{font-size:.82rem;min-height:28px}
.dep .btn.sm{min-height:36px;padding:0 14px;font-size:.82rem}
.dep .rail{align-items:stretch}
.dep .rail .card .bd{flex:1}
.dep .rail .card .bd>.btn{margin-top:auto}
.dep .rail .card .more{max-height:230px;overflow-y:auto;padding-right:4px;scrollbar-width:thin}
.dep .rarr{position:absolute;top:42%;transform:translateY(-50%);z-index:3;width:36px;height:36px;border-radius:50%;border:1.5px solid var(--o);background:var(--s);color:var(--o);font-size:1.4rem;line-height:1;cursor:pointer;display:grid;place-items:center;box-shadow:0 2px 8px rgba(15,23,42,.15);padding:0 0 3px}
.dep .rarr:hover{background:var(--o);color:#fff}
.dep .rarr.l{left:-10px}
.dep .rarr.r{right:-10px}
.dep .vids .pts .pt{display:flex;flex-direction:column;justify-content:center}
.dep .or{color:var(--o)}
.dep[data-theme="dark"]{color-scheme:dark}
.dep[data-theme="light"]{color-scheme:light}
.dep .split{align-items:stretch}
.dep .split .fc{background:var(--s);padding:18px 20px}
.dep .split .sh{font-size:1.25rem;margin:0 0 12px}
.dep .split .faq details{background:var(--s2)}
@media(max-width:600px){.dep .rarr{width:30px;height:30px;font-size:1.2rem}
.dep .rarr.l{left:-4px}
.dep .rarr.r{right:-4px}}
`;

const STYLE_ID = "dep-platform-styles";
function useInjectStyles() {
  useEffect(() => {
    let el = document.getElementById(STYLE_ID);
    if (!el) { el = document.createElement("style"); el.id = STYLE_ID; document.head.appendChild(el); }
    el.textContent = cssText;
    return () => { const x = document.getElementById(STYLE_ID); if (x) x.remove(); };
  }, []);
}

// ═════════ COMPONENTS ═════════
const by = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
const cls = (l) => (/intermediate/i.test(l) ? "I" : /advanced/i.test(l) ? "A" : "B");
const go = (id) => {
  const el = document.getElementById(id) || (id === "report" ? document.getElementById("report-card") : null);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
};
const TOTAL_WEEKS = TRACKS.reduce((s, t) => s + t.wk, 0);
const TOTAL_MODULES = TRACKS.reduce((s, t) => s + t.syl.length, 0);

const STAGES = [
  ["Stage 1 · Foundation", "Beginner · learn in parallel", ["ui-dev", "database"]],
  ["Stage 2 · Core", "Intermediate", ["backend-dev"]],
  ["Stage 3 · API Layer", "REST first, then GraphQL or SOAP", ["rest-api", "graphql", "api-soap"]],
];
const FILTERS = [["all", "All tracks"], ["pop", "Popular"], ["bf", "Beginner friendly"], ["Foundation", "Foundation"], ["Core", "Core"], ["API Layer", "API Layer"]];
const GALLERY = [[IMG["gallery-1"], "Students collaborating on a project"], [IMG["gallery-2"], "Mentor-led team session"], [IMG["gallery-3"], "Peer learning in class"], [IMG["gallery-4"], "Hands-on lab work"], [IMG["gallery-5"], "Learners building together"]];
const PARTNERS = [["Java", "java"], ["Spring Boot", "springboot"], ["Node.js", "nodedotjs"], ["PostgreSQL", "postgresql"], ["MySQL", "mysql"], ["GraphQL", "graphql"], ["Postman", "postman"], ["Figma", "figma"], ["HTML5", "html5"], ["CSS", "css"], ["JavaScript", "javascript"], ["Apollo GraphQL", "apollographql"]];
const FAQ = [
  ["Where should a complete beginner start?", "Start with UI Development and Database. Both are Foundation tracks with no prerequisite, and you can learn them in parallel."],
  ["Do I need to take all 6 tracks?", "No. Pick the tracks that match your target role. The roadmap shows the recommended order if you want the full path."],
  ["Which track should I take for a Backend Developer job?", "Database, then Backend Development, then REST API. Add GraphQL or SOAP if your target company uses them."],
  ["How long does the full platform take?", `The six tracks add up to ${TOTAL_WEEKS} weeks of content. Foundation tracks can run together, so your actual time can be shorter.`],
  ["Is the assessment graded or saved?", "It only checks your current level and shows a report on screen. Use it to decide which track to start or revise."],
  ["What if I score low in some tracks?", "Your report lists the weak topics and a practice plan. You can also contact a counselor from the report to get help on those topics."],
];

function Tone({ text }) {
  const m = text.match(/^(.*?)\*(.+?)\*(.*)$/);
  if (m) return <>{m[1]}<span className="or">{m[2]}</span>{m[3]}</>;
  const i = text.lastIndexOf(" ");
  if (i < 0) return <span className="or">{text}</span>;
  return <>{text.slice(0, i + 1)}<span className="or">{text.slice(i + 1)}</span></>;
}

function Head({ title, sub }) {
  return (
    <div className="hd">
      <h2><Tone text={title} /></h2>
      {sub && <p>{sub}</p>}
    </div>
  );
}

function Pic({ src, alt }) {
  return <img loading="lazy" src={src} alt={alt} onError={(e) => e.currentTarget.remove()} />;
}

function Video({ src, poster, auto }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!auto || !ref.current) return;
    const v = ref.current;
    v.muted = true;
    const p = v.play();
    if (p && p.catch) p.catch(() => v.setAttribute("controls", ""));
  }, [auto]);
  return (
    <video ref={ref} src={src} poster={poster} muted loop playsInline autoPlay={!!auto} controls={!auto} preload={auto ? "auto" : "metadata"} />
  );
}

/* ───────── Hero ───────── */
function Hero() {
  return (
    <section className="hero" id="overview">
      <div className="w">
        <div>
          <h1>Build real software, from first screen to <span>final API</span></h1>
          <p>Master full-stack engineering with modern tools, frameworks and architecture patterns. Six tracks, one clear roadmap, and a capstone project for your portfolio.</p>
          <button className="btn" onClick={() => go("tracks")}>Explore all {TRACKS.length} tracks</button>{" "}
          <button className="btn o" onClick={() => go("assess")}>Take free assessment</button>
          <div className="stats">
            <div>{TRACKS.length}<small>Tracks</small></div>
            <div>{TOTAL_WEEKS}<small>Weeks of content</small></div>
            <div>{TOTAL_MODULES}<small>Syllabus modules</small></div>
            <div>24/7<small>Mentor support</small></div>
          </div>
        </div>
        <div className="media">
          <Video auto src={heroVideo} poster={IMG["hero-poster"]} />
          <i>Real students. Real learning.</i>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    ["roadmap", "See the roadmap", "Understand the order: Foundation, Core, API Layer, Capstone.", "You get: a clear path"],
    ["tracks", "Explore the tracks", "Open any of the 6 tracks to see syllabus, tools, jobs and prerequisites.", "You get: full details"],
    ["assess", "Take the assessment", "12 questions, about 5 minutes, 2 per track. No login needed.", "You get: your score"],
    ["report", "Read your report", "See strengths, weak topics, a personal plan, and talk to a counselor.", "You get: next steps"],
  ];
  return (
    <section className="alt" id="how">
      <div className="w">
        <Head title="How this page *works*" sub="Four simple steps. Follow them in order, or jump to any step." />
        <div className="steps">
          {steps.map(([id, h, p, s], i) => (
            <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); go(id); }}>
              <b>{i + 1}</b><h3>{h}</h3><p>{p}</p><small>{s}</small>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function Roadmap({ onOpen }) {
  return (
    <section id="roadmap">
      <div className="w">
        <Head title="Your learning *roadmap*" sub="Start at the foundation, move to the core, finish with APIs. Click any track to jump to its details." />
        <div className="rm">
          {STAGES.map(([h, p, ids]) => (
            <div className="rc" key={h}>
              <h3>{h}</h3><p>{p}</p>
              {ids.map((i) => <button key={i} onClick={() => onOpen(i)}>{by[i].n} · {by[i].wk} wks</button>)}
            </div>
          ))}
          <div className="rc cap"><h3>Capstone</h3><p>Full-stack project: UI + Backend + Database + APIs. Coming soon.</p></div>
        </div>
      </div>
    </section>
  );
}

/* ───────── Tracks (compact, auto-moving carousel) ───────── */
function TrackCard({ t, highlight, onEnquire }) {
  const nm = (i) => by[i].n;
  return (
    <article className={`card ${highlight ? "hl" : ""}`} id={`t-${t.id}`}>
      <div className="ph"><Pic src={IMG[t.img]} alt={t.n} /><em>{t.stage}</em></div>
      <div className="bd">
        <h3>{t.n}</h3>
        <div className="row">
          <span className={`chip ${cls(t.lv)}`}>{t.lv}</span>
          <span className="chip">{t.wk} Weeks</span>
          {t.pop && <span className="chip I">Popular</span>}
          {t.bf && <span className="chip B">Beginner friendly</span>}
        </div>
        <p className="ds">{t.d}</p>
        <div className="val"><b>Career:</b> {t.out}</div>
        <div className="tl">{t.tools.slice(0, 4).map((x) => <span key={x}>{x}</span>)}</div>
        <details>
          <summary>More details &amp; {t.syl.length}-module syllabus</summary>
          <div className="more">
            <div><div className="lab">Who is this for</div><div className="val">{t.who}</div></div>
            <div><div className="lab">Suitable roles</div><div className="val">{t.roles.join(", ")}</div></div>
            <div><div className="lab">All tools &amp; technologies</div><div className="tl">{t.tools.map((x) => <span key={x}>{x}</span>)}</div></div>
            <div className="jr">
              <b>Before:</b> {t.req.length ? t.req.map(nm).join(", ") : "No prerequisite, start here"}<br />
              <b>Next:</b> {t.next.length ? t.next.map(nm).join(", ") : "Capstone project (coming soon)"}
            </div>
            <ol>{t.syl.map((s) => <li key={s}>{s}</li>)}</ol>
          </div>
        </details>
        <button className="btn sm" onClick={() => onEnquire(t.id)}>Enquire about this track</button>
      </div>
    </article>
  );
}

function Tracks({ filter, setFilter, hl, onEnquire }) {
  const list = TRACKS.filter((t) => filter === "all" || (filter === "pop" && t.pop) || (filter === "bf" && t.bf) || t.stage === filter);
  const rail = useRef(null);
  const hold = useRef(false);
  const resume = useRef(0);

  const pause = () => { hold.current = true; clearTimeout(resume.current); };
  const play = (d) => { clearTimeout(resume.current); resume.current = setTimeout(() => { hold.current = false; }, d); };
  const slide = (dir) => {
    const el = rail.current;
    const c = el && el.querySelector(".card");
    if (c) el.scrollBy({ left: dir * (c.offsetWidth + 12), behavior: "smooth" });
  };

  // filter badalne par carousel shuru se
  useEffect(() => { if (rail.current) rail.current.scrollLeft = 0; }, [filter]);

  // auto move: har ~3 sec me ek card aage, end par wapas start
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (hold.current || hl) return;
      if (el.querySelector("details[open]")) return;
      const c = el.querySelector(".card");
      if (!c) return;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 6) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollBy({ left: c.offsetWidth + 12, behavior: "smooth" });
    }, 3200);
    return () => clearInterval(id);
  }, [filter, hl]);

  useEffect(() => () => clearTimeout(resume.current), []);

  return (
    <section className="alt" id="tracks">
      <div className="w">
        <Head title="All Development Engineering *tracks*" sub="Every track with syllabus, tools, career outcome and where it fits in your journey." />
        <div className="filters">
          {FILTERS.map(([k, l]) => (
            <button key={k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
        <div
          className="railw"
          onMouseEnter={pause}
          onMouseLeave={() => play(600)}
          onFocus={pause}
          onBlur={() => play(600)}
          onTouchStart={pause}
          onTouchEnd={() => play(4000)}
        >
          <button className="rarr l" aria-label="Previous track" onClick={() => slide(-1)}>‹</button>
          <div className="rail" ref={rail}>
            {list.map((t) => <TrackCard key={t.id} t={t} highlight={hl === t.id} onEnquire={onEnquire} />)}
          </div>
          <button className="rarr r" aria-label="Next track" onClick={() => slide(1)}>›</button>
        </div>
      </div>
    </section>
  );
}

/* ───────── Assessment + Report ───────── */
function Assessment({ done, onFinish, onRetake }) {
  const [qi, setQi] = useState(0);
  const [ans, setAns] = useState(() => Array(QUESTIONS.length).fill(-1));
  const lock = useRef(false);
  const x = QUESTIONS[qi];
  const answered = ans.filter((a) => a >= 0).length;

  const pick = (i) => {
    if (lock.current) return;
    lock.current = true;
    const next = ans.map((a, k) => (k === qi ? i : a));
    setAns(next);
    setTimeout(() => {
      lock.current = false;
      if (qi < QUESTIONS.length - 1) setQi(qi + 1);
      else onFinish(next);
    }, 280);
  };

  return (
    <section id="assess">
      <div className="w">
        <Head title="Check your level: *free assessment*" sub="12 multiple-choice questions, 2 for each track. Answer honestly, you can go back and change answers. Your report appears at the end." />
        <div className="asx">
          <aside className="asp">
            <Pic src={IMG["gallery-3"]} alt="Learners taking a skill check" />
            <div className="asc">
              <h3>Know where you stand</h3>
              <span>12 questions</span><span>About 5 minutes</span><span>No login needed</span>
            </div>
          </aside>
          <div className="asm">
            {done ? (
              <div className="q empty">
                Assessment complete: {done.filter((a, i) => a === QUESTIONS[i][4]).length}/{QUESTIONS.length}.{" "}
                <a href="#report" onClick={(e) => { e.preventDefault(); go("report"); }} style={{ color: "var(--o)" }}>View your report</a>{" "}
                <button className="btn o" style={{ marginLeft: 8 }} onClick={onRetake}>Retake</button>
              </div>
            ) : (
              <div className="q">
                <div className="qm"><span>Question {qi + 1} of {QUESTIONS.length}</span><span>{by[x[0]].n} · {x[1]}</span></div>
                <div className="bar"><i style={{ width: `${(answered / QUESTIONS.length) * 100}%` }} /></div>
                <h3>{x[2]}</h3>
                {x[3].map((o, i) => (
                  <button key={o} className={`opt ${ans[qi] === i ? "on" : ""}`} onClick={() => pick(i)}>{o}</button>
                ))}
                <div className="qn">
                  <button className="btn o" disabled={!qi} onClick={() => setQi(qi - 1)}>Back</button>
                  <span className="hint">{qi === QUESTIONS.length - 1 ? "Select an answer to see your report" : "Select an answer to continue"}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Report({ ans, onRetake, onOpenTrack, onAsk }) {
  if (!ans) return null; // empty state ab Real learning ke right column me dikhta hai
  const total = QUESTIONS.length;
  const tot = ans.filter((a, i) => a === QUESTIONS[i][4]).length;
  const pct = Math.round((tot / total) * 100);
  const perfect = tot === total;
  const per = TRACKS.map((t) => {
    const idx = QUESTIONS.map((q, i) => (q[0] === t.id ? i : -1)).filter((i) => i >= 0);
    return { t, ok: idx.filter((i) => ans[i] === QUESTIONS[i][4]).length, n: idx.length };
  });
  const wrong = QUESTIONS.map((q, i) => ({ q, i })).filter(({ q, i }) => ans[i] !== q[4]);
  const weak = per.filter((r) => r.ok < r.n).sort((a, b) => a.ok - b.ok);
  const lvl = perfect ? "Ready for the capstone" : pct >= 75 ? "Strong, a few gaps" : pct >= 50 ? "Building up" : "Start from the foundation";
  const st = (r) => (r.ok === r.n ? ["Strong", "G"] : r.ok ? ["Needs practice", ""] : ["Weak", "R"]);
  const roles = [...new Set(TRACKS.flatMap((t) => t.out.split(" / ")))].slice(0, 5).join(", ");
  const weakNames = weak.map((r) => r.t.n).join(", ");

  return (
    <section className="alt" id="report">
      <div className="w">
        <Head title="Your skill *report*" sub="Your score, strengths, weak topics and what to do next." />
        <div className="rp">
          <div className="rb">
            <div className="sc">
              <div className="ring" style={{ "--p": pct }}><div>{tot}/{total}<small>{pct}%</small></div></div>
              <div>
                <h3 style={{ marginBottom: 4 }}>{lvl}</h3>
                <p style={{ color: "var(--mu)", fontSize: ".9rem" }}>
                  {perfect ? "You answered every question correctly. No weak area found." : `You are strong in ${per.length - weak.length} of ${per.length} tracks and have gaps in ${weak.length}.`}
                </p>
              </div>
            </div>
            <h3>Score by track</h3>
            {per.map((r) => {
              const s = st(r);
              return (
                <div className="tr" key={r.t.id}>
                  <b>{r.t.n}</b>
                  <div className="bar"><i className={s[1]} style={{ width: `${(r.ok / r.n) * 100}%` }} /></div>
                  <span>{r.ok}/{r.n} · {s[0]}</span>
                </div>
              );
            })}
          </div>

          {perfect ? (
            <div className="rb pf">
              <h3>Perfect score. Here is what happens next</h3>
              <ol className="pl">
                <li><b>You are ready for the Capstone project.</b> It joins UI, backend, database and APIs in one full-stack build. It is coming soon, so join the waitlist.</li>
                <li><b>Go deeper:</b> take the Backend Development and REST API tracks as advanced practice, and build one real project for your portfolio.</li>
                <li><b>Explore other platforms:</b> AI – Agent AI (Cloud, DevOps, Data) and Contact Center Platform.</li>
                <li><b>Talk to a counselor</b> about interview preparation and job roles: {roles}.</li>
              </ol>
              <div className="acts">
                <button className="btn" onClick={() => onAsk(null, `I scored ${tot}/${total} on the Development Engineering assessment. Please add me to the capstone waitlist and share career guidance.`)}>Join capstone waitlist</button>
                <button className="btn o" onClick={() => window.print()}>Download report (PDF)</button>
                <button className="btn o" onClick={onRetake}>Retake</button>
              </div>
            </div>
          ) : (
            <>
              <div className="rb">
                <h3>Weak topics (what to fix)</h3>
                {wrong.map(({ q, i }) => (
                  <div className="wk" key={i}>
                    <b>{by[q[0]].n} · {q[1]}</b><br />{q[2]}
                    <span>Your answer: {ans[i] >= 0 ? q[3][ans[i]] : "none"} &nbsp;|&nbsp; Correct: {q[3][q[4]]}. {q[5]}</span>
                  </div>
                ))}
              </div>
              <div className="rb">
                <h3>Your improvement plan</h3>
                <ol className="pl">
                  {weak.map((r) => (
                    <li key={r.t.id}><b>{r.t.n}</b> ({r.t.wk} weeks): {NEXTSTEP[r.t.id]}{" "}
                      <a href={`#t-${r.t.id}`} style={{ color: "var(--o)" }} onClick={(e) => { e.preventDefault(); onOpenTrack(r.t.id, true); }}>View syllabus</a>
                    </li>
                  ))}
                  <li>Retake this assessment after practising, to measure progress.</li>
                </ol>
                <div className="acts">
                  <button className="btn" onClick={() => onAsk(weak[0]?.t.id, `I scored ${tot}/${total} on the Development Engineering assessment. I need help with: ${weakNames}.`)}>Contact a counselor for these topics</button>
                  <button className="btn o" onClick={() => window.print()}>Download report (PDF)</button>
                  <button className="btn o" onClick={onRetake}>Retake</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/* ───────── Partners, real learning, extras ───────── */
function Partners() {
  return (
    <section id="partners">
      <div className="w">
        <Head title="Technology *partners*" sub="You learn on the same tools used by engineering teams in industry." />
        <div className="logos">
          {PARTNERS.map(([n, s]) => (
            <div className="lg" key={s}>
              <div className="ic"><img loading="lazy" src={LOGO[s]} alt={`${n} logo`} width="38" height="38" /></div>
              <span>{n}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function RealLearning({ ans }) {
  const score = ans ? ans.filter((a, i) => a === QUESTIONS[i][4]).length : 0;
  return (
    <section id="real">
      <div className="w">
        <Head title="Real learning, *real classrooms*" sub="Mentor-led sessions, team projects and hands-on labs." />
        <div className="gal">
          {GALLERY.map(([src, c]) => (
            <figure key={c}><Pic src={src} alt={c} /><figcaption>{c}</figcaption></figure>
          ))}
        </div>
        <div className="vids">
          <div className="media">
            <Video src={discussionVideo} poster={IMG["discussion-poster"]} />
            <i>Learn together, grow together</i>
          </div>
          <div className="pts" style={{ gridTemplateColumns: "1fr", gridAutoRows: "1fr" }}>
            <div className="pt"><h3>Peer learning</h3><p>Pair up, review each other&apos;s code and solve problems as a team, like on the job.</p></div>
            <div className="pt"><h3>Mentor feedback</h3><p>Every module ends with a project reviewed by a working engineer.</p></div>
            <div className="pt" id="report-card">
              <h3><Tone text="Your skill *report*" /></h3>
              {ans ? (
                <p>Your report is ready: {score}/{QUESTIONS.length}.{" "}
                  <a href="#report" style={{ color: "var(--o)" }} onClick={(e) => { e.preventDefault(); go("report"); }}>View your report</a>
                </p>
              ) : (
                <>
                  <p>Complete the assessment to see your score, strengths, weak topics and what to do next.</p>
                  <p style={{ marginTop: 6 }}>No report yet.{" "}
                    <a href="#assess" style={{ color: "var(--o)" }} onClick={(e) => { e.preventDefault(); go("assess"); }}>Take the assessment</a> to generate it.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Outcomes() {
  const items = [
    ["Skills you can show", "UI, database, backend and API projects, one for every track."],
    ["Job roles you can apply for", "Frontend, Backend, Full Stack, API and Integration Developer."],
    ["Capstone project (coming soon)", "One full-stack build joining UI, backend, database and APIs."],
  ];
  const why = [
    ["Industry-aligned curriculum", "Built with input from working engineers to match what employers hire for."],
    ["Project-based learning", "Portfolio-ready deliverable at the end of every track."],
    ["Clear career path", "Each track lists its prerequisite, next step and target job role."],
  ];
  const fmt = [
    ["Learn", "Short concept sessions with a mentor, followed by guided examples."],
    ["Practice", "Hands-on tasks in every module, using the tools listed on the track."],
    ["Build", "A mini project at the end of each track that you can add to your portfolio."],
    ["Review", "Mentor feedback on your work and a skill check before you move ahead."],
  ];
  const Box = ([h, p]) => <div className="pt" key={h}><h3>{h}</h3><p>{p}</p></div>;
  return (
    <>
      <section className="alt"><div className="w"><Head title="What you get on *completing the platform*" /><div className="pts">{items.map(Box)}</div></div></section>
      <section><div className="w"><Head title="Why learn with *ILM ORA*" /><div className="pts">{why.map(Box)}</div></div></section>
      <section id="format"><div className="w"><Head title="How every track is *taught*" sub="The same simple format across all six tracks." /><div className="pts p4">{fmt.map(Box)}</div></div></section>
    </>
  );
}

/* ───────── FAQ (left column of the split section) ───────── */
function Faq() {
  return (
    <div id="faq" className="fc">
      <h3 className="sh"><Tone text="Frequently asked *questions*" /></h3>
      <div className="faq">
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </div>
    </div>
  );
}

/* ───────── Contact (right column of the split section) ───────── */
function Contact({ prefill }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", track: TRACKS[0].id, message: "" });
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!prefill) return;
    setF((p) => ({ ...p, track: prefill.track || p.track, message: prefill.message || p.message }));
    setSent(false);
  }, [prefill]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    if (!f.name.trim() || !/^\S+@\S+\.\S+$/.test(f.email)) { setErr("Please enter your name and a valid email."); return; }
    setErr("");
    // TODO: connect the real enquiry API here (send f + assessment score)
    setSent(true);
    setF({ name: "", email: "", phone: "", track: TRACKS[0].id, message: "" });
  };

  return (
    <div id="contact" className="fc">
      <h3 className="sh"><Tone text="Talk to a *counselor*" /></h3>
        <form onSubmit={submit} noValidate>
          <div><label htmlFor="dep-n">Name</label><input id="dep-n" value={f.name} onChange={set("name")} required /></div>
          <div><label htmlFor="dep-e">Email</label><input id="dep-e" type="email" value={f.email} onChange={set("email")} required /></div>
          <div><label htmlFor="dep-p">Phone (optional)</label><input id="dep-p" type="tel" value={f.phone} onChange={set("phone")} /></div>
          <div><label htmlFor="dep-t">Interested track</label>
            <select id="dep-t" value={f.track} onChange={set("track")}>{TRACKS.map((t) => <option key={t.id} value={t.id}>{t.n}</option>)}</select>
          </div>
          <div className="f"><label htmlFor="dep-m">Message</label><textarea id="dep-m" rows={3} value={f.message} onChange={set("message")} /></div>
          {err && <p className="f" style={{ color: "#e11d48" }}>{err}</p>}
          <div className="f"><button className="btn" type="submit">Send enquiry</button></div>
          {sent && <p id="ok" className="f" style={{ display: "block" }}>Thanks! We will contact you soon.</p>}
        </form>
    </div>
  );
}

/* ───────── Theme (light / dark) ───────── */
// Site ka theme pehle <html>/<body> (class "dark"/"light" ya data-theme) se, phir prop se, phir localStorage se padhte hain.
const domTheme = () => {
  for (const el of [document.documentElement, document.body]) {
    if (!el) continue;
    const a = (el.getAttribute("data-theme") || el.getAttribute("data-mode") || "").toLowerCase();
    if (a === "dark") return true;
    if (a === "light") return false;
    if (el.classList.contains("dark")) return true;
    if (el.classList.contains("light")) return false;
  }
  return null;
};
const storedTheme = () => {
  try {
    for (const k of ["theme", "ilmora-theme", "ilmora_theme", "lms_theme", "color-theme"]) {
      const v = localStorage.getItem(k);
      if (v === "dark" || v === "light") return v === "dark";
    }
  } catch (e) { /* ignore */ }
  return null;
};
function useIsDark(themeProp) {
  const [dom, setDom] = useState(null);
  const [stored, setStored] = useState(null);
  useEffect(() => {
    const sync = () => { setDom(domTheme()); setStored(storedTheme()); };
    sync();
    const mo = new MutationObserver(sync);
    const opts = { attributes: true, attributeFilter: ["class", "data-theme", "data-mode"] };
    mo.observe(document.documentElement, opts);
    if (document.body) mo.observe(document.body, opts);
    window.addEventListener("storage", sync);
    return () => { mo.disconnect(); window.removeEventListener("storage", sync); };
  }, []);
  if (dom !== null) return dom;
  if (themeProp === "dark") return true;
  if (themeProp === "light") return false;
  return stored === true;
}
// Agar parent ne toggleTheme nahi diya to ye navbar ka toggle chalayega
const fallbackToggle = () => {
  const h = document.documentElement;
  const next = !(domTheme() ?? storedTheme() ?? false);
  h.classList.toggle("dark", next);
  h.classList.toggle("light", !next);
  h.setAttribute("data-theme", next ? "dark" : "light");
  try { localStorage.setItem("theme", next ? "dark" : "light"); } catch (e) { /* ignore */ }
};

/* ───────── Page ───────── */
const NAV = [["overview", "Overview"], ["how", "How it works"], ["roadmap", " Roadmap"], ["tracks", " Tracks"], ["assess", " Assessment"], ["report", " Report"], ["partners", "Technology partners"], ["real", "Real learning"], ["faq", "FAQ"], ["contact", "Contact"]];

export default function DevelopmentEngineeringPlatform({ theme, toggleTheme, setShowLoginModal, scrollToSection }) {
  useInjectStyles();
  const dark = useIsDark(theme);
  const rootRef = useRef(null);

  // Sub navbar ko main (fixed) navbar ke bilkul neeche rakhne ke liye uski asli height naapo
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let bars = [];
    const findBars = () =>
      Array.from(document.body.querySelectorAll("*")).filter((el) => {
        if (root.contains(el) || el.contains(root)) return false;
        if (getComputedStyle(el).position !== "fixed") return false;
        const r = el.getBoundingClientRect();
        return r.top < 120 && r.height > 30 && r.height < 140 && r.width >= window.innerWidth * 0.9;
      });
    const apply = (pull) => {
      bars = bars.filter((el) => el.isConnected);
      if (!bars.length) bars = findBars();
      if (!bars.length) return;
      const b = Math.round(Math.max(0, ...bars.map((el) => el.getBoundingClientRect().bottom)));
      root.style.setProperty("--nav-offset", `${b}px`);
      if (pull) root.style.setProperty("--nav-pull", `${Math.min(0, b - 84)}px`);
    };
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => apply(false));
    };
    const onResize = () => apply(true);
    apply(true);
    const t = setTimeout(() => apply(true), 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const [searchParams] = useSearchParams();
  const trackFromUrl = searchParams.get("track");

  const [filter, setFilter] = useState("all");
  const [hl, setHl] = useState(null);
  const [ans, setAns] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [prefill, setPrefill] = useState(null);

  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, []);

  const openTrack = useCallback((id, openDetails) => {
    setFilter("all");
    setTimeout(() => {
      const c = document.getElementById(`t-${id}`);
      if (!c) return;
      c.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
      if (openDetails) {
        const d = c.querySelector("details");
        if (d) d.open = true;
      }
      setHl(id);
      setTimeout(() => setHl(null), 2200);
    }, 60);
  }, []);

  // deep link: ?track=<id>
  useEffect(() => {
    if (trackFromUrl && by[trackFromUrl]) setTimeout(() => openTrack(trackFromUrl), 200);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackFromUrl]);

  const enquire = (trackId, message) => {
    setPrefill({ track: trackId || undefined, message: message || "", n: Date.now() });
    go("contact");
  };
  const retake = () => { setAns(null); setAttempt((a) => a + 1); go("assess"); };

  return (
    <PublicLayout theme={dark ? "dark" : "light"} toggleTheme={toggleTheme || fallbackToggle} setShowLoginModal={setShowLoginModal} scrollToSection={scrollToSection}>
      <div className="dep" ref={rootRef} data-theme={dark ? "dark" : "light"}>
        <nav aria-label="On this page">
          <div className="w">
            {NAV.map(([id, l]) => <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); go(id); }}>{l}</a>)}
          </div>
        </nav>
        <Hero />
        <HowItWorks />
        <Roadmap onOpen={openTrack} />
        <Tracks filter={filter} setFilter={setFilter} hl={hl} onEnquire={(id) => enquire(id)} />
        <Assessment key={attempt} done={ans} onFinish={(a) => { setAns(a); setTimeout(() => go("report"), 80); }} onRetake={retake} />
        <Report ans={ans} onRetake={retake} onOpenTrack={openTrack} onAsk={enquire} />
        <Partners />
        <RealLearning ans={ans} />
        <Outcomes />
        <section className="alt">
          <div className="w">
            <Head title="Questions? *Talk to us*" sub="Browse the FAQ, or send an enquiry and a counselor will get back to you." />
            <div className="split">
              <Faq />
              <Contact prefill={prefill} />
            </div>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}