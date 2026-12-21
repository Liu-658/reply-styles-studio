import './globals.css';

export const metadata = {
  title: '回话研究所 · 同一句话，四种回法',
  description:
    '把对方的消息贴进来，自动生成温柔型、共情型、犀利型、转移话题型四种风格的回复，每种三条，复制就能发。',
  keywords: ['回复风格', '高情商回复', '聊天话术', '温柔型', '共情型', '犀利型', '转移话题型'],
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FAF5EC',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}