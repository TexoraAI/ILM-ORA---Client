"use client";
import { ROLES, listPeople } from "../data/staffApi";
import { useActor, useData } from "./actor";
import styles from "../staff.module.css";

export default function WhoAmI() {
  const { team, name } = useActor();
  const { data } = useData(listPeople, []);
  if (team === "super") return <p className={styles.muted}>You are the Super admin (owner, all products, all roles).</p>;
  const x = data?.find((p) => p.name === name && p.team === team);
  if (!x) return null;
  const prods = x.prods.length >= 7 ? "all products" : x.prods.length ? `for ${x.prods.join(", ")}` : "no product";
  return <p className={styles.muted}>You are {x.name}, {ROLES[team]}, {prods}.</p>;
}
