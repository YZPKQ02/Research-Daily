# Research Daily

面向计算机视觉和多模态大模型研究者的每日文献阅读自动化项目。用户配置研究方向后，脚本会追踪最新论文，覆盖 arXiv、OpenAlex、Crossref、CVF Open Access、OpenReview，以及可被通用索引检索到的计算机顶会和顶刊记录，提取题名、作者、来源、摘要、稳定链接、可用主图、项目页和代码链接，并把精选结果发送到邮箱。

## 默认方向

`config.example.json` 已预设为计算机方向，重点关注：

- 图像生成、文生图、扩散模型
- 视频生成、文生视频、运动生成
- 3D 生成、文生 3D、NeRF、Gaussian Splatting
- 多模态大模型、视觉语言模型、视觉指令微调
- 视觉基础模型和生成式评测基准

## 来源覆盖

项目不是只检索 arXiv。默认会从 `arxiv`、`openalex`、`crossref`、`cvf`、`openreview` 拉取候选，并在检索词和评分里加入计算机顶会/顶刊信号。

默认顶会包括：CVPR、ICCV、ECCV、NeurIPS、ICML、ICLR、AAAI、IJCAI、ACM Multimedia、SIGGRAPH、SIGGRAPH Asia。

默认顶刊包括：TPAMI、IJCV、TIP、TMM、ACM TOG、TVCG。

这些 venue 可在 `researchProfile.venueSources` 中自行增删。CVF 和 OpenReview 的具体会议入口可在 `sourceOptions` 中配置。

## 功能

- 多来源检索近期文献：arXiv、OpenAlex、Crossref、CVF Open Access、OpenReview
- 按 DOI、arXiv ID、OpenAlex ID 和规范化标题去重
- 用六维评分筛选候选论文：主题匹配、方法价值、来源质量、网络相关性、应用价值、归档价值
- 对计算机顶会顶刊给予来源质量加权
- 自动标注任务类型：Image generation、Video generation、3D generation、Multimodal LLM 等
- 自动解析 project page、GitHub repo、demo、dataset 等开放产物链接
- 自动给出 `Read today`、`Skim soon`、`Track artifacts`、`Defer` 阅读优先级
- 自动生成结构化精读字段：问题、方法、证据、局限、研究价值
- 维护历史趋势：近 7 次任务、来源、venue、阅读优先级分布
- 支持本地反馈加权：like、read_later、skip、偏好关键词和关注作者机构
- 生成静态 Dashboard：`data/dashboard/index.html`
- 抽取摘要和主图：arXiv 优先尝试 ar5iv 首图，其他论文尝试 DOI 页面 `og:image`
- 生成 HTML 邮件日报
- 可选归档每日 JSON 和 HTML 结果

## 快速开始

1. 安装 Node.js 18 或更高版本。
2. 复制配置：

```powershell
Copy-Item config.example.json config.json
```

3. 编辑 `config.json`，填入邮箱 SMTP 配置，并按自己的研究方向调整 `keywords`、`subtopics`、`venueSources` 和 `sourceOptions`。
4. 试运行：

```powershell
npm.cmd start -- --config config.json --dry-run
```

5. 发送邮件：

```powershell
npm.cmd start -- --config config.json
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
- `researchProfile.keywords`：检索关键词，建议加入同义表达，例如 text-to-image、diffusion model、VLM。
- `researchProfile.subtopics`：任务方向，用于评分和日报标签。
- `researchProfile.venueSources`：顶会顶刊及别名，用于检索扩展和来源质量评分。
- `sourceOptions.cvfOpenAccess.events`：CVF Open Access 会议页面列表。
- `sourceOptions.openReview.venues`：OpenReview 会议投稿 invitation 列表。
- `researchProfile.excludeKeywords`：排除明显无关主题。
- `researchProfile.importantAuthorsOrOrgs`：关注作者、机构或公司，用于网络相关性评分。
- `search.lookbackDays`：检索最近多少天的论文。
- `search.candidatePoolSize`：粗筛候选池大小。
- `search.finalSelectionCount`：日报最终篇数。
- `feedback.path`：本地兴趣反馈文件。首次运行会自动创建模板。
- `trends.path`：历史趋势 JSON 文件。
- `dashboard.path`：静态 Dashboard 输出目录。
- `smtp`：SMTP 服务器配置。建议使用邮箱服务商提供的应用专用密码。

## 反馈加权

首次运行后会生成 `data/feedback.json`。可以手动编辑：

```json
{
  "likedKeywords": ["video generation", "Gaussian splatting"],
  "skippedKeywords": ["medical image segmentation"],
  "trackedAuthorsOrOrgs": ["NVIDIA", "Google DeepMind"],
  "papers": {
    "example normalized title": { "action": "like" }
  }
}
```

`action` 支持 `like`、`read_later`、`skip`。反馈不会改变六维原始分数，只会在排序时添加可追踪的 `feedbackAdjustment`。

## 注意

CVF/OpenReview、项目页、GitHub 和主图解析都采用可降级策略：某个站点不可访问或页面结构变化时，只会跳过该来源或该字段，不会中断整封日报。顶会顶刊检索依赖来源页面和通用索引质量；arXiv 预印本通常更快，会议/期刊记录通常更规范，两者会在去重后合并。
