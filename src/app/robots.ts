import { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { detectSiteKey } from '@/lib/site';

export const dynamic = 'force-dynamic';

/**
 * 生成式引擎抓取方：显式声明允许，避免后续规则变更时误伤 AI 搜索收录。
 * 目前全部由 `*` 规则覆盖，此处显式列出便于审计与长期维护。
 */
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'PerplexityBot',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'Bingbot',
];

export default async function robots(): Promise<MetadataRoute.Robots> {
  const h = await headers();
  const host = h.get('host') || '';
  const siteKey = detectSiteKey(host);

  const baseUrl = siteKey === 'china'
    ? 'https://xiuyumaoshan.cn'
    : (process.env.NEXT_PUBLIC_SITE_URL || 'https://xiuyuknit.com');

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/admin'],
      },
      // 海外站显式允许 AI 搜索爬虫
      ...(siteKey === 'china' ? [] : AI_CRAWLERS.map((ua) => ({
        userAgent: ua,
        allow: '/',
        disallow: ['/api/', '/admin'],
      }))),
      // 国内站额外针对百度蜘蛛
      ...(siteKey === 'china' ? [
        {
          userAgent: 'Baiduspider',
          allow: '/',
          disallow: ['/api/', '/admin'],
        },
      ] : []),
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
