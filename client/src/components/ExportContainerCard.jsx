import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  PackageCheck,
  QrCode,
  Globe,
  Building2,
  Coins,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { exportHubApi } from '../services/exportHubApi';
import { useLanguage } from '../translations/LanguageContext';

export default function ExportContainerCard({ lot, meta, onSold, onInspectTrace }) {
  const {
    t,
    translateCrop,
    translateDistrict,
    translateHub,
    translateStatus,
    translateMessage,
  } = useLanguage();
  const [showSellForm, setShowSellForm] = useState(false);
  const [buyerType, setBuyerType] = useState('LICENSED_EXPORTER');
  const [buyerId, setBuyerId] = useState(meta?.exporters?.[0]?.user_id || '');
  const [totalSaleLkr, setTotalSaleLkr] = useState('2650000');
  const [hubFeeLkr, setHubFeeLkr] = useState('150000');
  const [freightCovered, setFreightCovered] = useState(false);
  const [destinationCountry, setDestinationCountry] = useState('Germany');
  const [selling, setSelling] = useState(false);
  const [error, setError] = useState(null);

  const handleBuyerTypeChange = (nextType) => {
    setBuyerType(nextType);
    if (nextType === 'LICENSED_EXPORTER') {
      setBuyerId(meta?.exporters?.[0]?.user_id || '');
      setFreightCovered(false);
    } else {
      setBuyerId(meta?.foreign_buyers?.[0]?.user_id || '');
      setFreightCovered(true);
    }
  };

  const handleSellSubmit = async (e) => {
    e.preventDefault();
    setSelling(true);
    setError(null);
    try {
      await exportHubApi.sellLot(lot.lot_id, {
        buyer_type: buyerType,
        buyer_id: buyerId,
        total_sale_amount_lkr: Number(totalSaleLkr),
        hub_and_logistics_fee_lkr: Number(hubFeeLkr),
        shipping_freight_covered: buyerType === 'FOREIGN_BUYER' ? freightCovered : false,
        destination_country: buyerType === 'FOREIGN_BUYER' ? destinationCountry : 'Sri Lanka (Export)',
      });
      setShowSellForm(false);
      onSold?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSelling(false);
    }
  };

  const statusBadge = {
    COLLECTING: 'bg-amber-100 text-amber-800 border-amber-200',
    READY_FOR_SALE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    SOLD_TO_EXPORTER: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    DIRECT_FOREIGN_EXPORT: 'bg-purple-100 text-purple-800 border-purple-200',
  }[lot.status] || 'bg-slate-100 text-slate-700';

  const traceUrl = lot.qr_code_token
    ? `${window.location.origin}/trace/${lot.qr_code_token}`
    : '';

  const isSold =
    lot.status === 'SOLD_TO_EXPORTER' || lot.status === 'DIRECT_FOREIGN_EXPORT';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                <PackageCheck className="w-3.5 h-3.5" />
                {t('standalone.container.gradeExportLot', { grade: lot.grade })}
              </span>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${statusBadge}`}>
                {translateStatus(lot.status)}
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-2">
              {translateCrop(lot.crop_type)} — {translateHub(lot.hub_name)}
            </h3>
            <p className="text-xs text-slate-500">
              {t('standalone.container.districtSubmissions', {
                district: translateDistrict(lot.district),
                count: lot.contributions.length,
              })}
            </p>
          </div>

          {lot.qr_code_token && (
            <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
              <QRCodeSVG value={traceUrl} size={64} />
              <div>
                <div className="flex items-center gap-1 text-xs font-semibold text-slate-800">
                  <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                  {t('standalone.container.qrReady')}
                </div>
                <div className="font-mono text-xs text-slate-600 mt-0.5">{lot.qr_code_token}</div>
                <button
                  type="button"
                  onClick={() => onInspectTrace?.(lot.qr_code_token)}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline cursor-pointer"
                >
                  {t('standalone.container.openPassport')} <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 1,000 kg Auto-Pooling Progress Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs font-medium mb-1.5">
            <span className="text-slate-700">
              {t('standalone.container.consolidationPool')}{' '}
              <strong>
                {lot.current_weight_kg} {t('common.kg')}
              </strong>{' '}
              / {lot.target_weight_kg} {t('common.kg')} {t('standalone.container.targetLabel')}
            </span>
            <span className="text-emerald-700 font-semibold">{lot.progress_pct}%</span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
            <div
              className={`h-full transition-all duration-500 ${
                lot.current_weight_kg >= lot.target_weight_kg ? 'bg-emerald-600' : 'bg-amber-500'
              }`}
              style={{ width: `${lot.progress_pct}%` }}
            />
          </div>
          {lot.remaining_kg > 0 && (
            <p className="text-xs text-slate-500 mt-1">
              {t('standalone.container.neededToTrigger', {
                kg: lot.remaining_kg,
                crop: translateCrop(lot.crop_type),
              })}{' '}
              <code>READY_FOR_SALE</code> {t('standalone.container.andQrCert')}
            </p>
          )}
        </div>

        {/* Contributing Farmers & Transparent Payout Split */}
        <div className="mt-5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            {t('standalone.container.tableTitle')}
          </h4>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="py-2 px-3">{t('standalone.container.headers.farmer')}</th>
                  <th className="py-2 px-3 text-right">{t('standalone.container.headers.verifiedWeight')}</th>
                  <th className="py-2 px-3 text-right">{t('standalone.container.headers.sharePct')}</th>
                  <th className="py-2 px-3 text-right">{t('standalone.container.headers.netPayout')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lot.contributions.map((c) => (
                  <tr key={c.contribution_id}>
                    <td className="py-2 px-3 font-medium text-slate-800">
                      {c.farmer_name}
                      <span className="text-xs font-normal text-slate-500 ml-1.5">
                        ({translateDistrict(c.farmer_district)})
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {c.verified_weight_kg} {t('common.kg')}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums font-medium text-slate-700">
                      {c.weight_share_pct}%
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums font-semibold text-emerald-700">
                      {isSold
                        ? `LKR ${Number(c.farmer_payout_lkr).toLocaleString()}`
                        : t('standalone.container.pendingSale')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Buyer Assignment & Payout Summary */}
        {isSold && (
          <div className="mt-4 p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-sm font-semibold text-indigo-950">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                {t('standalone.container.soldTo', { buyer: lot.buyer_name })}
              </div>
              <p className="text-xs text-indigo-800 mt-0.5">
                {t('standalone.container.buyerDetails', {
                  path: lot.buyer_type,
                  dest: lot.destination_country || 'Export',
                  freight: lot.shipping_freight_covered
                    ? t('standalone.container.freightForeign')
                    : t('standalone.container.freightLocal'),
                })}
              </p>
            </div>
            <div className="text-right text-xs space-y-0.5">
              <div className="text-slate-600">
                {t('standalone.container.gross')}{' '}
                <strong>LKR {Number(lot.total_sale_amount_lkr).toLocaleString()}</strong>
              </div>
              <div className="text-slate-600">
                {t('standalone.container.hubFee')}{' '}
                <strong>- LKR {Number(lot.hub_and_logistics_fee_lkr).toLocaleString()}</strong>
              </div>
              <div className="text-sm font-bold text-emerald-700">
                {t('standalone.container.netPool')} LKR {Number(lot.net_distributable_lkr).toLocaleString()}
              </div>
            </div>
          </div>
        )}

        {/* Step 4 Action: Sell READY_FOR_SALE Lot */}
        {lot.status === 'READY_FOR_SALE' && (
          <div className="mt-5 pt-4 border-t border-slate-100">
            {!showSellForm ? (
              <button
                type="button"
                onClick={() => setShowSellForm(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 transition cursor-pointer"
              >
                <Coins className="w-4 h-4" />
                {t('standalone.container.assignBuyerBtn')}
              </button>
            ) : (
              <form
                onSubmit={handleSellSubmit}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-900">
                    {t('standalone.container.formTitle')}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowSellForm(false)}
                    className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {t('common.cancel')}
                  </button>
                </div>

                {error && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                    {translateMessage(error)}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleBuyerTypeChange('LICENSED_EXPORTER')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      buyerType === 'LICENSED_EXPORTER'
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-950'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <Building2 className="w-4 h-4" />
                      {t('standalone.container.pathATitle')}
                    </div>
                    <p className="text-xs opacity-80 mt-0.5">SOLD_TO_EXPORTER</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleBuyerTypeChange('FOREIGN_BUYER')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      buyerType === 'FOREIGN_BUYER'
                        ? 'border-purple-500 bg-purple-50 text-purple-950'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <Globe className="w-4 h-4" />
                      {t('standalone.container.pathBTitle')}
                    </div>
                    <p className="text-xs opacity-80 mt-0.5">{t('standalone.container.pathBSub')}</p>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t('standalone.container.buyerLabel')}
                    </label>
                    <select
                      value={buyerId}
                      onChange={(e) => setBuyerId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                    >
                      {(buyerType === 'LICENSED_EXPORTER'
                        ? meta?.exporters
                        : meta?.foreign_buyers
                      )?.map((b) => (
                        <option key={b.user_id} value={b.user_id}>
                          {b.full_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t('standalone.container.totalSaleLabel')}
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={totalSaleLkr}
                      onChange={(e) => setTotalSaleLkr(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t('standalone.container.hubFeeLabel')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={hubFeeLkr}
                      onChange={(e) => setHubFeeLkr(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      required
                    />
                  </div>
                </div>

                {buyerType === 'FOREIGN_BUYER' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('standalone.container.destCountryLabel')}
                      </label>
                      <input
                        type="text"
                        value={destinationCountry}
                        onChange={(e) => setDestinationCountry(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pt-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={freightCovered}
                        onChange={(e) => setFreightCovered(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      {t('standalone.container.freightCheckbox')}
                    </label>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={selling}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 transition cursor-pointer"
                >
                  {selling
                    ? t('standalone.container.calculatingBtn')
                    : t('standalone.container.confirmSaleBtn')}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
