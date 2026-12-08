import PortalSummary from "./PortalSummary";
import { useEffect, useId, useRef, cloneElement } from "react";
import { Link } from "react-router-dom";
import { X, ChevronRight } from "lucide-react";

export function Badge({ children }) {
  return (
    <span className={"badge " + String(children).toLowerCase()}>
      {children}
    </span>
  );
}
// Support custom banner styling for individual portals
export function Heading({ title, subtitle, className = "" }) {
  return (
    <>
     <div className={`page-head ${className}`}>
        <div className="crumb">
          <Link to="/">Public Home</Link>
          <ChevronRight size={13} />
          {title}
        </div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <PortalSummary />
    </>
  );
}
export function Tabs({ items, value, onChange }) {
  return (
    <div className="tabs">
      {items.map((x) => (
        <button
          key={x}
          className={x === value ? "selected" : ""}
          aria-pressed={x === value}
          onClick={() => onChange(x)}
        >
          {x}
        </button>
      ))}
    </div>
  );
}
export function Field({ label, children }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id })}
    </div>
  );
}
export function Modal({ title, onClose, children }) {
  const ref = useRef(null),
    titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal-body">
        <div className="row">
          <h2 id={titleId}>{title}</h2>
          <button
            className="icon-button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Notice({ children }) {
  return children ? (
    <p role="status" className="notice">
      {children}
    </p>
  ) : null;
}
export function SplitTable({ rows }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {["Farmer", "Weight", "Share", "Net payout"].map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.farmer_id || r.farmer}>
              <td>{r.farmer}</td>
              <td>{r.kg} kg</td>
              <td>{(r.share * 100).toFixed(1)}%</td>
              <td>{r.display}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
