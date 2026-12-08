import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode, Search, ShieldCheck, MapPin, Globe, Users, ArrowLeft } from 'lucide-react';
import { exportHubApi } from '../services/exportHubApi';

export default function VerifyExportPage({ initialToken = '', lots = [], onBack }) {
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [trace, setTrace] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const availableTokens = lots.filter((l) => l.qr_code_token).map((l) => l.qr_code_token);

  const fetchTrace = async (token) => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await exportHubApi.getTraceability(token);
      setTrace(data);
    } catch (err) {
      setTrace(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialToken) {
      setTokenInput(initialToken);
      fetchTrace(initialToken);
    } else if (availableTokens.length > 0 && !trace) {
      setTokenInput(availableTokens[0]);
      fetchTrace(availableTokens[0]);
    }
  }, [initialToken]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchTrace(tokenInput);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-900">
                QR Export Traceability Passport
              </h2>
            </div>
            <p className="text-sm text-slate-500">
              End-to-end farm-to-buyer verification for Sri Lankan Export Hub lots.
            </p>
          </div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
          )}
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Enter QR Token (e.g. GOVI-EXP-GAL-CINN-2026A1)"
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-5 py-2.5 cursor-pointer"
          >
            {loading ? 'Verifying...' : 'Verify QR'}
          </button>
        </form>

        {availableTokens.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="text-xs text-slate-500">Quick demo tokens:</span>
            {availableTokens.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTokenInput(t);
                  fetchTrace(t);
                }}
                className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 transition cursor-pointer"
              >
                {t}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}
      </div>

      {trace && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                <ShieldCheck className="w-3.5 h-3.5" />
                100% QA Verified • {trace.status}
              </span>
              <h3 className="text-2xl font-bold text-slate-900 mt-2">
                {trace.crop_type} ({trace.qa_verification.verified_grade})
              </h3>
              <p className="text-sm text-slate-600 flex items-center gap-1.5 mt-1">
                <MapPin className="w-4 h-4 text-slate-400" />
                {trace.hub.name} • {trace.hub.district}, Sri Lanka
              </p>
            </div>

            <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
              <QRCodeSVG value={`${window.location.origin}/trace/${trace.qr_code_token}`} size={72} />
              <div className="text-xs">
                <div className="font-semibold text-slate-800">Certificate ID</div>
                <div className="font-mono text-slate-600 mt-0.5">{trace.qr_code_token}</div>
                <div className="text-emerald-700 font-medium mt-1">
                  {trace.weight_summary.verified_total_kg} kg Verified
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold uppercase text-slate-500 mb-1 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                QA Verification
              </div>
              <div className="text-sm font-semibold text-slate-900">
                {trace.qa_verification.officers.join(', ') || 'Regional Agri QA'}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Ready at: {trace.qa_verification.ready_at ? new Date(trace.qa_verification.ready_at).toLocaleString() : '—'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold uppercase text-slate-500 mb-1 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-600" />
                Farmer Provenance
              </div>
              <div className="text-sm font-semibold text-slate-900">
                {trace.weight_summary.farmer_count} Smallholder Farmers
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Total Verified: {trace.weight_summary.verified_total_kg} kg
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold uppercase text-slate-500 mb-1 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-purple-600" />
                Buyer & Export Status
              </div>
              <div className="text-sm font-semibold text-slate-900">
                {trace.buyer_and_export.buyer_name || 'Available for Buyer Assignment'}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {trace.buyer_and_export.buyer_type
                  ? `${trace.buyer_and_export.buyer_type} • ${trace.buyer_and_export.destination_country || ''}`
                  : 'Status: READY_FOR_SALE'}
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Verified Farmer Contributions & Payout Ledger
            </h4>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Farmer</th>
                    <th className="py-2.5 px-3">District</th>
                    <th className="py-2.5 px-3">QA Officer</th>
                    <th className="py-2.5 px-3 text-right">Weight (kg)</th>
                    <th className="py-2.5 px-3 text-right">Share %</th>
                    <th className="py-2.5 px-3 text-right">Net Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trace.contributions.map((c) => (
                    <tr key={c.contribution_id}>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{c.farmer_name}</td>
                      <td className="py-2.5 px-3 text-slate-600">{c.farmer_district}</td>
                      <td className="py-2.5 px-3 text-slate-600">{c.qa_officer_name}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{c.verified_weight_kg} kg</td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-medium">{c.weight_share_pct}%</td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-emerald-700">
                        {c.farmer_payout_lkr > 0
                          ? `LKR ${Number(c.farmer_payout_lkr).toLocaleString()}`
                          : 'Pending Sale'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
