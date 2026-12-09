import {
  checkText, checkName, checkUrl, stripHtml, isDuplicate,
} from "./validators";

const txt = (i) => (typeof i === "string" ? i : i?.text || "");

/**
 * Validates the whole program form.
 * Returns { fieldErrors, issues } where
 *  - fieldErrors: inline errors for the Basic tab ({ title, categoryId, instructorName })
 *  - issues: { [tabId]: string[] } human readable problems per tab.
 * Blank required values and junk/random text are rejected.
 * `publish` adds the extra requirements for going live.
 */
export function validateProgram(fd, { publish = false } = {}) {
  const fieldErrors = {};
  const issues = {};
  const add = (tab, msg) => {
    if (!msg) return;
    (issues[tab] = issues[tab] || []).push(msg);
  };

  /* ── Basic ── */
  const titleErr = checkText(fd.title, { label: "Course title", min: 3, max: 150 });
  if (titleErr) { fieldErrors.title = titleErr; add("basic", titleErr); }
  if (!fd.categoryId) { fieldErrors.categoryId = "Category is required"; add("basic", "Category is required"); }
  const nameErr = checkName(fd.instructorName, { label: "Instructor name" });
  if (nameErr) { fieldErrors.instructorName = nameErr; add("basic", nameErr); }
  add("basic", checkText(fd.instructorRole, { label: "Designation", min: 2, max: 100, required: false }));
  add("basic", checkText(fd.experience, { label: "Experience", min: 2, max: 50, required: false }));
  add("basic", checkUrl(fd.instructorLinkedIn, { label: "LinkedIn URL", max: 255 }));

  /* ── Details ── */
  add("details", checkText(fd.offerText, { label: "Offer text", min: 2, max: 100, required: false }));
  add("details", checkUrl(fd.enrollmentUrl, { label: "Enrollment URL" }));
  add("details", checkText(fd.enrollmentButtonText, { label: "Enrollment button text", min: 2, max: 50, required: false }));
  add("details", checkText(fd.syllabusButtonText, { label: "Syllabus button text", min: 2, max: 50, required: false }));
  const price = Number(fd.price), orig = Number(fd.originalPrice);
  if (fd.price !== "" && fd.originalPrice !== "" && price > orig)
    add("details", "Offer price cannot be higher than the original price");
  if (fd.rating !== "" && fd.rating != null && (Number(fd.rating) < 0 || Number(fd.rating) > 5))
    add("details", "Rating must be between 0 and 5");
  (fd.programBenefits || []).forEach((i, n) => add("details", checkText(txt(i), { label: `Program benefit #${n + 1}`, min: 3, max: 100 })));
  (fd.careerOpportunities || []).forEach((i, n) => add("details", checkText(txt(i), { label: `Career opportunity #${n + 1}`, min: 3, max: 100 })));
  (fd.detailsLearningOutcomes || []).forEach((i, n) => add("details", checkText(txt(i), { label: `Details learning outcome #${n + 1}`, min: 3, max: 200 })));

  /* ── About ── */
  add("about", checkText(fd.shortDescription, { label: "Short description", min: 10, max: 300, required: publish }));
  const about = stripHtml(fd.aboutContent);
  add("about", checkText(about, { label: "Full description", min: 20, required: publish }));
  if ((fd.aboutContent || "").length > 5000) add("about", "Full description is too long (max 5000 characters including formatting)");
  add("about", checkText(fd.instructorBio, { label: "Instructor bio", min: 10, max: 2000, required: false }));
  add("about", checkText(fd.careerAssistance, { label: "Career assistance", min: 5, max: 500, required: false }));
  add("about", checkText(fd.salaryRange, { label: "Salary range", min: 2, max: 50, required: false }));

  /* ── Outcomes ── */
  (fd.learningOutcomes || []).forEach((i, n) => add("outcomes", checkText(txt(i), { label: `Learning point #${n + 1}`, min: 3, max: 200 })));
  (fd.skills || []).forEach((s, n) => add("outcomes", checkText(s, { label: `Skill #${n + 1}`, min: 2, max: 50 })));
  (fd.projects || []).forEach((p, n) => {
    add("outcomes", checkText(p?.title, { label: `Project #${n + 1} title`, min: 3, max: 100 }));
    add("outcomes", checkText(p?.description, { label: `Project #${n + 1} description`, min: 10, max: 255 }));
  });

  /* ── Highlights ── */
  const hl = (fd.highlights || []).map(txt);
  hl.forEach((t, n) => {
    add("highlights", checkText(t, { label: `Highlight #${n + 1}`, min: 3, max: 100 }));
    if (isDuplicate(hl, t, n) && hl.findIndex((x) => x.toLowerCase() === t.toLowerCase()) !== n)
      add("highlights", `Highlight #${n + 1} is a duplicate`);
  });
  add("highlights", checkText(fd.certificateTitle, { label: "Certificate title", min: 3, max: 150, required: false }));
  add("highlights", checkUrl(fd.certificateVerificationUrl, { label: "Certificate verification URL" }));

  /* ── FAQs / SEO ── */
  (fd.faqs || []).forEach((f, n) => {
    add("faqs", checkText(f?.question, { label: `FAQ #${n + 1} question`, min: 5, max: 200 }));
    add("faqs", checkText(f?.answer, { label: `FAQ #${n + 1} answer`, min: 10, max: 1000 }));
  });
  add("faqs", checkText(fd.metaTitle, { label: "Meta title", min: 5, max: 70, required: false }));
  add("faqs", checkText(fd.metaDescription, { label: "Meta description", min: 10, max: 160, required: false }));
  (fd.metaKeywords || []).forEach((k, n) => add("faqs", checkText(k, { label: `Keyword #${n + 1}`, min: 2, max: 50 })));

  /* ── Syllabus ── */
  const weeks = Array.isArray(fd.syllabus?.weeks) ? fd.syllabus.weeks : [];
  weeks.forEach((w, wi) => {
    add("syllabus", checkText(w?.title, { label: `Week ${wi + 1} title`, min: 3, max: 150 }));
    (w?.modules || []).forEach((m, mi) => {
      add("syllabus", checkText(m?.title, { label: `Week ${wi + 1} · Module ${mi + 1} title`, min: 3, max: 150 }));
      (m?.sessions || []).forEach((s, si) =>
        add("syllabus", checkText(s?.title, { label: `Week ${wi + 1} · Module ${mi + 1} · Session ${si + 1} title`, min: 3, max: 150 })),
      );
    });
  });

  // de-duplicate identical messages
  Object.keys(issues).forEach((k) => { issues[k] = [...new Set(issues[k])]; });
  return { fieldErrors, issues };
}

export const hasIssues = (r) => Object.values(r.issues).some((a) => a.length);
