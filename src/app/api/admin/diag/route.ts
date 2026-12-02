import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** 临时诊断：查 GA4 / GSC 同步状态 + 最新数据日期 */
export async function GET() {
  const jobs = await sql`
    select job, status, started_at, finished_at,
           summary::text as summary_text,
           error
    from job_runs
    where job in ('ga4_sync', 'gsc_sync')
    order by started_at desc limit 10
  `;

  const ga4Latest = await sql`
    select max(date) as latest_date, count(*)::int as total_rows
    from ga4_daily_metrics
  `;

  const gscLatest = await sql`
    select max(date) as latest_date, count(*)::int as total_rows
    from seo_gsc_search
  `;

  // 最新的 GSC / GA4 每日数据
  const ga4Recent = await sql`
    select date, sum(users)::int as users, sum(pageviews)::int as pageviews
    from ga4_daily_metrics
    where date >= (select max(date) from ga4_daily_metrics) - interval '3 days'
    group by date order by date desc
  `;

  return NextResponse.json({
    jobs,
    ga4Latest: ga4Latest[0],
    gscLatest: gscLatest[0],
    ga4Recent,
    now: new Date().toISOString(),
  });
}
