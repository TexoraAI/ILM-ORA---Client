// Copied from the demo script (ILM_ORA_flow_demo_FINAL_spec.html).
import { SUPPORT } from "../supportConfig";
import { SETTINGS } from "./settings";

export const CALENDRY = "Calendry"; // rename here only
export const INT = ["LMS","Request for Teaching","Customize Training","Corporate Training","Workspace",CALENDRY,"Workshop","Custom"];
export const IND = ["Education: school","Education: college / university","Education: coaching / training institute","Corporate / IT","Healthcare","Banking and finance","Manufacturing","Retail / e-commerce","Hospitality","Consulting / professional services","Government / public sector","Non-profit / NGO","Media / publishing","Other"];
export const ST = ["New","Contacted","Qualified","Demo","Proposal","Negotiation","Won"];
export const FIELDS = {"LMS":[["Number of learners","1 – 10|11 – 50|51 – 200|201 – 1,000|1,000+"],["Current LMS / tool","Moodle|Google Classroom|Canvas|Blackboard|TalentLMS|Microsoft Teams|Manual (Excel / WhatsApp)|No LMS yet"],["Preferred start date","Immediately|Within 1 month|1 – 3 months|3 – 6 months|Just exploring"],["LMS features you need","Course creation|Live classes|Quizzes & assessments|Attendance tracking|Certificates|Reports & analytics",1]],"Request for Teaching":[["Subject / expertise",""],["Teaching experience","0 – 2 years|3 – 5 years|6 – 10 years|10+ years"],["LinkedIn / portfolio link",""]],"Customize Training":[["Training topic",""],["Team size","1 – 10|11 – 50|51 – 200|201 – 1,000|1,000+"],["Training mode","Online (live)|On-site|Hybrid"],["Preferred start date","Immediately|Within 1 month|1 – 3 months|3 – 6 months|Just exploring"]],"Corporate Training":[["Training topic / skill area",""],["Employees to train","1 – 10|11 – 50|51 – 200|201 – 1,000|1,000+"],["Training mode","Online (live)|On-site|Hybrid"],["Preferred start date","Immediately|Within 1 month|1 – 3 months|3 – 6 months|Just exploring"]],"Workspace":[["Team size","1 – 10|11 – 50|51 – 200|201 – 1,000|1,000+"],["Current meeting tool","Zoom|Google Meet|Microsoft Teams|Webex|None"],["Features you need","Live sessions|Recordings|Whiteboard|Attendance tracking|Meeting notes",1]],[CALENDRY]:[["Team size","1 – 10|11 – 50|51 – 200|201 – 1,000|1,000+"],["Current scheduling tool","Google Calendar|Outlook Calendar|Calendly|Manual (WhatsApp / Excel)|None"],["Features you need","Class scheduling|Booking links|Reminders|Calendar sync|Team availability",1]],"Workshop":[["Workshop topic",""],["Number of participants","1 – 10|11 – 50|51 – 200|201 – 1,000|1,000+"],["Workshop format","Online (live)|On-site|Hybrid"],["Preferred date","Immediately|Within 1 month|1 – 3 months|3 – 6 months|Just exploring"]],"Custom":[["Preferred start date","Immediately|Within 1 month|1 – 3 months|3 – 6 months|Just exploring"]]};
export const TEAMOF = {"LMS":"LMS","Workspace":"Workspace",[CALENDRY]:"Workspace","Customize Training":"Training","Corporate Training":"Training","Workshop":"Training","Custom":""};
export const GP = {"LMS":["LMS"],"Workspace":["Workspace",CALENDRY],"Training":["Customize Training","Corporate Training","Workshop"]};
export const PST = {"LMS":["Import learners","Create courses and batches","Set branding"],"Workspace":["Add team members","Set up rooms and meeting rules","Set branding"],[CALENDRY]:["Connect calendars","Create booking pages"],"Customize Training":["Confirm topics and trainers","Schedule sessions"],"Corporate Training":["Confirm topics and trainers","Schedule sessions"],"Workshop":["Confirm topic and trainer","Schedule the workshop"]};
export const FEAT = {"LMS":["Course creation","Live classes","Quizzes & assessments","Attendance tracking","Certificates","Reports & analytics"],"Workspace":["Live sessions","Recordings","Whiteboard","Attendance tracking","Meeting notes"],[CALENDRY]:["Class scheduling","Booking links","Reminders","Calendar sync","Team availability"]};
export const TPL = {"Introduction after first call":["Nice to speak with you","Hi {name}, thank you for your time today. As discussed, here is how ILM ORA {product} can help {company}."],"Demo invitation":["Your ILM ORA {product} demo","Hi {name}, your demo for {company} is booked. Join here: {demo_link}. Please invite anyone who will use it."],"Quote":["Your ILM ORA quote","Hi {name}, please find the quote for {company} attached. It stays valid for 14 days."],"Sales follow-up":["Following up","Hi {name}, just checking whether you had time to review our last message."],"Demo reminder":["Reminder: your {product} demo","Hi {name}, a reminder that your demo is coming up. Join here: {demo_link}."],"Demo thank you":["Thank you for joining the demo","Hi {name}, thank you for your time. Your sales contact will send the next steps shortly."],"Setup update":["Your ILM ORA {product} setup","Hi {name}, here is where the setup for {company} stands and what we need from you next."],"Information needed":["We need a few details","Hi {name}, to continue your {product} setup, please reply with the items below."],"Training call invite":["Your admin training call","Hi {name}, let us book a short training call so your team can start using {product}."],"Setup complete":["Your ILM ORA is ready","Hi {name}, setup for {company} is complete. Your login and guide are in a separate email."],"Issue update":["Update on your issue","Hi {name}, here is the latest on the issue you reported."],"Issue resolved":["Your issue is resolved","Hi {name}, we have fixed the issue. Reply here if it comes back."],"Renewal reminder":["Your ILM ORA plan renews soon","Hi {name}, your {product} plan for {company} ends soon. Reply to renew."]};
export const TD = {"Introduction after first call":"Sales","Demo invitation":"Sales","Quote":"Sales","Sales follow-up":"Sales","Demo reminder":"Demo","Demo thank you":"Demo","Setup update":"Onboarding","Information needed":"Onboarding","Training call invite":"Onboarding","Setup complete":"Onboarding","Issue update":"Service","Issue resolved":"Service","Renewal reminder":"Service"};
export const DEPT = {"Sales":["sales","sm"],"Demo":["demo"],"Onboarding":["onb","om"],"Service":["svc","svm"],"Finance":["fin"],"Academic":["trainer","content"]};
export const RC = {"sales":{"p":"multi","w":1},"demo":{"p":"multi","w":1},"onb":{"p":"multi","w":1},"svc":{"p":"multi","w":1},"sm":{"p":"all"},"om":{"p":"all"},"svm":{"p":"all"},"fin":{},"trainer":{},"content":{}};
export const DOF = {"sales":"Sales","sm":"Sales","demo":"Demo","onb":"Onboarding","om":"Onboarding","svc":"Service","svm":"Service"};
export const JOB = {"customer":"Tell us what you need. A specialist for that product contacts you.","super":"You control the whole system. Start with Dashboard, check Approvals above 20%, watch Provisioning, manage people in Team.","sm":"You make sure no lead is missed. Message your team in Team messages. Check Unassigned and Late every morning, give tasks, approve discounts up to 20%.","sales":"Call every new lead within 1 hour. Start with Today.","demo":"Give the demo for your product, then write notes and promised features. Start with My demos.","om":"Make sure every paid customer is set up on time. Watch Delayed.","onb":"Set up each customer for the features they asked for, then hand over. Start with My customers.","svm":"Make sure no customer problem waits too long. Watch Late issues.","svc":"Solve your customers' problems before the time limit. Start with My issues.","fin":"Check that every payment matches its quote. Start with Mismatches.","trainer":"Review each teaching application.","content":"Keep courses and batches up to date."};
export const ROLES = {"customer":"Customer form","super":"Super admin","sm":"Sales manager","sales":"Sales executive","demo":"Demo person","om":"Onboarding manager","onb":"Onboarding agent","svm":"Service manager","svc":"Service agent","fin":"Finance","trainer":"Trainer reviewer","content":"Content manager"};
export const MGR = {"sales":"sm","demo":"sm","onb":"om","svc":"svm"};
export const UNDER = {"sm":["sales","demo"],"om":["onb"],"svm":["svc"]};
export const P = ["LMS","Workspace","Training"];
const HEARD = ["How did you hear about us?","Google search|LinkedIn|Instagram / YouTube|WhatsApp|Friend / colleague|Event / workshop|Other"];
export const PI = {"Team messages":"Talk to your manager or your team inside the CRM. Link a customer if the message is about one. Unread messages show a number in the sidebar.","Health checks":"Live checks of the whole system. Anything marked ACTION needs a person to fix it today.","Issues":"Customer problems, newest risk first. Each has a priority and a time limit: Urgent 2 hours, High 8 hours, Normal 24 hours. Late ones are marked LATE and the manager is alerted.","My issues":"Your open customer problems. Resolve before the time limit.","Mismatches":"Paid amount that differs from the quote. Check with the customer or fix the quote.","Raise issue":"This is what the customer sees inside their account. They can also email support@ilmora.com: SES receives it and creates the same issue automatically.","Approvals":"Discount requests an executive cannot send alone. Up to 20% the sales manager approves. Above 20% it comes here. Open the lead, check the reason, then approve.","Provisioning":"Paid customers and their account state. After payment the system creates the organisation and admin account but holds the login. Here you see who is still being set up, who is ready to hand over, and who was handed over. A failed account creation shows here with a retry.","Staff":"Everyone with a login. Away stops new work. Block moves open work to others and can be undone. Remove deletes the login, moves open work, and keeps the history. The last person in a role cannot be removed.","Activity log":"Every important action: who did it, what and when. Use it to check misbehaviour or mistakes.","Reports":"Performance by person and by product.","Tasks":"Give an executive a job. They see it under My tasks.","Calendar":"Demos booked for you, with day and time.","Demos booked":"Demos you booked and who will give them.","Contact / Book demo":"What a customer sees on the website. Pick a product, answer a few questions, send.","Dashboard":"Your numbers today. Click a stage to open its list.","Today":"Leads you must act on today.","My leads":"All leads that belong to you. Click one to call, email or move it on.","Pipeline":"Every lead by stage. Click a lead to see who handled it and all its emails.","Unassigned":"Leads with no owner. Assign each one now.","Late":"Leads nobody has followed up on in time.","Team":"Your team: who is free, who is away, and how much work each person has.","New lead":"Add a lead yourself, for example from a phone call or a visit.","Emails":"All emails to and from your customers. Sent goes out through SES. Received comes back to the lead's own address.","Email templates":"Ready messages for your team only. Words in braces are filled in from the customer. Automatic emails are sent by the system and only the super admin changes them.","CSV import":"Upload many leads at once. Columns needed are listed below.","Trash":"Closed leads and the reason. A manager can reopen one.","My tasks":"Jobs given to you by your manager, and automatic follow-ups.","Quotes":"Leads waiting for a quote or payment.","Alerts":"Things that need you now: new leads, late leads, discounts waiting.","My demos":"Demos you must give. Open one to see the customer, what they need, the meeting link, then write notes.","Completed":"Demos you have finished, with your notes.","Customers":"Paid customers and how far each setup is.","Delayed":"Setups that are late. Contact the agent.","Handed over":"Customers whose login and guide were sent.","My customers":"Customers assigned to you. Open one to see what they asked for and set it up.","Checklist":"Steps left for each customer. Hand over opens when all are done.","Renewals":"Customers whose 12 month plan ends soon.","Won deals":"Paid deals.","Discounts":"Every discount given and who approved it.","Add staff":"Create a login. Pick the department, then the role.","Roles and control":"What each role can see and do, and what it cannot.","Products":"The 7 interests, which team gets each, and how many people are free.","Routing rules":"How a new lead finds its owner: by product, then by turn, skipping people who are away or full.","Trainer applications":"People who applied to teach. Review each one.","Waitlist demand":"Courses people are waiting for.","Catalog courses":"Courses shown to customers.","Batch templates":"Ready batch plans."};
PI["Raise issue"] = PI["Raise issue"].replace("support@ilmora.com", SUPPORT.email);

export const fieldsFor = (interest, isCustomer = false) =>
  interest ? [...FIELDS[interest], ...(isCustomer && interest !== "Request for Teaching" ? [HEARD] : [])] : [];

// Staff role code -> demo team key
export const TEAM_OF_ROLE = {
  SALES_MANAGER: "sm", SALES_EXECUTIVE: "sales", DEMO_PERSON: "demo",
  ONBOARDING_MANAGER: "om", ONBOARDING_AGENT: "onb",
  SERVICE_MANAGER: "svm", SERVICE_AGENT: "svc", FINANCE: "fin",
};

export const STEPS = (l) => ["Create organisation and admin account", ...(PST[l.interest] || ["Set up the account"]), "Turn on the customer's selected features", "Training call done"];
export const featOn = (l) => l.feat || (FEAT[l.interest] || []).filter((f) => `${l.need} ${l.info || ""} ${l.prom || ""}`.toLowerCase().includes(f.toLowerCase().split(" ")[0]));
export const status = (l) => {
  if (l.stage === "Lost") return "Lost";
  if (l.stage !== "Won") return l.stage + (l.ok === "wait" ? " (needs approval)" : l.stage === "Demo" && l.note ? " done" : "");
  return l.handed ? "Active customer" : "Setting up";
};

// Dates and amounts used by the lead pages. Pure functions, no store access.
export const INTEREST_LEVELS = ["Hot", "Warm", "Cold"];
export const PLAN_MONTHS = 12;
const RENEWAL_SOON_DAYS = 7; // same value as SETTINGS.renewalReminderDays
export function addMonths(iso, months) {
  const d = new Date(iso);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); // 29 Feb + 12 months = 28 Feb
  return d.toISOString();
}
export const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "-");
export const dueAmount = (l) => Math.round(((l.val || 0) * (100 - (l.off || 0))) / 100); // quote after discount
// Plan end state. days = whole days left (0 = ends today, negative = ended). soon = ends within 7 days.
export function renewalInfo(l, today = new Date()) {
  if (!l.planEnd) return null;
  const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
  const days = Math.round((startOfDay(l.planEnd) - startOfDay(today)) / 86400000);
  return { end: l.planEnd, days, ended: days < 0, soon: days >= 0 && days <= RENEWAL_SOON_DAYS };
}
// Last day to finish setup: the 2nd working day after payment (end of that day).
export const SETUP_DUE_DAYS = 2;
export function setupDueDate(paidAt) {
  const due = new Date(paidAt);
  for (let left = SETUP_DUE_DAYS; left > 0;) {
    due.setDate(due.getDate() + 1);
    if (SETTINGS.workDays.includes(due.getDay())) left -= 1;
  }
  due.setHours(23, 59, 59, 999);
  return due;
}
export const renewalText = (l) => {
  const r = renewalInfo(l);
  return r ? fmtDate(r.end) : "12 months after handover"; // data saved before plan dates existed
};

// Column values (plain text; React escapes it)
export const COL = {
  Company: (l) => l.co, Contact: (l) => l.contact, Email: (l) => l.email || "sample@example.com",
  Interest: (l) => l.interest || l.prod || "Custom", Industry: (l) => l.industry || "Not given",
  Need: (l) => l.need, Stage: status, Owner: (l) => l.sales || "Unassigned", Late: (l) => (l.late ? "Late" : ""),
  Demo: (l) => l.demo, Notes: (l) => l.note, Discount: (l) => `${l.off}%`, Agent: (l) => l.onb,
  Checklist: (l) => `${l.checks.length} of ${STEPS(l).length}`, Service: (l) => l.svc,
  Issues: (l) => l.issues.filter((x) => !x.done).map((x) => x.t).join(", "),
  Renewal: renewalText,
  Next: (l) => ({ New: "Call the customer", Contacted: "Qualify the lead", Qualified: "Book the demo", Demo: l.note ? "Send the quote" : l.noShow ? "Rebook the demo" : "Wait for demo notes", Proposal: "Take the payment" })[l.stage] || "Follow up",
  Alert: (l) => (l.late ? "Late: no follow-up" : l.ok === "wait" ? "Discount waiting for approval" : "New lead assigned to you"),
  Due: (l) => (l.paidAt ? fmtDate(setupDueDate(l.paidAt)) : "2 working days after payment"),
  Account: (l) => (l.handed ? "Handed over" : l.checks.length < STEPS(l).length ? "Setup in progress" : "Ready to hand over"),
};
