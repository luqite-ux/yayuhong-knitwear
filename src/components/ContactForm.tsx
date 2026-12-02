'use client';

import { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { zhOrEn } from '@/lib/locale-text';
import { getAttribution } from '@/lib/attribution';
import TurnstileWidget from '@/components/TurnstileWidget';

const HAS_TURNSTILE = !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export default function ContactForm() {
  const t = useTranslations('contact.form');
  const locale = useLocale();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaUrl, setCaptchaUrl] = useState('/api/public/captcha');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '', email: '', subject: '', message: '',
  });

  const set = (field: string, value: string) => setForm((p) => ({ ...p, [field]: value }));

  const refreshCaptcha = () => {
    setCaptcha('');
    setCaptchaUrl(`/api/public/captcha?ts=${Date.now()}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (HAS_TURNSTILE && !turnstileToken) {
      setError('Please complete the security check');
      return;
    }
    setIsSubmitting(true);
    try {
      const attr = getAttribution();
      const res = await fetch('/api/public/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          // Turnstile token（优先）或旧 captcha 兜底
          turnstile_token: turnstileToken || null,
          captcha: HAS_TURNSTILE ? null : captcha,
          locale,
          referrer: attr.referrer || null,
          landing_page: attr.landing_page || null,
          submit_page: typeof window !== 'undefined' ? window.location.href : null,
          utm_source: attr.utm_source || null,
          utm_medium: attr.utm_medium || null,
          utm_campaign: attr.utm_campaign || null,
          utm_term: attr.utm_term || null,
          utm_content: attr.utm_content || null,
          first_touch_at: attr.first_touch_at || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Submission failed');
        setIsSubmitting(false);
        if (!HAS_TURNSTILE) refreshCaptcha();
        return;
      }
      setIsSubmitted(true);
    } catch {
      setError('Network error');
      if (!HAS_TURNSTILE) refreshCaptcha();
    }
    setIsSubmitting(false);
  };

  if (isSubmitted) {
    return (
      <div className="bg-white rounded-2xl p-8 shadow-lg border border-[var(--color-border)] text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-green-100 flex items-center justify-center text-3xl mb-4">
          ✓
        </div>
        <h3 className="text-xl font-bold text-[var(--color-primary)] mb-2">
          {t('success').split('！')[0]}
        </h3>
        <p className="text-[var(--color-text-secondary)] text-sm">
          {t('success')}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-8 shadow-lg border border-[var(--color-border)]">
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
            {t('name')} *
          </label>
          <input
            type="text"
            required
            className="form-input"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder={zhOrEn(locale, '请输入您的姓名', '請輸入您的姓名', 'Enter your name')}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
            {t('email')} *
          </label>
          <input
            type="email"
            required
            className="form-input"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            placeholder={zhOrEn(locale, '请输入邮箱地址', '請輸入郵箱地址', 'your@email.com')}
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
            {t('product')}
          </label>
          <select
            className="form-input"
            value={form.subject}
            onChange={(e) => set('subject', e.target.value)}
          >
            <option value="">{zhOrEn(locale, '请选择', '請選擇', 'Please select')}</option>
            <option value="women">{zhOrEn(locale, '女装毛衫', '女裝毛衫', "Women's Sweaters")}</option>
            <option value="kids">{zhOrEn(locale, '童装毛衫', '童裝毛衫', "Kids' Sweaters")}</option>
            <option value="men">{zhOrEn(locale, '男装毛衫', '男裝毛衫', "Men's Sweaters")}</option>
            <option value="loungewear">{zhOrEn(locale, '家居服', '家居服', 'Loungewear')}</option>
            <option value="pet">{zhOrEn(locale, '宠物衣帽', '寵物衣帽', 'Pet Apparel')}</option>
            <option value="other">{zhOrEn(locale, '其他', '其他', 'Other')}</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
            {t('message')} *
          </label>
          <textarea
            required
            rows={5}
            className="form-input form-textarea"
            value={form.message}
            onChange={(e) => set('message', e.target.value)}
            placeholder={zhOrEn(
              locale,
              '请说明款式、材质、数量和交期，我们会在 24 小时内回复...',
              '請說明款式、材質、數量和交期，我們會在 24 小時內回覆...',
              'Tell us the style, material, quantity and delivery date — we reply within 24 hours...',
            )}
          />
        </div>

        <TurnstileWidget onChange={setTurnstileToken} />

        {!HAS_TURNSTILE && (
          <div className="md:col-span-2">
            <label htmlFor="captcha" className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
              {zhOrEn(locale, '验证码', '驗證碼', 'Captcha')} *
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="captcha"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                pattern="[0-9]{5}"
                maxLength={5}
                required
                className="form-input w-36 text-center text-lg tracking-[0.25em]"
                value={captcha}
                onChange={(e) => setCaptcha(e.target.value.replace(/\D/g, '').slice(0, 5))}
                placeholder={zhOrEn(locale, '5位数字', '5位數字', '5 digits')}
              />
              {/* eslint-disable-next-line @next/next/no-img-element -- The SVG response sets the captcha cookie. */}
              <img
                key={captchaUrl}
                src={captchaUrl}
                width={150}
                height={52}
                className="h-[52px] w-[150px] shrink-0 rounded-lg border border-[var(--color-border)]"
                alt={zhOrEn(locale, '数字验证码图片', '數字驗證碼圖片', 'Numeric captcha image')}
              />
              <button
                type="button"
                onClick={() => {
                  setError('');
                  refreshCaptcha();
                }}
                className="text-sm font-medium text-[var(--color-primary)] hover:underline disabled:opacity-50"
              >
                {zhOrEn(locale, '刷新验证码', '刷新驗證碼', 'Refresh captcha')}
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn-primary w-full mt-6 justify-center"
      >
        {isSubmitting ? (
          <>
            <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            {t('submitting')}
          </>
        ) : (
          <>
            {t('submit')}
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </>
        )}
      </button>
    </form>
  );
}
