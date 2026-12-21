'use client';

// ============================================================
// 生成器 + 收藏夹（客户端交互组件）
// ------------------------------------------------------------
// 交互流程：
//   输入 → 点「生成四种回复」→ POST /api/generate（Vercel 云函数）
//        → 如果接口异常，自动用本地同一套引擎兜底，页面永远不会"罢工"
//   点「复制」→ 写入剪贴板；点「收藏」→ Supabase（未配置则存本地）
// ============================================================
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EXAMPLES, INTENTS, STYLES, generate } from '@/lib/engine';
import {
  addFavorite,
  cloudEnabled,
  listFavorites,
  removeFavorite,
} from '@/lib/storage';

const SCENE_CHIPS = [
  { key: 'auto', label: '自动识别', emoji: '✨' },
  ...INTENTS.filter((i) => i.key !== 'default').map((i) => ({
    key: i.key,
    label: i.label,
    emoji: i.emoji,
  })),
  { key: 'default', label: '说不清', emoji: '💬' },
];

const MAX_LEN = 500;

function styleMeta(key) {
  return STYLES.find((s) => s.key === key) || STYLES[0];
}

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleString('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function Studio() {
  // ---------- 生成器状态 ----------
  const [text, setText] = useState('');
  const [scene, setScene] = useState('auto');
  const [seed, setSeed] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [usedFallback, setUsedFallback] = useState(false);
  const [copied, setCopied] = useState(null);

  // ---------- 收藏夹状态 ----------
  const [favorites, setFavorites] = useState([]);
  const [cloudMode, setCloudMode] = useState(cloudEnabled);
  const [favLoading, setFavLoading] = useState(true);

  // ---------- 轻提示 ----------
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const textareaRef = useRef(null);
  const resultsRef = useRef(null);

  const favSet = useMemo(
    () => new Set(favorites.map((f) => f.style + '|' + f.content)),
    [favorites]
  );

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  // 页面打开时加载收藏
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { items, cloud } = await listFavorites();
        if (!alive) return;
        setFavorites(items);
        setCloudMode(cloud);
      } finally {
        if (alive) setFavLoading(false);
      }
    })();
    return () => {
      alive = false;
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  // ---------- 生成 ----------
  const applyResult = useCallback((data, fallback) => {
    setResult(data);
    setUsedFallback(Boolean(fallback));
    setError('');
    // 手机上结果在下方，生成后轻轻滚过去
    if (typeof window !== 'undefined' && window.innerWidth < 860) {
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }, []);

  const runGenerate = useCallback(
    async (seedValue) => {
      const trimmed = text.trim();
      if (!trimmed) {
        setError('先输入对方说的一句话吧');
        textareaRef.current?.focus();
        return;
      }
      if (trimmed.length > MAX_LEN) {
        setError(`最多输入 ${MAX_LEN} 个字哦`);
        return;
      }

      setLoading(true);
      setError('');
      setCopied(null);

      try {
        // 优先走 Vercel 云函数
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: trimmed, scene, seed: seedValue }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.ok) {
          applyResult(data, false);
        } else if (res.status === 400 && data && data.error) {
          setError(data.error);
        } else {
          throw new Error('接口返回异常');
        }
      } catch {
        // 接口不可用（比如本地没启动服务）——用同一套引擎在浏览器里直接生成
        applyResult(generate({ text: trimmed, scene, seed: seedValue }), true);
      } finally {
        setLoading(false);
      }
    },
    [text, scene, applyResult]
  );

  const handleRegenerate = () => {
    const next = seed + 1;
    setSeed(next);
    runGenerate(next);
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runGenerate(seed);
    }
  };

  // ---------- 复制 ----------
  const copyReply = async (content, key) => {
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(content);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      // 老浏览器 / http 环境下的兜底复制方式
      const ta = document.createElement('textarea');
      ta.value = content;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        ok = true;
      } catch {
        ok = false;
      }
      document.body.removeChild(ta);
    }
    if (ok) {
      setCopied(key);
      showToast('已复制，去粘贴吧');
      setTimeout(() => setCopied((cur) => (cur === key ? null : cur)), 1800);
    } else {
      showToast('复制失败，请长按文字手动复制');
    }
  };

  // ---------- 收藏 ----------
  const toggleFavorite = async (styleKey, content) => {
    const existing = favorites.find((f) => f.style === styleKey && f.content === content);

    // 已收藏 → 取消
    if (existing) {
      setFavorites((list) => list.filter((f) => f.id !== existing.id));
      await removeFavorite(existing.id);
      showToast('已取消收藏');
      return;
    }

    // 未收藏 → 先乐观更新界面，再写存储
    const tempId = 'temp-' + Date.now();
    const draft = {
      id: tempId,
      style: styleKey,
      content,
      intent: result?.intent || '',
      createdAt: new Date().toISOString(),
    };
    setFavorites((list) => [draft, ...list]);
    try {
      const { item, cloud } = await addFavorite({
        style: styleKey,
        content,
        intent: result?.intent || '',
      });
      setFavorites((list) => list.map((f) => (f.id === tempId ? item : f)));
      if (cloudEnabled && !cloud) {
        showToast('云端没存上，已先存到本地收藏夹');
      } else {
        showToast(cloud ? '已收藏到云端收藏夹' : '已收藏到本地收藏夹');
      }
    } catch {
      showToast('收藏失败，请稍后再试');
    }
  };

  const deleteFavorite = async (id) => {
    setFavorites((list) => list.filter((f) => f.id !== id));
    await removeFavorite(id);
    showToast('已删除这条收藏');
  };

  return (
    <section id="studio" className="section container">
      <div className="section-head">
        <p className="eyebrow">
          <span className="eyebrow-line" />
          REPLY GENERATOR
        </p>
        <h2>把对方的话，变成你的回复</h2>
        <p className="section-sub">三步：粘贴 → 确认场景 → 生成。四种风格各三条，挑一句最像你说的。</p>
      </div>

      <div className="studio-panel">
        {/* ========== 输入区 ========== */}
        <div className="composer">
          <div className="field-head">
            <label htmlFor="incoming">对方说</label>
            <span className="field-hint">Ctrl / ⌘ + Enter 快速生成</span>
          </div>

          <div className="textarea-wrap">
            <textarea
              id="incoming"
              ref={textareaRef}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError('');
              }}
              onKeyDown={handleKeyDown}
              maxLength={MAX_LEN}
              rows={3}
              placeholder="把对方发来的消息粘贴到这里，例如：在吗？怎么还不回我消息"
              aria-describedby="incoming-hint"
            />
            {text && (
              <button
                type="button"
                className="clear-btn"
                onClick={() => {
                  setText('');
                  textareaRef.current?.focus();
                }}
              >
                清空
              </button>
            )}
            <span className="char-count" aria-hidden="true">
              {text.length}/{MAX_LEN}
            </span>
          </div>
          <p id="incoming-hint" className="sr-only">
            最多输入 {MAX_LEN} 个字，按 Ctrl 加回车可以快速生成
          </p>

          <div className="examples">
            <span className="examples-label">不会写？点一句试试</span>
            <div className="examples-list">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  className="example-chip"
                  onClick={() => {
                    setText(ex);
                    textareaRef.current?.focus();
                  }}
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          <div className="scene-row">
            <span className="scene-label" id="scene-label">
              对方这句话更像 ——
            </span>
            <div className="scene-chips" role="group" aria-labelledby="scene-label">
              {SCENE_CHIPS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className={`scene-chip ${scene === c.key ? 'is-active' : ''}`}
                  aria-pressed={scene === c.key}
                  onClick={() => setScene(c.key)}
                >
                  <span aria-hidden="true">{c.emoji}</span> {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="composer-foot">
            <button
              type="button"
              className="btn btn-primary generate-btn"
              onClick={() => runGenerate(seed)}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true" /> 正在组织语言…
                </>
              ) : (
                <>
                  生成四种回复 <span aria-hidden="true">→</span>
                </>
              )}
            </button>
            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : (
              <p className="composer-note">结果只是参考，发之前按你们真实的关系改一两个字，会更像你。</p>
            )}
          </div>
        </div>

        {/* ========== 结果区 ========== */}
        {result && (
          <div className="results" ref={resultsRef}>
            <div className="results-head">
              <div className="intent-box">
                <span className="intent-pill">
                  <span aria-hidden="true">{result.intentEmoji}</span> 识别为：{result.intentLabel}
                </span>
                <p className="intent-advice">{result.advice}</p>
                {usedFallback && (
                  <p className="fallback-note">云端接口暂时没连上，已由浏览器本地引擎生成（内容完全一致）。</p>
                )}
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleRegenerate} disabled={loading}>
                <span aria-hidden="true">⟳</span> 换一批
              </button>
            </div>

            <div className="result-grid">
              {result.results.map((r) => {
                const meta = styleMeta(r.key);
                return (
                  <article
                    key={r.key}
                    className="style-card"
                    style={{
                      '--c': meta.color,
                      '--deep': meta.deep,
                      '--tint': meta.tint,
                      '--bd': meta.border,
                    }}
                  >
                    <header className="style-card-head">
                      <span className="style-emoji" aria-hidden="true">
                        {r.emoji}
                      </span>
                      <div>
                        <h3>
                          {r.name} <small>{r.en}</small>
                        </h3>
                        <p>{r.tagline}</p>
                      </div>
                    </header>

                    <ul className="reply-list">
                      {r.replies.map((reply, idx) => {
                        const key = r.key + '|' + reply;
                        const faved = favSet.has(key);
                        return (
                          <li key={idx} className="reply-item">
                            <p className="reply-text">{reply}</p>
                            <div className="reply-actions">
                              <button
                                type="button"
                                className={`icon-btn copy-btn ${copied === key ? 'is-done' : ''}`}
                                onClick={() => copyReply(reply, key)}
                                aria-label="复制这条回复"
                              >
                                {copied === key ? '已复制 ✓' : '复制'}
                              </button>
                              <button
                                type="button"
                                className={`icon-btn heart-btn ${faved ? 'is-fav' : ''}`}
                                onClick={() => toggleFavorite(r.key, reply)}
                                aria-pressed={faved}
                                aria-label={faved ? '取消收藏这条回复' : '收藏这条回复'}
                              >
                                <span aria-hidden="true">{faved ? '♥' : '♡'}</span> {faved ? '已收藏' : '收藏'}
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    <p className="style-tip">
                      <span>小贴士</span>
                      {r.tip}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ========== 收藏夹 ========== */}
      <div id="favorites" className="favorites">
        <div className="fav-head">
          <div>
            <h3>
              我的收藏 <span className="fav-count">{favorites.length}</span>
            </h3>
            <p>喜欢的句子点「收藏」放进来，下次直接从这里翻。</p>
          </div>
          <span className={`storage-badge ${cloudMode ? 'is-cloud' : ''}`}>
            {cloudMode ? '☁️ 已连接 Supabase 云端收藏' : '💾 本地收藏 · 配置 Supabase 后可云端同步'}
          </span>
        </div>

        {favLoading ? (
          <div className="fav-empty">
            <p>正在打开收藏夹…</p>
          </div>
        ) : favorites.length === 0 ? (
          <div className="fav-empty">
            <span className="fav-empty-icon" aria-hidden="true">
              ♡
            </span>
            <p>收藏夹还是空的</p>
            <small>生成回复后，点任意一条旁边的「收藏」，它就会出现在这里。</small>
          </div>
        ) : (
          <ul className="fav-list">
            {favorites.map((f) => {
              const meta = styleMeta(f.style);
              return (
                <li
                  key={f.id}
                  className="fav-item"
                  style={{ '--c': meta.color, '--tint': meta.tint, '--bd': meta.border }}
                >
                  <div className="fav-item-top">
                    <span className="fav-style">
                      {meta.emoji} {meta.name}
                    </span>
                    <span className="fav-time">{formatTime(f.createdAt)}</span>
                  </div>
                  <p className="fav-content">{f.content}</p>
                  <div className="fav-item-actions">
                    <button type="button" className="icon-btn copy-btn" onClick={() => copyReply(f.content, 'fav-' + f.id)}>
                      {copied === 'fav-' + f.id ? '已复制 ✓' : '复制'}
                    </button>
                    <button
                      type="button"
                      className="icon-btn delete-btn"
                      onClick={() => deleteFavorite(f.id)}
                      aria-label="删除这条收藏"
                    >
                      删除
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* 底部轻提示 */}
      <div className={`toast ${toast ? 'is-show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </section>
  );
}