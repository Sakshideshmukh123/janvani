import { AlertTriangle, Building2, Cpu, Gauge, HelpCircle, ListChecks, Sparkles } from 'lucide-react';
import { useLabels, useMeta } from '../../context/MetaContext.jsx';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { formatDuration } from '../../utils/format.js';
import { PriorityBadge } from '../ui/Badges.jsx';
import { DetailList } from '../ui/Layout.jsx';
import { HighlightedText } from './HighlightedText.jsx';

/** Accepts either a preview analysis or a stored complaint and returns one shape. */
export function normalizeAnalysis(source) {
  return {
    description: source.description,
    language: source.language ?? source.originalLanguage,
    category: source.category,
    department: source.department,
    priority: source.priority,
    priorityScore: source.priorityScore,
    locality: source.locality,
    landmark: source.landmark,
    extracted: source.extracted ?? {},
    reportedDuration: source.reportedDuration,
    safetyRisk: source.safetyRisk,
    severity: source.severity,
    suggestedAction: source.suggestedAction,
    summary: source.translatedSummary,
    needsManualReview: source.needsManualReview,
    explanation: source.explanation ?? source.aiExplanation ?? {},
  };
}

function SectionTitle({ icon: Icon, children }) {
  return (
    <h3 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-ink">
      <Icon className="size-4 text-brand-600" aria-hidden />
      {children}
    </h3>
  );
}

function quoteTerms(terms) {
  return terms.map((term) => `“${term}”`).join(', ');
}

function EngineNote({ explanation }) {
  const { t } = useI18n();
  let text = t('analysis.engineKeyword');
  if (explanation.engine === 'gemini') text = t('analysis.engineGemini', { model: explanation.model });
  else if (explanation.fallbackReason === 'llm_unavailable') text = t('analysis.engineUnavailable');
  return (
    <p className="flex items-start gap-2 text-xs text-muted">
      <Cpu className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>
        {text}
        {Number.isFinite(explanation.confidence) && (
          <span className="ml-1">· {t('analysis.confidence', { value: Math.round(explanation.confidence * 100) })}</span>
        )}
      </span>
    </p>
  );
}

function PriorityBreakdown({ analysis }) {
  const { t } = useI18n();
  const labels = useLabels();
  const breakdown = analysis.explanation.priority ?? {};
  const factors = breakdown.factors ?? [];
  const total = Math.max(breakdown.score ?? 0, breakdown.thresholds?.P1 ?? 0, 1);

  const describe = ({ factor, detail = {} }) =>
    t(`factors.${factor}`, {
      category: labels.category(detail.category),
      level: labels.level(detail.level),
      terms: (detail.terms ?? []).slice(0, 3).join(', '),
      duration: formatDuration(detail.days, t),
      count: detail.count,
    });

  return (
    <div>
      <ul className="space-y-2">
        {factors.map((factor) => (
          <li key={factor.factor} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm">
            <span className="text-ink-soft">{describe(factor)}</span>
            <span className="text-right font-mono text-xs text-ink tabular-nums">+{factor.points}</span>
            <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-canvas">
              <span className="block h-full rounded-full bg-brand-500" style={{ width: `${(factor.points / total) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
        <span className="font-medium">{t('analysis.totalScore', { score: breakdown.score })}</span>
        {breakdown.thresholds && (
          <span className="text-xs text-muted">
            {t('analysis.thresholds', { p1: breakdown.thresholds.P1, p2: breakdown.thresholds.P2 })}
          </span>
        )}
      </div>
      {breakdown.safetyOverride && (
        <p className="mt-2 flex items-start gap-2 rounded-lg bg-p1-bg px-3 py-2 text-[13px] text-p1">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t('analysis.safetyOverride')}
        </p>
      )}
    </div>
  );
}

/**
 * Explainable AI view: what was understood, why this department, why this priority,
 * which words drove it, and what is still missing.
 */
export function AnalysisPanel({ source, showOriginal = true }) {
  const { t, lang } = useI18n();
  const labels = useLabels();
  const { meta } = useMeta();
  const analysis = normalizeAnalysis(source);
  const { explanation } = analysis;
  const evidence = explanation.evidence ?? {};
  const categoryTerms = explanation.department?.evidence ?? evidence.category ?? [];
  const allTerms = [
    ...categoryTerms,
    ...(evidence.safety ?? []),
    ...(evidence.severity ?? []),
    ...(evidence.vulnerable ?? []),
    ...(evidence.wideArea ?? []),
    evidence.duration,
  ].filter(Boolean);
  const categoryLabel = labels.category(analysis.category);
  const categoryDefaultSafety =
    explanation.categoryDefaultSafety ?? meta?.categories.find((c) => c.code === analysis.category)?.defaultSafety;

  let departmentReason = t('analysis.departmentUnknown');
  if (analysis.department) {
    departmentReason = t(categoryTerms.length ? 'analysis.departmentReason' : 'analysis.departmentReasonNoTerms', {
      terms: quoteTerms(categoryTerms.slice(0, 4)),
      category: categoryLabel,
      department: labels.department(analysis.department),
    });
  }

  const landmarkValue = analysis.landmark ? (
    <>
      {analysis.landmark}
      {!source.landmark && analysis.extracted.landmark && <span className="ml-1 text-xs text-muted">{t('analysis.fromText')}</span>}
    </>
  ) : (
    <span className="text-muted">{t('analysis.notDetected')}</span>
  );
  const missing = explanation.missingInfo ?? [];

  return (
    <div className="space-y-6">
      {showOriginal && analysis.description && (
        <div>
          <p className="mb-1.5 text-xs font-medium tracking-wide text-muted uppercase">{t('analysis.yourComplaint')}</p>
          <div className="rounded-lg border border-line bg-canvas/60 px-4 py-3">
            <HighlightedText text={analysis.description} terms={allTerms} />
          </div>
        </div>
      )}

      <div className="grid gap-x-8 gap-y-6 lg:grid-cols-2">
        <div>
          <DetailList
            items={[
              { label: t('analysis.department'), value: <span className="font-medium">{labels.department(analysis.department)}</span> },
              { label: t('analysis.category'), value: categoryLabel },
              { label: t('analysis.priority'), value: <PriorityBadge priority={analysis.priority} /> },
              { label: t('analysis.language'), value: labels.language(analysis.language) },
              { label: t('analysis.locality'), value: analysis.locality },
              { label: t('analysis.landmark'), value: landmarkValue },
              {
                label: t('analysis.duration'),
                value: analysis.reportedDuration ? (
                  formatDuration(analysis.reportedDuration.days, t)
                ) : (
                  <span className="text-muted">{t('analysis.notDetected')}</span>
                ),
              },
              { label: t('analysis.safety'), value: labels.level(analysis.safetyRisk) },
              { label: t('analysis.severity'), value: labels.level(analysis.severity) },
            ]}
          />
          {analysis.summary?.[lang] && (
            <div className="mt-4">
              <p className="mb-1 text-xs font-medium tracking-wide text-muted uppercase">{t('analysis.summary')}</p>
              <p className="text-sm text-ink-soft">{analysis.summary[lang]}</p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <SectionTitle icon={Building2}>{t('analysis.whyDepartment')}</SectionTitle>
            <p className="text-sm text-ink-soft">{departmentReason}</p>
            {analysis.needsManualReview && (
              <p className="mt-2 flex items-start gap-2 rounded-lg bg-p2-bg px-3 py-2 text-[13px] text-p2">
                <HelpCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                {t('analysis.manualReview')}
              </p>
            )}
          </div>
          <div>
            <SectionTitle icon={Gauge}>{t('analysis.whyPriority')}</SectionTitle>
            <PriorityBreakdown analysis={analysis} />
            {['high', 'medium'].includes(categoryDefaultSafety) && !(evidence.safety ?? []).length && (
              <p className="mt-2 text-xs text-muted">{t('analysis.safetyDefault', { category: categoryLabel })}</p>
            )}
            {explanation.safetyRaisedByRules && <p className="mt-2 text-xs text-muted">{t('analysis.safetyRaised')}</p>}
          </div>
        </div>
      </div>

      <div className="grid gap-x-8 gap-y-6 border-t border-line pt-5 lg:grid-cols-2">
        <div>
          <SectionTitle icon={Sparkles}>{t('analysis.influencingWords')}</SectionTitle>
          {allTerms.length ? (
            <div className="flex flex-wrap gap-1.5">
              {[...new Set(allTerms)].map((term) => (
                <span key={term} className="rounded-md border border-brand-100 bg-brand-50 px-2 py-0.5 text-[13px] text-brand-800">
                  {term}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">—</p>
          )}
        </div>
        <div>
          <SectionTitle icon={ListChecks}>{t('analysis.missingInfo')}</SectionTitle>
          {missing.length ? (
            <ul className="space-y-1 text-sm text-ink-soft">
              {missing.map((code) => (
                <li key={code} className="flex gap-2">
                  <span className="mt-2 size-1 shrink-0 rounded-full bg-muted" aria-hidden />
                  {t(`missing.${code}`)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">{t('analysis.nothingMissing')}</p>
          )}
        </div>
      </div>

      {analysis.suggestedAction?.[lang] && (
        <div className="rounded-lg border border-line bg-canvas/60 px-4 py-3">
          <p className="text-xs font-medium tracking-wide text-muted uppercase">{t('analysis.suggestedAction')}</p>
          <p className="mt-1 text-sm text-ink">{analysis.suggestedAction[lang]}</p>
        </div>
      )}

      {explanation.modelReasoning && (
        <p className="text-xs text-muted">
          <span className="font-medium">{t('analysis.modelNote')}:</span> {explanation.modelReasoning}
        </p>
      )}
      <EngineNote explanation={explanation} />
    </div>
  );
}
