import { useState } from 'react';
import { ShieldCheck, CheckCircle2, Truck, Layers } from 'lucide-react';
import { exportHubApi } from '../services/exportHubApi';

export default function QaVerificationPanel({ meta, submissions, onVerified }) {
  const pending = submissions.filter((s) => s.status === 'PENDING_QA');
  const [qaOfficerId, setQaOfficerId] = useState(meta?.qa_officers?.[0]?.user_id || '');
  const [drafts, setDrafts] = useState({});
  const [processingId, setProcessingId] = useState(null);
  const [banner, setBanner] = useState(null);

  const getDraft = (sub) =>
    drafts[sub.submission_id] || {
      actual_weight_kg: sub.estimated_weight_kg,
      grade: 'A',
      moisture_pct: '11.2',
      qa_notes: 'Physical inspection passed.',
    };

  const updateDraft = (id, patch) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), ...patch },
    }));
  };

  const handleVerify = async (sub) => {
    const draft = getDraft(sub);
    setProcessingId(sub.submission_id);
    setBanner(null);
    try {
      const res = await exportHubApi.verifySubmission(sub.submission_id, {
        qa_officer_id: qaOfficerId,
        actual_weight_kg: Number(draft.actual_weight_kg),
        grade: draft.grade,
        moisture_pct: draft.moisture_pct ? Number(draft.moisture_pct) : undefined,
        qa_notes: draft.qa_notes,
      });

      const lotMsg =
        res.lot && res.lot.status === 'READY_FOR_SALE'
          ? ` Lot reached ${res.lot.current_weight_kg} kg -> READY_FOR_SALE! QR generated: ${res.lot.qr_code_token}`
          : res.lot
          ? ` Pooled into ${res.lot.hub_name} (${res.lot.current_weight_kg}/${res.lot.target_weight_kg} kg).`
          : ` Routed to Local Distribution (${res.local_distribution_handoff?.local_routing_ref}).`;

      setBanner({ type: 'success', text: `${res.message}${lotMsg}` });
      onVerified?.();
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <h2 className="text-lg font-semibold text-slate-900">
                Step 2: Regional QA Officer Verification & Grading
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Verify physical weight and assign Grade A (auto-pooled to Export Hub 1,000 kg lot) or Grade B (routed to Local Distribution).
            </p>
          </div>

          <div className="min-w-[240px]">
            <label className="block text-xs font-medium text-slate-600 mb-1">Inspecting QA Officer</label>
            <select
              value={qaOfficerId}
              onChange={(e) => setQaOfficerId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {meta?.qa_officers?.map((qa) => (
                <option key={qa.user_id} value={qa.user_id}>
                  {qa.full_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {banner && (
          <div
            className={`mb-5 p-3.5 rounded-xl text-sm border ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {banner.text}
          </div>
        )}

        {pending.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-slate-200 rounded-xl bg-slate-50">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">All farmer submissions have been QA verified.</p>
            <p className="text-xs text-slate-500 mt-1">
              Register a new harvest in Step 1 to test Grade A pooling or Grade B local routing.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {pending.map((sub) => {
              const draft = getDraft(sub);
              const isBusy = processingId === sub.submission_id;

              return (
                <div
                  key={sub.submission_id}
                  className="rounded-xl border border-slate-200 p-4 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{sub.crop_type}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium">
                        PENDING_QA
                      </span>
                    </div>
                    <p className="text-sm text-slate-600">
                      Farmer: <strong className="text-slate-800">{sub.farmer_name}</strong> ({sub.district}) • Hub:{' '}
                      <span className="text-slate-800">{sub.hub_name}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Estimated: {sub.estimated_weight_kg} kg {sub.qa_notes ? `• "${sub.qa_notes}"` : ''}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Actual Weight (kg)
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="0.5"
                        value={draft.actual_weight_kg}
                        onChange={(e) =>
                          updateDraft(sub.submission_id, { actual_weight_kg: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Moisture %
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={draft.moisture_pct}
                        onChange={(e) =>
                          updateDraft(sub.submission_id, { moisture_pct: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        QA Grade & Route
                      </label>
                      <select
                        value={draft.grade}
                        onChange={(e) => updateDraft(sub.submission_id, { grade: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium"
                      >
                        <option value="A">Grade A (Export Hub)</option>
                        <option value="B">Grade B (Local Dist.)</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleVerify(sub)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-white transition cursor-pointer ${
                        draft.grade === 'A'
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-sky-600 hover:bg-sky-700'
                      } disabled:opacity-50`}
                    >
                      {draft.grade === 'A' ? (
                        <Layers className="w-4 h-4" />
                      ) : (
                        <Truck className="w-4 h-4" />
                      )}
                      {isBusy ? 'Saving...' : 'Verify & Route'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
