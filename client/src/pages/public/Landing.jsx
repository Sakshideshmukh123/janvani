import { ArrowRight, Droplets, Lightbulb, Recycle, Route, Stethoscope } from 'lucide-react';
import { Link } from 'react-router';
import { PriorityBadge } from '../../components/ui/Badges.jsx';
import { ButtonLink } from '../../components/ui/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLabels, useMeta } from '../../context/MetaContext.jsx';
import { useI18n } from '../../i18n/LanguageContext.jsx';

const DEPARTMENT_ICONS = {
  solid_waste: Recycle,
  water_sewerage: Droplets,
  roads: Route,
  electrical: Lightbulb,
  public_health: Stethoscope,
};

/** A static illustration of the output (the live engine produces the same result for this text). */
function ExampleCard() {
  const { t } = useI18n();
  const labels = useLabels();
  return (
    <div className="rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="border-b border-line px-5 py-4">
        <p className="text-xs font-medium tracking-wide text-muted uppercase">{t('landing.exampleLabel')}</p>
        <p className="mt-2 text-[17px] leading-relaxed text-ink">
          पाण्याची <mark className="rounded-sm bg-brand-100 px-0.5 text-brand-800">पाईपलाईन फुटली</mark> आहे आणि रस्त्यावर{' '}
          <mark className="rounded-sm bg-brand-100 px-0.5 text-brand-800">पाणी वाहत</mark> आहे.
        </p>
      </div>
      <div className="px-5 py-4">
        <p className="text-xs font-medium tracking-wide text-muted uppercase">{t('landing.exampleResult')}</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-muted">{t('analysis.department')}</dt>
          <dd className="font-medium">{labels.department('water_sewerage')}</dd>
          <dt className="text-muted">{t('analysis.category')}</dt>
          <dd>{labels.category('water_leakage')}</dd>
          <dt className="text-muted">{t('analysis.language')}</dt>
          <dd>मराठी</dd>
          <dt className="text-muted">{t('analysis.priority')}</dt>
          <dd>
            <PriorityBadge priority="P2" />
          </dd>
        </dl>
        <p className="mt-3 border-t border-line pt-3 text-[13px] text-muted">{t('landing.exampleWhy')}</p>
      </div>
    </div>
  );
}

export default function Landing() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { meta } = useMeta();
  const labels = useLabels();
  const reportLink = user?.role === 'citizen' ? '/citizen/report' : user ? '/admin' : '/register';
  const trackLink = user?.role === 'citizen' ? '/citizen/track' : '/login';

  const steps = [
    [t('landing.step1Title'), t('landing.step1Body')],
    [t('landing.step2Title'), t('landing.step2Body')],
    [t('landing.step3Title'), t('landing.step3Body')],
  ];

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:py-20">
          <div>
            <p className="text-sm font-medium text-brand-700">{t('landing.eyebrow')}</p>
            <h1 className="mt-3 max-w-xl text-3xl leading-tight font-semibold tracking-tight text-ink sm:text-[40px]">
              {t('landing.title')}
            </h1>
            <p className="mt-4 max-w-xl text-[16px] text-ink-soft">{t('landing.subtitle')}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to={reportLink} size="lg">
                {t('landing.ctaReport')}
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
              <ButtonLink to={trackLink} variant="secondary" size="lg">
                {t('landing.ctaTrack')}
              </ButtonLink>
            </div>
            {!user && (
              <p className="mt-6 text-sm text-muted">
                <Link to="/login" className="font-medium text-brand-700 hover:underline">
                  {t('landing.staffLogin')}
                </Link>
              </p>
            )}
          </div>
          <ExampleCard />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-lg font-semibold">{t('landing.howTitle')}</h2>
        <ol className="mt-6 grid gap-8 sm:grid-cols-3">
          {steps.map(([title, body], index) => (
            <li key={title} className="border-t-2 border-brand-600 pt-4">
              <span className="font-mono text-xs text-muted">0{index + 1}</span>
              <p className="mt-1 font-medium text-ink">{title}</p>
              <p className="mt-1 text-sm text-ink-soft">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="text-lg font-semibold">{t('landing.departmentsTitle')}</h2>
          <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {(meta?.departments ?? []).map((dept) => {
              const Icon = DEPARTMENT_ICONS[dept.code];
              return (
                <li key={dept.code} className="flex gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-medium">{labels.department(dept.code)}</p>
                    <p className="text-[13px] text-muted">{dept.description}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
