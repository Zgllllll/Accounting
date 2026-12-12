/* Global data container — chapter files append to the two subjects. */
window.COURSE_DATA = {
  version: "2026.12",
  examBasis: "2026年度初级会计专业技术资格考试大纲及教材",
  examNote: "2027年度大纲发布前通用；发布后请先核对增值税、社保等最新变动。",
  subjects: {
    practice: {
      id: "practice",
      name: "初级会计实务",
      short: "实务",
      mark: "实",
      english: "ACCOUNTING PRACTICE",
      phrase: "得资产者得半卷，得收入者得高分。",
      description: "以“确认—计量—记录—报告”为主线，把分散的分录串成完整账务链。重点在流动资产、非流动资产、负债、收入与财务报表，不定项选择常跨章组合。",
      duration: "105分钟",
      count: 55,
      chapters: []
    },
    law: {
      id: "law",
      name: "经济法基础",
      short: "经济法",
      mark: "法",
      english: "ECONOMIC LAW",
      phrase: "税法拿大头，支付与劳动法是稳分盘。",
      description: "以“主体—行为—责任”为骨架，税法按纳税人、征税范围、计税依据、应纳税额、优惠与征管六步走。第四、五章通常占全卷近半，第八章是性价比较高的得分章。",
      duration: "75分钟",
      count: 55,
      chapters: []
    }
  },
  exam: {
    timing: "通常每年5月",
    format: "无纸化机考 · 全客观题",
    papers: "两科连续作答，时间不混用",
    pass: "双科均达60分",
    types: "单选 / 多选 / 判断 / 不定项"
  },
  home: {
    stats: [
      { n: "2", label: "考试科目" },
      { n: "18", label: "知识章节" },
      { n: "108", label: "配套练习" },
      { n: "8周", label: "建议周期" }
    ],
    examStrip: [
      { k: "考试时间", v: "通常 <em>5 月</em>，以官方通知为准" },
      { k: "作答方式", v: "无纸化机考，<em>全客观题</em>" },
      { k: "科目时长", v: "实务105分钟 · 经济法75分钟" },
      { k: "合格标准", v: "两科均 <em>60 分</em>，单科成绩不滚动" },
      { k: "命题特征", v: "重者恒重 · <em>跨章不定项</em> · 逢新必考" }
    ],
    insights: [
      {
        char: "重",
        title: "重点恒重，但“重点”会轮动",
        text: "资产、收入、负债、财务报表长期占据实务大半分值；经济法的增值税、消费税、企业所得税、个人所得税与劳动合同是主战场。先拿结构分，再攻冷门细节。"
      },
      {
        char: "跨",
        title: "不定项爱跨章，分录要成链",
        text: "近年不定项常把“采购—入库—销售—收款—期末计量”串成一题。单看一章都会，合起来就乱，是失分主因。复习时按业务链条默写分录。"
      },
      {
        char: "新",
        title: "逢新必考，新增例题要会变形",
        text: "实务的交易性金融资产应计利息、资本公积弥补亏损、合同履约成本；经济法的增值税新法、数电票、社保新规，都是高概率命题点。"
      },
      {
        char: "细",
        title: "经济法拼细节，客观题也挖坑",
        text: "“不得、应当、之日起、不包括”是高频陷阱。把期限、比例、主体、方向做成对照表，比反复通读更有效。"
      }
    ],
    plan: [
      {
        week: "第 1—2 周 · 打地基",
        title: "会计基础 + 总论 + 会计法律制度",
        text: "先建立借贷方向、会计要素、凭证账簿、法律主体与责任的底层框架。每天 30 分钟默写“资产/成本/费用借增，负债/权益/收入贷增”。"
      },
      {
        week: "第 3—5 周 · 攻大山",
        title: "流动资产、非流动资产、负债、收入",
        text: "按“初始计量—后续计量—处置”三阶段整理分录。每学完一章，立刻做 1 道跨章小综合。经济法同步推进增值税、消费税。"
      },
      {
        week: "第 6—7 周 · 补税法和报表",
        title: "所得税、小税种、财务报表、成本、政府会计",
        text: "税法用“纳税人—范围—依据—税率—优惠—征管”六列表格；实务把资产负债表项目填列与收入、往来、存货勾连起来。"
      },
      {
        week: "第 8 周 · 套卷与错题",
        title: "限时套卷 + 错题回炉 + 分录默写",
        text: "按考试时间做整卷，错题只记“错因+触发词”。考前三天不再开新题，主攻错题本、易混表和必背分录。"
      }
    ],
    sources: [
      { label: "财政部：2026年度初、高级会计资格考试大纲发布", url: "https://kjs.mof.gov.cn/gongzuodongtai/202512/t20251225_3980176.htm" },
      { label: "财政部会计财务评价中心：大纲与教材解读（广西财政厅转载）", url: "https://czt.gxzf.gov.cn/kjgl/hjkszx/t27235630.shtml" },
      { label: "东奥：2026年《初级会计实务》第三批次考情分析", url: "https://www.dongao.com/cjks/cjkjsw/202605174657380.html" },
      { label: "东奥：2026年《经济法基础》第三批次考情分析", url: "https://www.dongao.com/cjks/jjfjc/202605174658350.html" },
      { label: "正保会计网校：2026年《经济法基础》教材变动", url: "https://www.chinaacc.com/upload/resources/file/2026/01/05/2883638.pdf" },
      { label: "环球网校：近5年《初级会计实务》真题考点与命题思路（考生回忆整理）", url: "https://www.hqwx.com/cjkjzc-kaoshi/news/17726801177449.html" }
    ]
  }
};

/* Small HTML builders shared by chapter data. */
window.U = {
  entry(title, rows, note) {
    const dr = rows.filter(r => String(r[0]).startsWith("借"));
    const cr = rows.filter(r => String(r[0]).startsWith("贷"));
    const n = Math.max(dr.length, cr.length);
    const hasAmounts = rows.some(r => String(r[2] || "").trim() !== "");
    let body = "";
    for (let i = 0; i < n; i++) {
      const d = dr[i], c = cr[i];
      if (hasAmounts) {
        body += `<div class="entry-row">` +
          `<span class="side">${d ? "借" : ""}</span><span class="dr">${d ? d[1] : ""}</span><span class="amt">${d ? (d[2] || "—") : ""}</span>` +
          `<span class="side">${c ? "贷" : ""}</span><span class="cr">${c ? c[1] : ""}</span><span class="amt cr-amt">${c ? (c[2] || "—") : ""}</span>` +
          `</div>`;
      } else {
        body += `<div class="entry-row">` +
          `<span class="side">${d ? "借" : ""}</span><span class="dr">${d ? d[1] : ""}</span>` +
          `<span class="side">${c ? "贷" : ""}</span><span class="cr">${c ? c[1] : ""}</span>` +
          `</div>`;
      }
    }
    return `<div class="entry ${hasAmounts ? "" : "no-amounts"}"><div class="entry-title"><span class="book-ico">分</span>${title}</div><div class="entry-rows">${body}</div>${note ? `<div class="entry-note">${note}</div>` : ""}</div>`;
  },
  table(head, rows, cls) {
    return `<div class="table-wrap"><table class="data-table ${cls || ""}"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div><span class="table-hint">左右滑动查看完整表格 →</span>`;
  },
  compare(head, rows) {
    return `<div class="compare"><div class="compare-head">${head.map(h => `<span>${h}</span>`).join("")}</div>${rows.map(r => `<div class="compare-row"><div class="ck">${r[0]}</div><div class="left-cell">${r[1]}</div><div class="right-cell">${r[2]}</div></div>`).join("")}</div>`;
  },
  tip(kind, label, html) {
    return `<div class="tip ${kind}"><div class="tip-label">${label}</div>${html}</div>`;
  },
  formula(lines, note) {
    return `<div class="formula-box">${lines.map(l => `<span class="fl">${l}</span>`).join("")}${note ? `<span class="fnote">${note}</span>` : ""}</div>`;
  }
};
