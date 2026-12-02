import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const ga4Latest = await sql`select max(date) as d, count(*)::int as rows from ga4_daily_metrics`;

    const ga4Recent = await sql`
      select date, country, sum(users)::int as users, sum(pageviews)::int as pageviews
      from ga4_daily_metrics
      where date >= (select max(date) from ga4_daily_metrics) - interval '7 days'
      group by date, country
      order by date desc, users desc
    `;

    const jobs = await sql`
      select job, status, started_at, finished_at, error
      from job_runs
      where job in ('ga4_sync', 'gsc_sync')
      order by started_at desc limit 8
    `;

    // 最新 5 天的按日期汇总（跨国家）
    const byDate = await sql`
      select date, sum(users)::int as users, sum(pageviews)::int as pageviews
      from ga4_daily_metrics
      where date >= (select max(date) from ga4_daily_metrics) - interval '7 days'
      group by date
      order by date desc
    `;

    return NextResponse.json({
      ok: true,
      ga4Latest: ga4Latest[0],
      ga4ByDate: byDate,
      ga4Detail: ga4Recent,
      jobs,
      serverNow: new Date().toISOString(),
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message || e), stack: e?.stack }, { status: 500 });
  }
}
