# Coze Skill Scraper | 扣子技能商店采集助手

[English](#english) | [中文](#中文)

---

## 中文

本项目是一个用于**从 Coze (coze.cn / coze.com) 技能商店批量导出技能条目**的 Chrome 浏览器扩展程序。

### ✨ 核心功能
*   **虚拟列表支持 (Virtual List Support)**：完美解决 Coze 动态加载技术带来的“只能抓到前30条”的问题。
*   **地毯式抓取引擎**：通过模拟真实用户滚动和点击，确保抓取 100% 的商店内容（如：某分类下的全部 150+ 条目）。
*   **去重追踪**：内置智能记忆系统，保证抓取过程中不漏抓、不重抓。
*   **一键导出 CSV**：双语表头支持，方便后续数据分析。
*   **高稳定性**：内置三倍重试点击逻辑，应对网络延迟导致的弹窗失败。

### 🚀 快速开始
1.  下载本项目代码。
2.  打开 Chrome 浏览器，进入 `chrome://extensions/`。
3.  开启右上角的“开发者模式”。
4.  点击“加载已解压的扩展程序”，选择项目文件夹。
5.  打开 [Coze 技能商店](https://www.coze.cn/store/skills)。
6.  点击浏览器工具栏中的插件图标，开启侧边栏，点击“开始抓取”。

### ⚠️ 免责声明
本工具仅供学习研究使用。使用者应遵守 [Coze 服务协议](https://www.coze.cn/terms) 及相关法律法规。不对因使用该工具导致的数据泄露或账号被封等后果负责。

---

## English

A powerful Chrome Extension to batch export skill entries from the **Coze Skill Store (coze.cn / coze.com)**.

### ✨ Key Features
*   **Virtual List Support**: Successfully overcomes the DOM-recycling hurdle to capture every single item (150+ items).
*   **Aggressive Scrape Engine**: Simulates realistic user interactions (scroll, hover, click) to ensure dialog triggers.
*   **Smart Deduplication**: Built-in tracking system to prevent duplicates while navigating virtual containers.
*   **One-Click CSV Export**: Structured data export for easy analysis.
*   **High Reliability**: Built-in 3x retry logic for opening detail dialogs under poor network conditions.

### 🚀 Installation
1.  Clone/Download this repository.
2.  Open Chrome and navigate to `chrome://extensions/`.
3.  Enable "Developer Mode" in the top right.
4.  Click "Load unpacked" and select the project folder.
5.  Go to the [Coze Skill Store](https://www.coze.cn/store/skills).
6.  Open the extension side panel and hit "Start Scraping".

### ⚖️ License
[MIT License](LICENSE)
