import HubMap from "./HubMap";
import { QRCodeSVG } from "qrcode.react";
import { Printer, Stamp } from "lucide-react";
import { Badge } from "./Workspace";
import { ExportSettlement } from "./ExportSettlement";
import { useLanguage } from "../translations/LanguageContext";

export function ExportCertificate({ lot }) {
  const {
    t,
    locale,
    translateCrop,
    translateDistrict,
    translateHub,
    translateStatus,
  } = useLanguage();
  const sold = ["SOLD_TO_EXPORTER", "DIRECT_FOREIGN_EXPORT", "SOLD"].includes(
    lot.status,
  );
  const url = new URL(
    "/trace/" + encodeURIComponent(lot.code),
    window.location.origin,
  ).href;
  const date = (value) =>
    value
      ? new Date(value).toLocaleString(locale, {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Colombo",
        })
      : t("common.unrecorded");
  const poolStatus = sold ? "SOLD" : lot.status;
  return (
    <article className="certificate passport-sheet">
      <header className="passport-head">
        <div>
          <span className="seal">
            <Stamp size={28} />
          </span>
          <h2>{t("certificate.title")}</h2>
          <p>
            GoviRoute LK · {translateCrop(lot.crop)} · {translateDistrict(lot.district)}
          </p>
          <code>{lot.code}</code>
        </div>
        <a
          className="passport-qr"
          href={url}
          aria-label={t("certificate.qrAriaLabel")}
        >
          <QRCodeSVG
            value={url}
            size={152}
            marginSize={4}
            level="M"
            title={t("certificate.qrTitle")}
          />
        </a>
      </header>
      <div className="passport-actions">
        <button className="btn secondary" onClick={() => window.print()}>
          <Printer size={16} />
          {t("certificate.printBtn")}
        </button>
      </div>
      <section className="hub-split">
        <div>
        <h3>{t("certificate.hubIntakeTitle")}</h3>
        <dl className="custody-data">
          {[
            [t("certificate.consolidationHub"), translateHub(lot.hub_name)],
            [t("certificate.lotOpened"), date(lot.created_at)],
            [
              t("certificate.verifiedPool"),
              Number(lot.current_weight_kg).toLocaleString() +
                " / " +
                Number(lot.target_weight_kg).toLocaleString() +
                " " +
                t("common.kg"),
            ],
            [t("certificate.poolStatus"), translateStatus(poolStatus)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        </div>
        <HubMap record={lot} />
      </section>
      <section>
        <h3>{t("certificate.handoverTitle")}</h3>
        {lot.contributions.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {[
                    t("certificate.tableHeaders.farmerSubmitted"),
                    t("certificate.tableHeaders.verifiedWeight"),
                    t("certificate.tableHeaders.gradeMoisture"),
                    t("certificate.tableHeaders.officerVerified"),
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lot.contributions.map((c) => (
                  <tr key={c.id}>
                    <td>
                      {c.farmer}
                      <small>{date(c.submitted_at)}</small>
                    </td>
                    <td>
                      {c.kg.toLocaleString()} {t("common.kg")}
                    </td>
                    <td>
                      {t("common.gradeLabel", { grade: c.grade || lot.grade })}
                      <small>
                        {c.moisture_pct == null
                          ? t("certificate.moistureUnrecorded")
                          : t("certificate.moistureValue", {
                              pct: c.moisture_pct,
                            })}
                      </small>
                    </td>
                    <td>
                      {c.officer || t("certificate.officerUnrecorded")}
                      <small>{date(c.verified_at)}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>{t("certificate.awaitingContribution")}</p>
        )}
      </section>
      <section>
        <h3>{t("certificate.buyerHandoverTitle")}</h3>
        {sold ? (
          <dl className="custody-data">
            {[
              [t("certificate.buyer"), lot.buyer || t("common.unrecorded")],
              [
                t("certificate.exportPathway"),
                lot.buyer_type === "FOREIGN_BUYER"
                  ? t("certificate.pathB")
                  : t("certificate.pathA"),
              ],
              [
                t("certificate.freightResponsibility"),
                lot.shipping_responsibility || t("common.unrecorded"),
              ],
              [t("certificate.acquired"), date(lot.sold_at)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>
            {lot.status === "READY_FOR_SALE"
              ? t("certificate.availableForAcquisition")
              : t("certificate.collectionInProgress")}
          </p>
        )}
        <Badge status={lot.status}>{translateStatus(lot.status)}</Badge>
      </section>
      <ExportSettlement lot={lot} priced={sold} />
      <small>{t("certificate.timesNote")}</small>
    </article>
  );
}
