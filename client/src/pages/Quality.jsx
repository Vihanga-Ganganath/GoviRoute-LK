import HubMap from "../components/HubMap";
import { useAction } from "../services/useAction";
import { useState } from "react";
import { ShieldCheck, ArrowRight } from "lucide-react";
import { Heading, Field, Badge, Notice } from "../components/Workspace";
import { usePlatform, platform } from "../services/platform";
function Inspection({ row, run }) {
  const [grade, setGrade] = useState("A"),
    [moisture, setMoisture] = useState("");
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
      row.crop +
        " verified and routed to " +
        (exportRoute ? "the export pool." : "local distribution."),
    );
  }
  return (
    <section className={row.channel === "Export Hub" ? "panel hub-split" : "panel"}>
      <div>
      <ShieldCheck className="accent" />
      <h2>Verification panel</h2>
      <p>
        {row.crop} from {row.farmer} · {row.district}
      </p>
      <form className="stack" onSubmit={submit}>
        <Field label="Actual verified weight (kg)">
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
          <Field label="Moisture (%)">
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
            <span>Export moisture guide</span>
            <strong>≤ 12.5%</strong>
            <small>
              {moisture === ""
                ? "Awaiting measurement"
                : +moisture <= 12.5
                  ? "Within recommendation"
                  : "Above recommendation"}
            </small>
          </div>
        </div>
        <Field label="Quality grade">
          <select value={grade} onChange={(e) => setGrade(e.target.value)}>
            <option value="A">Grade A</option>
            <option value="B">Grade B</option>
          </select>
        </Field>
        <div className="notice">
          <ArrowRight size={16} />
          {exportRoute
            ? "Grade A → 1,000 kg Export Hub Pool"
            : "Grade " + grade + " → Local Marketplace"}
        </div>
        <button className="btn">Confirm verification</button>
      </form>
      </div>
      {row.channel === "Export Hub" && <HubMap record={row} directions />}
    </section>
  );
}
export default function Quality() {
  const { harvests, pending: queue } = usePlatform(),
    [id, setId] = useState(""),
    [msg, run] = useAction();
  const row = queue.find((h) => h.id === id) || queue[0];
  return (
    <>
      {/* QA officer portal banner */}
<Heading
  className="qa-hero"
  title="QA Officer Portal"
  subtitle="Inspect farmer submissions and route verified harvests."
/>
      <Notice>{msg}</Notice>
      <div className={row?.channel === "Export Hub" ? "qa-mapped-submission" : "split"}>
        <section className="panel">
          <h2>Pending QA Queue</h2>
          <p>{queue.length} submissions awaiting inspection</p>
          {queue.map((h) => (
            <button
              className={"queue " + (row.id === h.id ? "active" : "")}
              key={h.id}
              onClick={() => setId(h.id)}
            >
              <strong>
                {h.crop} · {h.kg} kg
              </strong>
              <span>
                {h.farmer} · {h.district}
              </span>
              <span>{h.channel}</span>
              <Badge>{h.status}</Badge>
            </button>
          ))}
          {!queue.length && <p>All submissions have been verified.</p>}
        </section>
        {row && <Inspection key={row.id} row={row} run={run} />}
      </div>
      <section className="panel qa-log">
  {/* Verified log section header */}
  <div className="qa-log-header">
    <div className="qa-log-icon">
      <ShieldCheck size={24} />
    </div>

    <div>
      <h2>Recent QA Verified Log</h2>
      <p>Track verified harvests and quality inspection records.</p>
    </div>
  </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {[
                  "Verified",
                  "Harvest",
                  "Officer",
                  "Grade",
                  "Weight",
                  "Moisture",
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
        {new Date(h.verified_at).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          timeZone: "Asia/Colombo",
        })}
      </strong>

      <small>
        {new Date(h.verified_at).toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Colombo",
        })}
      </small>
    </div>
  </td>

  <td className="qa-log-crop">{h.crop}</td>

  <td>{h.officer}</td>

  {/* Quality grade badge */}
  <td>
    <span
      className={`qa-grade-badge grade-${String(h.grade).toLowerCase()}`}
    >
      Grade {h.grade}
    </span>
  </td>

  <td className="qa-log-weight">
    {Number(h.kg).toLocaleString()} kg
  </td>

  <td>{h.moisture_pct}%</td>
</tr>
                ))}
            </tbody>
          </table>
          {!harvests.some((h) => h.verified_at) && (
            <p>No inspections recorded yet.</p>
          )}
        </div>
      </section>
    </>
  );
}
