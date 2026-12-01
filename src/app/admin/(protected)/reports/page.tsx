import { sql, deepParseJson } from '@/lib/db';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

function toDate(m: unknown): Date | null {
  if (!m) return null;
  const d = m instanceof Date ? m : new Date(String(m));
  return Number.isNaN(d.getTime()) ? null : d;
}

function monthLabel(m: unknown): string {
  const d = toDate(m);
  if (!d) return m ? String(m) : '未知月份';
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' });
}

/** 路由用的 YYYY-MM */
function monthKey(m: unknown): string | null {
  const d = toDate(m);
  if (!d) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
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
              {(() => {
                const key = monthKey(r.month);
                return (
                  <div className="flex items-center gap-4 mt-3">
                    {key && (
                      <Link href={`/admin/reports/${key}`} className="text-sm text-blue-600 hover:underline">
                        查看报告 →
                      </Link>
                    )}
                    {r.html_url && (
                      <a href={r.html_url} target="_blank" rel="noopener" className="text-xs text-gray-500 hover:underline">
                        HTML 文件
                      </a>
                    )}
                  </div>
                );
              })()}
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
