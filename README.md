# Research Daily

面向计算机视觉生成、多模态大模型和相关 AI 研究者的每日文献监控项目。配置研究方向后，脚本会从 arXiv、OpenAlex、Crossref、CVF Open Access、OpenReview 等来源检索近期论文，去重、评分、补充项目链接、抓取论文主图/框架图，并生成邮件日报、静态 Dashboard 和每日归档。

## 功能亮点

- 多来源检索近期文献：`arxiv`、`openalex`、`crossref`、`cvf`、`openreview`
- 按 DOI、arXiv ID、OpenAlex ID 和规范化标题去重
- 六维评分：主题匹配、方法价值、来源质量、网络相关性、应用价值、归档价值
- 自动标注任务类型：Image generation、Video generation、3D generation、Multimodal LLM 等
- 自动解析 project page、GitHub repo、demo、dataset 等开放产物链接
- 自动生成结构化精读字段：问题、方法、证据、局限、研究价值
- 每篇文献的说明块使用不同视觉风格，方便快速扫读
- 支持中文/英文界面切换：`digest.language` 可设为 `zh` 或 `en`
- 尽量展示作者单位：优先来自 OpenAlex、Crossref、arXiv、OpenReview 元数据
- 优先从 arXiv 官方 HTML 抓取论文框架图；抓不到真实论文图时自动省略图片区域
- 生成 HTML 邮件日报、静态 Dashboard 和每日 JSON/HTML 归档
- 支持本地反馈加权：like、read_later、skip、偏好关键词、关注作者/机构

## 部署效果预览

![Research Daily deployment preview](docs/deployment-preview.svg)

## Email Content Guide

The top of each email includes a compact visual guide so readers know what the digest contains before reading every paper:

| Card | What it tells the reader |
| --- | --- |
| Trend snapshot | Whether recent runs are shifting toward specific tasks or reading priorities. |
| Selected papers | How many papers made it into the final digest after scoring and feedback ranking. |
| Reading insights | How many papers include structured problem, method, evidence, limitation, and research-value notes. |
| Author affiliations | How many institution entries were found from source metadata or arXiv HTML. |
| Paper figures | How many reliable paper figures were embedded. Captions are omitted to avoid encoding noise. |
| Links and archive | How many papers expose project pages, GitHub repositories, demos, datasets, dashboard links, or archive entries. |

## Star History

<a href="https://www.star-history.com/?type=date&repos=YZPKQ02%2FResearch-Daily">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=YZPKQ02/Research-Daily&type=date&theme=dark&legend=top-left&sealed_token=nukAd1LVE9QobHJmqrJploWpPW6zxwgtwCk73E_z4gMWwTkqfyUNEHhk9QXFUyModzHEYwTzWh29Ky1HlhdDE_IrzxppIOqE6prrUYUhPf3WpcwIx1SEzg" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=YZPKQ02/Research-Daily&type=date&legend=top-left&sealed_token=nukAd1LVE9QobHJmqrJploWpPW6zxwgtwCk73E_z4gMWwTkqfyUNEHhk9QXFUyModzHEYwTzWh29Ky1HlhdDE_IrzxppIOqE6prrUYUhPf3WpcwIx1SEzg" />
   <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=YZPKQ02/Research-Daily&type=date&legend=top-left&sealed_token=nukAd1LVE9QobHJmqrJploWpPW6zxwgtwCk73E_z4gMWwTkqfyUNEHhk9QXFUyModzHEYwTzWh29Ky1HlhdDE_IrzxppIOqE6prrUYUhPf3WpcwIx1SEzg" />
 </picture>
</a>

一次 dry-run 或正式运行后，项目会生成这些可查看产物：

| 产物 | 默认位置 | 用途 |
| --- | --- | --- |
| 邮件日报 HTML | `data/archive/YYYY-MM-DD.html` | 与发送到邮箱的日报内容一致，可本地复查 |
| 结构化归档 JSON | `data/archive/YYYY-MM-DD.json` | 保存精选文献、评分、作者单位、图片链接等结构化数据 |
| 静态 Dashboard | `data/dashboard/index.html` | 浏览最近趋势、精选文献和阅读优先级 |
| 趋势历史 | `data/trends.json` | 记录历次运行的任务方向、来源、优先级分布 |

日报中的单篇文献会呈现为：

```text
#1 Paper Title
来源 / 年份 / 作者 / 评分
作者单位: Author A: Lab A; Author B: Lab B

推荐理由: ...
问题: ...
方法: ...
证据: ...
局限: ...
研究价值: ...
摘要: ...
论文图: 若能抓到真实 figure 则展示，否则省略
```

## 快速开始

1. 安装 Node.js 18 或更高版本。

2. 复制配置文件：

```powershell
Copy-Item config.example.json config.json
```

3. 编辑 `config.json`，填写 SMTP 配置，并按自己的研究方向调整 `keywords`、`subtopics`、`venueSources` 和 `sourceOptions`。

4. 试运行，不发送邮件：

```powershell
npm.cmd start -- --config config.json --dry-run
```

5. 正式发送邮件：

```powershell
npm.cmd start -- --config config.json
```

## 配置说明

- `researchProfile.field`：研究领域，会出现在邮件标题和评分上下文中。
- `researchProfile.keywords`：检索关键词，建议加入同义表达，例如 `text-to-image`、`diffusion model`、`VLM`。
- `researchProfile.subtopics`：任务方向，用于评分和日报标签。
- `researchProfile.venueSources`：顶会顶刊及别名，用于检索扩展和来源质量评分。
- `sourceOptions.cvfOpenAccess.events`：CVF Open Access 会议页面列表。
- `sourceOptions.openReview.venues`：OpenReview 会议投稿 invitation 列表。
- `researchProfile.excludeKeywords`：排除明显无关主题。
- `researchProfile.importantAuthorsOrOrgs`：关注作者、机构或公司，用于网络相关性评分。
- `search.lookbackDays`：检索最近多少天的论文。
- `search.candidatePoolSize`：粗筛候选池大小。
- `search.finalSelectionCount`：日报最终展示篇数。
- `digest.language`：输出界面语言，支持 `zh` 和 `en`。
- `feedback.path`：本地兴趣反馈文件，首次运行会自动创建模板。
- `trends.path`：历史趋势 JSON 文件。
- `dashboard.path`：静态 Dashboard 输出目录。
- `smtp`：SMTP 服务配置。建议使用邮箱服务商提供的应用专用密码。

## 中/英切换

在 `config.json` 中设置：

```json
{
  "digest": {
    "language": "zh"
  }
}
```

切换到英文：

```json
{
  "digest": {
    "language": "en"
  }
}
```

## 定时运行

Windows 任务计划程序示例：

```powershell
$action = New-ScheduledTaskAction -Execute "node" -Argument "D:\MyCodex\Research-Daily\src\index.js --config D:\MyCodex\Research-Daily\config.json"
$trigger = New-ScheduledTaskTrigger -Daily -At 8:30am
Register-ScheduledTask -TaskName "Research Daily Literature Digest" -Action $action -Trigger $trigger -Description "Send daily literature digest email"
```

## 本地反馈加权

首次运行后会生成 `data/feedback.json`，可手动编辑：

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

CVF、OpenReview、项目页、GitHub 和论文图片解析都采用可降级策略：某个站点不可访问、接口限流或页面结构变化时，只会跳过该来源或该字段，不会中断整封日报。
