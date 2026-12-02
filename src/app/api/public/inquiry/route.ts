import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { notifyInquiry } from '@/lib/notify';
import { CAPTCHA_COOKIE_NAME, consumeCaptchaChallenge } from '@/lib/captcha';

const TURNSTILE_SECRET = process.env.TURNSTILE_SECRET_KEY;

/**
 * 校验 Cloudflare Turnstile token。
 * 返回 true 表示验证通过（或没配 secret key 时跳过校验）。
 */
async function verifyTurnstile(token: string | null, ip: string): Promise<boolean> {
  if (!TURNSTILE_SECRET) return true; // 未配置 → 跳过，依赖旧 captcha 兜底
  if (!token) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret: TURNSTILE_SECRET,
        response: token,
        remoteip: ip,
      }).toString(),
      signal: AbortSignal.timeout(6000),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    name, email, phone, company, subject, message, locale,
    // Turnstile token（优先）或旧 captcha 兜底
    turnstile_token,
    captcha,
    // 归因字段
    referrer, landing_page, submit_page,
    utm_source, utm_medium, utm_campaign, utm_term, utm_content,
    first_touch_at,
  } = body;

  if (!name || !email || !message) {
    return NextResponse.json({ error: '请填写姓名、邮箱和留言' }, { status: 400 });
  }

  const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '';

  // 验证码：优先 Turnstile，未配置时回退到旧 captcha
  const hasTurnstile = !!TURNSTILE_SECRET;
  if (hasTurnstile) {
    if (!(await verifyTurnstile(turnstile_token, ip))) {
      return NextResponse.json({ error: '安全验证失败，请重试' }, { status: 400 });
    }
  } else {
    const captchaId = req.cookies.get(CAPTCHA_COOKIE_NAME)?.value;
    if (!(await consumeCaptchaChallenge(captchaId, captcha))) {
      return NextResponse.json({ error: '验证码错误或已过期，请刷新后重试' }, { status: 400 });
    }
  }

  const userAgent = req.headers.get('user-agent') || '';

  // 首次触点时间在客户端生成，需校验合法性；不合法则置空
  let firstTouchAt: string | null = null;
  if (first_touch_at) {
    const d = new Date(first_touch_at);
    if (!Number.isNaN(d.getTime())) firstTouchAt = d.toISOString();
  }

  await sql`
    insert into inquiries (
      name, email, phone, company, subject, message, locale, ip,
      referrer, landing_page, submit_page,
      utm_source, utm_medium, utm_campaign, utm_term, utm_content,
      user_agent, first_touch_at
    )
    values (
      ${name}, ${email}, ${phone || null}, ${company || null}, ${subject || null}, ${message}, ${locale || 'en'}, ${ip},
      ${referrer || null}, ${landing_page || null}, ${submit_page || null},
      ${utm_source || null}, ${utm_medium || null}, ${utm_campaign || null}, ${utm_term || null}, ${utm_content || null},
      ${userAgent}, ${firstTouchAt}
    )
  `;

  await notifyInquiry({
    name, email, phone, company, subject, message, locale: locale || 'en',
    referrer, landing_page, submit_page,
    utm_source, utm_medium, utm_campaign, utm_term, utm_content,
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(CAPTCHA_COOKIE_NAME);
  return response;
}
