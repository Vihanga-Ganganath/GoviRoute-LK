import "../exportHub.css";
import { ExportCertificate } from "../components/ExportCertificate";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Search } from "lucide-react";

import { Heading } from "../components/Workspace";
import { trace } from "../services/platform";

export default function Trace() {
  const { qrToken: qrCode = "" } = useParams();
  return <Passport key={qrCode} qrCode={qrCode} />;
}
function Passport({ qrCode }) {
  const navigate = useNavigate(),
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
  const sampleCode = "GOVI-EXP-GAL-CINN-2026A1";
  return (
    <>
      <Heading
        title="QR Traceability Passport"
        subtitle="Look up an export lot to verify its origin, grading, and farmer contributions."
      />
      <section className="panel trace-search">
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
      {lot && <ExportCertificate lot={lot} />}
    </>
  );
}
