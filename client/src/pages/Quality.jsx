import HubMap from "../components/HubMap";
import { useAction } from "../services/useAction";
import { useState } from "react";
import { ShieldCheck, ArrowRight } from "lucide-react";
import {
  Heading,
  Field,
  Badge,
  Notice,
  WorkspaceShell,
} from "../components/Workspace";
import { usePlatform, platform } from "../services/platform";
import { useLanguage } from "../translations/LanguageContext";

function Inspection({ row, run }) {
  const [grade, setGrade] = useState("A"),
    [moisture, setMoisture] = useState("");
  const {
    t,
    translateCrop,
    translateDistrict,
  } = useLanguage();
  const exportRoute = row.channel === "Export Hub" && grade === "A";
  function submit(e) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    run(
      () =>
        platform.verify(row.id, {
          grade,
          kg: Number(d.get("kg")),
          moisture: Number(d.get("moisture")),
        }),
      t(exportRoute ? "qa.verifiedExportSuccess" : "qa.verifiedLocalSuccess", {
        crop: translateCrop(row.crop),
      }),
    );
  }
  return (
    <section className={row.channel === "Export Hub" ? "panel hub-split" : "panel"}>
      <div>
      <ShieldCheck className="accent" />
      <h2>{t("qa.verificationPanelTitle")}</h2>
      <p>
        {t("qa.submissionMeta", {
          crop: translateCrop(row.crop),
          farmer: row.farmer,
          district: translateDistrict(row.district),
        })}
      </p>
      <form className="stack" onSubmit={submit}>
        <Field label={t("qa.actualWeightLabel")}>
          <input
            required
            name="kg"
            type="number"
            step=".01"
            min=".01"
            max="100000"
            defaultValue={row.kg}
          />
        </Field>
        <div className="moisture-pair">
          <Field label={t("qa.moistureLabel")}>
            <input
              required
              name="moisture"
              value={moisture}
              onChange={(e) => setMoisture(e.target.value)}
              type="number"
              min="0"
              max="100"
              step=".01"
            />
          </Field>
          <div
            className={
              "threshold " +
              (moisture !== "" && +moisture > 12.5 ? "above" : "")
            }
          >
            <span>{t("qa.exportMoistureGuide")}</span>
            <strong>{t("qa.moistureLimit")}</strong>
            <small>
              {moisture === ""
                ? t("qa.awaitingMeasurement")
                : +moisture <= 12.5
                  ? t("qa.withinRecommendation")
                  : t("qa.aboveRecommendation")}
            </small>
          </div>
        </div>
        <Field label={t("qa.qualityGradeLabel")}>
          <select value={grade} onChange={(e) => setGrade(e.target.value)}>
            <option value="A">{t("common.gradeLabel", { grade: "A" })}</option>
            <option value="B">{t("common.gradeLabel", { grade: "B" })}</option>
          </select>
        </Field>
        <div className="notice">
          <ArrowRight size={16} />
          {exportRoute
            ? t("qa.gradeARouteNotice")
            : t("qa.localRouteNotice", { grade })}
        </div>
        <button className="btn">{t("qa.confirmVerification")}</button>
      </form>
      </div>
      {row.channel === "Export Hub" && <HubMap record={row} directions />}
    </section>
  );
}
export default function Quality() {
  const { harvests, pending: queue } = usePlatform(),
    [id, setId] = useState(""),
    [activeTab, setActiveTab] = useState("queue"),
    [msg, run] = useAction();
  const {
    t,
    locale,
    translateCrop,
    translateDistrict,
    translateChannel,
    translateStatus,
  } = useLanguage();
  const row = queue.find((h) => h.id === id) || queue[0];
  return (
    <>
      {/* QA officer portal banner */}
<Heading
  className="qa-hero"
  title={t("portals.qa")}
  subtitle={t("qa.subtitle")}
/>
      <WorkspaceShell
        className="qa-workspace-shell"
        header={
          <nav className="workspace-shell-tabs" aria-label="QA sections">
            <button
              type="button"
              className={`workspace-shell-tab ${
                activeTab === "queue" ? "selected" : ""
              }`}
              aria-pressed={activeTab === "queue"}
              onClick={() => setActiveTab("queue")}
            >
              {t("qa.pendingQueueTitle")}
            </button>
            <button
              type="button"
              className={`workspace-shell-tab ${
                activeTab === "log" ? "selected" : ""
              }`}
              aria-pressed={activeTab === "log"}
              onClick={() => setActiveTab("log")}
            >
              {t("qa.verifiedLogTitle")}
            </button>
          </nav>
        }
      >
      <Notice>{msg}</Notice>
      {activeTab === "queue" ? (
        <div
          id="qa-pending-verification"
          className={row?.channel === "Export Hub" ? "qa-mapped-submission" : "split"}
        >
        <section className="panel">
          <h2>{t("qa.pendingQueueTitle")}</h2>
          <p>{t("qa.awaitingInspectionCount", { count: queue.length })}</p>
          {queue.map((h) => (
            <button
              className={"queue " + (row.id === h.id ? "active" : "")}
              key={h.id}
              onClick={() => setId(h.id)}
            >
              <strong>
                {translateCrop(h.crop)} · {h.kg} {t("common.kg")}
              </strong>
              <span>
                {h.farmer} · {translateDistrict(h.district)}
              </span>
              <span>{translateChannel(h.channel)}</span>
              <Badge status={h.status}>{translateStatus(h.status)}</Badge>
            </button>
          ))}
          {!queue.length && <p>{t("qa.allVerified")}</p>}
        </section>
        {row && <Inspection key={row.id} row={row} run={run} />}
        </div>
      ) : (
        <section id="qa-verification-history" className="panel qa-log">
  {/* Verified log section header */}
  <div className="qa-log-header">
    <div className="qa-log-icon">
      <ShieldCheck size={24} />
    </div>

    <div>
      <h2>{t("qa.verifiedLogTitle")}</h2>
      <p>{t("qa.verifiedLogSubtitle")}</p>
    </div>
  </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {[
                  t("qa.logHeaders.verified"),
                  t("qa.logHeaders.harvest"),
                  t("qa.logHeaders.officer"),
                  t("qa.logHeaders.grade"),
                  t("qa.logHeaders.weight"),
                  t("qa.logHeaders.moisture"),
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {harvests
                .filter((h) => h.verified_at)
                .sort(
                  (a, b) => new Date(b.verified_at) - new Date(a.verified_at),
                )
                .slice(0, 12)
                .map((h) => (
                  <tr key={h.id}>
  {/* Display verification date and time separately */}
  <td>
    <div className="qa-log-date">
      <strong>
        {new Date(h.verified_at).toLocaleDateString(locale, {
          day: "2-digit",
          month: "short",
          year: "numeric",
          timeZone: "Asia/Colombo",
        })}
      </strong>

      <small>
        {new Date(h.verified_at).toLocaleTimeString(locale, {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Colombo",
        })}
      </small>
    </div>
  </td>

  <td className="qa-log-crop">{translateCrop(h.crop)}</td>

  <td>{h.officer}</td>

  {/* Quality grade badge */}
  <td>
    <span
      className={`qa-grade-badge grade-${String(h.grade).toLowerCase()}`}
    >
      {t("common.gradeLabel", { grade: h.grade })}
    </span>
  </td>

  <td className="qa-log-weight">
    {Number(h.kg).toLocaleString()} {t("common.kg")}
  </td>

  <td>{h.moisture_pct}%</td>
</tr>
                ))}
            </tbody>
          </table>
          {!harvests.some((h) => h.verified_at) && (
            <p>{t("qa.noInspectionsYet")}</p>
          )}
        </div>
        </section>
      )}
      </WorkspaceShell>
    </>
  );
}
