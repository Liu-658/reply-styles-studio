// ============================================================
// 收藏夹存储层：有 Supabase 就用云端，没有就自动退回浏览器本地
// ------------------------------------------------------------
// 判断依据：.env.local（或 Vercel 环境变量）里有没有配置
//   NEXT_PUBLIC_SUPABASE_URL 和 NEXT_PUBLIC_SUPABASE_ANON_KEY
// 配置了  → 收藏写入 Supabase 的 saved_replies 表（按设备号隔离）
// 没配置  → 收藏写入 localStorage，只在当前浏览器可见（演示模式）
// ============================================================
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// 是否已连接云端（前端界面用它显示"云端收藏 / 本地收藏"）
export const cloudEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const LOCAL_KEY = 'reply-studio:favorites';
const DEVICE_KEY = 'reply-studio:device-id';

// 给每个浏览器生成一个匿名设备号：
// 1) 存在 localStorage，换标签页不变；2) 发给 Supabase 的请求头里带上它，
//    数据库的行级安全策略（RLS）只允许读写"自己设备号"的收藏。
export function getDeviceId() {
  if (typeof window === 'undefined') return '';
  let id = window.localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    window.localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

let supabaseClient = null;
function getSupabase() {
  if (!cloudEnabled) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { 'x-device-id': getDeviceId() } },
    });
  }
  return supabaseClient;
}

// ---------- 本地存储（演示模式 / 云端出错时的兜底） ----------
function readLocal() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeLocal(list) {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    /* 忽略：可能是浏览器禁用了存储 */
  }
}

function localAdd(item) {
  const list = readLocal();
  const record = {
    id: 'local-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
    style: item.style,
    content: item.content,
    intent: item.intent || '',
    createdAt: new Date().toISOString(),
  };
  const next = [record, ...list].slice(0, 100);
  writeLocal(next);
  return record;
}

function localRemove(id) {
  writeLocal(readLocal().filter((x) => x.id !== id));
}

// ---------- 对外暴露的三个方法 ----------
// 返回 { items, cloud }：cloud 表示这次数据是不是真的来自 Supabase
export async function listFavorites() {
  const sb = getSupabase();
  if (!sb) return { items: readLocal(), cloud: false };
  try {
    const { data, error } = await sb
      .from('saved_replies')
      .select('id, style, content, intent, created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    return {
      items: (data || []).map((row) => ({
        id: row.id,
        style: row.style,
        content: row.content,
        intent: row.intent || '',
        createdAt: row.created_at,
      })),
      cloud: true,
    };
  } catch (err) {
    console.warn('[storage] 读取云端收藏失败，先用本地收藏兜底：', err?.message || err);
    return { items: readLocal(), cloud: false };
  }
}

export async function addFavorite(item) {
  const sb = getSupabase();
  if (sb) {
    try {
      const { data, error } = await sb
        .from('saved_replies')
        .insert({
          device_id: getDeviceId(),
          style: item.style,
          content: item.content,
          intent: item.intent || null,
        })
        .select('id, style, content, intent, created_at')
        .single();
      if (error) throw error;
      return {
        item: {
          id: data.id,
          style: data.style,
          content: data.content,
          intent: data.intent || '',
          createdAt: data.created_at,
        },
        cloud: true,
      };
    } catch (err) {
      console.warn('[storage] 云端收藏失败，改存本地：', err?.message || err);
    }
  }
  return { item: localAdd(item), cloud: false };
}

export async function removeFavorite(id) {
  const sb = getSupabase();
  if (sb && !String(id).startsWith('local-')) {
    try {
      const { error } = await sb.from('saved_replies').delete().eq('id', id);
      if (!error) return { cloud: true };
      console.warn('[storage] 删除云端收藏失败：', error.message);
    } catch (err) {
      console.warn('[storage] 删除云端收藏失败：', err?.message || err);
    }
  }
  localRemove(id);
  return { cloud: false };
}