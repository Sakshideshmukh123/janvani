import { ArrowLeft, ImagePlus, Send, Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { parseApiError } from '../../api/client.js';
import { aiApi, complaintApi } from '../../api/endpoints.js';
import { PageContainer } from '../../components/layout/SiteLayout.jsx';
import { AnalysisPanel } from '../../components/complaint/AnalysisPanel.jsx';
import { DuplicateNotice } from '../../components/complaint/DuplicateNotice.jsx';
import { LocationPicker } from '../../components/complaint/LocationPicker.jsx';
import { VoiceInput } from '../../components/complaint/VoiceInput.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Field, TextArea, TextInput } from '../../components/ui/Field.jsx';
import { PageHeader, Panel } from '../../components/ui/Layout.jsx';
import { InlineAlert, useErrorMessage } from '../../components/ui/States.jsx';
import { useMeta } from '../../context/MetaContext.jsx';
import { LANGUAGES, useI18n } from '../../i18n/LanguageContext.jsx';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const EXAMPLES = {
  en: [
    'Live electric wires are hanging near the school gate.',
    'Garbage has been lying near the bus stop for three days.',
    'Water pipeline burst near the market, water is flowing on the road.',
  ],
  mr: [
    'पाण्याची पाईपलाईन फुटली आहे आणि रस्त्यावर पाणी वाहत आहे.',
    'आमच्या शाळेजवळ गेल्या तीन दिवसांपासून कचऱ्याचा ढीग पडून आहे.',
    'पथदिवे दोन आठवड्यांपासून बंद आहेत, रात्री खूप अंधार असतो.',
  ],
  hi: [
    'स्कूल के पास बिजली के नंगे तार लटक रहे हैं, बच्चों को खतरा है।',
    'सड़क पर बहुत बड़ा गड्ढा है, कल एक बाइक वाले का एक्सीडेंट हो गया।',
    'नल में गंदा पानी आ रहा है, पूरे इलाके में लोग बीमार हो रहे हैं।',
  ],
};

function Steps({ current }) {
  const { t } = useI18n();
  const steps = [t('report.stepDescribe'), t('report.stepReview'), t('report.stepReceipt')];
  return (
    <ol className="mb-6 flex items-center gap-2 text-sm" aria-label="Progress">
      {steps.map((label, index) => (
        <li key={label} className="flex items-center gap-2">
          <span
            className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold ${
              index <= current ? 'bg-brand-600 text-white' : 'border border-line-strong text-muted'
            }`}
            aria-current={index === current ? 'step' : undefined}
          >
            {index + 1}
          </span>
          <span className={index === current ? 'font-medium text-ink' : 'text-muted'}>{label}</span>
          {index < steps.length - 1 && <span className="mx-1 h-px w-6 bg-line-strong sm:w-10" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

function PhotoInput({ file, onChange, error }) {
  const { t } = useI18n();
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <Field label={t('report.photo')} optional optionalLabel={t('common.optional')} hint={t('report.photoHint')} error={error}>
      {({ id, ...aria }) =>
        preview ? (
          <div className="flex items-center gap-3">
            <img src={preview} alt="" className="size-20 rounded-lg border border-line object-cover" />
            <div className="min-w-0 text-sm">
              <p className="truncate text-ink">{file.name}</p>
              <button type="button" onClick={() => onChange(null)} className="mt-1 inline-flex items-center gap-1 text-[13px] text-p1 hover:underline">
                <X className="size-3.5" aria-hidden />
                {t('report.removePhoto')}
              </button>
            </div>
          </div>
        ) : (
          <label
            htmlFor={id}
            className="flex h-10 w-fit cursor-pointer items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium hover:bg-canvas"
          >
            <ImagePlus className="size-4 text-muted" aria-hidden />
            {t('report.choosePhoto')}
            <input
              id={id}
              type="file"
              accept={PHOTO_TYPES.join(',')}
              className="sr-only"
              onChange={(event) => onChange(event.target.files?.[0] ?? null)}
              {...aria}
            />
          </label>
        )
      }
    </Field>
  );
}

export default function ReportIssue() {
  const { t, lang } = useI18n();
  const { meta } = useMeta();
  const navigate = useNavigate();
  const errorMessage = useErrorMessage();

  const [step, setStep] = useState('describe');
  const [form, setForm] = useState({ description: '', language: lang, locality: '', landmark: '' });
  const [coordinates, setCoordinates] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [inputMode, setInputMode] = useState('text');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));
  const appendTranscript = useCallback((text) => {
    setInputMode('voice');
    setForm((prev) => ({ ...prev, description: prev.description ? `${prev.description.trimEnd()} ${text}` : text }));
  }, []);

  const choosePhoto = (file) => {
    setErrors((prev) => ({ ...prev, photo: undefined }));
    if (file && !PHOTO_TYPES.includes(file.type)) return setErrors((prev) => ({ ...prev, photo: t('report.photoType') }));
    if (file && file.size > MAX_PHOTO_BYTES) return setErrors((prev) => ({ ...prev, photo: t('report.photoTooLarge') }));
    return setPhoto(file);
  };

  const validate = () => {
    const next = {};
    if (form.description.trim().length < 10) next.description = t('report.descriptionTooShort');
    if (form.locality.trim().length < 2) next.locality = t('report.localityRequired');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const draftPayload = () => ({
    description: form.description.trim(),
    language: form.language,
    locality: form.locality.trim(),
    landmark: form.landmark.trim(),
    lat: coordinates?.lat,
    lng: coordinates?.lng,
  });

  const analyze = async (event) => {
    event.preventDefault();
    setApiError(null);
    if (!validate()) return;
    setBusy(true);
    try {
      const data = await aiApi.analyze({ ...draftPayload(), hasPhoto: Boolean(photo) });
      setResult(data);
      setStep('review');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrors(parseApiError(err).fields);
      setApiError(err);
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setApiError(null);
    setBusy(true);
    try {
      const body = new FormData();
      Object.entries({ ...draftPayload(), inputMode }).forEach(([key, value]) => {
        if (value !== undefined && value !== '') body.append(key, value);
      });
      if (photo) body.append('photo', photo);
      const { complaint } = await complaintApi.create(body);
      navigate(`/citizen/receipt/${complaint.complaintId}`, { state: { complaint } });
    } catch (err) {
      setApiError(err);
      setBusy(false);
    }
  };

  if (step === 'review' && result) {
    return (
      <PageContainer>
        <Steps current={1} />
        <PageHeader title={t('analysis.title')} />
        <div className="space-y-5">
          <DuplicateNotice duplicates={result.duplicates} />
          {apiError && <InlineAlert>{errorMessage(apiError)}</InlineAlert>}
          <Panel>
            <AnalysisPanel source={{ ...result.analysis, description: form.description.trim() }} />
          </Panel>
          <div className="flex flex-wrap justify-between gap-3">
            <Button variant="secondary" icon={ArrowLeft} onClick={() => setStep('describe')} disabled={busy}>
              {t('report.edit')}
            </Button>
            <Button icon={Send} onClick={submit} loading={busy}>
              {busy ? t('report.submitting') : t('report.submit')}
            </Button>
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer narrow>
      <Steps current={0} />
      <PageHeader title={t('report.title')} subtitle={t('report.subtitle')} />
      <form onSubmit={analyze} noValidate>
        <Panel bodyClassName="p-5 sm:p-6 space-y-6">
          {apiError && !Object.keys(errors).length && <InlineAlert>{errorMessage(apiError)}</InlineAlert>}

          <div>
            <p className="mb-1.5 text-sm font-medium">{t('report.complaintLanguage')}</p>
            <div role="radiogroup" aria-label={t('report.complaintLanguage')} className="inline-flex rounded-lg border border-line-strong bg-surface p-0.5">
              {LANGUAGES.map((code) => (
                <button
                  key={code}
                  type="button"
                  role="radio"
                  aria-checked={form.language === code}
                  onClick={() => setForm((prev) => ({ ...prev, language: code }))}
                  className={`rounded-md px-3.5 py-1.5 text-sm transition-colors ${
                    form.language === code ? 'bg-brand-600 text-white' : 'text-ink-soft hover:bg-canvas'
                  }`}
                >
                  {t(`languageName.${code}`)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <TextArea
              label={t('report.description')}
              rows={5}
              maxLength={2000}
              value={form.description}
              onChange={update('description')}
              placeholder={t('report.descriptionPlaceholder')}
              error={errors.description}
              lang={form.language}
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <VoiceInput language={form.language} onTranscript={appendTranscript} />
              <span className="text-xs text-muted tabular-nums">{form.description.length}/2000</span>
            </div>
            <div className="mt-3 text-[13px]">
              <span className="text-muted">{t('report.examples')}</span>
              <div className="mt-1.5 flex flex-col items-start gap-1">
                {EXAMPLES[form.language].map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => {
                      setInputMode('text');
                      setForm((prev) => ({ ...prev, description: example }));
                    }}
                    className="text-left text-brand-700 hover:underline"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label={t('report.locality')}
              value={form.locality}
              onChange={update('locality')}
              placeholder={t('report.localityPlaceholder')}
              error={errors.locality}
              list="locality-options"
              autoComplete="off"
            />
            <TextInput
              label={t('report.landmark')}
              optional
              optionalLabel={t('common.optional')}
              value={form.landmark}
              onChange={update('landmark')}
              placeholder={t('report.landmarkPlaceholder')}
              error={errors.landmark}
            />
            <datalist id="locality-options">
              {(meta?.localities ?? []).map((locality) => (
                <option key={locality.name} value={locality.name} />
              ))}
            </datalist>
          </div>

          <div>
            <p className="mb-1.5 text-sm font-medium">
              {t('report.location')} <span className="font-normal text-muted">({t('common.optional')})</span>
            </p>
            <LocationPicker value={coordinates} onChange={setCoordinates} />
            {errors.lat && <p className="mt-1.5 text-[13px] text-p1">{errors.lat}</p>}
          </div>

          <PhotoInput file={photo} onChange={choosePhoto} error={errors.photo} />
        </Panel>

        <div className="mt-5 flex justify-end">
          <Button type="submit" size="lg" icon={Sparkles} loading={busy}>
            {busy ? t('report.analyzing') : t('report.analyze')}
          </Button>
        </div>
      </form>
    </PageContainer>
  );
}
