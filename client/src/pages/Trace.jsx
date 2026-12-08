import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ShieldCheck, Search, Stamp } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Heading, Badge, SplitTable } from "../components/Workspace";
import {
  trace,
  usePlatform,
  payout,
  weight,
  money,
} from "../services/platform";

export default function Trace() {
  const { qrCode = "" } = useParams();
  return <Passport key={qrCode} qrCode={qrCode} />;
}
function Passport({ qrCode }) {
  const navigate = useNavigate(),
    { lots } = usePlatform(),
    [token, setToken] = useState(qrCode);

  const [lot, setLot] = useState(null),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    if (qrCode)
      trace(qrCode)
        .then((l) => {
          if (current) setLot(l);
        })
        .catch((e) => {
          if (current) setError(e.message);
        });
    return () => {
      current = false;
    };
  }, [qrCode, attempt]);
  const sampleCode =
    lots.find((l) => l.contributions.length)?.code || lots[0]?.code;
  return (
    <>
      <Heading
        title="QR Traceability Passport"
        subtitle="Look up an export lot to verify its origin, grading, and farmer contributions."
      />
      <section className="panel">
        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (token.trim())
              navigate("/trace/" + encodeURIComponent(token.trim()));
          }}
        >
          <input
            required
            aria-label="QR traceability code"
            placeholder="Enter a QR traceability code"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <button className="btn">
            <Search size={16} />
            Verify code
          </button>
        </form>
        {sampleCode && (
          <p>
            Example passport{" "}
            <Link className="text-link" to={"/trace/" + sampleCode}>
              {sampleCode}
            </Link>
          </p>
        )}
      </section>
      {qrCode && !lot && (
        <p role="status" className="notice">
          {error || "Looking up certificate…"}{" "}
          {error && (
            <button
              className="btn secondary"
              onClick={() => {
                setError("");
                setAttempt((n) => n + 1);
              }}
            >
              Retry lookup
            </button>
          )}
        </p>
      )}
      {lot && (
        <article className="certificate">
          <div className="row">
            <span className="seal">
              <Stamp size={32} />
            </span>
            <QRCodeSVG
              value={window.location.origin + "/trace/" + lot.code}
              size={70}
              title="Traceability passport QR code"
            />
          </div>
          <h2>Traceability Certificate</h2>
          <p>{lot.code}</p>
          <div className="cert-grid">
            {Object.entries({
              "Verified crop": lot.crop,
              "Quality assurance": lot.contributions.length
                ? "Grade " + lot.grade + " verified"
                : "Awaiting verified contributions",
              "QA officer":
                [
                  ...new Set(
                    lot.contributions.map((c) => c.officer).filter(Boolean),
                  ),
                ].join(", ") || "Awaiting verification",
              "Consolidation hub": lot.hub_name,
              "Verified weight": weight(lot).toLocaleString() + " kg",
              "Buyer pathway": lot.buyer || "Awaiting acquisition",
            }).map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <h3>Contributing farmers</h3>
          <SplitTable
            rows={payout(lot, lot.sale || 0, lot.fee || 0).map((r) => ({
              ...r,
              display: lot.sale ? money(r.amount) : "Awaiting sale",
            }))}
          />
          <div className="row">
            <span className="text-link">
              <ShieldCheck size={17} />
              Export status
            </span>
            <Badge>{lot.status}</Badge>
          </div>
        </article>
      )}
    </>
  );
}
