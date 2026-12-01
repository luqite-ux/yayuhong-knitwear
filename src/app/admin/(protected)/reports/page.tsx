import { sql, deepParseJson } from '@/lib/db';

export const dynamic = 'force-dynamic';

function monthLabel(m: unknown): string {
  if (!m) return '未知月份';
  const d = m instanceof Date ? m : new Date(String(m));
  if (Number.isNaN(d.getTime())) return String(m);
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' });
}

export default async function ReportsPage() {
  const reports = deepParseJson(await sql`
    select id, month, html_url, summary, status, error, notified_at, created_at
    from seo_monthly_reports
    order by month desc limit 12
  `) as any[];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">月报</h1>

      {reports.length === 0 ? (
        <div className="admin-card border-l-4 border-yellow-400">
          <p className="text-sm text-gray-600">暂无月报。系统每月 1 日自动生成上月报告。</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reports.map((r) => {
            const s = (r.summary || {}) as Record<string, unknown>;
            return (
            <div key={r.id} className="admin-card">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-gray-900">{monthLabel(r.month)}</h3>
                <span className={`admin-badge ${
                  r.status === 'success' ? 'admin-badge-green' :
                  r.status === 'failed' ? 'admin-badge-red' : 'admin-badge-yellow'
                }`}>{r.status}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-gray-600">
                <span>GSC 展示：{String(s.totalImpressions ?? '—')}</span>
                <span>GSC 点击：{String(s.totalClicks ?? '—')}</span>
                <span>GA4 访客：{String(s.totalUsers ?? '—')}</span>
                <span>GA4 浏览：{String(s.totalPageviews ?? '—')}</span>
                <span>发布文章：{String(s.articlesPublished ?? '—')}</span>
              </div>
              {r.html_url ? (
                <a href={r.html_url} target="_blank" rel="noopener" className="inline-block text-sm text-blue-600 hover:underline mt-3">
                  查看报告 →
                </a>
              ) : (
                <p className="text-xs text-gray-400 mt-3">报告文件未生成（对象存储上传失败）</p>
              )}
              {r.error && <p className="text-sm text-red-500 mt-2">{r.error}</p>}
              {r.notified_at instanceof Date && (
                <p className="text-xs text-gray-400 mt-2">通知于 {r.notified_at.toLocaleString('zh-CN')}</p>
              )}
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
