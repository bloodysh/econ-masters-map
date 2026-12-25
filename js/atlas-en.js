// English interface for IELTS Atlas (whose UI is Chinese-only).
// scripts/setup-ielts-atlas.sh adds this as the first script of every Atlas page, so it can
// translate text as the app renders it. Answer explanations and anything not in the dictionary
// go through Chrome's built-in on-device translator when the browser supports it.
(function () {
  "use strict";

  const NEEDS_WORK = /[\u3400-\u9fff\u3000-\u303f\uff01-\uff1f]/;
  const HAN = /[\u3400-\u9fff]/;
  const ATTRS = ["placeholder", "title", "aria-label", "data-tooltip", "alt"];
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE"]);
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const plural = (n, word) => `${n} ${word}${Number(n) === 1 ? "" : "s"}`;

  const DICT = {
    // Navigation and overview
    "系统就绪": "System ready",
    "系统准备就绪": "System ready",
    "系统初始化完成": "System ready",
    "系统初始化": "Starting up",
    "系统初始化中...": "Starting up...",
    "项目仅授权ZYZ Reading Walks 提供分发，小红书号：276752989": "Distribution authorised only for ZYZ Reading Walks · Xiaohongshu ID: 276752989",
    "小红书": "Xiaohongshu",
    "小红书主页": "Xiaohongshu page",
    "总览": "Overview",
    "题库浏览": "Question bank",
    "练习记录": "Practice history",
    "更多": "More",
    "设置": "Settings",
    "学习总览": "Study overview",
    "阅读": "Reading",
    "听力": "Listening",
    "书架": "Bookshelf",
    "无尽模式": "Endless mode",
    "套题模式": "Full test",
    "浏览题库": "Browse",
    "随机练习": "Random practice",
    "退出背题": "Exit review mode",
    "列表位置记录": "Remember list position",
    "全部": "All",
    "高频": "High frequency",
    "中频": "Medium frequency",
    "低频": "Low frequency",
    "次高频": "Second-highest frequency",
    "排序筛选": "Sort & filter",
    "排序方式": "Sort by",
    "默认排序": "Default order",
    "频率高→低": "Frequency: high → low",
    "难度高→低": "Difficulty: high → low",
    "阅读练习状态": "Reading status",
    "全部状态": "Any status",
    "未完成": "Not done",
    "已完成": "Done",
    "需复习 · 最近得分低于 60%": "Needs review · last score below 60%",
    "未完成包含尚无有效评分的篇章，含仅有草稿或中断记录的篇章。":
      "“Not done” includes passages without a valid score yet, including ones with only a draft or an interrupted attempt.",
    "仅看收藏": "Favourites only",
    "重置筛选": "Reset filters",
    "正在加载题目列表...": "Loading passages...",
    "已练习题目": "Passages practised",
    "累计巩固练习": "Total practice sessions",
    "平均正确率": "Average accuracy",
    "全部正式记录": "All submitted attempts",
    "统计方式": "Calculation",
    "每次练习等权": "Each attempt counts equally",
    "加权平均正确率": "Weighted average accuracy",
    "总得分 ÷ 总分": "Total points ÷ total possible",
    "学习时长(分钟)": "Study time (min)",
    "聚焦沉浸时长": "Focused time",
    "连续学习天数": "Study streak (days)",
    "坚持天数": "Days in a row",
    "练习趋势": "Practice trend",
    "记录": "Attempts",
    "均值": "Average",
    "最近十次": "Last 10",
    "暂无趋势数据": "No trend data yet",
    "筛选范围": "Range",
    "最近七天": "Last 7 days",
    "最近一月": "Last month",
    "最近20次": "Last 20",
    "练习热力图": "Practice heatmap",
    "本月": "This month",
    "本月暂无练习记录": "No practice this month",
    "少": "Less",
    "多": "More",
    "高频正确率": "High-frequency accuracy",
    "中频正确率": "Medium-frequency accuracy",
    "暂无阅读错题数据": "No reading mistakes recorded yet",
    "最近10次阅读错题题型分布": "Mistakes by question type (last 10 reading attempts)",
    "今日待复盘": "To review today",
    "已逾期": "Overdue",
    "今日已完成": "Done today",
    "未来 7 天暂无复盘计划": "No reviews planned for the next 7 days",
    "仅适用于阅读": "Reading only",
    "暂无成绩": "No scores yet",
    "自定义组件": "Customise widgets",
    "中高频余量": "High/medium-frequency left",
    "阅读错题雷达": "Reading mistakes radar",
    "复盘节奏": "Review schedule",
    "P1 / P2 / P3 表现": "P1 / P2 / P3 performance",
    "P1 P2 P3 表现": "P1 P2 P3 performance",
    "练习历史": "Practice history",
    "复盘模式": "Review mode",
    "导出Markdown": "Export Markdown",
    "批量删除": "Delete several",
    "清除记录": "Clear history",
    "暂无练习记录": "No practice yet",
    "暂无任何练习记录": "No practice records yet",
    "开始练习后，记录将自动保存在这里": "Your attempts will be saved here automatically once you start practising",
    "未完成 / 中断": "Unfinished / interrupted",
    "正在读取未完成记录…": "Loading unfinished attempts…",
    "中断记录保留 30 天；保存新记录时最多保留 100 条。未提交成绩，不计入正式练习统计。":
      "Interrupted attempts are kept for 30 days, up to 100 of them. They have no submitted score and don't count in your statistics.",
    "暂无未完成 / 中断记录": "No unfinished or interrupted attempts",
    "平均正确率，点击设置": "Average accuracy, click to change",
    "用时": "Time",
    "双击打开原卷复盘（保留本次对错答案）": "Double-click to review the test with your answers marked",
    "选择练习记录": "Select attempt",
    "打开原卷复盘（查看当时对错答案）": "Review the test (see what you got right and wrong)",
    "打开原卷复盘": "Review test",
    "提前复盘这条记录": "Review this attempt early",
    "删除此记录": "Delete this attempt",
    "日": "Sun", "一": "Mon", "二": "Tue", "三": "Wed", "四": "Thu", "五": "Fri", "六": "Sat",

    // Settings
    "系统设置": "Settings",
    "系统管理": "System",
    "系统工具和设置选项": "Tools and settings",
    "清理数据": "Clear data",
    "主题切换": "Theme",
    "练习设置": "Practice settings",
    "题库管理": "Question banks",
    "显示引导": "Show tutorial",
    "数据管理": "Data & backups",
    "本地磁盘备份（推荐）、应用内快照、导入与导出。清理浏览器站点数据不会删除已写入磁盘的备份文件。":
      "Backups to a folder on your disk (recommended), in-app snapshots, import and export. Clearing the browser's site data does not delete backup files already saved to disk.",
    "OneDrive 自动同步": "OneDrive auto-sync",
    "本地磁盘备份": "Backup to a disk folder",
    "创建应用内备份": "Create in-app backup",
    "应用内备份列表": "In-app backups",
    "导出到下载": "Export to Downloads",
    "导入数据": "Import data",
    "系统信息": "System info",
    "已加载完整索引": "full index loaded",
    "题目总数": "Total passages",
    "HTML题目": "HTML passages",
    "PDF题目": "PDF passages",
    "最后更新": "Last updated",
    "问题反馈": "Feedback",
    "Salloway呈现": "Presented by Salloway",
    "错误与诊断": "Errors & diagnostics",
    "查看事件、导出诊断报告和管理本地诊断历史。诊断报告不包含答案，也不是学习数据备份；报告仅在你主动分享后离开设备。":
      "View events, export diagnostic reports and manage local diagnostic history. Reports contain no answers and are not a backup of your study data; they only leave your device if you share them.",
    "“数据管理”的学习数据备份、导入和导出不包含诊断历史。“清理数据”会更广泛地重置站点学习数据、设置与诊断历史；此处的诊断操作不会触发完整重置。":
      "Backups, import and export under “Data & backups” don't include diagnostic history. “Clear data” resets study data, settings and diagnostic history; the diagnostic actions here never trigger a full reset.",
    "诊断设置尚未就绪。请保留相关页面；若有启动故障提示，可从该提示导出诊断。":
      "Diagnostic settings aren't ready yet. Keep the related page open; if a startup error appears, you can export diagnostics from it.",
    "更多工具": "More tools",
    "探索额外的学习辅助功能，助你高效备考。": "Extra study tools to help you prepare efficiently.",
    "全屏时钟": "Full-screen clock",
    "沉浸式模拟指针时钟，实时同步系统时间，陪伴你的专注时刻。": "An analogue clock synced with your system time, for focused study sessions.",
    "进入": "Open",
    "单词背诵": "Vocabulary",
    "SM-2记忆算法，随时继续你的词汇任务。": "Spaced repetition (SM-2): continue your vocabulary practice any time.",
    "阅读背题": "Reading review",
    "复用统一阅读页，查看答案、解析与定位高亮，并可切换测试。": "Open passages with answers, explanations and evidence highlighted, and switch between tests.",
    "收录使用过生词本的题目，支持分类检索、快速复习与导出。": "Passages where you saved new words, with search by category, quick review and export.",
    "成就": "Achievements",
    "我的成就": "My achievements",
    "查看你解锁的徽章和荣誉。": "See the badges you have unlocked.",
    "查看": "View",
    "正在使用圣诞皮肤。选择任意普通主题可立即切换。": "The Christmas theme is on. Pick any regular theme to switch.",
    "恢复我的主题": "Restore my theme",
    "晨雾群山": "Misty mountains",
    "动态": "Animated",
    "静态": "Static",
    "应用": "Apply",
    "深海孤航": "Deep sea",
    "落日雾花": "Sunset haze",
    "墨染字花": "Ink flowers",
    "向左滚动主题列表": "Scroll themes left",
    "向右滚动主题列表": "Scroll themes right",
    "练习头部编码": "Practice header code",
    "练习页顶部栏 6 位编码": "6-digit practice header code",
    "控制练习页顶部栏显示的 6 位编码。": "Controls the 6-digit code shown at the top of practice pages.",
    "自动": "Automatic",
    "根据当前练习会话自动生成。": "Generated for each practice session.",
    "自定义": "Custom",
    "始终显示你指定的编码。": "Always shows the code you choose.",
    "随机": "Random",
    "保存": "Save",
    "已保存": "Saved",
    "当前使用自动生成：按练习会话生成 6 位编码。": "Currently automatic: a 6-digit code is generated for each session.",
    "阅读计时": "Reading timer",
    "听力计时": "Listening timer",
    "计时模式": "Timer mode",
    "正计时": "Count up",
    "倒计时": "Count down",
    "倒计时分钟": "Countdown (minutes)",
    "最长用时限制": "Time limit",
    "最长用时分钟": "Time limit (minutes)",
    "到时处理": "When time is up",
    "仅提醒": "Just remind me",
    "自动提交": "Submit automatically",
    "锁定答案": "Lock answers",
    "保存阅读设置": "Save reading settings",
    "保存听力设置": "Save listening settings",
    "刷词评分快捷键": "Vocabulary rating shortcuts",
    "简单": "Easy",
    "一般": "OK",
    "困难": "Hard",
    "保存刷词快捷键": "Save shortcuts",
    "题库配置列表": "Question bank configurations",
    "在下方切换或删除已导入的题库配置。": "Switch between or delete imported question banks below.",
    "题库操作": "Question bank actions",
    "加载新题库或强制刷新当前题库索引。": "Load a new question bank or force-refresh the current index.",
    "加载题库": "Load question bank",
    "强制刷新题库": "Force refresh",
    "本地文件夹 JSON 副本独立保存在磁盘上，清理浏览器数据后仍可恢复。应用内备份保存在当前浏览器中，可能随站点数据一起丢失。绑定后会自动保存；需要重新授权时，请点击“立即保存到文件夹”。":
      "A JSON copy in a local folder is stored separately on your disk and can be restored even after clearing browser data. In-app backups live in this browser and can be lost with the site data. Once linked, backups save automatically; if access has to be granted again, click “Save to folder now”.",
    "当前状态": "Status",
    "未绑定本地备份文件夹。": "No backup folder linked.",
    "支持 Chrome / Edge 的安全上下文；其他环境继续使用手动导出": "Works in Chrome / Edge on a secure page; elsewhere, use manual export",
    "备份文件包含练习、设置、词汇、题库配置等可迁移数据": "Backups include practice history, settings, vocabulary and question bank configuration",
    "距上次保存或提醒满三天后，会在首页或更多页面提醒；关闭提醒不代表已保存":
      "Three days after the last save or reminder, a reminder appears on the home or More page; dismissing it doesn't save anything",
    "磁盘 JSON 为明文文件，请妥善保管": "The JSON file on disk is plain text, keep it safe",
    "绑定备份文件夹": "Link backup folder",
    "立即保存到文件夹": "Save to folder now",
    "从文件夹恢复": "Restore from folder",
    "解除绑定": "Unlink",

    // First-run notice
    "开源项目使用须知": "Open-source usage notice",
    "感谢使用！本项目是免费软件，采用": "Thanks for using this app! It is free software, released under the",
    "发布。": ".",
    "我们明确反对任何形式的倒卖、改名后二次分发、牟利、使用该项目商业引流等行为。":
      "We firmly oppose reselling it, redistributing it under another name, profiting from it or using it for commercial promotion.",
    "本项目的初衷是自由使用、学习与改进，而不是作为倒卖工具获取不正当收益。":
      "The project exists to be used, studied and improved freely, not to be resold for profit.",
    "腾讯文档：": "Tencent Docs:",
    "任何分发、修改或再发布行为，都必须遵守 GPL-3.0 协议，包括": "Any distribution, modification or republication must follow the GPL-3.0 licence, including",
    "公开源码、保留开源许可，并尊重用户的自由": "publishing the source code, keeping the open-source licence and respecting users' freedom",
    "我已了解": "I understand",

    // Lists, search and widgets
    "打开阅读书架": "Open reading bookshelf",
    "列表偏好": "List preferences",
    "退出阅读背题模式": "Exit reading review mode",
    "搜索题目...": "Search passages...",
    "搜索题目": "Search passages",
    "清除搜索": "Clear search",
    "频率筛选": "Frequency filter",
    "折叠练习统计卡片": "Collapse practice stats",
    "设置正确率统计方式": "Choose how accuracy is calculated",
    "正确率统计方式": "Accuracy calculation",
    "打开练习趋势筛选范围": "Choose trend range",
    "练习趋势筛选范围": "Trend range",
    "切换热力图月份": "Change heatmap month",
    "上个月": "Previous month",
    "查看上个月": "Show previous month",
    "下个月": "Next month",
    "查看下个月": "Show next month",
    "配置自定义组件": "Customise widgets",
    "练习活动热力图": "Practice activity heatmap",
    "做题量颜色图例": "Colour legend for number of tests",
    "中高频练习进度": "High/medium-frequency progress",
    "中高频正确率": "High/medium-frequency accuracy",
    "复盘进度概览": "Review progress",
    "未来 7 天复盘负荷": "Reviews over the next 7 days",
    "关闭自定义练习组件选择": "Close widget picker",
    "自定义练习组件": "Practice widgets",
    "只显示需要复盘的阅读记录": "Show only reading attempts that need review",
    "切换全屏模式": "Toggle full screen",
    "关闭时钟": "Close clock",
    "模拟指针时钟": "Analogue clock",
    "翻页时钟": "Flip clock",
    "数字时钟": "Digital clock",
    "低对比度数字时钟": "Low-contrast digital clock",
    "切换到模拟指针时钟": "Switch to analogue clock",
    "切换到翻页时钟": "Switch to flip clock",
    "切换到数字时钟": "Switch to digital clock",
    "切换到低对比度数字时钟": "Switch to low-contrast digital clock",
    "关闭": "Close",

    // Bookshelf and word list
    "返回更多": "Back to More",
    "返回更多工具": "Back to more tools",
    "返回总览": "Back to overview",
    "返回学习总览": "Back to study overview",
    "阅读书架": "Reading bookshelf",
    "收录打开过的精读篇目与生词，随时继续阅读与复习": "Passages you studied closely and the words you saved, ready to continue or review",
    "导出全部精读生词": "Export all saved words",
    "我的生词本": "My word list",
    "打开我的生词本": "Open my word list",
    "收录篇目": "Passages",
    "不重复生词": "Unique words",
    "暂无": "None yet",
    "最近精读": "Recently studied",
    "🕒 最近学习": "🕒 Recently studied",
    "🔥 生词最多": "🔥 Most new words",
    "🔤 篇目名称": "🔤 Title",
    "书架尚未收录篇目": "Your bookshelf is empty",
    "在「题库浏览」中点击任意阅读题目的「精读」，或在阅读过程中划词收录生词，篇目将自动收录至此，方便您随时集中精读与复习。":
      "In “Question bank”, click “Close reading” on any reading passage, or select words while reading to save them. The passage is added here automatically so you can study and review it later.",
    "前往题库浏览": "Go to question bank",
    "导出全部精读生词 TXT，包含所有文章，不受当前搜索和筛选影响": "Export all saved words as TXT, for every passage, regardless of search and filters",
    "搜索篇目名称、分类、来源或单词...": "Search passages, categories, sources or words...",
    "返回书架": "Back to bookshelf",
    "返回阅读书架": "Back to reading bookshelf",
    "集中查看精读时收录的词语，随时复习、朗读或导出。": "All the words you saved while reading, to review, listen to or export.",
    "↓ 导出全部精读生词 TXT": "↓ Export all saved words (TXT)",
    "导出全部精读生词 TXT": "Export all saved words (TXT)",
    "清空生词": "Clear words",
    "清空全部生词": "Clear all words",
    "关联篇目": "Linked passages",
    "未记录来源": "Source not recorded",
    "最近收录": "Recently added",
    "生词本还是空的": "Your word list is empty",
    "在阅读文章或题目中划选单词，就会出现在这里。": "Select a word in a passage or question and it will appear here.",
    "生词本统计": "Word list statistics",
    "搜索单词、篇目或例句…": "Search words, passages or example sentences…",
    "搜索生词本": "Search word list",

    // Practice page
    "字号调整": "Text size",
    "小": "Small",
    "中": "Medium",
    "大": "Large",
    "背景颜色": "Background",
    "浅色": "Light",
    "深色": "Dark",
    "笔记与标注": "Notes & highlights",
    "A 答案定位 · N 笔记高亮 · H 普通高亮 · Q 题卡": "A answer evidence · N note highlight · H highlight · Q question card",
    "将本篇普通高亮加入生词本": "Add this passage's highlights to my word list",
    "切篇按钮": "Passage switch buttons",
    "显示": "Show",
    "本套隐藏": "Hide for this test",
    "始终隐藏": "Always hide",
    "点击启停": "Click to toggle",
    "阅读显示控制": "Reading display",
    "显示/隐藏答案定位": "Show/hide answer evidence",
    "显示/隐藏笔记高亮": "Show/hide note highlights",
    "显示/隐藏普通高亮": "Show/hide highlights",
    "隐藏题卡": "Hide question card",
    "调整原文与题目宽度": "Resize passage and questions",
    "切换篇章": "Switch passage",
    "上一篇": "Previous passage",
    "下一篇": "Next passage",
    "关闭笔记": "Close notes",
    "答题结果": "Results",
    "题号": "Question",
    "你的答案": "Your answer",
    "正确答案": "Correct answer",
    "结果": "Result",
    "未作答": "No answer",
    "选择套题流程": "Choose how the full test runs",
    "本次会话将锁定所选流程，答题中不再切换。": "Your choice is fixed for this session and can't be changed mid-test.",
    "模拟模式": "Exam simulation",
    "贴近官方机考": "Close to the official computer-delivered test",
    "经典模式": "Classic",
    "自动跳转": "Moves on automatically",
    "驻足模式": "Review as you go",
    "提交后停留回看": "Stays on each passage after submitting so you can review it",
    "抽题范围": "Passages drawn from",
    "高频 + 次高频": "High + second-highest frequency",
    "仅高频": "High frequency only",
    "全部频率（默认）": "All frequencies (default)",
    "自选套题（P1/P2/P3）": "Pick your own (P1/P2/P3)",
    "无尽模式：练习窗口已关闭，正在退出": "Endless mode: practice window closed, exiting",

    // Common words
    "已开启": "on",
    "已关闭": "off",
    "正确": "Correct",
    "错误": "Wrong",
    "部分正确": "Partly correct",
    "精读": "Close reading",
    "收藏": "Favourite",
    "取消收藏": "Remove favourite",
    "已收藏": "Saved to favourites",
    "开始练习": "Start practice",
    "开始": "Start",
    "继续": "Continue",
    "继续练习": "Continue practice",
    "放弃": "Discard",
    "确定": "OK",
    "确认": "Confirm",
    "取消": "Cancel",
    "提交": "Submit",
    "交卷": "Submit test",
    "提交答案": "Submit answers",
    "重置": "Reset",
    "退出": "Exit",
    "删除": "Delete",
    "编辑": "Edit",
    "导出": "Export",
    "导入": "Import",
    "备份": "Backup",
    "恢复": "Restore",
    "搜索": "Search",
    "返回": "Back",
    "下一步": "Next",
    "上一步": "Back",
    "完成": "Done",
    "跳过": "Skip",
    "复盘": "Review",
    "解析": "Explanation",
    "讲解": "Explanation",
    "答案": "Answer",
    "原文": "Passage",
    "题目": "Question",
    "难度": "Difficulty",
    "频率": "Frequency",
    "分类": "Category",
    "来源": "Source",
    "单词": "Words",
    "词汇": "Vocabulary",
    "笔记": "Notes",
    "高亮": "Highlight",
    "错题": "Mistakes",
    "正确率": "Accuracy",
    "得分": "Score",
    "总分": "Total",
    "计时": "Timer",
    "暂停": "Pause",
    "未知错误": "unknown error",
    "未提及": "Not given",
    "NB: 该题型允许同一选项重复使用.": "NB: You may use any option more than once.",
    "该题型允许同一选项重复使用。": "You may use any option more than once.",
    "练习完成！": "Practice complete!",

    // Messages
    "该题目无法使用统一阅读页背题，请选择有 HTML 数据的阅读题。": "This passage can't be opened in review mode. Choose a reading passage with HTML data.",
    "打开阅读背题失败，题目启动模块未就绪。": "Couldn't open review mode: the launcher isn't ready.",
    "未能打开精读，请重试。": "Couldn't open close reading, please try again.",
    "复盘功能尚未初始化": "Review isn't ready yet",
    "未找到这篇文章的复盘记录": "No review record found for this passage",
    "导出完成": "Export complete",
    "导出失败": "Export failed",
    "数据导出成功": "Data exported",
    "数据导出失败": "Data export failed",
    "题目不存在": "Passage not found",
    "打开题目失败，请重试": "Couldn't open the passage, please try again",
    "此PDF不存在": "This PDF doesn't exist",
    "无法打开PDF窗口，请检查弹窗设置": "Couldn't open the PDF window. Check that pop-ups are allowed",
    "题目窗口已关闭，无法重置测试": "The test window is closed, so the test can't be reset",
    "题目索引未加载，请重试或重新导入题库。": "The passage index isn't loaded. Try again or re-import the question bank.",
    "套题提交尚未确认保存，请保留练习页面并查看诊断详情。": "The full test hasn't been confirmed as saved. Keep the practice page open and check the diagnostics.",
    "套题练习窗口已关闭，当前进度已暂停并保留，可从套题模式继续。": "The full-test window was closed. Your progress is paused and kept; continue from Full test.",
    "套题窗口已关闭，但恢复快照保存失败，请勿关闭主页面。": "The full-test window was closed but the recovery snapshot couldn't be saved. Don't close the main page.",
    "当前没有活动的练习会话": "No practice session is active",
    "已切换到题目窗口": "Switched to the test window",
    "题目窗口已关闭": "Test window closed",
    "找不到题目窗口": "Test window not found",
    "会话已结束": "Session ended",
    "所有会话已结束": "All sessions ended",
    "筛选或收藏未能保存，请重试。": "Filters or favourites couldn't be saved, please try again.",
    "练习已完成，正在更新记录...": "Practice complete, updating your history...",
    "练习已完成，但记录保存失败，请重试或检查数据。": "Practice complete, but the record couldn't be saved. Try again or check your data.",
    "练习已完成，但记录保存失败：缺少题目标识，无法归档本次练习。": "Practice complete, but the record couldn't be saved: the passage ID is missing.",
    "批量管理模式已开启，点击记录进行选择": "Selection mode on: click attempts to select them",
    "当前版本不支持原卷复盘": "This version can't review the original test",
    "浏览类别时出现错误": "Something went wrong while browsing categories",
    "听力题库尚未加载": "The listening bank isn't loaded",
    "未找到PDF文件": "PDF file not found",
    "无法显示记录详情：组件未加载": "Can't show attempt details: component not loaded",
    "记录详情模块加载失败": "Couldn't load attempt details",
    "打开PDF失败": "Couldn't open the PDF",
    "正在打开PDF...": "Opening PDF...",
    "批量删除失败": "Couldn't delete the selected attempts",
    "请选择要删除的记录": "Select the attempts to delete",
    "未找到可删除的记录": "No attempts to delete",
    "记录ID无效": "Invalid attempt ID",
    "未找到记录": "Attempt not found",
    "记录已删除": "Attempt deleted",
    "确定要删除这条未完成 / 中断记录及其中保存的作答吗？阅读草稿将保留。此操作不可恢复。":
      "Delete this unfinished/interrupted attempt and its saved answers? Reading drafts are kept. This can't be undone.",
    "确定要清除所有正式练习记录和未完成 / 中断记录吗？阅读草稿、活动会话及其他恢复数据将保留。此操作不可恢复。":
      "Clear all submitted and unfinished/interrupted attempts? Reading drafts, active sessions and other recovery data are kept. This can't be undone.",
    "清除失败：全量重置服务未就绪": "Couldn't clear: the reset service isn't ready",
    "暂无题库配置记录": "No question bank configurations",
    "当前正在使用此题库，请先切换到其他配置": "This question bank is in use. Switch to another one first",
    "题库配置已删除，练习记录已保留": "Question bank removed; your practice history is kept",
    "默认题库不可删除": "The default question bank can't be deleted",
    "未找到这个题库配置": "Question bank configuration not found",
    "题库配置删除失败": "Couldn't delete the question bank configuration",
    "套题模式启动失败，请稍后重试": "Couldn't start the full test, please try again later",
    "套题模式尚未初始化": "Full test isn't ready yet",
    "未找到可用题目": "No passages available",
    "无法打开题目，请检查题库路径": "Couldn't open the passage. Check the question bank path",
    "解除绑定后将停止自动写入；磁盘上的 JSON 文件不会删除。确定？": "Unlinking stops automatic backups; the JSON file on disk is not deleted. Continue?",
    "当前题库配置没有数据，已自动切换至默认题库。": "This question bank has no data, so the default bank was selected.",
    "题库刷新失败": "Couldn't refresh the question bank",
    "当前题库已激活": "This question bank is already active",
    "正在切换题库配置...": "Switching question bank...",
    "题库配置已切换": "Question bank switched",
    "目标题库没有题目，请先加载该题库数据": "That question bank has no passages. Load its data first",
    "目标题库没有题目，请先加载数据": "That question bank has no passages. Load its data first",
    "无效的备份ID": "Invalid backup ID",
    "正在恢复备份...": "Restoring backup...",
    "备份恢复成功": "Backup restored",
    "备份恢复失败": "Couldn't restore the backup",
    "文件读取失败": "Couldn't read the file",
    "文件格式无效，需为 JSON": "Invalid file: it must be JSON",
    "已取消导入，现有数据未改变": "Import cancelled; your data is unchanged",
    "导入失败": "Import failed",
    "备份创建成功": "Backup created",
    "存储不足：已将数据导出为文件": "Storage is full: your data was exported to a file instead",
    "备份失败且导出失败": "Backup and export both failed",
    "备份创建失败": "Couldn't create the backup",
    "无法获取备份列表": "Couldn't load the backup list",
    "暂无备份记录": "No backups yet",
    "未知的题库类型": "Unknown question bank type",
    "请选择包含题目的文件夹": "Choose a folder that contains passages",
    "正在递归扫描文件并识别题源...": "Scanning files and detecting passages...",
    "题库识别失败": "Couldn't detect the question bank",
    "新的题库已保存，正在刷新界面...": "New question bank saved, refreshing...",
    "系统信息功能已移除": "System info has been removed",
    "随机练习模块未就绪": "Random practice isn't ready",
    "套题模块未就绪": "Full test isn't ready",
    "套题模块加载失败，请稍后重试": "Couldn't load the full test, please try again later",
    "无尽模式启动失败，请稍后重试": "Couldn't start endless mode, please try again later",
    "无尽模式未就绪，请稍后重试": "Endless mode isn't ready, please try again later",
    "未能打开阅读书架，请检查页面结构。": "Couldn't open the reading bookshelf.",
    "未能打开阅读书架，请稍后重试。": "Couldn't open the reading bookshelf, please try again later.",
    "阅读背题入口未就绪，请稍后重试。": "Review mode isn't ready, please try again later.",
    "未能打开词汇视图，请检查页面结构。": "Couldn't open the vocabulary view.",
    "词汇表加载失败，已使用内置词库": "Couldn't load the word list, using the built-in one",
    "小游戏容器缺失": "Mini-game container missing",
    "词汇挑战初始化失败，请稍后重试": "Couldn't start the vocabulary challenge, please try again later",
    "小游戏即将上线，敬请期待": "Mini-games are coming soon",
    "小游戏模块未就绪": "Mini-games aren't ready",
    "未找到可回放记录": "No attempt to replay",
    "当前版本不支持记录回放": "This version can't replay attempts",
    "Markdown 格式导出成功": "Exported as Markdown",
    "JSON 格式导出成功": "Exported as JSON",
    "无法显示记录详情": "Can't show attempt details",
    "⚠️ 原题库内容已不可用，已保存的生词仍可在精读中查看或导出": "⚠️ The original question bank is no longer available; your saved words can still be viewed or exported",
    "题库已切换或正在更新，请等待原题库加载完成后重试": "The question bank changed or is updating. Wait for it to load and try again",
    "⚠️ 原题库加载失败，请重试": "⚠️ Couldn't load the original question bank, please try again",
    "生词本已经是空的了": "Your word list is already empty",
    "全部生词已清空": "All words cleared",
    "已从我的生词本移除": "Removed from my word list",
    "数据刷新失败，请重新打开生词本重试": "Couldn't refresh. Reopen the word list and try again",
    "正在保存…": "Saving…",
    "已从生词本删除": "Deleted from the word list",
    "未保存，请检查输入后重试": "Not saved. Check what you entered and try again",
    "已移除这一处高亮": "Highlight removed",
    "已撤销移除": "Undone",
    "Markdown 导出模块未就绪": "Markdown export isn't ready",
    "导出失败，请稍后重试": "Export failed, please try again later",
    "当前没有可继续的套题会话。": "There's no full test to continue.",
    "套题继续失败，请稍后重试": "Couldn't continue the full test, please try again later",
    "已退出阅读背题模式。": "Left reading review mode.",
    "请选择一套阅读题进入背题模式。": "Choose a reading passage to enter review mode.",
    "阅读背题启动失败，请稍后重试。": "Couldn't start review mode, please try again later.",
    "保存结果仍未确认，请先恢复并核对提交。作答已保留。": "Saving hasn't been confirmed. Restore and check the submission first; your answers are kept.",
    "当前版本暂不支持套题练习自动打开题目。": "This version can't open full-test passages automatically.",
    "题库为空，无法开启套题练习。": "The question bank is empty, so a full test can't start.",
    "套题练习启动失败，请稍后重试。": "Couldn't start the full test, please try again later.",
    "请切回开始套题时使用的题库后继续，未完成套题仍会保留。": "Switch back to the question bank you started with to continue; the unfinished test is kept.",
    "题库已切换，请切回原题库后继续，未完成套题仍会保留。": "The question bank changed. Switch back to continue; the unfinished test is kept.",
    "暂时无法读取当前题库，未完成套题仍会保留。": "Can't read the question bank right now; the unfinished test is kept.",
    "未完成套题与当前题库不一致，恢复数据已清除。": "The unfinished test doesn't match this question bank, so its recovery data was cleared.",
    "未能打开未完成套题，请检查弹窗权限后再次点击套题模式。": "Couldn't open the unfinished test. Allow pop-ups, then click Full test again.",
    "无法继续套题练习，已回退到普通模式。": "Can't continue the full test, switched back to normal mode.",
    "多套题记录保存失败，请稍后重试。": "Couldn't save the full-test results, please try again later.",
    "保存结果仍未确认，恢复数据已保留，请稍后再次确认。": "Saving hasn't been confirmed; recovery data is kept. Please confirm again later.",
    "套题结果不完整，请完成缺失篇章后再提交。": "The full test is incomplete. Finish the missing passages before submitting.",
    "套题练习已完成，记录已保存。": "Full test complete, results saved.",
    "题库为空，无法启动自选流程。": "The question bank is empty, so you can't pick passages.",
    "当前尚未完成三篇自选，请继续选择后再确认。": "Pick all three passages before confirming.",
    "自选题目无法启动，请重新选择。": "Your chosen passages couldn't start. Please choose again.",
    "套题练习正在进行中，请先完成当前套题。": "A full test is in progress. Finish it first.",
    "未找到可用的套题题目。": "No passages available for a full test.",
    "首篇窗口未能打开，套题已安全保存；允许弹窗后可继续。": "The first passage window couldn't open. The test is saved; allow pop-ups to continue.",
    "题库尚未加载": "The question bank isn't loaded yet",
    "题库加载模块未就绪": "The question bank loader isn't ready",
  };

  // Explanation "location" values such as 正文第3段，第2句 or 正文 F 段，末句.
  function translateLocation(s) {
    const out = s
      .replace(/^(正文|原文)\s*/, "")
      .replace(/第\s*(\d+)\s*段/g, "Paragraph $1")
      .replace(/\b([A-Z])\s*段/g, "Paragraph $1")
      .replace(/第\s*(\d+)\s*[至—–-]\s*(\d+)\s*句/g, "sentences $1–$2")
      .replace(/第\s*(\d+)\s*句/g, "sentence $1")
      .replace(/末两句/g, "last two sentences")
      .replace(/末句/g, "last sentence")
      .replace(/首句/g, "first sentence")
      .replace(/中部/g, "middle")
      .replace(/小节/g, " section ")
      .replace(/[，、]/g, ", ")
      .replace(/\s+/g, " ")
      .trim();
    return HAN.test(out) ? phrase(out) : out;
  }

  const monthName = (y, m) => `${MONTHS[Number(m) - 1]} ${y}`;
  const stripChineseTitle = (s) => s.replace(/\s+[\u3400-\u9fff][\u3400-\u9fff·\s]*$/, "").trim();

  // [regex, (match) => English | null]. Checked after the exact dictionary.
  const PATTERNS = [
    [/^P(\d) 阅读$/, (m) => `P${m[1]} Reading`],
    [/^P(\d) 听力$/, (m) => `P${m[1]} Listening`],
    [/^(\d+) 篇$/, (m) => plural(m[1], "passage")],
    [/^(\d+) 条$/, (m) => plural(m[1], "attempt")],
    [/^(\d+) 个词$/, (m) => plural(m[1], "word")],
    [/^(\d+)\s*题$/, (m) => plural(m[1], "question")],
    [/^(\d+)\s*套$/, (m) => plural(m[1], "test")],
    [/^(\d+)\s*天$/, (m) => plural(m[1], "day")],
    [/^(\d+)\s*次$/, (m) => `${m[1]}×`],
    [/^(\d+)\s*秒$/, (m) => `${m[1]} s`],
    [/^(\d+)\s*分\s*(\d+)\s*秒$/, (m) => `${m[1]} min ${m[2]} s`],
    [/^(\d+)\s*分钟$/, (m) => `${m[1]} min`],
    [/^(\d+)\s*小时\s*(\d+)\s*分(?:钟)?$/, (m) => `${m[1]} h ${m[2]} min`],
    [/^第\s*(\d+)\s*题$/, (m) => `Question ${m[1]}`],
    [/^Q(\d+) 讲解$/, (m) => `Q${m[1]} explanation`],
    [/^Q(\d+) 定位$/, (m) => `Q${m[1]} evidence`],
    [/^(\d{4})年(\d{1,2})月$/, (m) => monthName(m[1], m[2])],
    [/^(\d{4})年(\d{1,2})月 暂无练习记录$/, (m) => `No practice in ${monthName(m[1], m[2])}`],
    [/^(\d{4})年(\d{1,2})月练习热力图$/, (m) => `Practice heatmap, ${monthName(m[1], m[2])}`],
    [/^(\d{4})年(\d{1,2})月 共做题 (\d+) 套，活跃 (\d+) 天$/, (m) => `${monthName(m[1], m[2])}: ${plural(m[3], "test")}, active on ${plural(m[4], "day")}`],
    [/^(\d{1,2})月(\d{1,2})日，做题 (\d+) 套$/, (m) => `${MONTHS[m[1] - 1]} ${m[2]}: ${plural(m[3], "test")}`],
    [/^(\d{1,2})月(\d{1,2})日$/, (m) => `${MONTHS[m[1] - 1]} ${m[2]}`],
    [/^下次复盘时间\s*(.+)$/, (m) => `Next review: ${m[1]}`],
    [/^下次复盘\s*(.+)$/, (m) => `Next review ${m[1]}`],
    [/^得分 (\d+) \/ (\d+) · (\d+)%$/, (m) => `Score ${m[1]} / ${m[2]} · ${m[3]}%`],
    [/^跳转到题号 (.+) 的原文证据$/, (m) => `Jump to the evidence for question ${m[1]}`],
    [/^统一阅读页 · (P\d) · (\d+) 题$/, (m) => `Reading · ${m[1]} · ${plural(m[2], "question")}`],
    [/^正在打开题目[:：]\s*(.+)$/, (m) => `Opening: ${stripChineseTitle(m[1])}`],
    [/^随机选择[:：]\s*(.*)$/, (m) => `Random pick: ${stripChineseTitle(m[1])}`],
    [/^正在打开PDF[:：]\s*(.+)$/, (m) => `Opening PDF: ${stripChineseTitle(m[1])}`],
    [/^全部 \((\d+)\)$/, (m) => `All (${m[1]})`],
    [/^有生词 \((\d+)\)$/, (m) => `With saved words (${m[1]})`],
    [/^已删除 (\d+) 条记录$/, (m) => `Deleted ${plural(m[1], "attempt")}`],
    [/^导入成功：新增 (\d+) 条，跳过 (\d+) 条。$/, (m) => `Import complete: ${m[1]} added, ${m[2]} skipped.`],
    [/^用时[:：]\s*(\d+)\s*分钟$/, (m) => `Time: ${m[1]} min`],
    [/^已加入阅读高亮生词[：:]\s*(.+)$/, (m) => `Added to your word list: ${m[1]}`],
    [/^已从书架移除《(.+)》（做题练习记录已保留）$/, (m) => `Removed “${stripChineseTitle(m[1])}” from the bookshelf (practice history kept)`],
    [/^已恢复未完成套题[：:]\s*(.+)$/, (m) => `Restored unfinished test: ${stripChineseTitle(m[1])}`],
    [/^检测到未完成套题[：:]\s*(.+)。请选择继续或放弃。$/, (m) => `Unfinished test found: ${stripChineseTitle(m[1])}. Continue or discard it?`],
    [/^(.+) 分类暂无可用题目$/, (m) => `No passages available in ${m[1]}`],
    [/^题目出现错误[:：]\s*(.*)$/, (m) => `The passage hit an error: ${tr(m[1])}`],
    [/^练习出现错误[:：]\s*(.*)$/, (m) => `Practice error: ${tr(m[1])}`],
    [/^无法回放该记录[:：]\s*(.*)$/, (m) => `Can't replay this attempt: ${tr(m[1])}`],
    [/^无法打开原卷复盘[:：]\s*(.*)$/, (m) => `Can't open the test review: ${tr(m[1])}`],
    // "Label: value" where the label is known, e.g. 题库状态: 已加载完整索引, 题目总数:
    [/^(.+?)\s*[:：]\s*(.*)$/, (m) => {
      const label = m[1] === "题库状态" ? "Question bank status" : DICT[m[1]];
      return label ? `${label}:${m[2] ? " " + tr(m[2]) : ""}` : null;
    }],
    // Passage titles carry a Chinese subtitle: "Biomimicry 仿生学"
    [/^([A-Z][^\u3400-\u9fff]*[A-Za-z)?!’'.])\s+[\u3400-\u9fff][\u3400-\u9fff·]*$/, (m) => m[1]],
  ];

  // ───────── Translation core ─────────

  const CACHE_KEY = "atlasEn.cache.v1";
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(CACHE_KEY)) || {}; } catch (_) { cache = {}; }

  const PHRASE_KEYS = Object.keys(DICT).filter((k) => k.length >= 2).sort((a, b) => b.length - a.length);
  const PHRASE_RE = new RegExp(PHRASE_KEYS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
  const PUNCT = { "，": ", ", "。": ". ", "、": ", ", "：": ": ", "；": "; ", "！": "! ", "？": "? ", "（": " (", "）": ") ", "「": "“", "」": "”", "《": "“", "》": "”", "【": "[", "】": "]", "…": "…" };

  // Best-effort word-level replacement, used only until the on-device translator has a full translation.
  function phrase(s) {
    return s
      .replace(PHRASE_RE, (k) => ` ${DICT[k]} `)
      .replace(/[，。、：；！？（）「」《》【】]/g, (c) => PUNCT[c] || c)
      .replace(/\s+([,.;:!?)])/g, "$1")
      .replace(/\(\s+/g, "(")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function tr(s, { allowPhrase = true } = {}) {
    if (!s || !NEEDS_WORK.test(s)) return s;
    const key = s.replace(/\s+/g, " ").trim();
    if (DICT[key] !== undefined) return DICT[key];
    for (const [re, fn] of PATTERNS) {
      const m = key.match(re);
      if (m) {
        const out = fn(m);
        if (out != null) return out;
      }
    }
    if (cache[key]) return cache[key];
    if (!HAN.test(key)) return phrase(key);
    requestMachineTranslation(key);
    return allowPhrase ? phrase(key) : key;
  }

  function translateExplanation(text) {
    const out = [];
    for (const raw of text.split("\n")) {
      const line = raw.trim();
      if (!line) { out.push(""); continue; }
      let m;
      if (/^(题目翻译|译文|原文翻译|定位句翻译)[：:]/.test(line)) continue;
      if ((m = line.match(/^（\d+）\s*题目\s*(\d+)\s*[：:]\s*(.*)$/))) out.push(`Question ${m[1]}: ${tr(m[2], { allowPhrase: false })}`);
      else if ((m = line.match(/^题目\s*(\d+)?\s*[：:]\s*(.*)$/))) out.push(`Question${m[1] ? " " + m[1] : ""}: ${tr(m[2], { allowPhrase: false })}`);
      else if ((m = line.match(/^第\s*(\d+)\s*题$/))) out.push(`Question ${m[1]}`);
      else if ((m = line.match(/^答案\s*[：:]\s*(.*)$/))) out.push(`Answer: ${translateAnswer(m[1])}`);
      else if ((m = line.match(/^对应内容\s*[：:]\s*(.*)$/))) out.push(`Matching words: ${tr(m[1], { allowPhrase: false })}`);
      else if ((m = line.match(/^定位\s*[：:]\s*(.*)$/))) out.push(`Location: ${translateLocation(m[1])}`);
      else if ((m = line.match(/^原文\s*[：:]\s*(.*)$/))) out.push(`Passage: ${m[1]}`);
      else if ((m = line.match(/^(解析|详细解释)\s*[：:]\s*(.*)$/))) out.push(`Explanation: ${tr(m[2], { allowPhrase: false })}`);
      else if ((m = line.match(/^-\s*排除\s*([A-Z])\s*[：:]\s*(.*)$/))) out.push(`- Not ${m[1]}: ${tr(m[2], { allowPhrase: false })}`);
      else out.push(tr(line, { allowPhrase: false }));
    }
    return out.join("\n");
  }

  // "B (Colladon and Sturm, 科拉东和斯图姆)" → "B (Colladon and Sturm)"; "NOT GIVEN (未提及)" → "NOT GIVEN (Not given)"
  function translateAnswer(s) {
    const cleaned = s
      .replace(/[,，]\s*[^,，()（）]*[\u3400-\u9fff][^,，()（）]*(?=[)）])/g, "")
      .replace(/[（(]([^()（）]*[\u3400-\u9fff][^()（）]*)[)）]/g, (all, inner) => {
        const t = DICT[inner.trim()];
        return t ? ` (${t})` : "";
      })
      .replace(/\s{2,}/g, " ")
      .trim();
    return tr(cleaned);
  }

  function keepSpacing(original, translated) {
    const lead = /^[.,;:!?)]/.test(translated) ? "" : original.match(/^\s*/)[0];
    return lead + translated + original.match(/\s*$/)[0];
  }

  // ───────── DOM ─────────

  const textState = new WeakMap(); // Text node → { src, out }
  const attrState = new WeakMap(); // Element → { [attr]: { src, out } }

  function translateTextNode(node) {
    const value = node.nodeValue;
    const prev = textState.get(node);
    const src = prev && value === prev.out ? prev.src : value;
    if (!NEEDS_WORK.test(src)) return;
    const parent = node.parentElement;
    if (!parent || SKIP_TAGS.has(parent.tagName) || parent.isContentEditable) return;

    let out;
    const card = parent.closest(".reading-explanation-card");
    if (card && parent.classList.contains("reading-explanation-card__text")) {
      if (card.classList.contains("reading-passage-explanation")) return; // hidden, see CSS below
      out = translateExplanation(src);
      updateGoogleLink(card, out);
    } else {
      out = keepSpacing(src, tr(src.trim()));
    }
    textState.set(node, { src, out });
    if (out !== value) node.nodeValue = out;
  }

  // Works even when Chrome's translator is unavailable or still downloading.
  function updateGoogleLink(card, text) {
    let link = card.querySelector(":scope > .atlas-en-google");
    if (!HAN.test(text)) {
      if (link) link.remove();
      return;
    }
    if (!link) {
      link = document.createElement("a");
      link.className = "atlas-en-google";
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = "Translate with Google ↗";
      card.appendChild(link);
    }
    link.href = `https://translate.google.com/?sl=zh-CN&tl=en&op=translate&text=${encodeURIComponent(text.slice(0, 4500))}`;
  }

  function translateAttributes(el) {
    let state = attrState.get(el);
    for (const attr of ATTRS) {
      const value = el.getAttribute(attr);
      if (value == null) continue;
      const prev = state && state[attr];
      const src = prev && value === prev.out ? prev.src : value;
      if (!NEEDS_WORK.test(src)) continue;
      const out = tr(src.trim());
      if (!state) attrState.set(el, (state = {}));
      state[attr] = { src, out };
      if (out !== value) el.setAttribute(attr, out);
    }
    if (el.tagName === "INPUT" && /^(button|submit|reset)$/i.test(el.type) && NEEDS_WORK.test(el.value)) el.value = tr(el.value.trim());
  }

  function translateTree(root) {
    if (root.nodeType === Node.TEXT_NODE) return translateTextNode(root);
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
    if (root.nodeType === Node.ELEMENT_NODE) {
      if (SKIP_TAGS.has(root.tagName)) return;
      translateAttributes(root);
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeType === Node.ELEMENT_NODE && SKIP_TAGS.has(n.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    let n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === Node.TEXT_NODE) translateTextNode(n);
      else translateAttributes(n);
    }
  }

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === "characterData") translateTextNode(m.target);
      else if (m.type === "attributes") translateAttributes(m.target);
      else m.addedNodes.forEach(translateTree);
    }
  });
  observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS, "value"] });

  function setLang() { document.documentElement.lang = "en"; }
  setLang();

  const style = document.createElement("style");
  style.textContent =
    ".reading-passage-explanation{display:none!important}" +
    ".atlas-en-google{display:inline-block;margin-top:6px;font-size:12px;font-weight:600;color:#2563eb;text-decoration:none}" +
    ".atlas-en-google:hover{text-decoration:underline}";
  document.documentElement.appendChild(style);

  document.addEventListener("DOMContentLoaded", () => {
    setLang();
    translateTree(document.documentElement);
  });

  for (const name of ["alert", "confirm", "prompt"]) {
    const native = window[name];
    if (typeof native !== "function") continue;
    window[name] = function (message, ...rest) {
      const text = String(message ?? "").split("\n").map((l) => tr(l)).join("\n");
      return native.call(window, text, ...rest);
    };
  }

  // ───────── Chrome on-device translator for everything else ─────────

  const queue = new Set();
  let translator = null;
  let apiState = "idle"; // idle | waiting-for-click | ready | unavailable
  let saveTimer = null;
  let refreshTimer = null;

  function requestMachineTranslation(key) {
    if (cache[key] || key.length > 4000) return;
    if (apiState === "unavailable") return showUnsupportedOnce();
    queue.add(key);
    if (apiState === "idle") initTranslator();
    else if (apiState === "ready") drain();
    updateStatus();
  }

  let downloadStartedAt = 0;
  let downloadProgress = 0;
  let statusEl = null;
  function setStatus(text) {
    if (!text) {
      if (statusEl) statusEl.remove();
      statusEl = null;
      return;
    }
    if (!document.body) return;
    if (!statusEl) {
      statusEl = document.createElement("div");
      statusEl.style.cssText =
        "position:fixed;right:12px;top:56px;z-index:2147483647;max-width:340px;padding:8px 12px;border-radius:10px;" +
        "background:#111827;color:#fff;font:13px/1.4 system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);pointer-events:none";
      document.body.appendChild(statusEl);
    }
    statusEl.textContent = text;
  }

  function updateStatus() {
    if (!queue.size) return setStatus("");
    if (apiState === "waiting-for-click") setStatus("Click anywhere to translate the remaining Chinese text into English.");
    else if (apiState === "downloading" && Date.now() - downloadStartedAt < 180000)
      setStatus(`Downloading Chrome's English translator${downloadProgress ? ` (${downloadProgress}%)` : ""}… This happens only once.`);
    else if (apiState === "downloading") setStatus("");
    else if (apiState === "ready") setStatus("Translating into English…");
  }

  let unsupportedShown = false;
  function showUnsupportedOnce() {
    if (unsupportedShown) return;
    unsupportedShown = true;
    setStatus("Some explanations can only be translated in a recent version of Google Chrome.");
    setTimeout(() => setStatus(""), 8000);
  }

  async function initTranslator() {
    if (!("Translator" in self)) { apiState = "unavailable"; return; }
    apiState = "starting";
    const options = { sourceLanguage: "zh", targetLanguage: "en" };
    try {
      const availability = await Translator.availability(options);
      if (availability === "unavailable") {
        apiState = "unavailable";
        if (queue.size) showUnsupportedOnce();
        return;
      }
      if (availability === "available") {
        translator = await Translator.create(options);
        apiState = "ready";
        drain();
        return;
      }
      // The language pack has to be downloaded first, which Chrome only allows after a click or key press.
      apiState = "waiting-for-click";
      updateStatus();
      const start = () => {
        removeEventListener("pointerdown", start, true);
        removeEventListener("keydown", start, true);
        apiState = "downloading";
        downloadStartedAt = Date.now();
        updateStatus();
        setTimeout(updateStatus, 180500);
        Translator.create({
          ...options,
          monitor(m) {
            m.addEventListener("downloadprogress", (e) => {
              downloadProgress = Math.round(e.loaded * 100);
              updateStatus();
            });
          },
        })
          .then((t) => { translator = t; apiState = "ready"; drain(); })
          .catch(() => { apiState = "unavailable"; setStatus(""); });
      };
      addEventListener("pointerdown", start, true);
      addEventListener("keydown", start, true);
    } catch (_) {
      apiState = "unavailable";
    }
  }

  let draining = false;
  async function drain() {
    if (draining || !translator) return;
    draining = true;
    updateStatus();
    while (queue.size) {
      const key = queue.values().next().value;
      queue.delete(key);
      if (cache[key]) continue;
      try {
        cache[key] = (await translator.translate(key)).trim();
        scheduleRefresh();
      } catch (_) { /* leave this string untranslated */ }
    }
    draining = false;
    updateStatus();
  }

  // Start early so the first click on the page can be used to download the language pack.
  if ("Translator" in self) initTranslator();

  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => translateTree(document.documentElement), 150);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const keys = Object.keys(cache);
      if (keys.length > 3000) keys.slice(0, keys.length - 3000).forEach((k) => delete cache[k]);
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch (_) { /* storage full: keep in memory */ }
    }, 1000);
  }
})();
