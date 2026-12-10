import PortalSummary from "./PortalSummary";
import { useEffect, useId, useRef, cloneElement } from "react";
import { Link } from "react-router-dom";
import { X, ChevronRight } from "lucide-react";
import { useLanguage } from "../translations/LanguageContext";

export function Badge({ status, children }) {
  const badgeKey = String(status ?? children).toLowerCase();
  return <span className={"badge " + badgeKey}>{children}</span>;
}
// Support custom banner styling for individual portals
export function Heading({ title, subtitle, className = "" }) {
  const { t } = useLanguage();
  return (
    <>
     <div className={`page-head ${className}`}>
        <div className="crumb">
          <Link to="/">{t("common.home")}</Link>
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
      {items.map((item) => {
        const itemValue = typeof item === "string" ? item : item.value;
        const itemLabel = typeof item === "string" ? item : item.label;
        return (
          <button
            key={itemValue}
            className={itemValue === value ? "selected" : ""}
            aria-pressed={itemValue === value}
            onClick={() => onChange(itemValue)}
          >
            {itemLabel}
          </button>
        );
      })}
    </div>
  );
}
export function WorkspaceShell({ className = "", header, children }) {
  return (
    <section className={"workspace-shell-card " + className}>
      <div className="workspace-shell-header">{header}</div>
      <div className="workspace-shell-content">{children}</div>
    </section>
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
  const { t } = useLanguage();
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
            aria-label={t("common.closeDialog")}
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
  const { translateMessage } = useLanguage();
  return children ? (
    <p role="status" className="notice">
      {typeof children === "string" ? translateMessage(children) : children}
    </p>
  ) : null;
}
export function SplitTable({ rows }) {
  const { t } = useLanguage();
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {[
              t("settlement.splitTableHeaders.farmer"),
              t("settlement.splitTableHeaders.weight"),
              t("settlement.splitTableHeaders.share"),
              t("settlement.splitTableHeaders.netPayout"),
            ].map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.farmer_id || r.farmer}>
              <td>{r.farmer}</td>
              <td>
                {r.kg} {t("common.kg")}
              </td>
              <td>{(r.share * 100).toFixed(1)}%</td>
              <td>{r.display}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
