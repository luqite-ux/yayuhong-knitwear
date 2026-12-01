import postgres from 'postgres';

let _sql: ReturnType<typeof postgres> | null = null;

function getSql() {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('缺少环境变量 DATABASE_URL');
    _sql = postgres(url, {
      ssl: 'require',
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
    });
  }
  return _sql;
}

/**
 * 深度递归解析结果中的 JSON 字符串。
 * postgres.js 默认不会自动解析 jsonb 字段（返回字符串），
 * 这里统一处理，确保所有看起来像 JSON 的值都被正确解析为对象。
 * 注意：请在需要的地方手动调用，不要全局代理，否则会导致 SSR 异常。
 */
export function deepParseJson(val: unknown): unknown {
  if (val === null || val === undefined) return val;
  // 驱动会把 date/timestamp 解析成 Date 对象，Date 没有可枚举属性，
  // 若按普通对象遍历会被清空成 {}，导致页面出现 Invalid Date。
  if (val instanceof Date) return val;
  if (Buffer.isBuffer(val) || val instanceof Uint8Array) return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']'))
    ) {
      try { return JSON.parse(val); } catch { return val; }
    }
    return val;
  }
  if (Array.isArray(val)) return val.map(deepParseJson);
  if (typeof val === 'object') {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      result[k] = deepParseJson(v);
    }
    return result;
  }
  return val;
}

// 用一个函数作为代理目标，支持 sql`...` 调用
const _sqlProxy = function () {} as unknown as ReturnType<typeof postgres>;

export const sql = new Proxy(_sqlProxy, {
  get(_, prop) {
    const target = getSql();
    const value = Reflect.get(target, prop, target);
    return typeof value === 'function' ? value.bind(target) : value;
  },
  apply(_, thisArg, args) {
    const target = getSql();
    return Reflect.apply(target, thisArg, args);
  },
});

export type Sql = ReturnType<typeof postgres>;
