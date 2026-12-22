/* 自动生成：来源 05_示例数据/seed.json —— 请勿手改本文件；改数据请改 seed.json 后重跑 build_demo_data.mjs */
window.RISK_DEMO_DATA = {
  "meta": {
    "label": "演示数据 · 仅作功能展示",
    "version": "2026-12-22",
    "note": "行业基线、题目、权重、分档与文案均为演示数据，仅作功能展示。"
  },
  "ui": {
    "brand": "裁员风险评估仪",
    "coverEyebrow": "12 题 · 约 2 分钟 · 自查小工具",
    "coverTitle": "裁员风险评估仪",
    "coverLede": "12 道题，把「行业周期」和「AI 替代率」分开算分。",
    "coverCards": [
      {
        "k": "总分",
        "v": "0–100 自评 · 4 档",
        "d": "规则公开，分数随答案即时计算"
      },
      {
        "k": "两条分项",
        "v": "行业周期 / AI 替代率",
        "d": "先看压力主要来自哪一头"
      },
      {
        "k": "3 条动作",
        "v": "本月可做",
        "d": "不劝你焦虑，只告诉你先改什么"
      }
    ],
    "coverCta": "开始评估（12 题）",
    "coverDemoCta": "先看一份报告",
    "coverNote": "演示数据，仅作功能展示；结果仅供自查参考，不预测你是否会被裁，也不构成职业或法律建议。",
    "demoLabel": "演示数据 · 仅作功能展示",
    "profileStep": "第 1 步 / 共 2 步",
    "profileTitle": "先选一个最接近你的行业",
    "profileHint": "行业只用来对照参考基线，报告里会列出你的分数和行业参考值。",
    "roleLabel": "岗位名称（选填，16 字以内）",
    "rolePlaceholder": "例如：运营专员",
    "profileNext": "下一步：开始答题",
    "profileBack": "返回封面",
    "noIndustryTip": "未选行业，将按「其他」的参考基线对比。",
    "quizStep": "第 {n} / {total} 题",
    "quizNext": "下一题",
    "quizPrev": "上一题",
    "quizSubmit": "生成报告",
    "quizError": "请先选一个最接近的选项",
    "loadingText": "正在按规则计算你的双因子分…",
    "loadingSub": "稍等一下，很快就好",
    "errorTitle": "报告生成失败",
    "errorSub": "数据没加载出来，或页面参数异常。",
    "errorRetry": "重试",
    "errorHome": "回封面",
    "shareErrorTitle": "分享链接参数无效",
    "shareErrorSub": "分数超出范围或链接不完整，请重新测一次。",
    "reportKicker": "你的自查结果",
    "scoreUnit": "自评总分",
    "scoreSuffix": "/ 100",
    "factorCycle": "行业周期",
    "factorAi": "AI 替代率",
    "factorProtect": "你的筹码",
    "factorCycleSub": "来自 4 道行业环境题",
    "factorAiSub": "来自 6 道工作内容题",
    "baselinePrefix": "参考基线",
    "dominanceLabel": "主要压力",
    "protectLabel": "你的筹码",
    "protectLow": "筹码分偏低：最近学新工具/新方法的频率或「必须由人判断」的环节都不多，先从下面第 3 条动作做起。",
    "protectMid": "筹码分中等：有行动空间，把下面 3 条动作里挑一条这个月先做掉。",
    "protectHigh": "筹码分不错：你在学新工具、或工作里有人负责判断的环节，继续保持，并用下面动作把优势放大。",
    "actionsTitle": "本月可以做的 3 件事",
    "howTitle": "怎么算的？",
    "howText": "每个选项按 0–4 分计。行业周期分 = 4 道行业题的均分 ÷ 4 × 100；AI 替代分 = 6 道工作内容题的均分 ÷ 4 × 100；总分 = 行业周期 × 0.45 + AI 替代率 × 0.55，并限制在 5–95。两题「你的筹码」不计入总分，只影响给你的动作建议。权重按 45% / 55% 分摊，是为了把「行业大环境」和「你手里的活」分开看。",
    "howNote": "演示数据，仅作功能展示。",
    "disclaimer": "评估结果由你自报的答案按公开规则计算，仅供自查参考，不预测个人是否会被裁员，不构成职业或法律建议。",
    "demoLine": "演示数据，仅作功能展示",
    "copyText": "复制结果文本",
    "copyLink": "复制结果链接",
    "saveCard": "保存结果卡",
    "retest": "重新测一次",
    "home": "回封面",
    "shareFrom": "来自分享链接 · 我也测一次",
    "copied": "已复制",
    "copyFail": "复制失败，请长按选择文本手动复制",
    "cleared": "已清除本地记录",
    "shareRoleLess": "我刚用「裁员风险评估仪」做了个自查：总分 {T}/100（{band}）。行业周期 {C}，AI 替代率 {A}；{headline}",
    "shareTail": "结果由我自己填的答案按公开规则算出，仅供自查参考，不预测是否会被裁。你也来测测：",
    "shareFallbackLink": "（复制当前页面地址）",
    "shareInvalid": "链接无效",
    "cardTitle": "裁员风险评估仪 · 自查结果",
    "cardSub": "12 题 · 双因子自查",
    "cardFooter1": "演示数据 · 仅作功能展示",
    "cardFooter2": "结果仅供自查参考，不预测个人是否被裁员",
    "cardSave": "保存为图片",
    "cardClose": "关闭",
    "clearLocal": "清除本地记录",
    "footNote": "所有答案只保存在当前浏览器本地。",
    "factorLabels": {
      "cycle": "行业周期",
      "ai": "AI 替代",
      "protect": "你的筹码"
    },
    "defaultRoleLabel": "你的岗位"
  },
  "industries": [
    {
      "code": "internet",
      "name": "互联网",
      "baseCycle": 62,
      "baseAi": 58
    },
    {
      "code": "realestate",
      "name": "房地产",
      "baseCycle": 72,
      "baseAi": 42
    },
    {
      "code": "education",
      "name": "教育培训",
      "baseCycle": 55,
      "baseAi": 52
    },
    {
      "code": "manufacturing",
      "name": "制造业",
      "baseCycle": 50,
      "baseAi": 45
    },
    {
      "code": "finance",
      "name": "金融",
      "baseCycle": 45,
      "baseAi": 55
    },
    {
      "code": "retail",
      "name": "零售与消费",
      "baseCycle": 52,
      "baseAi": 48
    },
    {
      "code": "other",
      "name": "其他",
      "baseCycle": 50,
      "baseAi": 50
    }
  ],
  "questions": [
    {
      "id": "cy1",
      "factor": "cycle",
      "title": "你所在细分行业近一年的营收或预算趋势，给你的感受是？",
      "options": [
        {
          "label": "明显扩张，招人加预算",
          "score": 0
        },
        {
          "label": "基本持平，略有增长",
          "score": 1
        },
        {
          "label": "不增不减，勉强稳住",
          "score": 2
        },
        {
          "label": "明显收缩，控费过冬",
          "score": 3
        },
        {
          "label": "大幅缩减，已经在裁撤",
          "score": 4
        }
      ]
    },
    {
      "id": "cy2",
      "factor": "cycle",
      "title": "同赛道里，和你同类的岗位近半年是变多还是变少？",
      "options": [
        {
          "label": "明显变多，到处在招",
          "score": 0
        },
        {
          "label": "略有增加",
          "score": 1
        },
        {
          "label": "差不多，正常流动",
          "score": 2
        },
        {
          "label": "减少了一些，要求变高",
          "score": 3
        },
        {
          "label": "明显减少，一个岗多人抢",
          "score": 4
        }
      ]
    },
    {
      "id": "cy3",
      "factor": "cycle",
      "title": "你所在公司或部门近半年的编制与费用管控情况是？",
      "options": [
        {
          "label": "还在扩编加人",
          "score": 0
        },
        {
          "label": "正常补员，没卡预算",
          "score": 1
        },
        {
          "label": "新增岗位冻结，只补关键岗",
          "score": 2
        },
        {
          "label": "只出不进，走了不再补",
          "score": 3
        },
        {
          "label": "已经启动缩编或优化",
          "score": 4
        }
      ]
    },
    {
      "id": "cy4",
      "factor": "cycle",
      "title": "如果现在出去找同岗位同级别的工作，难吗？",
      "options": [
        {
          "label": "很容易，offer 随便挑",
          "score": 0
        },
        {
          "label": "比较好找，面试不少",
          "score": 1
        },
        {
          "label": "一般，得看机会",
          "score": 2
        },
        {
          "label": "偏难，面试少、压价多",
          "score": 3
        },
        {
          "label": "很难，几乎没面试",
          "score": 4
        }
      ]
    },
    {
      "id": "ai1",
      "factor": "ai",
      "title": "你日常工作里，「重复、有明确流程、结果好检查」的任务占多少？",
      "options": [
        {
          "label": "几乎没有（5% 以下）",
          "score": 0
        },
        {
          "label": "少部分（约 15%）",
          "score": 1
        },
        {
          "label": "一半左右（约 35%）",
          "score": 2
        },
        {
          "label": "大部分（约 60%）",
          "score": 3
        },
        {
          "label": "几乎全部（80% 以上）",
          "score": 4
        }
      ]
    },
    {
      "id": "ai2",
      "factor": "ai",
      "title": "这些例行任务里，现有的 AI 工具已经能接走多少？",
      "options": [
        {
          "label": "几乎没有，还得全靠人",
          "score": 0
        },
        {
          "label": "小部分，偶尔帮上忙",
          "score": 1
        },
        {
          "label": "一半左右",
          "score": 2
        },
        {
          "label": "大部分都能跑起来",
          "score": 3
        },
        {
          "label": "大半以上，人只做最后把关",
          "score": 4
        }
      ]
    },
    {
      "id": "ai3",
      "factor": "ai",
      "title": "你的工作产出，有多少是「在电脑上处理信息、写文档或做表」？",
      "options": [
        {
          "label": "几乎没有，主要不在电脑上",
          "score": 0
        },
        {
          "label": "少部分",
          "score": 1
        },
        {
          "label": "一半左右",
          "score": 2
        },
        {
          "label": "大部分",
          "score": 3
        },
        {
          "label": "几乎全部",
          "score": 4
        }
      ]
    },
    {
      "id": "ai4",
      "factor": "ai",
      "title": "你所在公司或团队，对用 AI 工具提效的推动程度是？",
      "options": [
        {
          "label": "完全没提过",
          "score": 0
        },
        {
          "label": "偶尔有人自己用",
          "score": 1
        },
        {
          "label": "鼓励尝试，不强制",
          "score": 2
        },
        {
          "label": "有明确要求和培训",
          "score": 3
        },
        {
          "label": "已把 AI 提效写进考核",
          "score": 4
        }
      ]
    },
    {
      "id": "ai5",
      "factor": "ai",
      "title": "你的工作产出好不好「标准化验收」（有固定模板或指标，好坏一眼能评）？",
      "options": [
        {
          "label": "很难，要看很多背景和判断",
          "score": 0
        },
        {
          "label": "偏难，常常没有标准答案",
          "score": 1
        },
        {
          "label": "一般，有的能有的不能",
          "score": 2
        },
        {
          "label": "比较好验收，有模板有指标",
          "score": 3
        },
        {
          "label": "高度标准化，像填空题",
          "score": 4
        }
      ]
    },
    {
      "id": "ai6",
      "factor": "ai",
      "title": "和你同岗位的初级岗或外包岗，近期需求有什么变化？",
      "options": [
        {
          "label": "反而增多",
          "score": 0
        },
        {
          "label": "没什么变化",
          "score": 1
        },
        {
          "label": "略有减少",
          "score": 2
        },
        {
          "label": "明显减少",
          "score": 3
        },
        {
          "label": "已经基本不招了",
          "score": 4
        }
      ]
    },
    {
      "id": "pr1",
      "factor": "protect",
      "title": "最近半年，你主动学新工具、新方法并用进工作的频率是？",
      "options": [
        {
          "label": "基本没有",
          "score": 0
        },
        {
          "label": "很少，试过一两次",
          "score": 1
        },
        {
          "label": "偶尔，想到才学",
          "score": 2
        },
        {
          "label": "有几次，学完用上了",
          "score": 3
        },
        {
          "label": "经常，几乎每个月都在用新东西",
          "score": 4
        }
      ]
    },
    {
      "id": "pr2",
      "factor": "protect",
      "title": "你的工作里，需要「有人拍板、签字或协调关系」的环节占多少？",
      "options": [
        {
          "label": "几乎没有",
          "score": 0
        },
        {
          "label": "少部分",
          "score": 1
        },
        {
          "label": "一半左右",
          "score": 2
        },
        {
          "label": "大部分",
          "score": 3
        },
        {
          "label": "几乎全部",
          "score": 4
        }
      ]
    }
  ],
  "rules": {
    "weights": {
      "cycle": 0.45,
      "ai": 0.55
    },
    "clampMin": 5,
    "clampMax": 95,
    "protectThreshold": 50,
    "protectHighThreshold": 75,
    "bands": [
      {
        "key": "low",
        "max": 34,
        "name": "低",
        "summary": "按你的自评，当前压力不大。保持对行业和自己手头任务的观察，别把「现在没事」当成永远没事。"
      },
      {
        "key": "mid",
        "max": 54,
        "name": "中",
        "summary": "有一些可感知的压力，但还没到紧张的位置。挑一件本月就能做的事先动起来，比反复刷消息有用。"
      },
      {
        "key": "high",
        "max": 74,
        "name": "偏高",
        "summary": "压力已经比较明显。先把压力来源看清楚，再挑一件能立刻改变的事动手，别一个人干耗着。"
      },
      {
        "key": "top",
        "max": 100,
        "name": "高",
        "summary": "两头压力都不轻。先别急着做大的决定，把下面 3 件小事按顺序做完，再谈下一步。"
      }
    ],
    "dominance": {
      "cycle": {
        "headline": "行业周期是主要压力来源",
        "text": "你的压力更多来自行业下行与岗位需求收缩，而不是 AI 直接替代。优先看行业和我们所在细分赛道的走向，别只盯着工具焦虑。"
      },
      "ai": {
        "headline": "AI 替代率是主要压力来源",
        "text": "你的压力更多来自工作内容本身容易被工具接走：流程越固定、结果越好验收，越先被影响。优先改「你做什么」，而不是只换行业。"
      },
      "both": {
        "headline": "行业周期和 AI 替代两头都偏高",
        "text": "两头压力都不小，但也没必要同时硬扛：先用顺手的事把 AI 那部分变成你的工具，再判断行业里的下一个位置在哪。"
      },
      "balanced": {
        "headline": "两头的压力比较接近，且总体不高",
        "text": "目前没有一头特别突出。保持观察，顺手准备一两件防身的动作就够。"
      }
    },
    "actions": {
      "cycle": [
        "把最近三个月看过的 5 个同行岗位 JD 存下来，圈出重复出现的新要求，对照自己缺哪一项。",
        "找 2 位在其他行业做同类岗位的熟人，各聊 20 分钟，问问他们的公司现在缺什么人。",
        "这个月更新一次简历和作品/数据清单，把能说清的结果写下来，别等有事才整理。"
      ],
      "ai": [
        "挑一件每天最重复的小任务，用现成的 AI 工具把它跑一遍，记下你省下来的时间，以及哪一步还得人来改。",
        "把你工作里「由你拍板/签字」的环节写出来，下个月主动多接一件这类事，让判断和结果挂上你的名字。",
        "给日常产出做一份模板，把可标准化的部分固定下来，让以后接手的人（或工具）都按你的版本走。"
      ],
      "both": [
        "先花 1 小时用 AI 工具处理一件最重复的工作，把它从「怕被抢」变成「你手边的工具」。",
        "列出你所在部门本季度还在加人、还在花钱的方向，判断自己的技能能不能往那边靠半步。",
        "找一个你佩服的同行，约时间问清楚：他最近在学什么、他所在的公司正在省钱还是加人。"
      ],
      "balanced": [
        "每个月固定看 3 个同行岗位的 JD，记下要求变化，一年就是一份自己的行业观察。",
        "挑一个你工作里最重复的环节，用现成工具试着自动化一点点，先感受一下自己能拿回多少时间。",
        "把这个月做得最漂亮的一件事写成三行记录（问题 / 做法 / 结果），攒成自己的底气清单。"
      ],
      "protectLow": "每周留出 30 分钟，学一个和你工作直接相关的新工具，并在当周工作里用一次（哪怕用得很笨）。",
      "protectHigh": "你已经有一定筹码：把最近学会的新工具/新做法整理成 1 页说明，发给你团队或同行，形成自己的方法标签。"
    }
  },
  "scenarios": {
    "typical": {
      "name": "典型用户 · 互联网运营",
      "industry": "internet",
      "role": "运营专员",
      "answers": {
        "cy1": 3,
        "cy2": 2,
        "cy3": 2,
        "cy4": 2,
        "ai1": 3,
        "ai2": 3,
        "ai3": 4,
        "ai4": 2,
        "ai5": 3,
        "ai6": 3,
        "pr1": 2,
        "pr2": 3
      }
    },
    "extremeLow": {
      "name": "极端低 · 全程最低选项",
      "industry": "other",
      "role": "",
      "answers": {
        "cy1": 0,
        "cy2": 0,
        "cy3": 0,
        "cy4": 0,
        "ai1": 0,
        "ai2": 0,
        "ai3": 0,
        "ai4": 0,
        "ai5": 0,
        "ai6": 0,
        "pr1": 0,
        "pr2": 0
      }
    },
    "extremeHigh": {
      "name": "极端高 · 全程最高选项",
      "industry": "realestate",
      "role": "行政专员",
      "answers": {
        "cy1": 4,
        "cy2": 4,
        "cy3": 4,
        "cy4": 4,
        "ai1": 4,
        "ai2": 4,
        "ai3": 4,
        "ai4": 4,
        "ai5": 4,
        "ai6": 4,
        "pr1": 4,
        "pr2": 4
      }
    }
  }
};
