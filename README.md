# AI 职引 · Web/App 版

原微信小程序「AI 赋能职业发展和面试指导」的 Web 版,用 **Next.js 全栈 + localStorage + 腾讯 EdgeOne Pages** 实现,可通过 WebView 封装成手机 App。

## 目录

```
ai-career-web/
├── app/
│   ├── layout.jsx            # 全局布局 + 底部 tabbar
│   ├── globals.css           # 全局样式
│   ├── page.jsx              # 首页
│   ├── profile/              # 个人中心(合并原 login + profile)
│   ├── job/                  # 岗位录入 + AI 技能分析
│   ├── skill/                # 技能自评
│   ├── resume/               # AI 简历(生成 + 可视化编辑)
│   ├── interview/            # 模拟面试(文字)
│   ├── match/                # 人岗匹配 + 差距分析 + 导出
│   └── api/                  # 服务端 API(DeepSeek 逻辑)
│       ├── analyze-job/      # 岗位技能分析
│       ├── gen-resume/       # 简历生成
│       ├── interview-question/ # 面试提问
│       ├── interview-report/  # 面试报告
│       └── match/            # 人岗匹配 + 差距路径
├── components/TabBar.jsx
├── lib/
│   ├── api.js                # 前端请求 + toast
│   ├── store.js              # 数据层(localStorage)
│   └── llm.js                # 服务端 DeepSeek 调用
└── .env.example
```

## 与原小程序的对应关系

| 原小程序 | Web 版 |
|---|---|
| `wx.cloud.callFunction` | `fetch('/api/xxx')` |
| `getWXContext().OPENID` | localStorage 设备 UUID |
| 云数据库 6 集合 | `lib/store.js` localStorage |
| 12 个云函数 | 5 个 `/api/*` 路由(AI 逻辑原样平移) |
| WXML/WXSS | React 组件 + CSS |

## 本地运行

```bash
cd ai-career-web
npm install
cp .env.example .env.local   # 填入你的 DeepSeek Key
npm run dev
# 打开 http://localhost:3000
```

## 部署到腾讯 EdgeOne Pages

见 [docs/部署说明.md](docs/部署说明.md)。

## 说明

- **数据在本地 localStorage**,单机演示;若需多用户共享,把 `lib/store.js` 换成 Supabase 即可(函数签名不变)。
- **AI 密钥只存在服务端**(`/api/*` 路由),前端拿不到,与原小程序「云函数内调 AI」的隔离一致。
- 模拟面试为**文字版**;语音可用浏览器 `speechSynthesis` 播放问题作为增强,不依赖腾讯云密钥。
