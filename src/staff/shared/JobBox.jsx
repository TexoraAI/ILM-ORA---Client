"use client";
import { JOB } from "../data/staffApi";
import { useActor } from "./actor";
import styles from "../staff.module.css";

export default function JobBox() {
  const { team } = useActor();
  if (!JOB[team]) return null;
  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>Your job</h2>
      <p className={styles.muted}>{JOB[team]}</p>
    </section>
  );
}
