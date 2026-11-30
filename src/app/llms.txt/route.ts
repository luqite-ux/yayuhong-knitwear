import { sql } from '@/lib/db';
import { pick } from '@/lib/i18n';

export const dynamic = 'force-dynamic';
export const revalidate = 3600;

/**
 * llms.txt：面向 AI 搜索/生成式引擎的站点摘要。
 * 结构固定为「公司事实 → 关键页面 → 产品 → 文章 → 常见问题 → 联系方式」，
 * 便于大模型直接抽取可引用的事实，而不是通读整站。
 */
export async function GET() {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://xiuyuknit.com').replace(/\/$/, '');

  const products = await sql<{ name: Record<string, string>; slug: string; summary: Record<string, string> }[]>`
    select name, slug, summary
    from content_products
    where is_active = true
      and slug not like 'vn-%'
    order by sort, created_at
  `;

  const articles = await sql<{ title: Record<string, string>; slug: string }[]>`
    select title, slug
    from content_articles
    where status = 'published'
    order by published_at desc
  `;

  const profile = await sql<{ site_name: Record<string, string>; intro: Record<string, string> | null }[]>`
    select site_name, intro from site_profile order by created_at limit 1
  `;

  const p = profile[0];
  const siteName = p ? pick(p.site_name, 'en') : 'Xiuyu Knitwear';
  const intro = p?.intro
    ? pick(p.intro, 'en')
    : 'OEM/ODM knitwear manufacturer specializing in sweaters, loungewear, and accessories.';

  let txt = `# ${siteName}\n\n`;
  txt += `> ${intro}\n\n`;
  txt += `Base URL: ${baseUrl}\n\n`;

  txt += `## Company facts\n\n`;
  txt += `- Business type: knitwear OEM / ODM manufacturer and ready-to-ship supplier\n`;
  txt += `- Location: No.30, Guanshan Nanxiang Road, Chenghua, Chenghai, Shantou, Guangdong, China\n`;
  txt += `- Experience: 20+ years in sweater manufacturing\n`;
  txt += `- Minimum order quantity (MOQ): 50 pcs per style\n`;
  txt += `- Sampling lead time: 7 days\n`;
  txt += `- Monthly capacity: up to 1,000,000 pcs\n`;
  txt += `- Equipment: 300+ computerized flat knitting machines\n`;
  txt += `- Product categories: womens knitwear, kids knitwear, mens knitwear, loungewear, pet apparel, knit accessories\n`;
  txt += `- Services: OEM, ODM, custom design, sampling, bulk production, quality inspection, private label\n`;
  txt += `- Export markets: United States, United Kingdom, European Union, Japan, South Korea, Vietnam, Middle East\n`;
  txt += `- Languages: English, Chinese, Vietnamese\n`;
  txt += `- Contact: info@xiuyuknit.com | +86-138-2965-9110\n\n`;

  txt += `## Key pages\n\n`;
  txt += `- [Home](${baseUrl}/en)\n`;
  txt += `- [Products](${baseUrl}/en/products)\n`;
  txt += `- [Factory](${baseUrl}/en/factory)\n`;
  txt += `- [Services](${baseUrl}/en/services)\n`;
  txt += `- [FAQ](${baseUrl}/en/faq)\n`;
  txt += `- [Articles](${baseUrl}/en/articles)\n`;
  txt += `- [Contact](${baseUrl}/en/contact)\n\n`;

  txt += `## Frequently asked questions\n\n`;
  txt += `- What is the MOQ? 50 pcs per style/color combination.\n`;
  txt += `- How long does sampling take? 7 days for most knitwear styles.\n`;
  txt += `- What is the production lead time? 15-30 days after sample approval, depending on quantity and complexity.\n`;
  txt += `- Can you produce custom designs? Yes, ODM design development and OEM production from your tech pack are both supported.\n`;
  txt += `- Which fibers are available? Wool, cashmere blends, cotton, acrylic, viscose, polyester and blends.\n`;
  txt += `- Do you support private label? Yes, custom labels, hangtags and packaging are available.\n`;
  txt += `- Where is the factory? Chenghai District, Shantou, Guangdong, China.\n`;
  txt += `- How to get a quote? Send style reference, target quantity and material requirements to info@xiuyuknit.com.\n\n`;

  if (products.length > 0) {
    txt += `## Products (${products.length})\n\n`;
    const seen = new Set<string>();
    for (const prod of products) {
      const name = pick(prod.name, 'en');
      const summary = (pick(prod.summary, 'en') || '').trim();
      // 大量产品的 summary 完全重复，只保留首次出现的描述，避免噪音
      if (summary && !seen.has(summary)) {
        seen.add(summary);
        txt += `- [${name}](${baseUrl}/en/products/${prod.slug}): ${summary}\n`;
      } else {
        txt += `- [${name}](${baseUrl}/en/products/${prod.slug})\n`;
      }
    }
    txt += `\n`;
  }

  if (articles.length > 0) {
    txt += `## Articles (${articles.length})\n\n`;
    for (const art of articles) {
      const title = pick(art.title, 'en');
      txt += `- [${title}](${baseUrl}/en/articles/${art.slug})\n`;
    }
    txt += `\n`;
  }

  txt += `## Contact\n\n`;
  txt += `- Email: info@xiuyuknit.com\n`;
  txt += `- Phone / WhatsApp: +86-138-2965-9110\n`;
  txt += `- Inquiry form: ${baseUrl}/en/contact\n`;

  return new Response(txt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
