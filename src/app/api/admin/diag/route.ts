import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const ga4Latest = await sql`select max(date) as d from ga4_daily_metrics`;
    return NextResponse.json({ ok: true, ga4Latest });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message || e) }, { status: 500 });
  }
}
