export const locales = ["zh-CN", "en"] as const;
export type Locale = (typeof locales)[number];

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

export const copy = {
  "zh-CN": {
    product: "艾伦云储存", nav: ["产品", "安全", "API"], signIn: "登录", start: "免费开始",
    eyebrow: "你的文件，始终在手边", hero: "存储一切，\n保持从容。", subtitle: "一个为速度、隐私与美感打造的云端空间。轻松上传、分享，并通过强大的 API 连接你的工作流。",
    cta: "创建你的空间", demo: "查看控制台", private: "默认私密", privateDesc: "端到端权限控制，所有下载链接均有时效。", fast: "直传，更快", fastDesc: "文件直达对象存储，不经过应用服务器中转。", api: "生而开放", apiDesc: "稳定的 REST API 与细粒度访问密钥。",
    dashboard: "总览", files: "所有文件", shared: "分享链接", developer: "开发者", settings: "设置", recent: "最近文件", storage: "存储空间", upload: "上传文件", search: "搜索文件", empty: "这里还没有文件", emptyHint: "拖放文件到这里，或点击上传按钮。", used: "已使用", of: "共", welcome: "早上好", quick: "你的空间一切正常。", activity: "近期活动", apiKeys: "API 密钥", documentation: "API 文档", theme: "外观", language: "语言", light: "浅色", dark: "深色", system: "跟随系统", logout: "退出登录", loginTitle: "欢迎回来", registerTitle: "创建你的空间", email: "邮箱", password: "密码", name: "姓名", continue: "继续", noAccount: "还没有账号？", hasAccount: "已有账号？", registering: "注册", loggingIn: "登录", secure: "安全、私密，属于你的云端空间。", back: "返回首页", allTypes: "全部类型", modified: "修改时间", size: "大小", status: "状态", ready: "可用", copyLink: "复制链接", newKey: "新建密钥", noKeys: "创建 API 密钥，将艾伦云储存接入你的应用。"
  },
  en: {
    product: "Allen Cloud Storage", nav: ["Product", "Security", "API"], signIn: "Sign in", start: "Start free",
    eyebrow: "Your files, always within reach", hero: "Store everything.\nStay effortless.", subtitle: "A cloud space designed for speed, privacy, and beauty. Upload, share, and connect your workflow through a powerful API.",
    cta: "Create your space", demo: "View dashboard", private: "Private by default", privateDesc: "End-to-end access controls with expiring download links.", fast: "Direct and fast", fastDesc: "Files move directly to object storage, never through the app server.", api: "Open by design", apiDesc: "A stable REST API with scoped access keys.",
    dashboard: "Overview", files: "All files", shared: "Share links", developer: "Developer", settings: "Settings", recent: "Recent files", storage: "Storage", upload: "Upload files", search: "Search files", empty: "No files here yet", emptyHint: "Drop files here, or choose Upload files.", used: "used", of: "of", welcome: "Good morning", quick: "Everything in your space looks good.", activity: "Recent activity", apiKeys: "API keys", documentation: "API docs", theme: "Appearance", language: "Language", light: "Light", dark: "Dark", system: "System", logout: "Sign out", loginTitle: "Welcome back", registerTitle: "Create your space", email: "Email", password: "Password", name: "Name", continue: "Continue", noAccount: "New to Allen Cloud Storage?", hasAccount: "Already have an account?", registering: "Create account", loggingIn: "Sign in", secure: "Secure, private, and entirely yours.", back: "Back home", allTypes: "All types", modified: "Modified", size: "Size", status: "Status", ready: "Ready", copyLink: "Copy link", newKey: "New key", noKeys: "Create an API key to connect Allen Cloud Storage to your apps."
  }
} as const;