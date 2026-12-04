import "../../../styles/skeletons.css";

export default function Skeleton({ className = "" }) {
  const classes = ["skeleton", className].filter(Boolean).join(" ");

  return <span className={classes} aria-hidden="true" />;
}