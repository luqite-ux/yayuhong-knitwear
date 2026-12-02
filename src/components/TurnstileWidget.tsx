'use client';

import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement | string, opts: {
        sitekey: string;
        callback?: (token: string) => void;
        'error-callback'?: () => void;
        'expired-callback'?: () => void;
        size?: 'normal' | 'compact';
        theme?: 'light' | 'dark' | 'auto';
      }) => string;
      reset: (widgetId?: string) => void;
      getResponse: (widgetId?: string) => string;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

interface Props {
  onChange: (token: string | null) => void;
}

/**
 * Cloudflare Turnstile 无感知/轻量验证。
 *
 * - 仅当 NEXT_PUBLIC_TURNSTILE_SITE_KEY 配了时才渲染；没配时直接给 onChange(null)，
 *   表单会用旧的数字 captcha 兜底（后端也允许跳过）。
 * - widget 默认 size=compact，放在表单底部不占太多视觉空间。
 */
export default function TurnstileWidget({ onChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!SITE_KEY) return;
    if (typeof document === 'undefined') return;

    // 注入 cloudflare-turnstile 的官方脚本（async + defer）
    if (!document.querySelector('script[data-turnstile]')) {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.defer = true;
      s.dataset.turnstile = '1';
      document.head.appendChild(s);
    }

    const tryRender = () => {
      if (!containerRef.current || !window.turnstile) return;
      if (widgetIdRef.current) return;
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: SITE_KEY,
        size: 'compact',
        theme: 'light',
        callback: (token) => onChange(token),
        'expired-callback': () => onChange(null),
      });
      setLoaded(true);
    };

    if (window.turnstile) {
      tryRender();
    } else {
      const handler = () => tryRender();
      window.addEventListener('load', handler);
      // 兜底：某些浏览器 load 事件已经过了，等 1s 再试
      const t = setTimeout(tryRender, 1200);
      return () => {
        window.removeEventListener('load', handler);
        clearTimeout(t);
      };
    }
  }, [onChange]);

  if (!SITE_KEY) return null;

  return (
    <div className="md:col-span-2">
      <div ref={containerRef} />
      {!loaded && (
        <p className="text-xs text-gray-400">Loading security check…</p>
      )}
      <p className="text-[11px] text-gray-400 mt-1">
        Protected by Cloudflare Turnstile · no data shared with us
      </p>
    </div>
  );
}
