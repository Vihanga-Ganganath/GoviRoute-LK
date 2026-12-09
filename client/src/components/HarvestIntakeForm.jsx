import { useState } from 'react';
import { Sprout, Scale, MapPin, CheckCircle2, Clock, ArrowRight } from 'lucide-react';
import { exportHubApi } from '../services/exportHubApi';
import { useLanguage } from '../translations/LanguageContext';

export default function HarvestIntakeForm({ meta, submissions, onCreated }) {
  const {
    t,
    translateCrop,
    translateDistrict,
    translateHub,
    translateStatus,
    translateMessage,
  } = useLanguage();
  const defaultFarmer = meta?.farmers?.[0]?.user_id || '';
  const defaultHub = meta?.hubs?.[0] || { name: 'Matale Spice Consolidation Hub', district: 'Matale' };

  const [farmerId, setFarmerId] = useState(defaultFarmer);
  const [cropType, setCropType] = useState(meta?.crops?.[0]?.name || 'Black Pepper');
  const [hubName, setHubName] = useState(defaultHub.name);
  const [district, setDistrict] = useState(defaultHub.district);
  const [estimatedWeight, setEstimatedWeight] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleHubChange = (selectedHubName) => {
    setHubName(selectedHubName);
    const found = meta?.hubs?.find((h) => h.name === selectedHubName);
    if (found) setDistrict(found.district);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await exportHubApi.registerSubmission({
        farmer_id: farmerId,
        crop_type: cropType,
        hub_name: hubName,
        district,
        estimated_weight_kg: Number(estimatedWeight),
        notes,
      });
      setFeedback({
        type: 'success',
        text: t('standalone.intake.registeredMsg', {
          kg: res.submission.estimated_weight_kg,
          crop: translateCrop(res.submission.crop_type),
        }),
      });
      setEstimatedWeight('');
      setNotes('');
      onCreated?.();
    } catch (err) {
      setFeedback({ type: 'error', text: translateMessage(err.message) });
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (status) => {
    const map = {
      PENDING_QA: 'bg-amber-100 text-amber-800 border-amber-200',
      POOLED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      ROUTED_LOCAL: 'bg-sky-100 text-sky-800 border-sky-200',
      VERIFIED: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    };
    return map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center gap-2.5 mb-1">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700">
            <Sprout className="w-4 h-4" />
          </span>
          <h2 className="text-lg font-semibold text-slate-900">{t('standalone.intake.title')}</h2>
        </div>
        <p className="text-sm text-slate-500 mb-5">
          {t('standalone.intake.subtitlePrefix')}{' '}
          <code className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 text-xs font-mono">PENDING_QA</code>.
        </p>

        {feedback && (
          <div
            className={`mb-4 p-3 rounded-xl text-sm border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">{t('standalone.intake.farmerLabel')}</label>
            <select
              value={farmerId}
              onChange={(e) => setFarmerId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
            >
              {meta?.farmers?.map((f) => (
                <option key={f.user_id} value={f.user_id}>
                  {f.full_name} ({translateDistrict(f.district)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">{t('standalone.intake.cropTypeLabel')}</label>
              <select
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {meta?.crops?.map((c) => (
                  <option key={c.code || c.name} value={c.name}>
                    {translateCrop(c.name)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('standalone.intake.estimatedWeightLabel')}
              </label>
              <div className="relative">
                <Scale className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  placeholder={t('standalone.intake.estimatedWeightPlaceholder')}
                  value={estimatedWeight}
                  onChange={(e) => setEstimatedWeight(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t('standalone.intake.hubLabel')}
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <select
                value={hubName}
                onChange={(e) => handleHubChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {meta?.hubs?.map((h) => (
                  <option key={h.id} value={h.name}>
                    {translateHub(h.name)} ({translateDistrict(h.district)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t('standalone.intake.notesLabel')}
            </label>
            <input
              type="text"
              placeholder={t('standalone.intake.notesPlaceholder')}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium text-sm py-2.5 px-4 transition cursor-pointer"
          >
            {submitting ? t('standalone.intake.registeringBtn') : t('standalone.intake.registerBtn')}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{t('standalone.intake.recentTitle')}</h3>
            <p className="text-xs text-slate-500">{t('standalone.intake.recentSubtitle')}</p>
          </div>
          <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
            {t('standalone.intake.totalCount', { count: submissions.length })}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                <th className="py-2.5 pr-3">{t('standalone.intake.tableHeaders.farmer')}</th>
                <th className="py-2.5 pr-3">{t('standalone.intake.tableHeaders.cropHub')}</th>
                <th className="py-2.5 pr-3 text-right">{t('standalone.intake.tableHeaders.estActual')}</th>
                <th className="py-2.5 pr-3">{t('standalone.intake.tableHeaders.grade')}</th>
                <th className="py-2.5">{t('standalone.intake.tableHeaders.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.map((s) => (
                <tr key={s.submission_id} className="hover:bg-slate-50">
                  <td className="py-3 pr-3 font-medium text-slate-900">
                    {s.farmer_name}
                    <div className="text-xs font-normal text-slate-500">{translateDistrict(s.district)}</div>
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-medium text-slate-800">{translateCrop(s.crop_type)}</div>
                    <div className="text-xs text-slate-500">{translateHub(s.hub_name)}</div>
                  </td>
                  <td className="py-3 pr-3 text-right tabular-nums">
                    <span className="text-slate-600">{s.estimated_weight_kg} {t('common.kg')}</span>
                    {s.actual_weight_kg && (
                      <div className="text-xs font-semibold text-emerald-700">
                        {t('standalone.intake.verifiedWeight', { kg: s.actual_weight_kg })}
                      </div>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    {s.grade ? (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold ${
                          s.grade === 'A'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-sky-50 text-sky-700 border border-sky-200'
                        }`}
                      >
                        {t('common.gradeLabel', { grade: s.grade })}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusBadge(
                        s.status
                      )}`}
                    >
                      {s.status === 'PENDING_QA' ? (
                        <Clock className="w-3 h-3" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      {translateStatus(s.status)}
                    </span>
                    {s.local_routing_ref && (
                      <div className="text-[11px] text-sky-700 mt-0.5">
                        {t('standalone.intake.localRef', { ref: s.local_routing_ref })}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
