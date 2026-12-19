import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Music2, RotateCcw, Save } from 'lucide-react';
import { saveSiteSettings } from '../services/firestoreService';
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from '../types';
import { playChristmasMelody5s } from '../utils/christmasMelody';
import { validateSiteSettingsDraft } from '../utils/portalLogic';

interface AdminSiteEditorProps {
  settings: SiteSettings;
  onFeedback: (msg: { type: 'success' | 'error'; text: string }) => void;
}

const MAX_DATA_URL_LEN = 150_000;

async function compressImageToDataUrl(file: File, maxDim: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas is unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const pngCandidate = canvas.toDataURL('image/png');
        if (pngCandidate.length <= MAX_DATA_URL_LEN && maxDim <= 256) {
          resolve(pngCandidate);
          return;
        }
        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        while (dataUrl.length > MAX_DATA_URL_LEN && quality > 0.35) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > MAX_DATA_URL_LEN) {
          reject(new Error('Image is too large after compression. Try a smaller file or paste an https:// URL.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  });
}

export function AdminSiteEditor({ settings, onFeedback }: AdminSiteEditorProps) {
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [heroEyebrow, setHeroEyebrow] = useState(settings.heroEyebrow);
  const [heroTitle, setHeroTitle] = useState(settings.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(settings.heroSubtitle);
  const [heroImageUrl, setHeroImageUrl] = useState(settings.heroImageUrl);
  const [footerText, setFooterText] = useState(settings.footerText);
  const [melodyEnabled, setMelodyEnabled] = useState(settings.melodyEnabled);
  const [saving, setSaving] = useState(false);

  const logoFileRef = useRef<HTMLInputElement | null>(null);
  const heroFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSchoolName(settings.schoolName);
    setLogoUrl(settings.logoUrl);
    setHeroEyebrow(settings.heroEyebrow);
    setHeroTitle(settings.heroTitle);
    setHeroSubtitle(settings.heroSubtitle);
    setHeroImageUrl(settings.heroImageUrl);
    setFooterText(settings.footerText);
    setMelodyEnabled(settings.melodyEnabled);
  }, [settings]);

  const handleUploadImage = async (
    event: React.ChangeEvent<HTMLInputElement>,
    target: 'logo' | 'hero'
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      onFeedback({ type: 'error', text: 'Please upload a PNG, JPEG, or WebP image.' });
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file, target === 'logo' ? 220 : 1280);
      if (target === 'logo') {
        setLogoUrl(dataUrl);
      } else {
        setHeroImageUrl(dataUrl);
      }
      onFeedback({
        type: 'success',
        text: `${target === 'logo' ? 'Logo' : 'Hero banner'} image ready. Click Save Changes to publish live.`,
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not process image.',
      });
    }
  };

  const handleResetDefaults = () => {
    setSchoolName(DEFAULT_SITE_SETTINGS.schoolName);
    setLogoUrl('/src/assets/images/vijay_school_crest_1797685320072.jpg');
    setHeroEyebrow(DEFAULT_SITE_SETTINGS.heroEyebrow);
    setHeroTitle(DEFAULT_SITE_SETTINGS.heroTitle);
    setHeroSubtitle(DEFAULT_SITE_SETTINGS.heroSubtitle);
    setHeroImageUrl(DEFAULT_SITE_SETTINGS.heroImageUrl);
    setFooterText(DEFAULT_SITE_SETTINGS.footerText);
    setMelodyEnabled(true);
    onFeedback({
      type: 'success',
      text: 'Restored default crest, snowy library banner, and text. Click Save Changes to publish.',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateSiteSettingsDraft({
      schoolName,
      logoUrl,
      heroEyebrow,
      heroTitle,
      heroSubtitle,
      heroImageUrl,
      footerText,
    });
    if (!validation.valid) {
      onFeedback({ type: 'error', text: validation.error || 'Please check the form fields.' });
      return;
    }

    setSaving(true);
    try {
      await saveSiteSettings({
        schoolName,
        logoUrl,
        heroEyebrow,
        heroTitle,
        heroSubtitle,
        heroImageUrl,
        footerText,
        melodyEnabled,
      });
      onFeedback({
        type: 'success',
        text: 'Website logo, banner, text, and melody settings saved live for all students.',
      });
    } catch {
      onFeedback({ type: 'error', text: 'Could not save site settings. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2.5 text-sm bg-[#060D18] border border-[#243D5C] rounded-lg text-slate-100 placeholder:text-slate-500 focus:border-sky-300/80 focus:outline-none';

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-6 max-w-5xl">
      {/* Live Preview */}
      <section className="space-y-2.5">
        <p className="text-xs font-medium text-sky-200">Live Banner &amp; Header Preview</p>
        <div className="rounded-2xl border border-[#1B2F4A] overflow-hidden bg-[#060D18]">
          <div className="px-4 py-2.5 bg-[#091321] border-b border-[#1B2F4A] flex items-center gap-2.5">
            <img
              src={logoUrl || DEFAULT_SITE_SETTINGS.logoUrl}
              alt="Logo preview"
              className="w-7 h-7 rounded-md object-cover bg-[#0C1726] border border-[#243D5C]"
            />
            <span className="font-display text-sm font-semibold text-slate-50">
              {schoolName || 'Vijay School'}
            </span>
          </div>
          <div className="relative overflow-hidden p-6 sm:p-8">
            <img
              src={heroImageUrl || DEFAULT_SITE_SETTINGS.heroImageUrl}
              alt="Hero banner preview"
              className="absolute inset-0 w-full h-full object-cover opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#060D18]/92 via-[#08162A]/72 to-[#060D18]/28" />
            <div className="relative z-10 max-w-xl space-y-2.5">
              <p className="text-[11px] font-medium text-sky-200">{heroEyebrow}</p>
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-white leading-tight">
                {heroTitle}
              </h3>
              <p className="text-xs text-slate-200/90 leading-relaxed line-clamp-3">
                {heroSubtitle}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Editing Form */}
      <section className="bg-[#0C1726] border border-[#1B2F4A] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Edit Website Banner, Logo &amp; Text
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Changes update immediately on the public Student Portal for everyone.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 border border-[#243D5C] hover:border-sky-400/50 hover:text-white rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-400">School Name</span>
            <input
              type="text"
              required
              maxLength={60}
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-400">Hero Top Label (Eyebrow)</span>
            <input
              type="text"
              required
              maxLength={120}
              value={heroEyebrow}
              onChange={(e) => setHeroEyebrow(e.target.value)}
              className={inputClass}
            />
          </label>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-400">Header Logo Image (URL or Upload)</span>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://... or /assets/..."
                className={inputClass}
              />
              <input
                ref={logoFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => void handleUploadImage(e, 'logo')}
              />
              <button
                type="button"
                onClick={() => logoFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-sky-200 border border-[#243D5C] hover:border-sky-400/60 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Upload
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-400">Hero Banner Image (URL or Upload)</span>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={heroImageUrl}
                onChange={(e) => setHeroImageUrl(e.target.value)}
                placeholder="https://... or /src/assets/..."
                className={inputClass}
              />
              <input
                ref={heroFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => void handleUploadImage(e, 'hero')}
              />
              <button
                type="button"
                onClick={() => heroFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-sky-200 border border-[#243D5C] hover:border-sky-400/60 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Upload
              </button>
            </div>
          </div>

          <label className="space-y-1.5 md:col-span-2">
            <span className="block text-xs font-medium text-slate-400">Hero Headline</span>
            <input
              type="text"
              required
              maxLength={140}
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="space-y-1.5 md:col-span-2">
            <span className="block text-xs font-medium text-slate-400">Hero Subtitle / Description</span>
            <textarea
              rows={3}
              required
              maxLength={420}
              value={heroSubtitle}
              onChange={(e) => setHeroSubtitle(e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="space-y-1.5 md:col-span-2">
            <span className="block text-xs font-medium text-slate-400">Footer Greeting Text</span>
            <input
              type="text"
              required
              maxLength={140}
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
              className={inputClass}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#1B2F4A]">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={melodyEnabled}
                onChange={(e) => setMelodyEnabled(e.target.checked)}
                className="w-4 h-4 accent-sky-400"
              />
              Play 5-second Christmas melody on app open
            </label>
            <button
              type="button"
              onClick={() => void playChristmasMelody5s()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-200 border border-[#243D5C] hover:border-sky-400/60 rounded-lg cursor-pointer"
            >
              <Music2 className="w-3.5 h-3.5" />
              Test 5s Melody
            </button>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-[#060D18] bg-sky-300 hover:bg-sky-200 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </section>
    </form>
  );
}
