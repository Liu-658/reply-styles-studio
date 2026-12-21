import Studio from '@/components/Studio';
import { STYLES } from '@/lib/engine';

const GITHUB_URL = 'https://github.com/Liu-658/reply-styles-studio';

// 首页右侧"聊天演示卡"里的四条示例回复
const HERO_SAMPLES = {
  gentle: '我在呢，别急呀～给我十分钟，弄完马上回你。',
  empathy: '等这么久肯定着急，换作是我也会一直盯着手机。',
  sharp: '在做了，别催。二十分钟后给你结果。',
  divert: '在路上了！对了，到了给你带杯奶茶？',
};

// "风格图鉴"里每种风格的一句示范
const GUIDE_SAMPLE = {
  gentle: '听起来你现在挺生气的，是我哪里没做好吗？你说说，我听着。',
  empathy: '你不是真的想吵架，而是希望被听见。好，我现在认真听。',
  sharp: '有事说事，别阴阳。哪件事让你不舒服，直接点出来。',
  divert: '好了好了，再吵下去咱俩都要饿了。先点个外卖，边吃边骂我？',
};

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <a className="logo" href="#top" aria-label="回话研究所 首页">
            <span className="logo-mark">回</span>
            <span className="logo-text">
              回话研究所
              <small>REPLY STUDIO</small>
            </span>
          </a>
          <nav className="nav" aria-label="页面导航">
            <a href="#studio">开始生成</a>
            <a href="#styles">风格图鉴</a>
            <a href="#favorites">我的收藏</a>
          </nav>
          <a className="gh-btn" href={GITHUB_URL} target="_blank" rel="noreferrer">
            GitHub <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>

      <main id="top">
        {/* ================= 首屏 ================= */}
        <section className="hero container">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-line" />
              回复风格实验室 · REPLY LAB
            </p>
            <h1>
              同一句话，
              <br />
              四种<span className="hl">回法</span>。
            </h1>
            <p className="lead">
              把对方的消息贴进来，按「温柔型 / 共情型 / 犀利型 / 转移话题型」四种风格各生成三条回复。
              每一种都写好了完整的句子，挑一句顺眼的，复制就能发。
            </p>
            <div className="hero-actions">
              <a className="btn btn-dark" href="#studio">
                去生成我的回复 <span aria-hidden="true">→</span>
              </a>
              <a className="btn btn-ghost" href="#styles">
                先看看四种风格
              </a>
            </div>
            <ul className="hero-meta" aria-label="数据概览">
              <li>
                <strong>4</strong>
                <span>种回复风格</span>
              </li>
              <li>
                <strong>11</strong>
                <span>类聊天场景</span>
              </li>
              <li>
                <strong>176</strong>
                <span>条现成话术</span>
              </li>
            </ul>
          </div>

          {/* 右侧：纯 CSS 画出来的聊天演示卡 */}
          <div className="hero-stage" aria-hidden="true">
            <div className="chat-card">
              <div className="chat-head">
                <span className="dot dot-r" />
                <span className="dot dot-y" />
                <span className="dot dot-g" />
                <span className="chat-title">对方发来一条消息</span>
              </div>
              <div className="bubble-in">在吗？怎么还不回我消息呀</div>
              <div className="mini-replies">
                {STYLES.map((s, i) => (
                  <div
                    key={s.key}
                    className="mini-reply"
                    style={{
                      '--c': s.color,
                      '--tint': s.tint,
                      '--bd': s.border,
                      animationDelay: `${0.2 + i * 0.12}s`,
                    }}
                  >
                    <span className="mini-tag">
                      {s.emoji} {s.name}
                    </span>
                    <p>{HERO_SAMPLES[s.key]}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="stage-sticker sticker-a">同一句话</div>
            <div className="stage-sticker sticker-b">四种回法 ✦</div>
          </div>
        </section>

        {/* ================= 生成器 + 收藏夹（客户端交互） ================= */}
        <Studio />

        {/* ================= 风格图鉴 ================= */}
        <section id="styles" className="section container">
          <div className="section-head">
            <p className="eyebrow">
              <span className="eyebrow-line" />
              STYLE GUIDE
            </p>
            <h2>四种风格，什么时候用？</h2>
            <p className="section-sub">没有哪种风格更高级，只有合不合适。看懂它们的脾气，再决定要不要发出去。</p>
          </div>

          <div className="guide-grid">
            {STYLES.map((s, i) => (
              <article
                key={s.key}
                className="guide-card"
                style={{ '--c': s.color, '--deep': s.deep, '--tint': s.tint, '--bd': s.border }}
              >
                <div className="guide-top">
                  <span className="guide-emoji">{s.emoji}</span>
                  <span className="guide-no">0{i + 1}</span>
                </div>
                <p className="guide-en">{s.en}</p>
                <h3>{s.name}</h3>
                <p className="guide-tagline">「{s.tagline}」</p>
                <p className="guide-desc">{s.desc}</p>
                <div className="guide-fit">
                  {s.fit.map((f) => (
                    <span key={f} className="fit-chip">
                      {f}
                    </span>
                  ))}
                </div>
                <div className="guide-sample">
                  <span className="guide-sample-label">示范 · 被对方指责时</span>
                  <p>{GUIDE_SAMPLE[s.key]}</p>
                </div>
                <p className="guide-avoid">
                  <strong>别踩雷</strong>
                  {s.avoid}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* ================= 技术栈 ================= */}
        <section className="section container stack-wrap">
          <div className="stack">
            <div className="section-head stack-head">
              <p className="eyebrow">
                <span className="eyebrow-line" />
                HOW IT WORKS
              </p>
              <h2>这个网站是怎么跑起来的？</h2>
              <p className="section-sub">一个标准的「前端 + Serverless 接口 + 云数据库」小项目，全部部署在免费额度里。</p>
            </div>
            <ol className="stack-steps">
              <li>
                <span className="stack-no">01</span>
                <h3>Next.js 前端</h3>
                <p>页面、样式和交互都在 <code>app/</code> 与 <code>components/</code> 里，由 Vercel 自动构建并托管。</p>
              </li>
              <li>
                <span className="stack-no">02</span>
                <h3>Vercel 接口</h3>
                <p>每次点「生成」，浏览器都会请求 <code>POST /api/generate</code>，由云函数识别意图并挑出话术。</p>
              </li>
              <li>
                <span className="stack-no">03</span>
                <h3>Supabase 收藏夹</h3>
                <p>点 ♥ 收藏的句子存进 <code>saved_replies</code> 表，按匿名设备号隔离开，换设备也能保留。</p>
              </li>
            </ol>
            <div className="stack-badges" aria-label="技术栈">
              <span>GitHub</span>
              <span>Next.js 14</span>
              <span>Vercel</span>
              <span>Supabase</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <span className="logo-mark">回</span>
            <div>
              <p>回话研究所</p>
              <small>同一句话，四种回法。好好说话，也好好做自己。</small>
            </div>
          </div>
          <div className="footer-links">
            <a href="#studio">开始生成</a>
            <a href="#styles">风格图鉴</a>
            <a href="#favorites">我的收藏</a>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              源码仓库 ↗
            </a>
          </div>
        </div>
        <div className="container footer-copy">
          <span>© {new Date().getFullYear()} 回话研究所 · Reply Studio</span>
          <span>话术只是参考，真心才是必杀技。</span>
        </div>
      </footer>
    </>
  );
}