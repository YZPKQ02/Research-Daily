# Research Daily

面向计算机视觉和多模态大模型研究者的每日文献阅读自动化项目。用户配置研究方向后，脚本会追踪最新论文，覆盖 arXiv、OpenAlex、Crossref 以及可被这些索引检索到的计算机顶会和顶刊记录，提取题名、作者、来源、摘要、稳定链接和可用主图，并把精选结果发送到邮箱。

## 默认方向

`config.example.json` 已预设为计算机方向，重点关注：

- 图像生成、文生图、扩散模型
- 视频生成、文生视频、运动生成
- 3D 生成、文生 3D、NeRF、Gaussian Splatting
- 多模态大模型、视觉语言模型、视觉指令微调
- 视觉基础模型和生成式评测基准

## 来源覆盖

项目不是只检索 arXiv。默认会从 `arxiv`、`openalex`、`crossref` 拉取候选，并在检索词和评分里加入计算机顶会/顶刊信号。

默认顶会包括：CVPR、ICCV、ECCV、NeurIPS、ICML、ICLR、AAAI、IJCAI、ACM Multimedia、SIGGRAPH、SIGGRAPH Asia。

默认顶刊包括：TPAMI、IJCV、TIP、TMM、ACM TOG、TVCG。

这些 venue 可在 `researchProfile.venueSources` 中自行增删。

## 功能

- 多来源检索近期文献：arXiv、OpenAlex、Crossref
- 按 DOI、arXiv ID、OpenAlex ID 和规范化标题去重
- 用六维评分筛选候选论文：主题匹配、方法价值、来源质量、网络相关性、应用价值、归档价值
- 对计算机顶会顶刊给予来源质量加权
- 自动标注任务类型：Image generation、Video generation、3D generation、Multimodal LLM 等
- 抽取摘要和主图：arXiv 优先尝试 ar5iv 首图，其他论文尝试 DOI 页面 `og:image`
- 生成 HTML 邮件日报
- 可选归档每日 JSON 和 HTML 结果

## 快速开始

1. 安装 Node.js 18 或更高版本。
2. 复制配置：

```powershell
Copy-Item config.example.json config.json
```

3. 编辑 `config.json`，填入邮箱 SMTP 配置，并按自己的研究方向调整 `keywords`、`subtopics`、`venueSources`。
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
- `researchProfile.excludeKeywords`：排除明显无关主题。
- `researchProfile.importantAuthorsOrOrgs`：关注作者、机构或公司，用于网络相关性评分。
- `search.lookbackDays`：检索最近多少天的论文。
- `search.candidatePoolSize`：粗筛候选池大小。
- `search.finalSelectionCount`：日报最终篇数。
- `smtp`：SMTP 服务器配置。建议使用邮箱服务商提供的应用专用密码。

## 注意

顶会顶刊检索依赖 OpenAlex/Crossref 对会议论文集、期刊和 DOI 的索引质量。arXiv 预印本通常更快，会议/期刊记录通常更规范；两者会在去重后合并。主图抽取依赖论文页面是否开放机器访问，若页面没有 `og:image` 或 ar5iv 未生成 HTML，邮件会显示“未找到可用主图”，但摘要和链接仍会发送。
