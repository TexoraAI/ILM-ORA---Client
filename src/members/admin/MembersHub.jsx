"use client";

// Organization admin "Members" hub: seats card on top, four tabs below.
// Opened from the admin sidebar entry "Members" (/admin/members) through ilmDemoContentRegistry.js.
import { useCallback, useEffect, useRef, useState } from "react";
import SeatsCard from "./SeatsCard";
import MembersTab from "./MembersTab";
import InvitationsTab from "./InvitationsTab";
import InviteLinksTab from "./InviteLinksTab";
import BatchAssignmentsTab from "./BatchAssignmentsTab";
import CsvImportTab from "./CsvImportTab";
import AdminsPage from "../admins/AdminsPage";
import SkillsPage from "./SkillsPage";
import isTenantAdminAccount from "./isTenantAdmin";
import styles from "./members.module.css";

const TABS = [
  { id: "members", label: "Members" },
  { id: "invitations", label: "Invitations" },
  { id: "links", label: "Invite links" },
  { id: "batches", label: "Batch assignments" },
  { id: "csv", label: "CSV import" },
];

export default function MembersHub() {
  const [isTenantAdmin, setIsTenantAdmin] = useState(false);
  const [showAdmins, setShowAdmins] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
  useEffect(() => {
    setIsTenantAdmin(isTenantAdminAccount());
  }, []);
  const [tab, setTab] = useState("members");
  const [csvOpened, setCsvOpened] = useState(false);
  const seatsRef = useRef(null);
  const tabRefs = useRef({});

  // Called by every tab after a successful action.
  const refreshSeats = useCallback(() => {
    if (seatsRef.current) seatsRef.current.refresh();
  }, []);

  const selectTab = useCallback(
    (id) => {
      setTab(id);
      if (id === "csv") setCsvOpened(true);
      if (id !== tab) refreshSeats(); // the CSV tab cannot call back, so seats refresh on every tab change
    },
    [tab, refreshSeats],
  );

  function onTabKeyDown(e, index) {
    let next = null;
    if (e.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (e.key === "ArrowLeft")
      next = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    if (next === null) return;
    e.preventDefault();
    const id = TABS[next].id;
    selectTab(id);
    const el = tabRefs.current[id];
    if (el) el.focus();
  }

  return (
    <>
      {showAdmins ? (
        <>
          <div
            className={`${styles.themed} ${styles.hub}`}
            style={{ paddingBottom: 0 }}
          >
            <button
              type="button"
              autoFocus
              className={`${styles.btn} ${styles.btnSecondary}`}
              onClick={() => setShowAdmins(false)}
            >
              Back to members
            </button>
          </div>
          <AdminsPage />
        </>
      ) : null}
      {showSkills ? (
        <>
          <div
            className={`${styles.themed} ${styles.hub}`}
            style={{ paddingBottom: 0 }}
          >
            <button
              type="button"
              autoFocus
              className={`${styles.btn} ${styles.btnSecondary}`}
              onClick={() => setShowSkills(false)}
            >
              Back to members
            </button>
          </div>
          <SkillsPage />
        </>
      ) : null}
      {/* Hidden, not unmounted, so the open tab and a CSV import in progress are kept. */}
      <div className={`${styles.themed} ${styles.hub}`} hidden={showAdmins || showSkills}>
        <h1 className={styles.title}>Members</h1>
        <p className={styles.intro}>
          Manage who belongs to your organization. Add people, send and track
          invitations, create invite links or import a list. Members are
          employees or trainers, and every pending invitation reserves a seat.
        </p>

        <SeatsCard ref={seatsRef} />

        <div
          className={styles.tabs}
          role="tablist"
          aria-label="Members sections"
        >
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[t.id] = el;
              }}
              type="button"
              role="tab"
              id={`members-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`members-panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              className={`${styles.tab} ${tab === t.id ? styles.tabActive : ""}`}
              onClick={() => selectTab(t.id)}
              onKeyDown={(e) => onTabKeyDown(e, i)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Members, Invitations and Invite links load fresh each time they are opened.
          The CSV tab stays mounted (hidden) once opened so a wizard in progress is not lost. */}
        {tab === "members" && !showAdmins && !showSkills ? (
          <div
            role="tabpanel"
            id="members-panel-members"
            aria-labelledby="members-tab-members"
            className={styles.tabPanel}
          >
            <MembersTab
              onChanged={refreshSeats}
              onManageSkills={
                isTenantAdmin ? () => setShowSkills(true) : undefined
              }
              onManageAdmins={
                isTenantAdmin ? () => setShowAdmins(true) : undefined
              }
            />
          </div>
        ) : null}
        {tab === "invitations" ? (
          <div
            role="tabpanel"
            id="members-panel-invitations"
            aria-labelledby="members-tab-invitations"
            className={styles.tabPanel}
          >
            <InvitationsTab onChanged={refreshSeats} />
          </div>
        ) : null}
        {tab === "links" ? (
          <div
            role="tabpanel"
            id="members-panel-links"
            aria-labelledby="members-tab-links"
            className={styles.tabPanel}
          >
            <InviteLinksTab onChanged={refreshSeats} />
          </div>
        ) : null}
        {tab === "batches" ? (
          <div
            role="tabpanel"
            id="members-panel-batches"
            aria-labelledby="members-tab-batches"
            className={styles.tabPanel}
          >
            <BatchAssignmentsTab onChanged={refreshSeats} />
          </div>
        ) : null}
        {csvOpened ? (
          <div
            role="tabpanel"
            id="members-panel-csv"
            aria-labelledby="members-tab-csv"
            className={styles.tabPanel}
            hidden={tab !== "csv"}
          >
            <CsvImportTab />
          </div>
        ) : null}
      </div>
    </>
  );
}
