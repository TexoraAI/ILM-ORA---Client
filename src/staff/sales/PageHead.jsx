import s from "../leads/leads.module.css";

export default function PageHead({ title, description }) {
  return (
    <header className={s.header}><div className={s.headerText}>
      <h1 className={s.title}>{title}</h1>
      {description ? <p className={s.subtitle}>{description}</p> : null}
    </div></header>
  );
}
