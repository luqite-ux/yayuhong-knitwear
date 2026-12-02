import { sql, deepParseJson } from '@/lib/db';
import { notFound } from 'next/navigation';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

function formatMonth(m: unknown): string {
  if (!m) return '未知月份';
  const d = m instanceof Date ? m : new Date(String(m));
  if (Number.isNaN(d.getTime())) return String(m);
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' });
}

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ month: string }>;
}) {
  const { month } = await params;
  if (!/^\d{4}-\d{2}$/.test(month)) notFound();

  const rows = await sql`
    select month, summary, status, error, created_at, html_url
    from seo_monthly_reports
    where month = ${`${month}-01`}::date
    limit 1
  `;
  if (rows.length === 0) notFound();

  const r = deepParseJson(rows[0]) as {
    month: unknown;
    summary: Record<string, unknown> | null;
    status: string;
    error: string | null;
    created_at: unknown;
    html_url: string | null;
  };
  const s = (r.summary || {}) as Record<string, unknown>;

  const jobs = deepParseJson(await sql`
    select job, status, count(*)::int as count
    from job_runs
    where started_at >= ${`${month}-01`}::date
      and started_at < (${`${month}-01`}::date + interval '1 month')
    group by job, status
    order by job, status
  `) as { job: string; status: string; count: number }[];

  const inquiryTotals = (deepParseJson(await sql`
    select
      count(*)::int as total,
      count(*) filter (where status = 'new')::int as unread
    from inquiries
    where created_at >= ${`${month}-01`}::date
      and created_at < (${`${month}-01`}::date + interval '1 month')
  `) as { total: number; unread: number }[])[0] ?? { total: 0, unread: 0 };

  const inquiriesBySource = deepParseJson(await sql`
    select coalesce(nullif(utm_source, ''), 'direct') as source, count(*)::int as count
    from inquiries
    where created_at >= ${`${month}-01`}::date
      and created_at < (${`${month}-01`}::date + interval '1 month')
    group by 1
    order by 2 desc
  `) as { source: string; count: number }[];

  const stats = [
    { label: 'GSC 展示', value: s.totalImpressions },
    { label: 'GSC 点击', value: s.totalClicks },
    { label: 'GA4 访客', value: s.totalUsers },
    { label: 'GA4 浏览量', value: s.totalPageviews },
    { label: '发布文章', value: s.articlesPublished },
  ];

  return (
    <div>
      <Link href="/admin/reports" className="text-sm text-blue-600 hover:underline">
        ← 返回月报列表
      </Link>

      <div className="flex items-center gap-3 mt-2 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{formatMonth(r.month)} 月报</h1>
        <span className={`admin-badge ${
          r.status === 'success' ? 'admin-badge-green' :
          r.status === 'failed' ? 'admin-badge-red' : 'admin-badge-yellow'
        }`}>{r.status}</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {stats.map((st) => (
          <div key={st.label} className="admin-card text-center">
            <p className="text-2xl font-bold text-gray-900">{String(st.value ?? '—')}</p>
            <p className="text-xs text-gray-500 mt-1">{st.label}</p>
          </div>
        ))}
      </div>

      {r.error && <p className="text-sm text-red-500 mb-4">{r.error}</p>}

      <div className="admin-card">
        <h2 className="font-semibold text-gray-900 mb-4">任务执行</h2>
        {jobs.length === 0 ? (
          <p className="text-sm text-gray-400">本月没有任务记录。</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-gray-500">
                <th className="py-2 px-3">任务</th>
                <th className="py-2 px-3">状态</th>
                <th className="py-2 px-3">次数</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={`${j.job}-${j.status}`} className="border-b border-gray-100">
                  <td className="py-2 px-3 text-gray-700">{j.job}</td>
                  <td className="py-2 px-3 text-gray-600">{j.status}</td>
                  <td className="py-2 px-3 text-gray-600">{j.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="admin-card mt-6">
        <div className="flex items-baseline gap-6 mb-4">
          <h2 className="font-semibold text-gray-900">询盘转化</h2>
          <span className="text-sm text-gray-600">
            本月询盘 <strong className="text-gray-900">{inquiryTotals.total}</strong> 条，
            其中待跟进 <strong className="text-amber-600">{inquiryTotals.unread}</strong> 条
          </span>
        </div>
        {inquiriesBySource.length === 0 ? (
          <p className="text-sm text-gray-400">本月没有询盘记录。</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-gray-500">
                <th className="py-2 px-3">来源（utm_source）</th>
                <th className="py-2 px-3">询盘数</th>
                <th className="py-2 px-3">占比</th>
              </tr>
            </thead>
            <tbody>
              {inquiriesBySource.map((s) => (
                <tr key={s.source} className="border-b border-gray-100">
                  <td className="py-2 px-3 text-gray-700">{s.source}</td>
                  <td className="py-2 px-3 text-gray-600">{s.count}</td>
                  <td className="py-2 px-3 text-gray-600">
                    {inquiryTotals.total > 0 ? Math.round((s.count / inquiryTotals.total) * 100) : 0}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="text-xs text-gray-400 mt-3">
          来源取询盘提交时的 utm_source；没有 UTM 标记的记为 direct。
        </p>
      </div>
    </div>
  );
}
