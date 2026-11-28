# sing-ui

WinBox 与 OpenWrt Sing WebUI 共用的前端。`0.1.0` 提供浏览器预览、模拟宿主和可接入真实宿主的 `FrontendApp`。WinBox Windows 程序是下一阶段的交付目标。

## 本地运行

需要 Node.js 22.18+ 和 pnpm 11.25.0。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开终端显示的地址，默认端口为 `5173`。

| 参数 | 用途 |
| --- | --- |
| `?view=compare`、`?view=desktop`、`?view=web` | 演示界面，可切换待机、运行和失败场景 |
| `?product=desktop`、`?product=web` | 单宿主产品界面，使用与演示相同的组件和模拟适配器 |

```sh
pnpm test     # 模拟状态与配置校验
pnpm build    # TypeScript 检查 + 生成 dist/
pnpm preview  # 本地打开生产构建
```

## 试用路径

1. 在「并排对照」中分别启动两端。观察状态卡展开、配置卡收起，以及全宽 Start / 启动按钮缩到中间并切为红色 Stop / 停止。
2. 在 OpenWrt 切换「按配置」「常用端口」「全部端口」。常用端口沿用 Linux 模板的 20 个 TCP 端口和 UDP 443、8443。全部端口参与分流，后续由现有路由规则决定流向。
3. 打开远程配置，保存示例 HTTPS 地址，再执行一次更新。「配置更新失败」场景下，首次更新会返回校验错误并保留上次成功记录，重试可成功。
4. 用「启动失败」或「状态不可用」场景验证失败反馈和恢复。点击标题栏齿轮查看各宿主的设置，切换深色和浅色，试用 Tab、方向键和 Escape。
5. 在 OpenWrt 设置里关闭「sing-box 开机启动」，确认「启动延迟」隐藏。两项默认开启，延迟暂定 30 秒。关闭延迟后，下次开机时立即启动核心。「关于」显示平台和前端版本。
6. 点击配置卡上的 `</>` 按钮预览示例配置。在弹窗中点「打开本地文件」可查看自己的 JSON 文件。文件只在浏览器内读取，关闭弹窗后恢复示例。
7. 在「设置 → 外观 → 界面语言」切换简体中文或 English。两端界面和操作反馈即时更新，刷新后保留选择。「产品默认」使用 WinBox 英文、OpenWrt 简体中文。
8. 在「设置 → 外观 → 配色」选择粉色、紫色或蓝色。三种强调色取自 Catppuccin Mocha，均可搭配深色和浅色。网页默认蓝色深色，并保存用户选择的明暗和配色。 [Catppuccin 色板](https://catppuccin.com/palette/)
9. 在 WinBox 的配置管理中添加、选择、编辑和删除档案。在 OpenWrt 更新成功后打开远程配置，试用「恢复上一版」。演示菜单可切到「缺少配置」或「恢复失败」验证处理流程。

服务操作及流量、日志、版本数据由模拟适配器提供。切换演示场景或刷新会重置模拟宿主状态。

## 开发文档

- [开发计划](DEVELOPMENT_PLAN.md) 记录当前阶段、Windows 构建与 UI 验收顺序，以及 OpenWrt 和 Linux 的后续范围。
- [前端宿主接入](FRONTEND_HOST.md) 说明 `FrontendHost` 契约、WinBox Tauri 适配和 Mica。界面原型保存在 [设计稿](design/winbox-ui-concept.html)。

## 设计基准

以 WinBox `3af7d1e9` 为视觉和动效基准。项目复用其 Fluent UI v9 主题、Fluent Presence、弹窗实现、流量组件和窗口图标，沿用 Windows 应用规范的 Segoe UI 字体族、语义颜色、键盘焦点和减少动态效果。浏览器使用不透明背景，Windows 宿主可启用原生 Mica。 [WinBox 源码基准](https://github.com/Leovikii/WinBox/tree/3af7d1e9f33b5a9a6e63416bb2cac9a830891ccf) · [Windows 应用设计](https://learn.microsoft.com/en-us/windows/apps/design/) · [Mica](https://learn.microsoft.com/en-us/windows/apps/design/style/mica) · [Fluent UI React v9](https://fluent2.microsoft.design/get-started/develop)

| 行为 | 设计基准 |
| --- | --- |
| 启停 | 四张卡的顺序固定。状态卡和配置卡在 58 px 与 138 px 之间切换，行高、主按钮的宽度和位置使用 WinBox 的 333 ms 曲线 |
| Mode 和端口 | 选中块滑动 250 ms。WinBox 使用 Proxy / TUN / Mixed，OpenWrt 使用按配置 / 常用端口 / 全部端口 |
| 设置和弹窗 | 设置继承 WinBox 页面入场。「启动延迟」仅随开机启动开关展开 250 ms 或收起 167 ms。弹窗使用 250 / 167 ms 缩放和淡入淡出 |
| 自适应 | 参考桌面窗口 400 × 720 px。网页共用卡片与状态，按可用宽度调整控件和间距。遵循系统主题和减少动态效果设置 |

WinBox 与 Catppuccin 色板的 MIT 声明见 [WinBox-MIT.txt](LICENSES/WinBox-MIT.txt) 和 [Catppuccin-MIT.txt](LICENSES/Catppuccin-MIT.txt)。根目录保留当前项目的 GPL v3 许可文本。
