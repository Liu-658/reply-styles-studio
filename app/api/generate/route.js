// ============================================================
// /api/generate —— Vercel Serverless Function（Next.js Route Handler）
// ------------------------------------------------------------
// 浏览器 POST 一句话过来，这里调用生成引擎，把四种风格的回复返回去。
// 部署到 Vercel 后，这个文件会自动变成一个云端接口：https://你的域名/api/generate
// ============================================================
import { NextResponse } from 'next/server';
import { generate } from '@/lib/engine';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const scene = typeof body.scene === 'string' ? body.scene : 'auto';
    const seed = Number.isFinite(Number(body.seed)) ? Number(body.seed) : 0;

    if (!text) {
      return NextResponse.json({ ok: false, error: '先输入对方说的一句话吧' }, { status: 400 });
    }
    if (text.length > 500) {
      return NextResponse.json({ ok: false, error: '最多输入 500 个字哦' }, { status: 400 });
    }

    const result = generate({ text, scene, seed });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error('[api/generate] 生成失败：', err);
    return NextResponse.json({ ok: false, error: '生成失败了，请稍后再试' }, { status: 500 });
  }
}

// 只接受 POST
export async function GET() {
  return NextResponse.json({ ok: false, error: '请使用 POST 请求' }, { status: 405 });
}