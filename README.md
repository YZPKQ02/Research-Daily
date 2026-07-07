# Research Daily

面向科研工作者的每日文献阅读自动化项目。用户提供研究领域和关键词后，脚本会追踪最新论文，提取题名、作者、来源、摘要、稳定链接和可用主图，并把精选结果发送到邮箱。

## 功能

- 从 arXiv、OpenAlex、Crossref 检索近期文献
- 按 DOI、arXiv ID、OpenAlex ID 和规范化标题去重
- 用六维评分筛选候选论文：主题匹配、方法价值、来源质量、网络相关性、应用价值、归档价值
- 抽取摘要和主图：arXiv 优先尝试 ar5iv 首图，其他论文尝试 DOI 页面 `og:image`
- 生成 HTML 邮件日报
- 可选归档每日 JSON 和 HTML 结果

## 快速开始

1. 安装 Node.js 18 或更高版本。
2. 复制配置：

```powershell
Copy-Item config.example.json config.json
```

3. 编辑 `config.json`，填入研究方向、关键词、SMTP 邮箱配置。
4. 试运行：

```powershell
npm start -- --config config.json --dry-run
```

5. 发送邮件：

```powershell
npm start -- --config config.json
```

## 定时运行

Windows 任务计划程序示例：

```powershell
$action = New-ScheduledTaskAction -Execute "node" -Argument "D:\MyCodex\Research-Daily\src\index.js --config D:\MyCodex\Research-Daily\config.json"
$trigger = New-ScheduledTaskTrigger -Daily -At 8:30am
Register-ScheduledTask -TaskName "Research Daily Literature Digest" -Action $action -Trigger $trigger -Description "Send daily literature digest email"
```

## 配置说明

- `researchProfile.field`：研究领域，会出现在邮件标题和评分上下文中。
- `researchProfile.keywords`：检索关键词，建议中英文或同义表达都写入。
- `researchProfile.excludeKeywords`：排除明显无关主题。
- `researchProfile.importantAuthorsOrOrgs`：关注作者、机构或公司，用于网络相关性评分。
- `search.lookbackDays`：检索最近多少天的论文。
- `search.candidatePoolSize`：粗筛候选池大小。
- `search.finalSelectionCount`：日报最终篇数。
- `smtp`：SMTP 服务器配置。建议使用邮箱服务商提供的应用专用密码。

## 注意

主图抽取依赖论文页面是否开放机器访问。若页面没有 `og:image` 或 ar5iv 未生成 HTML，邮件会显示“未找到可用主图”，但摘要和链接仍会发送。
