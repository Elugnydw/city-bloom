/* =========================================================
   CITY BLOOM · 城市共益
   Interactive product prototype
   ========================================================= */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const esc = (str) => String(str ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const fmt = (n) => Number(n).toLocaleString("zh-CN");
const STORAGE_KEY = "citybloom.city.v2";
const FILLED_ICONS = new Set(["i-redflower", "i-flame"]);
const ico = (name, cls = "") => `<svg class="ico ${FILLED_ICONS.has(name) ? "is-fill" : ""} ${cls}" aria-hidden="true"><use href="#${name}"/></svg>`;

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function isoDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function prettyDate(iso, withYear = false) {
  const [y, m, d] = iso.split("-").map(Number);
  return withYear ? `${y}年${m}月${d}日` : `${m}月${d}日`;
}
function relativeDate(iso) {
  if (iso === todayKey()) return "今天";
  if (iso === isoDaysAgo(1)) return "昨天";
  return prettyDate(iso);
}
function nowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
function seededRandom(seed) {
  let x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/* ------------------------------------------------------------------
   Game data
   ------------------------------------------------------------------ */
const SEED_DEFS = {
  sunflower: { name: "向日葵", latin: "菊科 · 向阳而生", bg: "#f8e7b6", main: "#e9b23e", dark: "#7b5729", light: "#f8d477", desc: "永远朝着有光的地方。", cause: "完成一次儿童陪伴任务" },
  lavender: { name: "英国薰衣草", latin: "唇形科 · 安静香气", bg: "#e9e0f1", main: "#997ab8", dark: "#654888", light: "#c9b5dd", desc: "把耐心养成一片安静的紫色。", cause: "完成一次长者关怀任务" },
  cornflower: { name: "蓝花矢车菊", latin: "菊科 · 田野蓝花", bg: "#dfe8f4", main: "#6f92d1", dark: "#3e5d9f", light: "#b9cbed", desc: "在路边也能开出小小的蓝色。", cause: "完成一次文字校对任务" },
  cosmos: { name: "粉色波斯菊", latin: "菊科 · 轻盈花色", bg: "#f7e0e5", main: "#e49aa8", dark: "#a95b6a", light: "#f2c4cb", desc: "风一来，就把善意带去更远。", cause: "完成一次社区参与任务" },
  hope: { name: "希望之花", latin: "项目限定 · 稀有花种", bg: "#f7e6c9", main: "#e6815d", dark: "#a34933", light: "#f4b693", rare: true, desc: "来自一间还在建造中的乡村阅读室。", cause: "参与儿童阅读项目" },
  kapok: { name: "木棉花", latin: "木棉科 · 春日乔木", bg: "#f7dfd7", main: "#d45f49", dark: "#923724", light: "#eaa18c", rare: true, desc: "香港的春天，会从很高的枝头落下来。", cause: "参与香港社区行动" }
};

const BUILDING_DEFS = [
  {
    id: "library", name: "社区图书馆", short: "图书馆", subtitle: "一座让人慢下来的小房子",
    icon: "i-book", pos: { x: 365, y: 505 }, label: { x: 365, y: 325 }, max: 3,
    desc: "梧桐里最安静的角落。孩子们放学后会来这里写作业，长者在窗边读报，借书卡上留着几代人的名字。",
    benefits: {
      1: "一间有 120 本绘本的社区阅读角",
      2: "新增亲子阅读区与夜间自习灯",
      3: "儿童阅读角、屋顶露台和一间小小的故事屋"
    },
    costs: { 2: { coins: 260, materials: 8 }, 3: { coins: 340, materials: 11 } },
    xp: 180, palette: { a: "#dfeaca", b: "#f1d2a7", ink: "#386b4d" },
    real: { title: "一起为乡村儿童建造一间阅读室", text: "虚拟图书馆的升级属于城市游戏进度；现实中的阅读室由公益机构按项目里程碑独立推进。" }
  },
  {
    id: "school", name: "梧桐里社区学校", short: "社区学校", subtitle: "每天都有新的问题，也每天都有新的回答",
    icon: "i-school", pos: { x: 700, y: 442 }, label: { x: 700, y: 262 }, max: 3,
    desc: "一所和社区共用操场的小学校。放学后，教室会变成英语角、科学小组和邻里议事厅。",
    benefits: {
      1: "一间可以晒太阳的社区教室",
      2: "新教室、科学角和一面可以画画的长墙",
      3: "屋顶天文台与一块给社区使用的操场"
    },
    costs: { 2: { coins: 300, materials: 10 }, 3: { coins: 420, materials: 15 } },
    xp: 220, palette: { a: "#eadfb9", b: "#d7e4c5", ink: "#4d7255" },
    real: { title: "儿童线上英语陪伴计划", text: "志愿者需通过机构审核并在安全平台进行陪伴；虚拟学校升级不会替代现实中的招募与培训。" }
  },
  {
    id: "children", name: "儿童活动中心", short: "儿童中心", subtitle: "把好奇心放在一个安全的地方",
    icon: "i-child", pos: { x: 530, y: 628 }, label: { x: 530, y: 525 }, max: 3,
    desc: "一间会发出笑声的房子。周末有绘本剧、积木搭建和给爸爸妈妈的手工课。",
    benefits: {
      1: "一间有彩虹地毯的游戏室",
      2: "户外沙池、涂鸦墙和小小舞台",
      3: "树屋、自然观察角和可以借玩具的小柜子"
    },
    costs: { 2: { coins: 250, materials: 8 }, 3: { coins: 320, materials: 11 } },
    xp: 190, palette: { a: "#f5e4bd", b: "#f3d1ba", ink: "#b15e45" },
    real: { title: "社区儿童陪伴与阅读计划", text: "儿童相关服务必须经过合作机构审核。城市里的儿童中心是游戏空间，不会收集或展示真实儿童信息。" }
  },
  {
    id: "garden", name: "社区花园", short: "社区花园", subtitle: "邻居们一起种出来的四季",
    icon: "i-garden", pos: { x: 232, y: 617 }, label: { x: 232, y: 540 }, max: 3, zone: true,
    desc: "曾经是一块堆着杂物的水泥地。现在有番茄、绣球、一张长椅，还有一只总来喝水的橘猫。",
    benefits: {
      1: "四块共享种植床和一张长椅",
      2: "香草角、儿童种植课和雨水收集桶",
      3: "小温室、堆肥站与社区花园开放日"
    },
    costs: { 2: { coins: 220, materials: 7 }, 3: { coins: 300, materials: 10 } },
    xp: 160, palette: { a: "#d7e7c9", b: "#efd6a7", ink: "#3f714c" },
    real: { title: "西环社区花园共治计划", text: "虚拟花园中的种植与收获只是游戏奖励；现实花园的种植活动由社区组织安排并需现场参与。" }
  },
  {
    id: "park", name: "河畔公园", short: "河畔公园", subtitle: "城市里可以浪费一点时间的地方",
    icon: "i-tree", pos: { x: 875, y: 615 }, label: { x: 875, y: 520 }, max: 3, zone: true,
    desc: "一条绕着河岸的长椅，一片给鸭子的小水塘，还有每天傍晚准时出现的遛狗邻居。",
    benefits: {
      1: "一片草地、两张长椅和一条散步小径",
      2: "儿童游乐角、观鸟台和更多树荫",
      3: "社区露天舞台与一条无障碍环河步道"
    },
    costs: { 2: { coins: 240, materials: 8 }, 3: { coins: 330, materials: 12 } },
    xp: 170, palette: { a: "#d3e5ca", b: "#bcdbd0", ink: "#477466" },
    real: { title: "张家浜河岸生态共治", text: "现实中的河岸修复需由专业机构评估与施工。游戏中的公园升级不代表真实施工进度。" }
  },
  {
    id: "shop", name: "街角种子小铺", short: "种子小铺", subtitle: "卖种子，也收集邻居们的小道消息",
    icon: "i-basket", pos: { x: 704, y: 641 }, label: { x: 704, y: 575 }, max: 3,
    desc: "一間开了很多年的小铺。门口总有一辆旧自行车，柜台后面挂着谁家猫又走丢了的告示。",
    benefits: {
      1: "一间有木招牌的小铺和两只旧木箱",
      2: "门口的花苗架与邻里交换种子的小黑板",
      3: "一间可以坐下来喝杯茶的半露天小角落"
    },
    costs: { 2: { coins: 180, materials: 6 }, 3: { coins: 240, materials: 8 } },
    xp: 130, palette: { a: "#f1dfc2", b: "#e9cfb1", ink: "#895f3c" },
    real: { title: "社区小店互助计划", text: "种子小铺是游戏内资源循环的一部分，不涉及真实商品交易或真实公益资金。" }
  },
  {
    id: "community", name: "社区中心", short: "社区中心", subtitle: "一栋把邻居们聚在一起的房子",
    icon: "i-org", pos: { x: 862, y: 388 }, label: { x: 862, y: 302 }, max: 3,
    desc: "社区活动的起点。公告栏上贴着义务维修、旧物交换、周末合唱团和一张被风吹卷了边的社区地图。",
    benefits: {
      1: "一间可以开会的公共客厅",
      2: "共享工具墙、旧物交换架和社区公告屏",
      3: "一间社区厨房与给公益组织使用的联合办公角"
    },
    costs: { 2: { coins: 260, materials: 9 }, 3: { coins: 350, materials: 12 } },
    xp: 190, palette: { a: "#e9ddc0", b: "#d5e0c7", ink: "#5e6d47" },
    real: { title: "社区公益组织联合支持计划", text: "正式接入后，这里会展示经过审核的公益机构与项目信息；当前仍为模拟内容。" }
  }
];
const BUILDING_BY_ID = Object.fromEntries(BUILDING_DEFS.map((b) => [b.id, b]));

const TASKS = [
  {
    id: "read-recommend", title: "为社区阅读角挑选 3 本适龄绘本", short: "挑选 3 本绘本",
    desc: "阅读角正在为 6–10 岁的孩子准备下一批借阅袋。你选出的 3 本书，会由机构馆员复核，再放入社区共享书架。",
    minutes: 5, mode: "online", category: "education", kind: "reading",
    icon: "i-book", org: "深圳青禾社区发展中心", district: "nanshan", projectId: "reading-corner",
    deliverable: "3 本绘本 + 一句推荐理由", reviewMethod: "机构馆员复核年龄适配度与内容", usage: "进入下一批社区儿童借阅袋",
    reward: { coins: 60, materials: 2, seed: "hope", xp: 120, redflower: 1 },
    card: { a: "#e1ead5", b: "#f2ddbe", ink: "#3e6a4d" }, featured: true,
    safety: "推荐内容会由合作机构复核后使用。演示版不会向真实儿童发送消息或公开任何个人资料。",
    books: [
      { title: "《月亮船》", note: "温柔的睡前故事", color: "#cfdfc1" },
      { title: "《我爸爸》", note: "适合亲子共读", color: "#f1d9b1" },
      { title: "《猜猜我有多爱你》", note: "关于表达爱", color: "#f2d7da" },
      { title: "《昆虫记·儿童版》", note: "自然观察入门", color: "#d9e3c0" },
      { title: "《窗边的小豆豆》", note: "长篇，适合大一点的孩子", color: "#d8cfe4" },
      { title: "《地图上的世界》", note: "图多字少，适合共读", color: "#d3e2dd" }
    ]
  },
  {
    id: "proofread", title: "校对社区阅读活动通知", short: "校对活动通知",
    desc: "南山区一场亲子阅读活动即将发布。找出通知里 3 处需要修改的信息，让家长和志愿者都能准确到达。",
    minutes: 6, mode: "online", category: "community", kind: "proofread",
    icon: "i-task", org: "南山区粤海社区服务中心", district: "nanshan", projectId: "reading-corner",
    deliverable: "3 处修改意见", reviewMethod: "社区工作人员复核并发布", usage: "用于社区阅读活动的正式通知",
    reward: { coins: 55, materials: 2, seed: "cornflower", xp: 110, redflower: 1 },
    card: { a: "#e3e7d5", b: "#f0dfc2", ink: "#566b45" }, featured: true,
    safety: "校对本为演示内容，不会替换真实机构发布的正式通知。",
    draft: "本周六上午 10:00，粤海社区服务中心将举办「亲子共读日」。欢迎 6–12 岁儿童与家长参与，现场备有绘本和茶点。报名截止：活动结束后。",
    questions: [
      { q: "活动日期写着「11 月 32 日（周六）」，应该改为？", options: ["11 月 30 日（周六）", "12 月 32 日（周六）", "保持原样"], answer: 0 },
      { q: "「欢迎 6–12 岁儿童与家长参与」怎样表达更稳妥？", options: ["欢迎儿童自行前来", "欢迎 6–12 岁儿童在家长陪同下参与", "仅限家长参加"], answer: 1 },
      { q: "「报名截止：活动结束后」应该改为？", options: ["报名截止：11 月 28 日 18:00", "报名截止：活动开始后", "不需要写截止时间"], answer: 0 }
    ]
  },
  {
    id: "accessibility", title: "校对 3 条无障碍出行提示", short: "校对无障碍提示",
    desc: "把一条地铁站无障碍通行信息改得更容易理解：电梯位置、开放时间和求助方式，都不能含糊。",
    minutes: 7, mode: "online", category: "accessibility", kind: "proofread",
    icon: "i-map", org: "深圳无障碍出行志愿组", district: "longhua", projectId: "accessibility-map",
    deliverable: "3 条清晰、准确的提示", reviewMethod: "无障碍志愿组与站点工作人员复核", usage: "更新到社区无障碍出行指南",
    reward: { coins: 70, materials: 2, seed: "lavender", xp: 130, redflower: 1 },
    card: { a: "#dce5e8", b: "#e9ddc5", ink: "#4e6c78" }, featured: true,
    safety: "本任务只校对公开设施信息，不涉及任何个人行动轨迹或身体情况。",
    draft: "市民中心地铁站无障碍电梯位于 B 出口，开放时间为每日 6:30–23:00。如遇电梯检修，可联系站内工作人员协助。",
    questions: [
      { q: "「无障碍电梯位于 B 出口」怎样写更容易找到？", options: ["B 出口附近，站厅层往 3 号口方向", "就在出口", "问工作人员"], answer: 0 },
      { q: "「如遇电梯检修，可联系站内工作人员」还可以补充？", options: ["服务台位置与求助按钮位置", "请自行绕行", "没有其他说明"], answer: 0 },
      { q: "信息应如何标注更新时间？", options: ["写上「信息更新于 2026 年 11 月」", "不写日期", "只写「长期有效」"], answer: 0 }
    ]
  },
  {
    id: "elder-guide", title: "为长者手机课堂整理 3 步指南", short: "整理手机指南",
    desc: "把「如何用手机挂号」拆成 3 个清楚、不会让人紧张的步骤。社工说，越短、越具体，长者越愿意试。",
    minutes: 8, mode: "online", category: "elder", kind: "quiz",
    icon: "i-elder", org: "福田区银龄数字陪伴中心", district: "futian", projectId: "elder-digital",
    deliverable: "3 个步骤的简短说明", reviewMethod: "社工与长者代表试读", usage: "印成一页 A4 指南，放在社区服务台",
    reward: { coins: 65, materials: 2, seed: "lavender", xp: 120, redflower: 1 },
    card: { a: "#efe1c9", b: "#e8d6dc", ink: "#8b665f" }, featured: false,
    safety: "指南只涉及公开的公共服务流程，不收集长者的账号、密码或健康信息。",
    questions: [
      { q: "教长者打开医院公众号，第一步最适合写？", options: ["在微信顶部搜索医院名称并点开公众号", "先绑定银行卡", "先清除缓存"], answer: 0 },
      { q: "第二步「选择预约挂号」之后，应该提示？", options: ["先和身边的家人或社工确认想去的科室", "直接随便选一个科室", "关闭手机"], answer: 0 },
      { q: "遇到页面看不懂时，最合适的提示是？", options: ["截图给社区社工，或到服务台求助", "反复点击所有按钮", "把密码告诉陌生人"], answer: 0 }
    ]
  },
  {
    id: "poster", title: "为净滩活动挑一张海报文案", short: "净滩海报共创",
    desc: "盐田海岸周末要办一场净滩行动。请从标题与配色里选一版，让住在附近的邻居愿意停下来多看两秒。",
    minutes: 10, mode: "online", category: "environment", kind: "poster",
    icon: "i-sparkle", org: "盐田海岸守护队", district: "yantian", projectId: "coast-cleanup",
    deliverable: "1 个标题方向 + 1 套配色", reviewMethod: "机构传播志愿者复核", usage: "用于社区公告栏与活动报名页",
    reward: { coins: 70, materials: 2, seed: "cosmos", xp: 130, redflower: 1 },
    card: { a: "#f0dfc7", b: "#e5d9c3", ink: "#8b663e" }, featured: false,
    safety: "海报为演示共创，最终发布前会由合作机构确认活动时间、地点和安全提示。",
    headlines: ["把海风留给海，把垃圾带走", "周末净滩：和邻居一起捡回一片沙滩", "一只海鸟，不该被塑料困住"],
    palettes: [
      { name: "海岸青", bg: "#2f6268", accent: "#f2d28b" },
      { name: "暖陶土", bg: "#a95f48", accent: "#f7e2b8" },
      { name: "森林绿", bg: "#315b49", accent: "#f2c96b" }
    ],
    event: "12 月 7 日 · 盐田海滨栈道 · 08:30–11:00"
  },
  {
    id: "translation", title: "帮社区工具库校对使用说明", short: "校对工具库说明",
    desc: "坪山社区共享工具库新增了一批电钻和缝纫机。请把使用说明改得更短、更容易被第一次借用的人理解。",
    minutes: 6, mode: "online", category: "community", kind: "proofread",
    icon: "i-org", org: "坪山邻里工具库", district: "pingshan", projectId: "tool-library",
    deliverable: "3 条更清楚的操作提示", reviewMethod: "工具库管理员复核", usage: "打印并贴在工具借用柜上",
    reward: { coins: 55, materials: 2, seed: "sunflower", xp: 100, redflower: 1 },
    card: { a: "#e7e0cf", b: "#dfe8d2", ink: "#6b6d4c" }, featured: false,
    safety: "只处理公开的工具说明，不涉及借用人的个人信息。",
    draft: "借用工具前请检查外观，使用后请清洁并归还至原位。若发现损坏，请在归还时告知管理员。",
    questions: [
      { q: "哪一句最适合放在最前面？", options: ["借用前先检查工具是否完好", "工具很贵，请小心", "用完随便放回"], answer: 0 },
      { q: "发现损坏时，应该怎么做？", options: ["马上告知管理员并填写报修卡", "自己修好再还", "放回原处不说明"], answer: 0 },
      { q: "归还前最重要的一步是？", options: ["清洁工具并放回对应编号的位置", "把工具带回家", "拍照发朋友圈"], answer: 0 }
    ]
  },
  {
    id: "reading-volunteer", title: "社区阅读角周末整理", short: "周末阅读整理",
    desc: "帮社区阅读角把新到的一批书按年龄段分类、贴标签，并为下周的亲子共读活动布置桌椅。",
    minutes: 120, mode: "offline", category: "education", kind: "offline",
    icon: "i-book", org: "深圳青禾社区发展中心", district: "nanshan", projectId: "reading-corner",
    deliverable: "到场完成 2 小时服务", reviewMethod: "现场签到 + 机构负责人确认", usage: "计入线下志愿服务核验记录",
    reward: {}, card: { a: "#dfe9d6", b: "#eedfca", ink: "#4f7154" }, featured: false,
    safety: "线下活动需提前预约并现场签到。演示版仅展示预约流程，不会向真实机构提交个人信息。",
    schedule: "12 月 6 日（周六）14:00–16:00", capacity: "还需 4 位志愿者", address: "南山区粤海街道社区服务中心 2 楼"
  },
  {
    id: "elder-visit", title: "长者手机陪伴下午茶", short: "长者手机陪伴",
    desc: "在社工带领下，和长者一起练习视频通话、查看公交到站和识别诈骗短信。",
    minutes: 90, mode: "offline", category: "elder", kind: "offline",
    icon: "i-elder", org: "福田区银龄数字陪伴中心", district: "futian", projectId: "elder-digital",
    deliverable: "到场完成 1.5 小时陪伴", reviewMethod: "现场签到 + 社工确认服务时长", usage: "计入线下志愿服务核验记录",
    reward: {}, card: { a: "#efe1c9", b: "#e8d6dc", ink: "#8b665f" }, featured: false,
    safety: "线下服务由社工全程在场，不允许私下索取长者联系方式或账号信息。",
    schedule: "12 月 7 日（周日）15:00–16:30", capacity: "还需 3 位志愿者", address: "福田区园岭街道银龄服务中心"
  },
  {
    id: "beach-cleanup", title: "盐田海岸净滩行动", short: "盐田净滩行动",
    desc: "分组清理潮间带塑料垃圾，记录垃圾类型，为社区减塑倡议和海岸课堂收集真实数据。",
    minutes: 150, mode: "offline", category: "environment", kind: "offline",
    icon: "i-leaf", org: "盐田海岸守护队", district: "yantian", projectId: "coast-cleanup",
    deliverable: "到场完成 2.5 小时净滩", reviewMethod: "现场签到 + 领队确认并记录垃圾数据", usage: "计入线下志愿服务核验记录，并用于海岸课堂",
    reward: {}, card: { a: "#d8e9e3", b: "#e5dcc5", ink: "#3e6d68" }, featured: false,
    safety: "需穿防滑鞋并在现场签到。演示版仅展示预约流程，不会向真实机构提交个人信息。",
    schedule: "12 月 8 日（周一）08:30–11:00", capacity: "还需 8 位志愿者", address: "盐田区海滨栈道 3 号集合点"
  }
];
const TASK_BY_ID = Object.fromEntries(TASKS.map((t) => [t.id, t]));
const FEATURED_TASKS = TASKS.filter((t) => t.featured);

const ACTIVITIES = [
  {
    id: "activity-reading", title: "社区阅读角周末整理日", projectId: "reading-corner", district: "nanshan",
    date: "12 月 6 日（周六）", time: "14:00–16:00", duration: "2 小时", slots: "还需 4 人",
    org: "深圳青禾社区发展中心", address: "南山区粤海街道社区服务中心 2 楼",
    verification: "现场签到 + 机构负责人确认", content: "整理绘本、贴年龄标签、布置亲子共读区"
  },
  {
    id: "activity-elder", title: "长者手机陪伴下午茶", projectId: "elder-digital", district: "futian",
    date: "12 月 7 日（周日）", time: "15:00–16:30", duration: "1.5 小时", slots: "还需 3 人",
    org: "福田区银龄数字陪伴中心", address: "福田区园岭街道银龄服务中心",
    verification: "现场签到 + 社工确认服务时长", content: "一对一练习视频通话、公交查询与防诈骗提醒"
  },
  {
    id: "activity-cleanup", title: "盐田海岸净滩行动", projectId: "coast-cleanup", district: "yantian",
    date: "12 月 8 日（周一）", time: "08:30–11:00", duration: "2.5 小时", slots: "还需 8 人",
    org: "盐田海岸守护队", address: "盐田区海滨栈道 3 号集合点",
    verification: "现场签到 + 领队确认并记录垃圾数据", content: "清理潮间带垃圾、记录塑料垃圾类型"
  }
];
const ACTIVITY_BY_ID = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]));

const PROJECTS = [
  {
    id: "reading-corner", name: "社区儿童共享阅读角", short: "共享阅读角", district: "nanshan",
    type: "education", typeLabel: "教育儿童", icon: "i-book", x: 620, y: 650,
    org: "深圳青禾社区发展中心（示例机构）", address: "南山区粤海街道 · 社区服务中心 2 楼",
    beneficiaries: "6–12 岁社区儿童与流动儿童", statusText: "资源筹备中",
    need: "整理儿童阅读资源、招募线下志愿者、支持阅读空间改造",
    story: "社区里有很多孩子放学后没有安静阅读的地方。我们想一起把一间闲置活动室改造成共享阅读角：有书、有灯、有一张可以坐下来读完一本书的长桌。",
    online: { label: "线上成果被采纳", current: 68, target: 100, unit: "份" },
    offline: { label: "线下志愿服务", current: 42, target: 60, unit: "人次" },
    donation: { label: "腾讯公益捐赠", current: 18600, target: 30000, unit: "元" },
    taskIds: ["read-recommend", "proofread"], activityIds: ["activity-reading"], teamCount: 5,
    stageIndex: 2, updated: "2026-11-29", image: "reading",
    stages: [
      { title: "需求确认", state: "done", date: "2026-10-18", desc: "完成社区走访与儿童阅读需求评估，确认活动室改造范围和受益对象。", photo: "visit", org: "青禾社区发展中心" },
      { title: "资源筹备", state: "active", date: "持续更新", desc: "同步募集阅读资源、招募志愿者并筹集空间改造资金。三个进度分别推进，尚未开始施工。", photo: "resources", org: "青禾社区发展中心" },
      { title: "现场建设", state: "pending", date: "待满足启动条件", desc: "资源与资金达到机构设定条件后，由执行机构确认方案并开始改造；施工照片由机构上传。", photo: "build", org: "待执行机构确认" },
      { title: "验收开放", state: "pending", date: "待交付", desc: "完成建设、消防与安全验收，并由社区、学校和机构共同确认后，才可以标记为已开放。", photo: "open", org: "待验收" }
    ],
    updates: [
      { date: "11 月 29 日", text: "完成 68 份阅读资料的初步筛选，其中 41 份已由馆员复核。", photo: "resources" },
      { date: "11 月 24 日", text: "周末阅读角整理活动已有 18 位邻居报名。", photo: "visit" },
      { date: "11 月 18 日", text: "社区与学校共同确认了儿童使用时段和安全值守安排。", photo: "visit" }
    ],
    demo: true
  },
  {
    id: "elder-digital", name: "银龄数字陪伴计划", short: "银龄数字陪伴", district: "futian",
    type: "elder", typeLabel: "长者关怀", icon: "i-elder", x: 840, y: 620,
    org: "福田区银龄数字陪伴中心（示例机构）", address: "福田区园岭街道 · 银龄服务中心",
    beneficiaries: "社区独居与行动不便长者", statusText: "志愿者招募中",
    need: "整理手机使用指南、招募线下陪伴志愿者",
    story: "对很多长者来说，医院挂号、公交查询和视频通话都像一道门槛。我们想用一张纸、一次陪伴，把这道门槛变低一点。",
    online: { label: "线上指南被采纳", current: 34, target: 50, unit: "份" },
    offline: { label: "线下陪伴服务", current: 18, target: 30, unit: "人次" },
    donation: { label: "腾讯公益捐赠", current: 8200, target: 20000, unit: "元" },
    taskIds: ["elder-guide"], activityIds: ["activity-elder"], teamCount: 3,
    stageIndex: 2, updated: "2026-11-27", image: "elder",
    stages: [], updates: [], demo: true
  },
  {
    id: "community-garden", name: "罗湖社区花园共治", short: "社区花园共治", district: "luohu",
    type: "environment", typeLabel: "环境保护", icon: "i-leaf", x: 990, y: 650,
    org: "罗湖区绿邻社区行动（示例机构）", address: "罗湖区翠竹街道 · 社区花园",
    beneficiaries: "社区居民与附近学校儿童", statusText: "持续参与中",
    need: "整理种植记录、招募花园维护志愿者",
    story: "一块被遗忘的边角地，能不能变成邻居们一起种花、认识彼此的地方？我们正在尝试把答案种出来。",
    online: { label: "线上种植记录", current: 26, target: 40, unit: "份" },
    offline: { label: "花园维护服务", current: 22, target: 30, unit: "人次" },
    donation: { label: "腾讯公益捐赠", current: 5200, target: 12000, unit: "元" },
    taskIds: [], activityIds: [], teamCount: 2,
    stageIndex: 3, updated: "2026-11-25", image: "garden", stages: [], updates: [], demo: true
  },
  {
    id: "children-books", name: "流动儿童阅读包", short: "流动儿童阅读包", district: "baoan",
    type: "education", typeLabel: "教育儿童", icon: "i-book", x: 300, y: 500,
    org: "宝安区小树苗儿童服务中心（示例机构）", address: "宝安区新安街道 · 社区儿童之家",
    beneficiaries: "社区流动儿童与家庭", statusText: "线上资料整理中",
    need: "整理适龄书目、制作阅读包清单",
    story: "一个可以带回家的阅读包，可能是一个孩子第一次拥有自己的书。我们想为 200 个孩子准备它。",
    online: { label: "阅读包清单被采纳", current: 120, target: 200, unit: "份" },
    offline: { label: "线下发放服务", current: 28, target: 40, unit: "人次" },
    donation: { label: "腾讯公益捐赠", current: 9600, target: 25000, unit: "元" },
    taskIds: [], activityIds: [], teamCount: 4,
    stageIndex: 2, updated: "2026-11-26", image: "books", stages: [], updates: [], demo: true
  },
  {
    id: "learning-space", name: "城中村儿童学习空间", short: "儿童学习空间", district: "longgang",
    type: "education", typeLabel: "教育儿童", icon: "i-school", x: 1000, y: 400,
    org: "龙岗区禾苗社区教育中心（示例机构）", address: "龙岗区坂田街道 · 社区学习空间",
    beneficiaries: "城中村儿童与课后托管儿童", statusText: "建设筹备中",
    need: "整理学习资料、招募课后陪伴志愿者",
    story: "让放学后的两小时，有一个安全、安静、有人陪着写作业的地方。",
    online: { label: "学习资料被采纳", current: 45, target: 80, unit: "份" },
    offline: { label: "课后陪伴服务", current: 19, target: 30, unit: "人次" },
    donation: { label: "腾讯公益捐赠", current: 12000, target: 40000, unit: "元" },
    taskIds: [], activityIds: [], teamCount: 2,
    stageIndex: 2, updated: "2026-11-22", image: "classroom", stages: [], updates: [], demo: true
  },
  {
    id: "coast-cleanup", name: "盐田海岸净滩行动", short: "海岸净滩行动", district: "yantian",
    type: "environment", typeLabel: "环境保护", icon: "i-leaf", x: 1120, y: 610,
    org: "盐田海岸守护队（示例机构）", address: "盐田区海滨栈道 · 集合点",
    beneficiaries: "海岸社区与海洋生态", statusText: "志愿者招募中",
    need: "制作宣传海报、招募净滩志愿者、记录垃圾数据",
    story: "季候风过后，海滩上留下很多塑料碎片。我们想和邻居一起，把沙滩还给海鸟和散步的人。",
    online: { label: "传播成果被采纳", current: 55, target: 80, unit: "份" },
    offline: { label: "净滩志愿服务", current: 31, target: 50, unit: "人次" },
    donation: { label: "腾讯公益捐赠", current: 4300, target: 10000, unit: "元" },
    taskIds: ["poster"], activityIds: ["activity-cleanup"], teamCount: 3,
    stageIndex: 2, updated: "2026-11-28", image: "coast", stages: [], updates: [], demo: true
  },
  {
    id: "marine-class", name: "大鹏海洋课堂", short: "大鹏海洋课堂", district: "dapeng",
    type: "environment", typeLabel: "环境保护", icon: "i-leaf", x: 1350, y: 680,
    org: "大鹏海洋自然教育中心（示例机构）", address: "大鹏新区葵涌街道 · 海洋课堂",
    beneficiaries: "大鹏社区儿童与亲子家庭", statusText: "课程筹备中",
    need: "整理海洋知识资料、招募课堂协助志愿者",
    story: "把潮间带变成一间没有围墙的教室，让孩子认识身边的海洋。",
    online: { label: "海洋课程资料", current: 18, target: 30, unit: "份" },
    offline: { label: "课堂协助服务", current: 12, target: 20, unit: "人次" },
    donation: { label: "腾讯公益捐赠", current: 6000, target: 15000, unit: "元" },
    taskIds: [], activityIds: [], teamCount: 1,
    stageIndex: 2, updated: "2026-11-20", image: "marine", stages: [], updates: [], demo: true
  },
  {
    id: "food-garden", name: "光明社区食物花园", short: "食物花园", district: "guangming",
    type: "community", typeLabel: "社区建设", icon: "i-garden", x: 520, y: 310,
    org: "光明区邻里食物花园（示例机构）", address: "光明区光明街道 · 社区花园",
    beneficiaries: "社区家庭与独居长者", statusText: "种植季进行中",
    need: "整理种植排班、招募周末维护志愿者",
    story: "把社区边角地种成一小块可以分享的菜园，收成会送给附近的独居长者。",
    online: { label: "种植记录被采纳", current: 22, target: 35, unit: "份" },
    offline: { label: "花园维护服务", current: 16, target: 25, unit: "人次" },
    donation: { label: "腾讯公益捐赠", current: 3500, target: 9000, unit: "元" },
    taskIds: [], activityIds: [], teamCount: 2,
    stageIndex: 3, updated: "2026-11-23", image: "garden", stages: [], updates: [], demo: true
  },
  {
    id: "accessibility-map", name: "龙华无障碍出行地图", short: "无障碍出行地图", district: "longhua",
    type: "accessibility", typeLabel: "无障碍支持", icon: "i-map", x: 720, y: 350,
    org: "深圳无障碍出行志愿组（示例机构）", address: "龙华区民治街道 · 社区服务中心",
    beneficiaries: "轮椅使用者、视障人士与行动不便长者", statusText: "信息校对中",
    need: "校对无障碍设施信息、补充出行提示",
    story: "一张准确的无障碍地图，可以让一次普通的出门不再需要提前做很多心理准备。",
    online: { label: "无障碍信息被采纳", current: 40, target: 50, unit: "条" },
    offline: { label: "线下实测服务", current: 14, target: 25, unit: "人次" },
    donation: { label: "腾讯公益捐赠", current: 2800, target: 8000, unit: "元" },
    taskIds: ["accessibility"], activityIds: [], teamCount: 2,
    stageIndex: 2, updated: "2026-11-29", image: "accessibility", stages: [], updates: [], demo: true
  },
  {
    id: "tool-library", name: "坪山社区共享工具库", short: "共享工具库", district: "pingshan",
    type: "community", typeLabel: "社区建设", icon: "i-org", x: 1270, y: 430,
    org: "坪山邻里工具库（示例机构）", address: "坪山区坪山街道 · 社区共享空间",
    beneficiaries: "社区居民、维修志愿者与小型公益团队", statusText: "持续开放中",
    need: "校对使用说明、整理工具借用指南",
    story: "一把不常用的电钻，可以在邻居之间被借来借去。共享工具库让「不用买」也成为一种社区互助。",
    online: { label: "使用指南被采纳", current: 30, target: 50, unit: "份" },
    offline: { label: "工具维护服务", current: 20, target: 35, unit: "人次" },
    donation: { label: "腾讯公益捐赠", current: 5000, target: 12000, unit: "元" },
    taskIds: ["translation"], activityIds: [], teamCount: 1,
    stageIndex: 3, updated: "2026-11-24", image: "tools", stages: [], updates: [], demo: true
  },
  {
    id: "community-fund", name: "社区公益微基金", short: "社区微基金", district: "futian",
    type: "donation", typeLabel: "公益募捐", icon: "i-heart", x: 782, y: 672,
    org: "深圳市社区公益促进会（示例机构）", address: "福田区园岭街道 · 社区公益空间",
    beneficiaries: "社区内的小型公益行动与自发志愿小组", statusText: "持续募集",
    need: "为阅读会、无障碍提示、长者课堂等微小行动提供小额资金",
    story: "有些好事很小：一场楼道阅读会、一张无障碍坡道提示、一次长者手机课。微基金想把它们接住。",
    online: { label: "微行动方案被采纳", current: 20, target: 40, unit: "份" },
    offline: { label: "社区居民参与", current: 10, target: 20, unit: "人次" },
    donation: { label: "腾讯公益捐赠", current: 12400, target: 50000, unit: "元" },
    taskIds: [], activityIds: [], teamCount: 2,
    stageIndex: 2, updated: "2026-11-21", image: "donation", stages: [], updates: [], demo: true
  }
];
const PROJECT_BY_ID = Object.fromEntries(PROJECTS.map((p) => [p.id, p]));
const PROJECT = PROJECT_BY_ID["reading-corner"];
const LETTERS = [];
const COMPLETED_PROJECT = { title: "深水埗巷口阅读角", quote: "", books: 0, children: 0, borrowed: 0, note: "" };
const PLACE_BY_ID = Object.fromEntries(PROJECTS.map((p) => [p.id, p]));
const MAP_PLACES = PROJECTS;

const DISTRICTS = [
  {
    id: "nanshan", name: "南山区", label: { x: 610, y: 600 }, path: "M 480 480 C 570 460 700 470 780 520 L 800 600 L 760 700 C 700 760 600 780 520 750 L 480 660 C 450 600 450 540 480 480Z",
    summary: "高校、科技园区与老社区交错，儿童阅读、长者数字陪伴和海岸生态都有真实需求。",
    groups: ["社区儿童", "科技园区年轻家庭", "独居长者"], recent: "阅读角完成 68 份资料审核", activity: "周末阅读整理"
  },
  {
    id: "futian", name: "福田区", label: { x: 870, y: 600 }, path: "M 820 480 C 900 490 940 530 940 590 L 960 700 L 880 740 L 820 700 L 800 610 L 780 540Z",
    summary: "城市中心区，社区长者数字陪伴与儿童友好空间需求集中。",
    groups: ["独居长者", "双职工家庭儿童"], recent: "银龄手机课堂新增 18 份指南", activity: "长者手机陪伴"
  },
  {
    id: "luohu", name: "罗湖区", label: { x: 1000, y: 650 }, path: "M 930 520 C 1010 530 1070 550 1090 640 L 1100 730 L 1000 750 C 930 730 900 680 900 620 L 900 560Z",
    summary: "老城区密度高，社区花园和邻里公共空间是居民最常提到的需求。",
    groups: ["老旧小区居民", "社区儿童"], recent: "社区花园完成第二块共享种植床", activity: "花园共治日"
  },
  {
    id: "baoan", name: "宝安区", label: { x: 280, y: 500 }, path: "M 100 250 C 160 170 260 140 360 160 L 440 210 L 430 360 L 450 520 L 460 650 C 420 710 340 740 270 720 C 190 700 130 620 110 520 C 90 430 80 330 100 250Z",
    summary: "产业社区与新市民家庭多，流动儿童阅读包和课后陪伴需求持续。",
    groups: ["流动儿童", "新就业群体家庭"], recent: "120 份阅读包清单进入复核", activity: "阅读包整理"
  },
  {
    id: "longgang", name: "龙岗区", label: { x: 940, y: 380 }, path: "M 800 260 C 900 200 1020 210 1080 290 L 1120 420 C 1090 500 1010 530 930 520 L 840 460 L 820 390Z",
    summary: "城中村与大型社区并存，儿童课后学习空间和志愿者需求明显。",
    groups: ["城中村儿童", "课后托管家庭"], recent: "学习空间完成第一轮需求访谈", activity: "课后陪伴"
  },
  {
    id: "yantian", name: "盐田区", label: { x: 1090, y: 620 }, path: "M 1120 460 C 1180 520 1190 590 1160 670 L 1100 720 C 1050 700 1010 650 1010 590 L 1010 520 L 1080 490Z",
    summary: "滨海社区对海洋生态、净滩活动和自然教育有持续参与意愿。",
    groups: ["滨海社区居民", "海洋生态"], recent: "净滩活动招募到 31 位志愿者", activity: "海岸净滩"
  },
  {
    id: "dapeng", name: "大鹏新区", label: { x: 1370, y: 650 }, path: "M 1320 345 C 1420 380 1480 460 1510 540 L 1450 700 C 1400 770 1320 800 1260 760 C 1230 730 1230 680 1260 640 L 1310 560 L 1370 460Z",
    summary: "山海资源丰富，海洋课堂与社区自然教育正在筹备。",
    groups: ["社区儿童", "亲子家庭"], recent: "海洋课堂完成 3 次试讲", activity: "海洋课堂"
  },
  {
    id: "guangming", name: "光明区", label: { x: 520, y: 270 }, path: "M 360 160 C 450 120 540 130 610 180 L 620 290 C 590 350 540 370 470 380 L 440 300 L 440 210Z",
    summary: "新社区与农田交错，食物花园把种植、邻里互助和长者关怀连接起来。",
    groups: ["社区家庭", "独居长者"], recent: "食物花园完成秋季收成分送", activity: "周末花园维护"
  },
  {
    id: "longhua", name: "龙华区", label: { x: 700, y: 320 }, path: "M 610 180 C 700 150 770 190 800 260 L 820 390 C 780 460 700 480 620 450 L 600 370 L 620 290Z",
    summary: "人口密集、通勤半径长，无障碍出行信息和社区公共空间需求突出。",
    groups: ["轮椅使用者", "行动不便长者"], recent: "无障碍地图新增 5 个电梯点位", activity: "无障碍实测"
  },
  {
    id: "pingshan", name: "坪山区", label: { x: 1240, y: 400 }, path: "M 1080 290 C 1170 250 1270 280 1320 345 L 1370 460 C 1330 530 1250 550 1170 520 L 1120 460 L 1120 420Z",
    summary: "社区互助与工具共享活跃，共享工具库正在成为邻里互助的新入口。",
    groups: ["社区居民", "维修志愿者"], recent: "共享工具库新增 12 件工具", activity: "工具维护日"
  }
];
const DISTRICT_BY_ID = Object.fromEntries(DISTRICTS.map((d) => [d.id, d]));

const TEAM_DEFAULT = {
  joined: true, id: "team-reading", name: "一平方米阅读小队", emblem: "阅", color: "#d67957",
  level: 4, rank: 12, totalTeams: 86,
  motto: "把一本书，读到另一个人手里。",
  members: [
    { name: "小芽", role: "发起人", avatar: "芽", color: "#f3d498", online: true },
    { name: "阿栗", role: "阅读志愿者", avatar: "栗", color: "#d8c7a8", online: true },
    { name: "木木", role: "海报设计", avatar: "木", color: "#b8cfb2", online: true },
    { name: "阿森", role: "线下领队", avatar: "森", color: "#c4d5d9", online: false },
    { name: "团子", role: "资料校对", avatar: "团", color: "#e7c4c0", online: true },
    { name: "夕夕", role: "新成员", avatar: "夕", color: "#d8c6df", online: false }
  ],
  contributions: { online: 38, offline: 12, donation: 2400 },
  challenge: { title: "7 天儿童阅读支持挑战", desc: "每位成员完成 1 次有效阅读行动，小队一起点亮 7 天。", current: 3, target: 5, unit: "次有效行动", reward: "共同解锁「小队树屋」" },
  facility: { name: "小队树屋", current: 4, target: 6, desc: "完成挑战后，树屋会多一盏夜灯和一层可以看星星的小平台。" },
  recent: [
    { date: "今天 09:20", text: "小芽的「社区阅读角绘本推荐」已通过机构审核。", icon: "i-check" },
    { date: "昨天", text: "阿栗报名了周六的社区阅读角整理活动。", icon: "i-calendar" },
    { date: "11 月 27 日", text: "小队共同完成 38 份线上阅读资料。", icon: "i-book" }
  ]
};
const PUBLIC_TEAMS = [
  { id: "team-garden", name: "周末花园小分队", emblem: "花", color: "#7d9b75", members: 8, level: 3, focus: "社区花园与自然教育", location: "罗湖区" },
  { id: "team-elder", name: "银龄数字搭子", emblem: "陪", color: "#c9a15e", members: 11, level: 4, focus: "长者数字陪伴", location: "福田区" },
  { id: "team-coast", name: "盐田海岸守望", emblem: "海", color: "#6d9d9b", members: 16, level: 5, focus: "海岸净滩与海洋课堂", location: "盐田区" }
];
const INVITE_FRIENDS = [
  { name: "阿柚", note: "上次一起做过净滩", avatar: "柚", color: "#e0c2a0" },
  { name: "北北", note: "喜欢阅读与插画", avatar: "北", color: "#c6d3b8" },
  { name: "小满", note: "周末有空做线下志愿", avatar: "满", color: "#d9c9df" }
];
const ACHIEVEMENTS = [
  { id: "first-online", title: "第一份被采纳的成果", desc: "完成 1 次线上微公益并获机构采纳", icon: "i-check", need: 1, type: "online" },
  { id: "five-online", title: "阅读的资料够多了", desc: "累计 5 份线上成果被采纳", icon: "i-book", need: 5, type: "online" },
  { id: "team", title: "不是一个人", desc: "加入或创建一支公益小队", icon: "i-users", need: 1, type: "team" },
  { id: "offline", title: "把时间带到现场", desc: "完成 1 次经机构核验的线下服务", icon: "i-calendar", need: 1, type: "offline" },
  { id: "flower", title: "花园有了名字", desc: "收获 5 朵来自公益行动的花", icon: "i-flower", need: 5, type: "garden" },
  { id: "seven-days", title: "七天的微光", desc: "连续参与公益 7 天", icon: "i-flame", need: 7, type: "streak" }
];

const SEED_REVIEWS = {
  "read-recommend": { status: "adopted", submittedAt: isoDaysAgo(2) + "T16:40:00", reviewedAt: isoDaysAgo(2) + "T16:48:00", title: "为社区阅读角挑选 3 本适龄绘本", projectId: "reading-corner", rewardGiven: true, reviewNote: "3 本绘本均已进入下一批借阅袋。" },
  "elder-guide": { status: "adopted", submittedAt: isoDaysAgo(4) + "T20:12:00", reviewedAt: isoDaysAgo(4) + "T20:25:00", title: "为长者手机课堂整理 3 步指南", projectId: "elder-digital", rewardGiven: true, reviewNote: "社工已采用其中 2 个步骤，制作成社区服务台提示卡。" },
  "accessibility": { status: "adopted", submittedAt: isoDaysAgo(6) + "T13:05:00", reviewedAt: isoDaysAgo(6) + "T13:18:00", title: "校对 3 条无障碍出行提示", projectId: "accessibility-map", rewardGiven: true, reviewNote: "已更新到龙华区无障碍出行指南。" }
};
const DEFAULT_HISTORY = [
  { id: "h1", date: isoDaysAgo(2), time: "16:40", title: "为社区阅读角挑选 3 本适龄绘本", detail: "成果已被深圳青禾社区发展中心采纳", projectId: "reading-corner", minutes: 5, icon: "i-book", type: "线上微公益", status: "adopted" },
  { id: "h2", date: isoDaysAgo(4), time: "20:12", title: "为长者手机课堂整理 3 步指南", detail: "社工已采用其中 2 个步骤", projectId: "elder-digital", minutes: 8, icon: "i-elder", type: "线上微公益", status: "adopted" },
  { id: "h3", date: isoDaysAgo(6), time: "13:05", title: "校对 3 条无障碍出行提示", detail: "已更新到龙华区无障碍出行指南", projectId: "accessibility-map", minutes: 7, icon: "i-map", type: "线上微公益", status: "adopted" },
  { id: "h4", date: isoDaysAgo(9), time: "09:00", title: "参加盐田海岸净滩行动", detail: "由盐田海岸守护队完成现场核验", projectId: "coast-cleanup", minutes: 150, icon: "i-leaf", type: "线下志愿", status: "verified" },
  { id: "h5", date: isoDaysAgo(12), time: "21:44", title: "加入「一平方米阅读小队」", detail: "开始和 5 位朋友一起做公益", projectId: "reading-corner", minutes: 1, icon: "i-users", type: "小队" }
];

const DEFAULT_STATE = {
  version: 2,
  user: {
    name: "小芽", cityName: "深圳", level: 4, xp: 1300, xpNext: 1800,
    streak: 6, bestStreak: 12, coins: 860, materials: 28, redflowers: 12,
    gardenLevel: 3, gardenXp: 42, gardenXpNext: 100, lastActionDate: isoDaysAgo(1),
    offlineVerified: 2, offlineHours: 6, donationVerified: 0
  },
  seeds: { sunflower: 2, cornflower: 1, lavender: 2, cosmos: 1, hope: 1, kapok: 0 },
  buildings: {
    library: { level: 2 }, school: { level: 1 }, children: { level: 2 },
    garden: { level: 1 }, park: { level: 2 }, shop: { level: 1 }, community: { level: 1 }
  },
  selectedBuilding: null,
  garden: {
    selectedSeed: "sunflower", selectedPlot: 0, harvested: { sunflower: 3, lavender: 2, cornflower: 1, cosmos: 0 },
    plots: [
      { seed: "lavender", stage: 3, water: 3 },
      { seed: "sunflower", stage: 2, water: 2 },
      { seed: "cosmos", stage: 1, water: 1 },
      { seed: "sunflower", stage: 3, water: 3 },
      { seed: "cornflower", stage: 1, water: 0 },
      { seed: null, stage: 0, water: 0 },
      { seed: null, stage: 0, water: 0 },
      { seed: null, stage: 0, water: 0 }
    ]
  },
  reviews: SEED_REVIEWS,
  history: DEFAULT_HISTORY,
  team: TEAM_DEFAULT,
  cityMap: { selectedDistrictId: "nanshan", type: "all", onlineOnly: false, query: "", panelCollapsed: false },
  projectDelta: Object.fromEntries(PROJECTS.map((p) => [p.id, { online: 0, offline: 0, donation: 0 }])),
  activitiesSigned: [],
  donationRecords: [],
  notifications: 2
};

/* ------------------------------------------------------------------
   State
   ------------------------------------------------------------------ */
function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
function deepMerge(base, saved) {
  if (Array.isArray(base) || Array.isArray(saved) || typeof base !== "object" || typeof saved !== "object" || base === null || saved === null) {
    return saved === undefined ? clone(base) : clone(saved);
  }
  const out = clone(base);
  Object.keys(saved).forEach((key) => {
    if (key in base) out[key] = deepMerge(base[key], saved[key]);
    else out[key] = clone(saved[key]);
  });
  return out;
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return clone(DEFAULT_STATE);
    return deepMerge(DEFAULT_STATE, JSON.parse(raw));
  } catch (err) {
    console.warn("Could not load CITY BLOOM state", err);
    return clone(DEFAULT_STATE);
  }
}
let state = loadState();
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (err) { console.warn("Could not save", err); }
}
function resetState() {
  state = clone(DEFAULT_STATE);
  save();
  location.reload();
}
function reviewFor(taskId) { return state.reviews[taskId] || null; }
function isTaskDone(taskId) { return reviewFor(taskId)?.status === "adopted"; }
function isTaskReviewing(taskId) { return reviewFor(taskId)?.status === "reviewing"; }
function adoptedTodayCount() {
  return Object.values(state.reviews).filter((r) => r.status === "adopted" && (r.reviewedAt || "").slice(0, 10) === todayKey()).length;
}
function dailyDoneCount() { return adoptedTodayCount(); }
function seedTotal() { return Object.values(state.seeds).reduce((a, b) => a + b, 0); }
function projectValue(projectId, key) {
  const project = PROJECT_BY_ID[projectId];
  if (!project) return 0;
  const base = project[key]?.current || 0;
  const delta = state.projectDelta?.[projectId]?.[key] || 0;
  return base + delta;
}
function projectPct(projectId, key) {
  const project = PROJECT_BY_ID[projectId];
  if (!project) return 0;
  const value = projectValue(projectId, key);
  return clamp((value / (project[key]?.target || 1)) * 100, 0, 100);
}
function readLetterIds() { return state.lettersRead || []; }
function isLetterRead(id) { return readLetterIds().includes(id); }

/* ------------------------------------------------------------------
   Small art helpers
   ------------------------------------------------------------------ */
function treeSVG(x, y, s = 1, tone = "#6f9367", type = "round", opacity = 1) {
  const t = tone;
  if (type === "pine") {
    return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${opacity}">
      <ellipse cx="2" cy="3" rx="16" ry="5" fill="#4d5138" opacity=".14"/>
      <path d="M0 2V-9" stroke="#816544" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M0 -50 14 -22H8L19 -5H-19L-8 -22H-14Z" fill="${t}" stroke="#4e724f" stroke-width=".6"/>
      <path d="M0 -44v36" stroke="#7fa176" stroke-width="1" opacity=".55"/>
    </g>`;
  }
  if (type === "blossom") {
    return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${opacity}">
      <ellipse cx="3" cy="3" rx="17" ry="5" fill="#4d5138" opacity=".13"/>
      <path d="M0 3V-10" stroke="#806343" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="-9" cy="-19" r="12" fill="#d7a7a0"/><circle cx="7" cy="-23" r="13" fill="#e4b8ae"/><circle cx="16" cy="-12" r="9" fill="#c9908d"/><circle cx="-2" cy="-32" r="9" fill="#eac7bc"/>
    </g>`;
  }
  if (type === "bush") {
    return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${opacity}">
      <ellipse cx="0" cy="2" rx="22" ry="6" fill="#4d5138" opacity=".12"/>
      <circle cx="-12" cy="-7" r="12" fill="${t}"/><circle cx="3" cy="-12" r="14" fill="${t}"/><circle cx="16" cy="-5" r="10" fill="${t}" opacity=".9"/>
    </g>`;
  }
  return `<g class="tree-sway" transform="translate(${x} ${y}) scale(${s})" opacity="${opacity}">
    <ellipse cx="4" cy="4" rx="20" ry="6" fill="#4d5138" opacity=".14"/>
    <path d="M0 4V-9" stroke="#806343" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="-11" cy="-18" r="13" fill="${t}" opacity=".94"/>
    <circle cx="7" cy="-24" r="15" fill="${t}"/>
    <circle cx="19" cy="-12" r="10" fill="${t}" opacity=".85"/>
    <circle cx="-2" cy="-33" r="10" fill="#8ab27c" opacity=".6"/>
    <circle cx="-12" cy="-24" r="5" fill="#a2c18f" opacity=".4"/>
  </g>`;
}

function flowerHead(type, cx, cy, scale = 1) {
  const def = SEED_DEFS[type] || SEED_DEFS.cosmos;
  if (type === "sunflower") {
    let petals = "";
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      petals += `<ellipse cx="${cx + Math.cos(a) * 11 * scale}" cy="${cy + Math.sin(a) * 11 * scale}" rx="${4.6 * scale}" ry="${8 * scale}" transform="rotate(${(a * 180) / Math.PI + 90} ${cx + Math.cos(a) * 11 * scale} ${cy + Math.sin(a) * 11 * scale})" fill="${def.main}"/>`;
    }
    return `${petals}<circle cx="${cx}" cy="${cy}" r="${7.5 * scale}" fill="${def.dark}"/><circle cx="${cx - 2 * scale}" cy="${cy - 2 * scale}" r="${2.4 * scale}" fill="#a87c3d" opacity=".6"/>`;
  }
  if (type === "lavender") {
    let bulbs = "";
    for (let i = 0; i < 7; i++) {
      const yy = cy - i * 7 * scale;
      bulbs += `<ellipse cx="${cx + (i % 2 ? 3 : -2) * scale}" cy="${yy}" rx="${4.4 * scale}" ry="${3.4 * scale}" fill="${i % 2 ? def.main : def.light}"/>`;
    }
    return bulbs;
  }
  if (type === "kapok") {
    return `<g>${[0, 72, 144, 216, 288].map((deg) => `<ellipse cx="${cx}" cy="${cy - 8 * scale}" rx="${5 * scale}" ry="${9 * scale}" transform="rotate(${deg} ${cx} ${cy})" fill="${def.main}"/>`).join("")}<circle cx="${cx}" cy="${cy}" r="${4 * scale}" fill="${def.dark}"/></g>`;
  }
  if (type === "hope") {
    let petals = "";
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      petals += `<path d="M${cx} ${cy} Q${cx + Math.cos(a - 0.35) * 16 * scale} ${cy + Math.sin(a - 0.35) * 16 * scale} ${cx + Math.cos(a) * 14 * scale} ${cy + Math.sin(a) * 14 * scale} Q${cx + Math.cos(a + 0.35) * 16 * scale} ${cy + Math.sin(a + 0.35) * 16 * scale} ${cx} ${cy}Z" fill="${i % 2 ? def.main : def.dark}" opacity=".92"/>`;
    }
    return `${petals}<circle cx="${cx}" cy="${cy}" r="${4.2 * scale}" fill="${def.light}"/>`;
  }
  // cosmos / cornflower — a ring of simple petals
  const count = type === "cornflower" ? 8 : 7;
  let petals = "";
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count;
    petals += `<ellipse cx="${cx + Math.cos(a) * 9 * scale}" cy="${cy + Math.sin(a) * 9 * scale}" rx="${4.3 * scale}" ry="${7.6 * scale}" transform="rotate(${(a * 180) / Math.PI + 90} ${cx + Math.cos(a) * 9 * scale} ${cy + Math.sin(a) * 9 * scale})" fill="${i % 2 ? def.main : def.light}"/>`;
  }
  return `${petals}<circle cx="${cx}" cy="${cy}" r="${4.6 * scale}" fill="${def.dark}" opacity=".8"/>`;
}

function flowerSVG(type, stage = 3) {
  const def = SEED_DEFS[type] || SEED_DEFS.cosmos;
  if (stage <= 0) {
    return `<svg viewBox="0 0 80 100" class="flower-svg" aria-hidden="true">
      <ellipse cx="40" cy="90" rx="19" ry="5" fill="#5a442d" opacity=".22"/>
      <path d="M24 88c4-8 28-8 32 0" fill="#8c6e4a"/>
      <ellipse cx="40" cy="84" rx="4.6" ry="6" fill="${def.dark}" transform="rotate(24 40 84)"/>
      <path d="M40 82c2-6 7-8 11-5-3 4-7 6-11 5Z" fill="#7ca071"/>
    </svg>`;
  }
  if (stage === 1) {
    return `<svg viewBox="0 0 80 100" class="flower-svg" aria-hidden="true">
      <ellipse cx="40" cy="92" rx="18" ry="5" fill="#5a442d" opacity=".2"/>
      <path d="M40 90V62" stroke="#668c5a" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M40 78c-12 0-18-7-18-15 10 0 18 5 18 15Z" fill="#7ea06d"/>
      <path d="M40 72c10 0 16-6 16-13-9 0-16 4-16 13Z" fill="#8eae79"/>
      <circle cx="40" cy="60" r="4" fill="${def.light}" opacity=".8"/>
    </svg>`;
  }
  if (stage === 2) {
    return `<svg viewBox="0 0 80 100" class="flower-svg" aria-hidden="true">
      <ellipse cx="40" cy="94" rx="18" ry="5" fill="#5a442d" opacity=".2"/>
      <path d="M40 92V42" stroke="#64885a" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M40 74c-14 0-21-8-21-17 12 0 21 6 21 17Z" fill="#7e9f6c"/>
      <path d="M40 64c12 0 19-7 19-15-11 0-19 5-19 15Z" fill="#8faE7a"/>
      <path d="M40 47c-5-4-5-12 0-16 5 4 5 12 0 16Z" fill="${def.light}"/>
      <path d="M40 47c-6 0-9-5-8-10 5 0 8 4 8 10Z" fill="${def.main}"/>
      <circle cx="40" cy="36" r="4.5" fill="${def.main}"/>
    </svg>`;
  }
  const tall = type === "sunflower" ? 56 : type === "lavender" ? 78 : type === "kapok" ? 55 : 61;
  const cy = 94 - tall;
  return `<svg viewBox="0 0 80 100" class="flower-svg" aria-hidden="true">
    <ellipse cx="40" cy="95" rx="19" ry="5" fill="#5a442d" opacity=".2"/>
    <path d="M40 94V${type === "sunflower" ? 38 : 33}" stroke="#628852" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M40 79c-15 0-22-9-22-18 13 0 22 7 22 18Z" fill="#789b66"/>
    <path d="M40 68c13 0 20-7 20-16-12 0-20 5-20 16Z" fill="#8eae79"/>
    ${type === "lavender" ? `<path d="M40 41c-8-5-13-15-13-25" stroke="#7e9f6c" stroke-width="1.4" fill="none"/>` : ""}
    ${flowerHead(type, 40, cy, type === "sunflower" ? 1.05 : 1.15)}
  </svg>`;
}

function seedArt(type) {
  const def = SEED_DEFS[type] || SEED_DEFS.cosmos;
  return `<svg viewBox="0 0 80 100" class="flower-svg" aria-hidden="true">
    <path d="M40 95V36" stroke="#628852" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M40 80c-15 0-22-9-22-18 13 0 22 7 22 18Z" fill="#789b66"/>
    <path d="M40 69c13 0 20-7 20-16-12 0-20 5-20 16Z" fill="#8eae79"/>
    ${flowerHead(type, 40, 30 - (type === "lavender" ? 6 : 0), type === "sunflower" ? 1.1 : 1.2)}
  </svg>`;
}

function smallReadingSceneSVG(kind = "measure") {
  if (kind === "drawing") {
    return `<svg viewBox="0 0 120 90" aria-hidden="true">
      <rect width="120" height="90" fill="#f7ecd4"/>
      <path d="M12 70h96M22 72V38l38-18 38 18v34" fill="none" stroke="#b87956" stroke-width="2.2"/>
      <path d="M22 38l38 18 38-18" fill="none" stroke="#b87956" stroke-width="2.2"/>
      <rect x="37" y="55" width="20" height="15" fill="#9dc0b2"/><rect x="63" y="55" width="20" height="15" fill="#9dc0b2"/>
      <circle cx="60" cy="25" r="8" fill="#f1c94f"/><path d="M92 70V48" stroke="#6d8c5d" stroke-width="2"/><circle cx="92" cy="45" r="8" fill="#79a06e"/>
      <text x="60" y="84" text-anchor="middle" font-size="6" fill="#9a7b56" font-family="serif">我画的阅读室</text>
    </svg>`;
  }
  if (kind === "reading") {
    return `<svg viewBox="0 0 120 90" aria-hidden="true">
      <rect width="120" height="90" fill="#dce7d2"/>
      <rect x="0" y="58" width="120" height="32" fill="#cdb88d"/>
      <path d="M0 58h120" stroke="#b39c72" stroke-width="1"/>
      <rect x="12" y="12" width="48" height="46" rx="2" fill="#f2e6ca" stroke="#9b8362"/>
      <path d="M12 30h48M26 12v46M46 12v46" stroke="#b4a078" stroke-width="1"/>
      <g fill="#799f7d"><rect x="17" y="17" width="5" height="9"/><rect x="31" y="17" width="5" height="9"/><rect x="51" y="17" width="5" height="9"/></g>
      <rect x="78" y="24" width="30" height="34" rx="1" fill="#f7eedb" stroke="#a68e6b"/>
      <path d="M78 36h30M78 46h30" stroke="#c3b18d" stroke-width="1"/>
      <circle cx="90" cy="47" r="6" fill="#b97b5e"/><path d="M90 53v8" stroke="#7d6650" stroke-width="2"/>
      <path d="M61 66h32" stroke="#a68e6b" stroke-width="3"/>
      <circle cx="70" cy="61" r="5" fill="#8f6b4d"/><path d="M70 66v10" stroke="#7d6650" stroke-width="2"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 120 90" aria-hidden="true">
    <rect width="120" height="90" fill="#e7ddc6"/>
    <path d="M8 68h104M16 70V42l44-24 44 24v28" fill="none" stroke="#9d8463" stroke-width="2"/>
    <path d="M18 42l42 22 42-22" fill="none" stroke="#9d8463" stroke-width="1.6" stroke-dasharray="4 3"/>
    <rect x="31" y="54" width="20" height="14" fill="#c5d5b6"/><rect x="69" y="54" width="20" height="14" fill="#c5d5b6"/>
    <path d="M26 78l68-10" stroke="#c49e62" stroke-width="1.6"/><path d="M28 82l70-10" stroke="#c49e62" stroke-width="1.6"/>
    <circle cx="91" cy="22" r="7" fill="#e3c064"/><path d="M91 29v11" stroke="#8f775a" stroke-width="1.2"/>
    <text x="60" y="86" text-anchor="middle" font-size="5.5" fill="#8d7553" font-family="serif">实地测量 · 效果示意</text>
  </svg>`;
}

function readingRoomArt() {
  return `<svg viewBox="0 0 520 360" class="city-reading-art" aria-label="乡村儿童阅读室效果示意">
    <defs>
      <linearGradient id="rrWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5ead2"/><stop offset="1" stop-color="#ead9ba"/></linearGradient>
      <linearGradient id="rrFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8b98d"/><stop offset="1" stop-color="#c8a474"/></linearGradient>
    </defs>
    <rect x="18" y="24" width="476" height="286" rx="14" fill="url(#rrWall)"/>
    <path d="M18 260h476v50H18Z" fill="url(#rrFloor)"/>
    <path d="M18 260h476" stroke="#b69264" stroke-width="2" opacity=".5"/>
    <g opacity=".4" stroke="#c0a57b" stroke-width="1" stroke-dasharray="5 6">
      <path d="M54 44v215M466 44v215"/>
    </g>
    <rect x="54" y="62" width="22" height="164" fill="#e9d5b1" stroke="#c5a878" stroke-width="1.2"/>
    <g fill="#f8eedb" stroke="#c8ab7c" stroke-width=".8">
      <rect x="58" y="74" width="14" height="21"/><rect x="58" y="101" width="14" height="21"/><rect x="58" y="128" width="14" height="21"/><rect x="58" y="155" width="14" height="21"/><rect x="58" y="182" width="14" height="21"/>
    </g>
    <g fill="#779c78"><rect x="62" y="79" width="3" height="12"/><rect x="67" y="81" width="2.5" height="10"/><rect x="63" y="106" width="3" height="12"/><rect x="68" y="108" width="2" height="9"/><rect x="62" y="133" width="3" height="11"/><rect x="61" y="160" width="3" height="12"/><rect x="67" y="162" width="2" height="9"/><rect x="63" y="188" width="3" height="10"/></g>
    <path d="M114 226V94h194v132" fill="#cbe0d6" stroke="#8c7660" stroke-width="4"/>
    <path d="M212 94v132M114 160h194" stroke="#f8efdc" stroke-width="4"/>
    <path d="M122 102h84v50h-84Z" fill="#b8d5ce"/><path d="M218 102h82v50h-82Z" fill="#c4ddd2"/>
    <path d="M122 102h84v50h-84Z" fill="#fff2c6" opacity=".3"/>
    <ellipse cx="212" cy="42" rx="68" ry="13" fill="#d4ad68" opacity=".45"/>
    <path d="M162 42c-10-14 4-25 14-30 9 12 5 26-14 30Z" fill="#e8bf65" opacity=".55"/>
    <rect x="130" y="216" width="228" height="18" rx="4" fill="#8f6c49"/>
    <rect x="143" y="232" width="8" height="18" fill="#7c5b3d"/><rect x="337" y="232" width="8" height="18" fill="#7c5b3d"/>
    <g>
      <rect x="155" y="231" width="47" height="7" rx="2" fill="#cf845e"/><rect x="210" y="231" width="55" height="7" rx="2" fill="#7a9b70"/><rect x="273" y="231" width="42" height="7" rx="2" fill="#d4ae5d"/>
      <rect x="334" y="218" width="9" height="38" rx="2" fill="#76603f"/>
    </g>
    <rect x="352" y="108" width="104" height="104" rx="4" fill="#f7edda" stroke="#9d8562" stroke-width="3"/>
    <rect x="362" y="120" width="84" height="59" fill="#c9ded1"/>
    <circle cx="429" cy="139" r="13" fill="#f2cf79" opacity=".8"/>
    <path d="M362 168c12-14 24-5 33-14 12-12 24 2 35-6 9-7 16-3 16-3v34h-84Z" fill="#9bbd8c"/>
    <path d="M352 212h104" stroke="#b19368" stroke-width="2"/>
    <rect x="372" y="225" width="56" height="16" rx="3" fill="#d4b887"/>
    <g transform="translate(268 208)">
      <circle cx="0" cy="-16" r="18" fill="#e5b37e"/>
      <path d="M-18 -18c1-15 12-23 22-22 12 1 18 12 16 26-5-6-12-8-19-5-7 3-13 4-19 1Z" fill="#544133"/>
      <path d="M-18 9c6-17 37-17 43 0l3 26h-49Z" fill="#d46f52"/>
      <path d="M-7 8 7 8M0 8v14" stroke="#f3d6be" stroke-width="2"/>
    </g>
    <rect x="238" y="256" width="58" height="8" rx="3" fill="#b08b60"/>
    <path d="M244 264h45" stroke="#96744d" stroke-width="3"/>
    <g transform="translate(92 270)">
      <path d="M0 17V0" stroke="#6d8c5d" stroke-width="2.4"/>
      <circle cx="-7" cy="3" r="9" fill="#7da072"/><circle cx="7" cy="-3" r="10" fill="#8fac7d"/>
      <path d="M-14 17h29l-3 13h-23Z" fill="#cb8a63"/>
    </g>
    <g stroke="#e4c798" stroke-width="1.5" opacity=".75">
      <path d="M54 236h432" stroke-dasharray="2 8"/>
      <path d="M54 246h432" stroke-dasharray="2 8"/>
    </g>
    <g>
      <rect x="400" y="236" width="46" height="25" rx="3" fill="#b28a5d" stroke="#8e6b46"/>
      <path d="M406 236l7-32h20l7 32" fill="#c3a06f" stroke="#8e6b46"/>
      <path d="M413 236v-22M427 236v-22" stroke="#8e6b46" stroke-width="1"/>
    </g>
    <g opacity=".65" fill="none" stroke="#f7efdc" stroke-width="1.4">
      <path d="M84 78l18 18M102 78 84 96M306 62l18 18M324 62l-18 18"/>
    </g>
  </svg>`;
}

function readingCornerArt() {
  return `<svg viewBox="0 0 420 300" aria-label="深水埗巷口阅读角已完成效果示意">
    <rect width="420" height="300" fill="#dde7d2"/>
    <rect x="18" y="18" width="384" height="234" rx="10" fill="#f1e5cd"/>
    <path d="M18 224h384v67H18Z" fill="#ccb185"/>
    <rect x="46" y="44" width="140" height="154" fill="#c9dfd3" stroke="#987f5f" stroke-width="4"/>
    <path d="M116 44v154M46 130h140" stroke="#f7efdf" stroke-width="4"/>
    <path d="M46 44h140v154H46Z" fill="#fff5d7" opacity=".22"/>
    <g fill="#ead7b5" stroke="#b39366" stroke-width="1">
      <rect x="214" y="52" width="152" height="18" rx="2"/><rect x="214" y="82" width="152" height="18" rx="2"/><rect x="214" y="112" width="152" height="18" rx="2"/><rect x="214" y="142" width="152" height="18" rx="2"/>
    </g>
    <g fill="#7d9f77"><rect x="222" y="56" width="7" height="13"/><rect x="233" y="56" width="5" height="12"/><rect x="244" y="56" width="8" height="13"/><rect x="222" y="86" width="8" height="12"/><rect x="235" y="86" width="5" height="12"/><rect x="250" y="86" width="7" height="12"/><rect x="222" y="116" width="7" height="12"/><rect x="234" y="116" width="6" height="12"/><rect x="247" y="116" width="7" height="12"/><rect x="222" y="146" width="7" height="12"/><rect x="234" y="146" width="6" height="12"/></g>
    <rect x="92" y="196" width="160" height="16" rx="3" fill="#9a744e"/>
    <rect x="110" y="212" width="8" height="32" fill="#846142"/><rect x="228" y="212" width="8" height="32" fill="#846142"/>
    <g transform="translate(178 184)">
      <circle cx="0" cy="-20" r="15" fill="#dca577"/>
      <path d="M-15 -22c2-12 11-17 19-15 9 2 13 10 11 20-4-4-9-6-15-3-5 3-10 2-15-2Z" fill="#5b4431"/>
      <path d="M-16 5c5-15 33-15 38 0l3 26h-44Z" fill="#d5a44d"/>
      <path d="M-13 4h30" stroke="#f2dfbe" stroke-width="2"/>
    </g>
    <g transform="translate(300 210)">
      <path d="M0 26V0" stroke="#6d8c5d" stroke-width="2.2"/>
      <circle cx="-8" cy="3" r="10" fill="#7da072"/><circle cx="7" cy="-4" r="11" fill="#8fac7d"/>
      <path d="M-15 26h28l-3 12h-22Z" fill="#c68660"/>
    </g>
    <g stroke="#f4eedb" stroke-width="1.2" opacity=".8"><path d="M312 120h78v72h-78Z"/><path d="M312 120l78 72M390 120l-78 72" /></g>
    <g fill="#e8bf62"><circle cx="132" cy="30" r="12"/></g>
    <text x="122" y="262" font-size="8" font-family="'Songti SC',serif" fill="#7d6545" letter-spacing="1">深水埗巷口阅读角 · 已完成项目示意</text>
  </svg>`;
}

function milestonePhotoSVG(kind = "walk") {
  if (kind === "data") {
    return `<svg viewBox="0 0 80 60" aria-hidden="true"><rect width="80" height="60" fill="#dce7d3"/><path d="M10 48V38M22 48V28M34 48V34M46 48V21M58 48V31M70 48V16" stroke="#6f9367" stroke-width="4" stroke-linecap="round"/><path d="M8 51h64" stroke="#a3b396" stroke-width="1.4"/><path d="M46 21l8-8 7 14" fill="none" stroke="#de7a58" stroke-width="1.6"/></svg>`;
  }
  return `<svg viewBox="0 0 80 60" aria-hidden="true"><rect width="80" height="60" fill="#e6dcc5"/><path d="M4 49h72" stroke="#a58b66" stroke-width="2"/><path d="M12 48V26l28-14 28 14v22" fill="#f2e5cd" stroke="#9e815d" stroke-width="1.4"/><path d="M12 26l28 13 28-13" fill="none" stroke="#b27a5d" stroke-width="1.4"/><rect x="27" y="37" width="10" height="11" fill="#9fc0b4"/><rect x="44" y="37" width="10" height="11" fill="#9fc0b4"/><circle cx="59" cy="16" r="5" fill="#e8c46a"/><path d="M8 16c6-6 12 5 18-1s10 4 16-2" fill="none" stroke="#b3c9a4" stroke-width="2"/></svg>`;
}

/* ------------------------------------------------------------------
   Building art
   ------------------------------------------------------------------ */
function cottageArt({ x, y, w = 64, h = 42, wall = "#efd9b8", roof = "#cd9270", flip = false, detail = true }) {
  const d = flip ? -10 : 10;
  return `<g transform="translate(${x} ${y})">
    <ellipse cx="3" cy="3" rx="${w * 0.58}" ry="7" fill="#475033" opacity=".14"/>
    <path d="M${-w / 2} 0V${-h}H${w / 2}V0Z" fill="${wall}"/>
    <path d="M${w / 2} ${-h}l${d} ${-d * 0.55}V${-d * 0.55}L${w / 2} 0Z" fill="${wall}" opacity=".76"/>
    <path d="M${-w / 2 - 5} ${-h}L0 ${-h - h * 0.55}L${w / 2 + 5} ${-h}Z" fill="${roof}"/>
    <path d="M${w / 2 + 5} ${-h}l${d} ${-d * 0.55}L${d} ${-h - h * 0.55 - d * 0.55}L0 ${-h - h * 0.55}Z" fill="${roof}" opacity=".78"/>
    ${detail ? `<rect x="${-w * 0.3}" y="${-h + 12}" width="${w * 0.24}" height="${h * 0.36}" rx="1.5" fill="#a8c4b5" stroke="#7d6d55" stroke-width=".8"/>
    <rect x="${w * 0.1}" y="${-h + 12}" width="${w * 0.2}" height="${h * 0.56}" rx="1" fill="#a57c55" opacity=".8"/>
    <circle cx="${w * 0.23}" cy="${-h * 0.42}" r="1" fill="#f4d896"/>
    <path d="M${-w / 2} ${-h * 0.2}h${w}" stroke="#fff6e2" stroke-width="1" opacity=".25"/>` : ""}
  </g>`;
}

function buildingGroup(id, def, level) {
  const boxShadow = `<ellipse cx="0" cy="4" rx="122" ry="17" fill="#465132" opacity=".16"/>`;
  let art = "";
  if (id === "library") {
    let extras = "";
    if (level >= 2) {
      extras += `<g class="lib-extension">
        <path d="M94 -52h52v52H94Z" fill="#e5e4d0" stroke="#b7a383" stroke-width=".8"/>
        <path d="M146 -52l12 -7v52l-12 7Z" fill="#d7d6bd"/>
        <path d="M90 -53h58l-7 -9H97Z" fill="#6f8f70"/>
        <path d="M100 -42h38v27h-38Z" fill="#a8c7c2" opacity=".8"/>
        <path d="M119 -42v27M100 -28h38" stroke="#f8f1dd" stroke-width="1.4" opacity=".85"/>
        <rect x="151" y="-45" width="5" height="35" fill="#94785b"/>
        <path d="M156 -44h25" stroke="#94785b" stroke-width="1.4"/>
        <path d="M158 -40h20v8h-20Z" fill="#f1d48b" stroke="#a9874d" stroke-width=".5"/>
        <text x="168" y="-34" text-anchor="middle" font-size="4.5" fill="#76592f" font-family="serif">阅读角</text>
        <rect x="93" y="-8" width="54" height="8" fill="#cdbb9b"/>
      </g>`;
    }
    if (level >= 3) {
      extras += `<g class="lib-roof-garden">
        <path d="M-98 -92h196" stroke="#f4e6c7" stroke-width="2" opacity=".5"/>
        <path d="M-76 -150h44v17h-44Z" fill="#e9ddc2" stroke="#a58b68" stroke-width=".8"/>
        <path d="M-82 -150l23 -15 23 15Z" fill="#7f9b74"/>
        <path d="M-62 -150v-8m8 8v-8" stroke="#aa8a63" stroke-width="1"/>
        <circle cx="121" cy="-55" r="12" fill="#e8c15f"/><path d="M121 -55V-28" stroke="#6e8a5e" stroke-width="2"/>
        <path d="M150 -55v-35" stroke="#8b6c4b" stroke-width="1.2"/><path class="flag-wave" d="M150 -90h28l-7 8 7 8h-28Z" fill="#de7a58"/>
      </g>`;
    }
    art = `${boxShadow}
      <g class="bldg-art">
        <path d="M95 -92l20 -11v92l-20 11Z" fill="#d8c4a4"/>
        <rect x="-95" y="-92" width="190" height="92" fill="#f2e4c8"/>
        <rect x="-95" y="-92" width="190" height="92" fill="url(#roofLines)" opacity=".08"/>
        <rect x="-95" y="-19" width="190" height="19" fill="#ddcba9"/>
        <path d="M-95 -19h190M-95 -27h190" stroke="#c7b28d" stroke-width=".7" opacity=".8"/>
        <path d="M-108 -92 0 -154 108 -92Z" fill="url(#roofGrad)"/>
        <path d="M108 -92l17 -10L18 -164 0 -154Z" fill="#c5684d"/>
        <path d="M-108 -92 0 -154 108 -92" fill="none" stroke="#a95b45" stroke-width="1.2" opacity=".5"/>
        <path d="M-112 -91h224" stroke="#a95b45" stroke-width="3"/>
        <path d="M-70 -117h140M-48 -132h96" stroke="#f4b093" stroke-width="1" opacity=".27"/>
        <path d="M54 -154v-17h13v21" fill="#b87957"/>
        <ellipse class="smoke" cx="60" cy="-179" rx="6" ry="4" fill="#fff8e8"/>
        <ellipse class="smoke s2" cx="67" cy="-192" rx="8" ry="5" fill="#fff8e8"/>
        <path d="M-74 -36V-77q0 -10 12 -10t12 10v41Z" fill="#a9c9c0" stroke="#8e795d" stroke-width="1.2"/>
        <path d="M-74 -56h24M-62 -46v10" stroke="#f6ecd6" stroke-width="1.2" opacity=".9"/>
        <path d="M38 -36V-77q0 -10 12 -10t12 10v41Z" fill="#a9c9c0" stroke="#8e795d" stroke-width="1.2"/>
        <path d="M38 -56h24M50 -46v10" stroke="#f6ecd6" stroke-width="1.2" opacity=".9"/>
        <path d="M-16 0V-45q0 -13 16 -13t16 13V0Z" fill="#7f5e42" stroke="#6e523a" stroke-width=".8"/>
        <path d="M0 -44v44M-16 -24h32" stroke="#c9a97d" stroke-width=".8" opacity=".45"/>
        <circle cx="25" cy="-21" r="1.4" fill="#eac777"/>
        <rect x="-41" y="-88" width="78" height="15" rx="2" fill="#f8f0dc" stroke="#b59b76" stroke-width=".7"/>
        <text x="-2" y="-78" text-anchor="middle" font-size="7" fill="#547357" font-family="'Songti SC',serif" letter-spacing="1">梧桐里图书馆</text>
        <path d="M-26 0h52v5h-52Z" fill="#d8c6a6"/><path d="M-36 5h72v5h-72Z" fill="#c9b692"/>
        <rect x="-90" y="-58" width="6" height="15" rx="1" fill="#b5905d"/><circle cx="-87" cy="-57" r="3.4" fill="#f2d98d"/>
        <rect x="85" y="-58" width="6" height="15" rx="1" fill="#b5905d"/><circle cx="88" cy="-57" r="3.4" fill="#f2d98d"/>
        <g transform="translate(-97 3)">
          <path d="M0 0v-38" stroke="#7c5e40" stroke-width="2"/>
          <circle cx="0" cy="-48" r="12" fill="#72976b"/><circle cx="-10" cy="-40" r="8" fill="#81a379"/>
        </g>
        <g transform="translate(118 2)">${treeSVG(0, 0, 0.7, "#6e9266")}</g>
        <rect x="-70" y="-112" width="22" height="5" rx="2" fill="#8d6b46"/>
        ${extras}
      </g>`;
  } else if (id === "school") {
    let extras = "";
    if (level >= 2) {
      extras += `<g class="school-wing">
        <path d="M89 -58h48v58H89Z" fill="#f2e3bd" stroke="#b7a17b" stroke-width=".8"/>
        <path d="M137 -58l12 -7v58l-12 7Z" fill="#decaa2"/>
        <path d="M84 -59h60l-8 -9H92Z" fill="#6d8c6d"/>
        <rect x="99" y="-45" width="15" height="18" fill="#a7c6bb"/><rect x="119" y="-45" width="15" height="18" fill="#a7c6bb"/>
        <rect x="99" y="-20" width="15" height="18" fill="#a7c6bb"/><rect x="119" y="-20" width="15" height="18" fill="#a7c6bb"/>
        <path d="M84 -5h67" stroke="#ccb88e" stroke-width="2"/>
      </g>`;
    }
    if (level >= 3) {
      extras += `<g class="school-observatory">
        <path d="M-24 -145a26 26 0 0 1 52 0v8h-52Z" fill="#d8dfd0" stroke="#738a6b" stroke-width="1"/>
        <path d="M-6 -174 21 -145h-44Z" fill="#6e8f74"/>
        <rect x="3" y="-172" width="4" height="21" fill="#e8d7ad"/>
        <path d="M52 -146v-27" stroke="#816344" stroke-width="1.3"/><path class="flag-wave" d="M52 -173h26l-6 7 6 7H52Z" fill="#de7a58"/>
      </g>`;
    }
    art = `${boxShadow}
      <g class="bldg-art">
        <path d="M88 -100l22 -12v112l-22 12Z" fill="#d9c49e"/>
        <rect x="-88" y="-100" width="176" height="100" fill="#f0dfb5"/>
        <rect x="-88" y="-15" width="176" height="15" fill="#dbc69f"/>
        <path d="M-104 -100 0 -146 104 -100Z" fill="url(#roofGreen)"/>
        <path d="M104 -100l17 -9L18 -156 0 -146Z" fill="#4c6f55"/>
        <path d="M-104 -100 0 -146 104 -100" fill="none" stroke="#496c51" stroke-width="1.2" opacity=".5"/>
        <path d="M-109 -99h218" stroke="#4c6d52" stroke-width="3"/>
        <g opacity=".18" stroke="#f5eddc" stroke-width="1"><path d="M-70 -115h140M-55 -128h110M-38 -140h76"/></g>
        <rect x="-18" y="-171" width="36" height="71" fill="#f1e2bd" stroke="#a38d68" stroke-width="1"/>
        <path d="M-26 -171 0 -192 26 -171Z" fill="#c87758"/>
        <circle cx="0" cy="-146" r="12" fill="#fbf4df" stroke="#947d58" stroke-width="1.4"/>
        <path d="M0 -154v8l5 3" fill="none" stroke="#6c5741" stroke-width="1.2"/>
        <path d="M0 -192v-14" stroke="#866845" stroke-width="1.3"/>
        <path class="flag-wave" d="M0 -205h24l-6 6 6 6H0Z" fill="#de7a58"/>
        <g fill="#a7c9be" stroke="#947f60" stroke-width=".8">
          <rect x="-76" y="-82" width="24" height="20"/><rect x="-38" y="-82" width="24" height="20"/><rect x="16" y="-82" width="24" height="20"/><rect x="54" y="-82" width="24" height="20"/>
          <rect x="-76" y="-48" width="24" height="20"/><rect x="-38" y="-48" width="24" height="20"/><rect x="16" y="-48" width="24" height="20"/><rect x="54" y="-48" width="24" height="20"/>
        </g>
        <path d="M-76 -72h24M-38 -72h24M16 -72h24M54 -72h24M-76 -38h24M-38 -38h24M16 -38h24M54 -38h24" stroke="#f5edda" stroke-width="1.2"/>
        <path d="M-17 0V-39q0 -10 17 -10t17 10V0Z" fill="#826347"/>
        <path d="M-17 -22h34" stroke="#d0af82" stroke-width=".8"/>
        <rect x="-48" y="-93" width="96" height="12" rx="1" fill="#f6ecd5" stroke="#b29a74" stroke-width=".6"/>
        <text x="0" y="-84.5" text-anchor="middle" font-size="6.2" fill="#536c52" font-family="'Songti SC',serif" letter-spacing="1.5">梧桐里社区学校</text>
        <path d="M-33 0h66v5h-66Z" fill="#d5c19a"/><path d="M-42 5h84v5h-84Z" fill="#c6b28a"/>
        <g transform="translate(-116 1)">
          <path d="M0 0v-24" stroke="#8c6b47" stroke-width="2"/>
          <path d="M-11 0v-13h22v13" fill="#f2dfb6" stroke="#a18861" stroke-width=".8"/>
          <path d="M-8 -13v-7h16v7" fill="#7da07b"/>
        </g>
        <g transform="translate(128 4)">${treeSVG(0, 0, 0.78, "#6e9469")}</g>
        <path d="M-145 -11c2 -20 10 -30 21 -34" fill="none" stroke="#a3895f" stroke-width="3" stroke-linecap="round"/>
        <path d="M-143 -11c0 -12 -4 -22 -11 -30" fill="none" stroke="#a3895f" stroke-width="2" stroke-linecap="round"/>
        ${extras}
      </g>`;
  } else if (id === "children") {
    let extras = "";
    if (level >= 2) {
      extras += `<g class="children-yard">
        <ellipse cx="58" cy="-6" rx="27" ry="14" fill="#e6d3a2" stroke="#c5ad7b" stroke-width="1"/>
        <path d="M54 -15v-20" stroke="#9b7a50" stroke-width="1.6"/><path d="M54 -35h16" stroke="#9b7a50" stroke-width="1.6"/>
        <path d="M70 -35v20" stroke="#9b7a50" stroke-width="2.2"/>
        <path d="M70 -35c0 6 7 6 7 0" fill="none" stroke="#de7a58" stroke-width="2"/>
        <path d="M-79 -7c5-7 13-7 18 0" fill="none" stroke="#c2ad82" stroke-width="1.2"/>
      </g>`;
    }
    if (level >= 3) {
      extras += `<g class="children-treehouse">
        <path d="M126 -3V-48" stroke="#8e6b48" stroke-width="4"/>
        <path d="M126 -43h22l-4 24h-18Z" fill="#d7af73" stroke="#9d7c50" stroke-width="1"/>
        <path d="M124 -44h26l-13 -14Z" fill="#6f916b"/>
        <path d="M148 -40l13 9" stroke="#a28254" stroke-width="2"/>
        <circle cx="164" cy="-30" r="1.6" fill="#de7a58"/><circle cx="164" cy="-24" r="1.6" fill="#e9b23e"/>
      </g>`;
    }
    art = `${boxShadow}
      <g class="bldg-art">
        <path d="M75 -70l17 -9V8l-17 9Z" fill="#d9c49e"/>
        <path d="M-76 0V-65q0 -21 20 -21h112q20 0 20 21V0Z" fill="#f1d8a7"/>
        <path d="M-84 -61q0 -39 20 -42h128q20 3 20 42Z" fill="#dd8665"/>
        <path d="M-84 -61q10 9 20 0 10 9 20 0 10 9 20 0 10 9 20 0 10 9 20 0 10 9 20 0 10 9 20 0" fill="#f0a07d"/>
        <path d="M-84 -60h168" stroke="#b66147" stroke-width="2"/>
        <path d="M-84 -61q0 -39 20 -42h128q20 3 20 42" fill="none" stroke="#b66147" stroke-width="1"/>
        <rect x="-66" y="-49" width="42" height="31" rx="4" fill="#a7c9c0" stroke="#8d7659" stroke-width="1.2"/>
        <path d="M-66 -32h42M-45 -49v31" stroke="#f7efdc" stroke-width="1.2"/>
        <rect x="15" y="-51" width="52" height="51" rx="4" fill="#a6c5ba" stroke="#8d7659" stroke-width="1.2"/>
        <path d="M15 -36h52M32 -51v51M49 -51v51" stroke="#f7efdc" stroke-width="1.1"/>
        <path d="M-61 0V-23q0 -8 9 -8t9 8V0Z" fill="#8f6a4b"/>
        <path d="M-61 -11h18" stroke="#d6b486" stroke-width=".8"/>
        <path d="M-25 0V-28q0 -8 9 -8t9 8V0Z" fill="#8f6a4b"/>
        <path d="M-16 -36v28" stroke="#d6b486" stroke-width=".8"/>
        <path d="M-72 -69c4-13 21-17 31-8 7-13 29-11 33 4 2 8-2 14-6 18h-52c-5-4-7-9-6-14Z" fill="#f2e5c9" stroke="#b49b71" stroke-width=".7"/>
        <path d="M-72 -69c18 6 38 3 58 0M-62 -63l4 8M-48 -64l2 9M-34 -63l2 8" stroke="#d7c3a0" stroke-width="1"/>
        <circle cx="-43" cy="-35" r="17" fill="none" stroke="#e8b54e" stroke-width="3" opacity=".55"/>
        <circle cx="-43" cy="-35" r="11" fill="none" stroke="#8fb2a7" stroke-width="3" opacity=".55"/>
        <circle cx="40" cy="-60" r="3" fill="#f4cf72"/><circle cx="48" cy="-66" r="2.4" fill="#de7a58"/>
        <rect x="-66" y="-5" width="132" height="5" fill="#d5bd91"/><rect x="-75" y="0" width="150" height="5" fill="#c5ac80"/>
        <g transform="translate(-92 -9)">
          <path d="M0 0v-19" stroke="#9b7b52" stroke-width="2"/>
          <path d="M-9 -19h18" stroke="#9b7b52" stroke-width="1.6"/><circle cx="0" cy="-20" r="3" fill="#f1c557"/>
        </g>
        <g transform="translate(86 2)">${treeSVG(0, 0, 0.55, "#75a076")}</g>
        ${extras}
      </g>`;
  } else if (id === "shop") {
    let extras = "";
    if (level >= 2) {
      extras += `<g class="shop-flowers">
        <path d="M-58 -3h48" stroke="#9b7b51" stroke-width="2"/>
        <rect x="-54" y="-18" width="12" height="15" fill="#c98760"/><rect x="-36" y="-16" width="12" height="13" fill="#b38961"/>
        <circle cx="-48" cy="-23" r="5" fill="#d88a9e"/><circle cx="-40" cy="-21" r="4.5" fill="#e8bd4f"/><circle cx="-32" cy="-22" r="4" fill="#89a56d"/>
      </g>`;
    }
    if (level >= 3) {
      extras += `<g class="shop-cafe">
        <path d="M68 -3h27v14H68Z" fill="#c9ac7e" stroke="#9e8055"/>
        <path d="M70 11v13M93 11v13" stroke="#8d6c45" stroke-width="2"/>
        <circle cx="82" cy="5" r="4" fill="#e8e0c6"/><path d="M78 2c2-3 5-3 8 0" stroke="#a88657" stroke-width="1" fill="none"/>
      </g>`;
    }
    art = `${boxShadow}
      <g class="bldg-art">
        <path d="M49 -58l17 -9v67l-17 9Z" fill="#dcc7a2"/>
        <path d="M-50 0V-58h99V0Z" fill="#ecd5ae"/>
        <path d="M-58 -58 0 -88 58 -58Z" fill="#c27c58"/>
        <path d="M58 -58l14 -8L14 -96 0 -88Z" fill="#a96347"/>
        <path d="M-58 -57h116" stroke="#9b5a40" stroke-width="2"/>
        <rect x="-43" y="-48" width="86" height="64" fill="#eddea9" opacity=".2"/>
        <rect x="-43" y="-45" width="86" height="17" fill="#f6ead2" opacity=".92"/>
        <g fill="#c96e55"><rect x="-43" y="-45" width="10" height="17"/><rect x="-23" y="-45" width="10" height="17"/><rect x="-3" y="-45" width="10" height="17"/><rect x="17" y="-45" width="10" height="17"/><rect x="37" y="-45" width="10" height="17"/></g>
        <path d="M-43 -45h86" stroke="#a85f48" stroke-width="2"/>
        <rect x="-34" y="-19" width="25" height="19" fill="#a9c5b9" stroke="#88765a" stroke-width=".8"/>
        <rect x="8" y="-19" width="25" height="19" fill="#a9c5b9" stroke="#88765a" stroke-width=".8"/>
        <path d="M-34 -10h25M8 -10h25" stroke="#f6ecda" stroke-width="1"/>
        <path d="M-8 0V-22q0 -7 8 -7t8 7V0Z" fill="#805e41"/>
        <rect x="-34" y="-77" width="68" height="14" rx="2" fill="#f7eed9" stroke="#b19873" stroke-width=".6"/>
        <text x="0" y="-68" text-anchor="middle" font-size="6.5" fill="#6a6545" font-family="'Songti SC',serif" letter-spacing="1.6">街角种子小铺</text>
        <path d="M-50 0h32v5h-32Z" fill="#d8c5a0"/>
        <g transform="translate(-69 -2)">
          <circle cx="-8" cy="-9" r="8" fill="none" stroke="#5f5b49" stroke-width="1.3"/><circle cx="10" cy="-9" r="8" fill="none" stroke="#5f5b49" stroke-width="1.3"/>
          <path d="M-8 -9 0 -25l10 16M-8 -9h18M0 -25V-35" stroke="#5f5b49" stroke-width="1.3" fill="none"/>
        </g>
        <g transform="translate(-64 0)">${treeSVG(0, 0, 0.42, "#7b9d6f")}</g>
        ${extras}
      </g>`;
  } else if (id === "community") {
    let extras = "";
    if (level >= 2) {
      extras += `<g class="community-tools">
        <path d="M-79 -12h158" stroke="#b49c73" stroke-width="2"/>
        <rect x="60" y="-42" width="24" height="22" rx="2" fill="#f5ead1" stroke="#b49c73"/>
        <path d="M64 -36h16M64 -30h16M64 -24h10" stroke="#8ea28c" stroke-width="1"/>
        <circle cx="-68" cy="-30" r="4" fill="none" stroke="#8b704d" stroke-width="1.2"/><path d="M-72 -22h8l-1 10h-6Z" fill="#c18e64"/>
      </g>`;
    }
    if (level >= 3) {
      extras += `<g class="community-kitchen">
        <path d="M-111 -4h27v18h-27Z" fill="#f0e1c5" stroke="#b49c73"/>
        <path d="M-111 -4v-24h27v24" fill="none" stroke="#8f7857" stroke-width="1"/>
        <path d="M-104 -4v-25M-94 -4v-25" stroke="#8f7857" stroke-width=".8"/>
        <circle cx="-96" cy="-13" r="4" fill="#f2cf79" opacity=".6"/>
      </g>`;
    }
    art = `${boxShadow}
      <g class="bldg-art">
        <path d="M61 -72l16 -9v82l-16 9Z" fill="#d7c4a3"/>
        <rect x="-61" y="-72" width="122" height="72" fill="#efe1c4"/>
        <rect x="-61" y="-72" width="122" height="72" fill="url(#roofLines)" opacity=".06"/>
        <path d="M-68 -72h136v-10h-136Z" fill="#688969"/>
        <path d="M-61 -82h122v7h-122Z" fill="#55755b"/>
        <path d="M-68 -82h136" stroke="#f0e4c8" stroke-width="1" opacity=".4"/>
        <g fill="#7fa17a"><circle cx="-38" cy="-88" r="8"/><circle cx="-24" cy="-89" r="6"/><circle cx="31" cy="-88" r="7"/><circle cx="43" cy="-86" r="9"/></g>
        <rect x="-39" y="-50" width="32" height="22" rx="2" fill="#a7c4b8" stroke="#8d775a" stroke-width="1"/>
        <path d="M-39 -38h32M-23 -50v22" stroke="#f7efdc" stroke-width="1"/>
        <rect x="7" y="-50" width="42" height="48" rx="2" fill="#a8c4b8" stroke="#8d775a" stroke-width="1"/>
        <path d="M7 -36h42M26 -50v48" stroke="#f7efdc" stroke-width="1.1"/>
        <path d="M-12 0V-29q0 -8 9 -8t9 8V0Z" fill="#8e6a4a"/>
        <path d="M-68 -4h136v5h-136Z" fill="#d7c4a3"/>
        <path d="M-76 1h152v5H-76Z" fill="#c8b38e"/>
        <rect x="-52" y="-64" width="28" height="9" rx="1" fill="#f6ecd6" stroke="#b39b73" stroke-width=".5"/>
        <text x="-38" y="-57.5" text-anchor="middle" font-size="4.6" fill="#536a51" font-family="'Songti SC',serif">社区中心</text>
        <path d="M49 -53v-33" stroke="#846746" stroke-width="1.2"/><path class="flag-wave" d="M49 -86h24l-6 7 6 7H49Z" fill="#de7a58"/>
        <g transform="translate(-82 1)">${treeSVG(0, 0, 0.6, "#70946a")}</g>
        <g transform="translate(91 2)">${treeSVG(0, 0, 0.6, "#6d9269")}</g>
        ${extras}
      </g>`;
  } else if (id === "garden") {
    let extras = "";
    if (level >= 2) {
      extras += `<g>
        <path d="M-88 -48h47v25h-47Z" fill="#e8d7b7" stroke="#b1956d" stroke-width=".9"/>
        <path d="M-88 -48c8-12 16 8 24-4s14 10 23-2" fill="none" stroke="#7c9e74" stroke-width="2"/>
        <circle cx="-72" cy="-36" r="5" fill="#d58d9c"/><circle cx="-58" cy="-32" r="4" fill="#e6b84f"/>
      </g>`;
    }
    if (level >= 3) {
      extras += `<g>
        <path d="M67 -51h21v23H67Z" fill="#dfcba5" stroke="#a48961" stroke-width=".8"/>
        <path d="M67 -51 77 -61l11 10" fill="#c88660"/>
        <path d="M77 -50v22" stroke="#8d7350" stroke-width=".7"/>
        <circle cx="86" cy="-74" r="3" fill="#e8b84f"/><circle cx="91" cy="-71" r="2" fill="#d58d9c"/>
      </g>`;
    }
    art = `<g class="bldg-art zone-art">
      <ellipse cx="0" cy="18" rx="118" ry="22" fill="#42512f" opacity=".1"/>
      <rect x="-110" y="-82" width="220" height="102" rx="12" fill="#b7cd9c" stroke="#8fa67f" stroke-width="1"/>
      <path d="M-97 -68h194v74h-194Z" fill="#c7dba9" opacity=".65"/>
      <g fill="#f4ead2" stroke="#d1bd98" stroke-width=".7">
        <path d="M-110 -78h220v15h-220Z" opacity=".55"/>
      </g>
      <g stroke="#ac956c" stroke-width="2">
        <path d="M-110 -72v88M-78 -72v88M-44 -72v88M-8 -72v88M28 -72v88M64 -72v88M100 -72v88"/>
        <path d="M-112 -73h224v4h-224ZM-112 13h224v4h-224Z"/>
      </g>
      <g>
        <path d="M-91 -33h52v28h-52Z" fill="#9c7b51" stroke="#7f613e" stroke-width="1"/>
        <path d="M-91 -33h52v7h-52Z" fill="#b49363"/>
        <g fill="#6f9568"><circle cx="-82" cy="-20" r="6"/><circle cx="-70" cy="-24" r="8"/><circle cx="-57" cy="-18" r="6"/><circle cx="-48" cy="-22" r="5"/></g>
        <g fill="#e9b54e"><circle cx="-78" cy="-14" r="2.4"/><circle cx="-63" cy="-12" r="2"/></g>
        <path d="M-30 -33h52v28h-52Z" fill="#9c7b51" stroke="#7f613e" stroke-width="1"/>
        <path d="M-30 -33h52v7h-52Z" fill="#b49363"/>
        <g fill="#799f6f"><circle cx="-20" cy="-20" r="7"/><circle cx="-7" cy="-24" r="6"/><circle cx="7" cy="-17" r="8"/></g>
        <g fill="#d6877f"><circle cx="-17" cy="-12" r="2.5"/><circle cx="4" cy="-12" r="2"/></g>
        <path d="M-91 1h52v10h-52Z" fill="#9c7b51"/><path d="M-30 1h52v10h-52Z" fill="#9c7b51"/>
      </g>
      <g transform="translate(66 -28)">
        <path d="M0 0v-36h32v36Z" fill="#dbe6cf" opacity=".8" stroke="#7e9673" stroke-width="1"/>
        <path d="M0 -36 16 -47 48 -47 32 -36Z" fill="#a9c4ab" opacity=".8"/>
        <path d="M16 -36v36M32 -36v36M16 -47v-6M32 -47v-6" stroke="#7e9673" stroke-width=".7" opacity=".7"/>
        <circle cx="8" cy="-16" r="5" fill="#8fae7d"/><circle cx="25" cy="-10" r="4" fill="#d68881"/>
      </g>
      <g transform="translate(-82 8)">
        <path d="M0 0v-22" stroke="#8c6a46" stroke-width="2"/>
        <path d="M-8 -22h16l-3 10H-5Z" fill="#b9825d"/>
        <circle cx="0" cy="-32" r="3" fill="#e8bc50"/>
      </g>
      <rect x="-45" y="25" width="58" height="6" rx="2" fill="#bd9568"/>
      ${extras}
    </g>`;
  } else if (id === "park") {
    let extras = "";
    if (level >= 2) {
      extras += `<g>
        <path d="M-70 27c15-10 28-4 37 3s21 3 29-5" fill="none" stroke="#f0e6cd" stroke-width="4" stroke-linecap="round"/>
        <path d="M33 8h24v15H33Z" fill="#c3a67a"/><path d="M36 8v-8h18v8" fill="#d68b66"/>
      </g>`;
    }
    if (level >= 3) {
      extras += `<g>
        <path d="M40 -54h44l6 15H34Z" fill="#a98358"/>
        <path d="M44 -39v22M80 -39v22" stroke="#8e6a44" stroke-width="2"/>
        <path d="M38 -54h47l-23-13Z" fill="#d48161"/>
        <circle cx="62" cy="-26" r="3" fill="#f1cf75"/>
      </g>`;
    }
    art = `<g class="bldg-art zone-art">
      <ellipse cx="0" cy="17" rx="110" ry="20" fill="#42512f" opacity=".09"/>
      <path d="M-108 13C-120 -20 -98 -67 -55 -83 -12 -99 40 -92 73 -64 105 -36 113 0 94 26 72 56 20 67 -27 59 -73 51 -97 40 -108 13Z" fill="#b9d0a1" stroke="#91a87f" stroke-width="1"/>
      <path d="M-94 16c14-44 53-61 88-53s61 35 57 62" fill="none" stroke="#ece2c9" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="3" cy="-10" rx="47" ry="24" fill="#9ecbc6" stroke="#7fb5b1" stroke-width="1.2"/>
      <path d="M-29 -10c8-4 14 4 22 0s14 3 22-1 14 2 21-2" fill="none" stroke="#ddf0e9" stroke-width="1.4" opacity=".8"/>
      <g transform="translate(18 0)">
        <path d="M0 8V-22" stroke="#f8f1d9" stroke-width="2.4"/>
        <path d="M0 2v-20h17l-4 5 4 5H0Z" fill="#f5edd3"/>
        <path d="M0 -20h17l-4 5 4 5H0" fill="none" stroke="#8b775a" stroke-width=".8"/>
        <circle cx="5" cy="-14" r="2" fill="#d67b59"/>
      </g>
      <g fill="#70956a"><circle cx="-69" cy="-36" r="12"/><circle cx="-54" cy="-28" r="8"/><circle cx="64" cy="-35" r="13"/><circle cx="80" cy="-24" r="8"/><circle cx="-80" cy="29" r="9"/><circle cx="74" cy="34" r="11"/></g>
      <path d="M-75 -30v-15M64 -31v-16M75 -21v-15M-80 21v-9M74 26v-8" stroke="#806343" stroke-width="2"/>
      <g transform="translate(-44 20)">
        <rect x="-13" y="0" width="26" height="3" rx="1" fill="#ba9264"/>
        <path d="M-10 3v4M10 3v4" stroke="#92724d" stroke-width="1.2"/>
        <circle cx="-7" cy="-3" r="2.4" fill="#de7a58"/><path d="M-7 -1v6" stroke="#7c6650" stroke-width="1"/>
      </g>
      <g fill="#f0d596"><circle cx="-52" cy="35" r="2.4"/><circle cx="-43" cy="39" r="1.8"/><circle cx="-33" cy="33" r="2"/></g>
      <path d="M86 18c5-5 11-4 14 0" fill="none" stroke="#e7e0c9" stroke-width="1"/>
      ${extras}
    </g>`;
  }
  return art;
}

function pathSVG(d, width = 34) {
  return `<g>
    <path d="${d}" fill="none" stroke="#c0af8c" stroke-width="${width + 8}" stroke-linecap="round" opacity=".55"/>
    <path d="${d}" fill="none" stroke="#f2e8d1" stroke-width="${width}" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="#d7c6a3" stroke-width="1.1" stroke-dasharray="2 9" opacity=".8"/>
  </g>`;
}

function cityLabelHTML(def) {
  const level = state.buildings[def.id].level;
  const name = def.name;
  const width = Math.max(96, name.length * 13 + 54);
  return `<g class="city-object city-label-wrap${state.selectedBuilding === def.id ? " is-selected" : ""}" data-building="${def.id}" role="button" tabindex="0" aria-label="${esc(name)}，Lv.${level}，点击查看">
    <g class="city-label" transform="translate(${def.label.x} ${def.label.y})">
      <path d="M-5 1 0 7 5 1Z" fill="#fffaf0" opacity=".95"/>
      <rect x="${-width / 2}" y="-22" width="${width}" height="24" rx="12" fill="#fffaf0" stroke="rgba(25,63,51,.12)" stroke-width=".8"/>
      <circle class="label-dot" cx="${-width / 2 + 11}" cy="-10" r="3.2" fill="#de7a58"/>
      <text x="${-width / 2 + 19}" y="-3" font-size="9" fill="#193f33">${esc(name)}</text>
      <text x="${width / 2 - 10}" y="-3" font-size="7" fill="#6f8072" text-anchor="end">Lv.${level}</text>
    </g>
  </g>`;
}

function cityObjectHTML(def) {
  const level = state.buildings[def.id].level;
  const isZone = Boolean(def.zone);
  return `<g class="city-object${state.selectedBuilding === def.id ? " is-selected" : ""}" data-building="${def.id}" role="button" tabindex="0" aria-label="${esc(def.name)}，Lv.${level}，点击查看建筑详情">
    <ellipse class="select-ring" cx="${def.pos.x}" cy="${def.pos.y + 2}" rx="${isZone ? 122 : 105}" ry="${isZone ? 22 : 17}" fill="none" stroke="#f0b54b" stroke-width="2" stroke-dasharray="4 7" stroke-linecap="round"/>
    <g transform="translate(${def.pos.x} ${def.pos.y})">${buildingGroup(def.id, def, level)}</g>
  </g>`;
}

function theaterArt(unlocked) {
  if (!unlocked) {
    return `<g class="bldg-art">
      <ellipse cx="0" cy="12" rx="64" ry="14" fill="#42512f" opacity=".14"/>
      <path d="M-59 5V-31h118v36h-118Z" fill="#c9b58f" opacity=".4" stroke="#a78c60" stroke-width="1" stroke-dasharray="4 4"/>
      <path d="M-48 6V-26M-24 6V-38M0 6V-30M24 6V-38M48 6V-26" stroke="#a9895f" stroke-width="2"/>
      <path d="M-52 -25h104M-40 -38h80" stroke="#a9895f" stroke-width="1.6"/>
      <path d="M-26 8V-55M30 8V-55M-26 -50h56" stroke="#b5966e" stroke-width="2.4"/>
      <path d="M-34 -55 2 -70 38 -55" fill="none" stroke="#b5966e" stroke-width="1.6"/>
      <rect x="-34" y="-11" width="34" height="17" rx="1" fill="#e8d7b6" stroke="#a88d63"/>
      <path d="M-29 -5h24M-29 0h16" stroke="#9f8a6c" stroke-width="1"/>
      <circle cx="28" cy="-16" r="6" fill="none" stroke="#8c704b" stroke-width="1.3"/><path d="M28 -10v10M23 -14l10 6" stroke="#8c704b" stroke-width="1.2"/>
      <rect x="-58" y="-42" width="42" height="17" rx="2" fill="#f2e6cf" stroke="#b49b73"/>
      <text x="-37" y="-31" text-anchor="middle" font-size="5.5" fill="#6c5a41" font-family="'Songti SC',serif">河畔剧场</text>
      ${treeSVG(-74, 0, 0.48, "#7b9c70")}
    </g>`;
  }
  return `<g class="bldg-art">
    <ellipse cx="0" cy="14" rx="77" ry="16" fill="#42512f" opacity=".16"/>
    <path d="M-66 12C-74 -16 -58 -51 -19 -60 24 -70 64 -48 72 -10 80 25 43 48 2 45 -40 42 -59 34 -66 12Z" fill="#c4d4a8" stroke="#94a77e" stroke-width="1"/>
    <path d="M-49 23C-50 1 -29 -18 -1 -20 29 -22 51 -3 51 20 51 35 25 43 -1 42 -27 41 -48 36 -49 23Z" fill="#e8dcc2"/>
    <path d="M-51 12c-14 12-9 30 7 35M51 10c14 12 9 30-7 35" fill="none" stroke="#a88d61" stroke-width="2"/>
    <path d="M-40 -12c10 12 25 18 41 18s31-6 41-18" fill="none" stroke="#d5c39f" stroke-width="1.2"/>
    <path d="M-34 -3c10 11 23 16 35 16s25-5 35-16" fill="none" stroke="#d5c39f" stroke-width="1.2"/>
    <path d="M-37 -22h74v20h-74Z" fill="#315a49"/>
    <path d="M-45 -22 0 -40 45 -22Z" fill="#d58262"/>
    <path d="M-37 -22c4-8 13-8 17 0 4-8 13-8 17 0 4-8 13-8 17 0 4-8 13-8 17 0" fill="none" stroke="#e9b05a" stroke-width="1.6"/>
    <g fill="#f1d88c"><circle cx="-18" cy="-9" r="1.4"/><circle cx="0" cy="-12" r="1.4"/><circle cx="17" cy="-8" r="1.4"/></g>
    <path d="M-51 -46v-35M51 -46v-35" stroke="#8a6a49" stroke-width="1.2"/>
    <path d="M-51 -81h102" stroke="#8a6a49" stroke-width="1"/>
    <g fill="#f3d485"><circle cx="-34" cy="-76" r="2"/><circle cx="-11" cy="-78" r="2"/><circle cx="12" cy="-77" r="2"/><circle cx="35" cy="-76" r="2"/></g>
    <g>${treeSVG(-78, 4, 0.55, "#7a9b6d")}${treeSVG(77, 6, 0.5, "#769b6d")}</g>
  </g>`;
}

function buildCitySVG() {
  const objects = [];
  const addObject = (y, html) => objects.push({ y, html });

  // small houses & neighborhood fabric
  addObject(383, `<g>${cottageArt({ x: 170, y: 383, w: 82, h: 53, wall: "#efd8b5", roof: "#c98f70" })}${cottageArt({ x: 256, y: 374, w: 60, h: 43, wall: "#e9d3b6", roof: "#b3bf9c" })}${cottageArt({ x: 137, y: 360, w: 52, h: 38, wall: "#f0ddbd", roof: "#ce9b78" })}</g>`);
  addObject(329, `<g>${cottageArt({ x: 520, y: 329, w: 66, h: 51, wall: "#f2ddba", roof: "#ca9273" })}${cottageArt({ x: 586, y: 321, w: 51, h: 42, wall: "#ead8b9", roof: "#b5c29f" })}${cottageArt({ x: 463, y: 334, w: 48, h: 38, wall: "#efd9b7", roof: "#c48f70" })}</g>`);
  addObject(355, `<g>${cottageArt({ x: 1004, y: 355, w: 54, h: 42, wall: "#ecd7b3", roof: "#c89473" })}${treeSVG(1068, 354, 0.65, "#73976b")}</g>`);
  addObject(686, `<g>${cottageArt({ x: 404, y: 683, w: 60, h: 43, wall: "#edd7b5", roof: "#be8b6d" })}${treeSVG(466, 682, 0.7, "#74976d")}${treeSVG(350, 685, 0.6, "#6e9066")}</g>`);
  addObject(342, cottageArt({ x: 845, y: 342, w: 53, h: 40, wall: "#f0dbb9", roof: "#b8c3a0" }) + treeSVG(882, 342, 0.58, "#73966a"));

  // interactive buildings
  BUILDING_DEFS.forEach((def) => {
    if (def.id === "garden" || def.id === "park") {
      addObject(def.pos.y + 50, cityObjectHTML(def));
    } else {
      addObject(def.pos.y, cityObjectHTML(def));
    }
  });

  // locked river theater / unlocked
  const theaterUnlocked = state.user.level >= 5;
  const theaterGroup = `<g class="city-object${theaterUnlocked ? "" : " locked"}" data-theater="true" ${theaterUnlocked ? "" : 'data-locked-theater="true"'} role="button" tabindex="0" aria-label="${theaterUnlocked ? "河畔剧场，已解锁" : "河畔剧场，城市等级 5 解锁"}">
    <ellipse class="${theaterUnlocked ? "" : "select-ring"}" cx="1010" cy="628" rx="85" ry="19" fill="none" stroke="#f0b54b" stroke-width="2" stroke-dasharray="4 7"/>
    <g transform="translate(1010 626)">${theaterArt(theaterUnlocked)}</g>
    <g class="city-label" transform="translate(1010 562)">
      <rect x="-68" y="-22" width="136" height="24" rx="12" fill="${theaterUnlocked ? "#fffaf0" : "rgba(255,250,240,.82)"}" stroke="rgba(25,63,51,.12)" stroke-width=".8"/>
      <circle cx="-57" cy="-10" r="3.2" fill="${theaterUnlocked ? "#de7a58" : "#9aab9b"}"/>
      <text x="-49" y="-3" font-size="8.6" fill="${theaterUnlocked ? "#193f33" : "#6f8072"}">河畔剧场</text>
      <text x="58" y="-3" font-size="6.8" fill="#788a7b" text-anchor="end">${theaterUnlocked ? "已解锁" : "Lv.5 解锁"}</text>
    </g>
  </g>`;
  addObject(626, theaterGroup);

  // trees, flowers, small life — sorted into the scene
  const trees = [
    [128, 420, .8, "#6c9168"], [178, 320, .66, "#71946a"], [292, 295, .72, "#668d63"],
    [340, 270, .52, "#7a9c70"], [603, 272, .58, "#6d9267"], [665, 263, .45, "#7e9e73"],
    [790, 290, .62, "#6b9065"], [862, 286, .48, "#7c9c70"], [980, 310, .65, "#6f946a"],
    [1045, 425, .55, "#73966c"], [1052, 478, .42, "#7fa177"],
    [970, 688, .65, "#688d62"], [906, 680, .5, "#75996b"], [792, 686, .45, "#779a6e"],
    [262, 691, .56, "#719568"], [318, 668, .38, "#7c9d70"], [478, 651, .48, "#75966a"],
    [140, 585, .46, "#70956a"], [558, 690, .38, "#7a9a6d"], [744, 684, .36, "#7b9b6f"],
    [1060, 598, .4, "#73956a"], [1110, 380, .36, "#7b9a70"], [1180, 340, .26, "#7f9f74"]
  ];
  trees.forEach(([x, y, s, c], i) => addObject(y, treeSVG(x, y, s, c, i % 5 === 0 ? "blossom" : "round")));

  // bushes and flowers
  const bushes = [
    [108, 470, .68, "#7fa075"], [300, 465, .55, "#7a9c70"], [455, 558, .48, "#7b9b6e"],
    [660, 555, .55, "#77996c"], [745, 530, .4, "#83a279"], [960, 555, .52, "#73966b"],
    [1004, 545, .42, "#7fa075"], [180, 660, .5, "#789a6d"], [582, 670, .45, "#7d9d71"],
    [842, 682, .48, "#75966b"], [935, 643, .36, "#7f9f75"]
  ];
  bushes.forEach(([x, y, s, c]) => addObject(y, treeSVG(x, y, s, c, "bush")));

  // flower beds (small clusters of petals)
  const flowerBeds = [
    [318, 555], [460, 530], [650, 528], [760, 560], [940, 525], [206, 555], [338, 630]
  ];
  flowerBeds.forEach(([x, y], i) => {
    const colors = ["#d9899d", "#e8b94f", "#e8a08b", "#b39bc9"];
    addObject(y, `<g transform="translate(${x} ${y})">
      <ellipse cx="0" cy="2" rx="18" ry="5" fill="#53603d" opacity=".1"/>
      ${[0, 1, 2, 3, 4].map((j) => `<circle cx="${-13 + j * 6}" cy="${-2 - (j % 2) * 4}" r="${1.8 + (j % 3) * .6}" fill="${colors[(i + j) % colors.length]}"/><path d="M${-13 + j * 6} ${-2 - (j % 2) * 4}v${5 + (j % 2) * 2}" stroke="#749366" stroke-width=".8"/>`).join("")}
    </g>`);
  });

  // lamp posts & benches
  const lamps = [[488, 500], [688, 505], [340, 604], [814, 590], [1048, 530]];
  lamps.forEach(([x, y]) => addObject(y, `<g transform="translate(${x} ${y})">
    <path d="M0 0V-34" stroke="#6e6450" stroke-width="2"/><circle cx="0" cy="-37" r="6" fill="#f5d68d" opacity=".95"/><circle cx="0" cy="-37" r="11" fill="#f5d68d" opacity=".12"/>
    <path d="M-5 0h10" stroke="#6e6450" stroke-width="2" stroke-linecap="round"/>
  </g>`));
  const benches = [[505, 552], [650, 622], [935, 580]];
  benches.forEach(([x, y]) => addObject(y, `<g transform="translate(${x} ${y})">
    <rect x="-15" y="-6" width="30" height="4" rx="1.5" fill="#bd966b"/><rect x="-15" y="-13" width="30" height="4" rx="1.5" fill="#c9a377"/>
    <path d="M-11 0v7M11 0v7" stroke="#8e704d" stroke-width="1.4"/>
  </g>`));

  // people
  addObject(520, `<g transform="translate(557 520)">
    <circle cx="0" cy="-18" r="5" fill="#d8a37b"/><path d="M-5 0c0-8 2-14 5-14s5 6 5 14" fill="#d36e54"/><path d="M-2 0v7M2 0v7" stroke="#5e5a48" stroke-width="1.5"/>
    <circle cx="13" cy="-15" r="4" fill="#d6a27c"/><path d="M8 0c1-8 3-12 5-12s4 4 5 12" fill="#6e8f78"/><path d="M10 0v7M16 0v7" stroke="#5e5a48" stroke-width="1.4"/>
  </g>`);
  addObject(530, `<g transform="translate(447 530)">
    <circle cx="0" cy="-17" r="5" fill="#d7a07a"/><path d="M-6 0c0-8 3-14 6-14s6 6 6 14" fill="#e4b64f"/><path d="M-3 0v7M3 0v7" stroke="#5e5a48" stroke-width="1.4"/>
    <path d="M6 -10c7-2 11 2 9 7" stroke="#5e5a48" stroke-width="1.4" fill="none"/><circle cx="16" cy="-3" r="1.8" fill="#de7a58"/>
  </g>`);
  addObject(612, `<g transform="translate(492 611)">
    <circle cx="0" cy="-17" r="5" fill="#d8a37b"/><path d="M-5 0c0-8 2-14 5-14s5 6 5 14" fill="#8faE77"/><path d="M-2 0v7M2 0v7" stroke="#5e5a48" stroke-width="1.5"/>
    <path d="M1 -10h10l3 7" stroke="#9a7952" stroke-width="1.2" fill="none"/><circle cx="14" cy="-1" r="3" fill="#8c9e6b"/>
  </g>`);
  addObject(658, `<g transform="translate(665 657)">
    <ellipse cx="0" cy="2" rx="7" ry="3" fill="#4c4e3a" opacity=".12"/>
    <path d="M-4 0c-2-4 2-7 5-7s5 3 3 7" fill="#d99b68"/><circle cx="8" cy="-5" r="4" fill="#d99b68"/><path d="M8 -5 15 -9" stroke="#d99b68" stroke-width="2" stroke-linecap="round"/>
    <path d="M1 0v5M4 0v5" stroke="#7f624a" stroke-width="1"/>
  </g>`);

  // plaza fountain
  addObject(512, `<g transform="translate(600 508)">
    <ellipse cx="0" cy="2" rx="49" ry="18" fill="#485136" opacity=".12"/>
    <ellipse cx="0" cy="0" rx="44" ry="16" fill="#d8c8a7" stroke="#b9a47d" stroke-width="1.2"/>
    <ellipse cx="0" cy="-2" rx="35" ry="12" fill="#93c9c4"/>
    <ellipse cx="0" cy="-4" rx="24" ry="8" fill="#aad4ce"/>
    <path d="M0 -5v-22" stroke="#d7c7a6" stroke-width="3"/>
    <path d="M-8 -27h16v7h-16Z" fill="#d7c7a6"/>
    <path d="M0 -27c-5-8 2-14 5-20 5 8 5 14 1 20" fill="none" stroke="#e8f3ed" stroke-width="2" opacity=".8"/>
    <path d="M-25 -4c5-4 10 4 15 0s10 4 15 0 10 4 15 0" fill="none" stroke="#e9f5ef" stroke-width="1.2" opacity=".7"/>
    <circle cx="-32" cy="-9" r="1.5" fill="#f1d68d"/><circle cx="34" cy="-8" r="1.4" fill="#f1d68d"/>
  </g>`);

  const objectSVG = objects.sort((a, b) => a.y - b.y).map((o) => o.html).join("");
  const labels = BUILDING_DEFS.map(cityLabelHTML).join("");

  return `<svg viewBox="0 0 1320 760" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="梧桐里等距城市，包含图书馆、学校、儿童中心、社区花园、河畔公园和小铺">
    <rect width="1320" height="760" fill="url(#citySky)"/>
    <circle cx="1050" cy="105" r="78" fill="#f9dfa0" opacity=".35"/>
    <circle cx="1050" cy="105" r="48" fill="#f9e8b6" opacity=".55"/>
    <g opacity=".4" fill="#f8f2df">
      <path d="M118 157c10-20 37-20 47 0 19-6 36 8 35 26H83c-3-17 12-31 35-26Z"/>
      <path d="M845 161c8-15 28-15 36 0 14-5 27 6 26 20H820c-2-13 9-23 25-20Z" opacity=".7"/>
      <path d="M672 100c6-11 21-11 27 0 11-4 20 4 20 15H652c-2-10 7-17 20-15Z" opacity=".55"/>
    </g>
    <g opacity=".3" fill="#6d8d73">
      <path d="M32 342c60-76 128-112 214-115 53-2 97 16 147 13 65-4 116-40 193-36 118 6 191 74 245 157v80H32Z"/>
      <path d="M0 390c77-67 168-100 286-101 82 0 137 26 203 21 82-5 145-44 223-36 110 9 193 73 252 141v75H0Z" opacity=".55"/>
    </g>
    <g opacity=".3" fill="none" stroke="#f7f0dc" stroke-width="1.4">
      <path d="M210 126c2-4 5-4 7 0 2-4 5-4 7 0M248 144c2-4 5-4 7 0 2-4 5-4 7 0"/>
      <path d="M914 232c2-4 5-4 7 0 2-4 5-4 7 0M952 250c2-4 5-4 7 0 2-4 5-4 7 0" opacity=".6"/>
    </g>

    <!-- floating island -->
    <ellipse cx="606" cy="716" rx="430" ry="28" fill="#48533a" opacity=".14"/>
    <path d="M119 415C148 313 262 246 404 232c111-11 166 21 251 14 137-11 257 16 350 78 92 62 108 169 63 240-70 113-254 158-467 149-229-9-410-65-468-167-18-32-23-81-14-131Z" fill="#b18d61" transform="translate(0 28)"/>
    <path d="M151 559c77 96 244 149 459 157 216 8 394-40 458-135l-24 61c-94 106-260 151-444 146-210-6-374-65-449-153Z" fill="#a17b50"/>
    <path d="M197 611c99 68 242 96 413 102 189 6 340-30 423-99l-38 50c-107 72-247 98-401 93-167-5-301-38-397-94Z" fill="#876b46" opacity=".82"/>
    <path d="M119 415C148 313 262 246 404 232c111-11 166 21 251 14 137-11 257 16 350 78 92 62 108 169 63 240-70 113-254 158-467 149-229-9-410-65-468-167-18-32-23-81-14-131Z" fill="url(#grassGrad)"/>
    <path d="M119 415C148 313 262 246 404 232c111-11 166 21 251 14 137-11 257 16 350 78 92 62 108 169 63 240-70 113-254 158-467 149-229-9-410-65-468-167-18-32-23-81-14-131Z" fill="none" stroke="#8fa77e" stroke-width="1.3" opacity=".8"/>
    <path d="M143 402C173 306 276 251 404 238c105-9 171 22 251 15 122-10 240 17 331 77" fill="none" stroke="#e0e9c4" stroke-width="2" opacity=".35"/>
    <g opacity=".28" fill="#7e9b6d">
      <ellipse cx="210" cy="450" rx="60" ry="25" transform="rotate(-16 210 450)"/>
      <ellipse cx="380" cy="640" rx="80" ry="22" transform="rotate(8 380 640)"/>
      <ellipse cx="745" cy="680" rx="70" ry="18" transform="rotate(-4 745 680)"/>
      <ellipse cx="958" cy="470" rx="48" ry="22" transform="rotate(22 958 470)"/>
    </g>

    <!-- river -->
    <g>
      <path d="M1038 226C1006 304 1027 369 995 431 966 486 973 552 949 612 929 661 933 704 914 748" fill="none" stroke="#c8bea0" stroke-width="74" stroke-linecap="round" opacity=".72"/>
      <path d="M1038 226C1006 304 1027 369 995 431 966 486 973 552 949 612 929 661 933 704 914 748" fill="none" stroke="url(#riverGrad)" stroke-width="55" stroke-linecap="round"/>
      <path d="M1038 226C1006 304 1027 369 995 431 966 486 973 552 949 612 929 661 933 704 914 748" fill="none" stroke="#dff1e9" stroke-width="2.2" stroke-dasharray="14 22" opacity=".5"/>
      <path d="M1019 280c-16 12-18 30-8 44M984 474c-13 12-14 27-4 39M954 628c-12 12-12 27-2 38" fill="none" stroke="#f1faf3" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>
      <g fill="#709274" opacity=".55"><ellipse cx="1015" cy="345" rx="10" ry="3"/><ellipse cx="973" cy="560" rx="8" ry="2.4"/></g>
      <text x="1032" y="563" font-size="8" fill="#3f756d" font-family="'Songti SC',serif" letter-spacing="4" transform="rotate(78 1032 563)" opacity=".65">梧桐河</text>
    </g>

    <!-- paths & plaza -->
    ${pathSVG("M104 492C214 443 307 468 407 478 499 487 551 506 600 508 692 512 782 453 866 458 911 461 939 477 966 496", 34)}
    ${pathSVG("M600 508C592 462 632 427 700 428", 23)}
    ${pathSVG("M866 458C888 423 902 405 925 392", 19)}
    ${pathSVG("M600 508C590 555 558 590 530 613", 21)}
    ${pathSVG("M646 510C681 548 697 597 704 633", 18)}
    ${pathSVG("M406 478C354 507 300 553 248 601", 22)}
    ${pathSVG("M806 462C833 510 855 558 875 591", 19)}
    ${pathSVG("M966 496C995 505 1017 518 1040 524", 16)}
    <ellipse cx="600" cy="508" rx="72" ry="31" fill="#f2e8d1" stroke="#d1c09e" stroke-width="1.2"/>
    <ellipse cx="600" cy="508" rx="57" ry="24" fill="url(#plazaStone)" opacity=".8"/>
    <path d="M530 509h140M600 483v51" stroke="#d8c8a6" stroke-width=".8" opacity=".5"/>
    <g opacity=".35" stroke="#9fae8d" stroke-width="1">
      <path d="M111 576c22 19 46 25 73 27M906 686c18-8 34-14 52-16"/>
    </g>

    <!-- bridge -->
    <g transform="translate(986 505) rotate(-57)">
      <rect x="-30" y="-17" width="60" height="34" rx="5" fill="#d5bd91" stroke="#a58b64" stroke-width="1.2"/>
      <path d="M-30 -17h60M-30 17h60M-19 -17v34M-7 -17v34M5 -17v34M17 -17v34" stroke="#b9a077" stroke-width="1"/>
      <path d="M-30 -11v-8h60v8M-30 11v8h60v-8" fill="none" stroke="#a58b64" stroke-width="1.2"/>
    </g>

    ${objectSVG}
    ${labels}

    <g class="city-birds" opacity=".38" fill="none" stroke="#4e6552" stroke-width="1.2">
      <path d="M930 194c2-4 5-4 7 0 2-4 5-4 7 0"/>
      <path d="M962 212c2-4 5-4 7 0 2-4 5-4 7 0" opacity=".7"/>
    </g>
    <g opacity=".55" fill="#f9f2df">
      <circle cx="92" cy="266" r="2"/><circle cx="108" cy="248" r="1.3"/><circle cx="116" cy="270" r="1.5"/>
      <circle cx="862" cy="218" r="1.5"/><circle cx="880" cy="205" r="1"/><circle cx="892" cy="225" r="1.3"/>
    </g>
    <text x="117" y="742" font-size="6.5" letter-spacing="4" fill="#7a795e" opacity=".55" font-family="'Songti SC',serif">CITY BLOOM · 梧桐里 · 虚拟家园手绘</text>
  </svg>`;
}

/* ------------------------------------------------------------------
   Header & city
   ------------------------------------------------------------------ */
const LEVEL_NAMES = { 1: "新芽小屋", 2: "微光院落", 3: "青苗庭院", 4: "向阳花园", 5: "溪边庄园", 6: "森林之家", 7: "共益家园" };
function xpNextFor(level) { return ({ 1: 220, 2: 500, 3: 900, 4: 1800, 5: 2600, 6: 3600, 7: 4800 })[level] || 4800; }
function addXp(amount) {
  let leveled = false;
  state.user.xp += amount;
  while (state.user.xp >= state.user.xpNext) {
    state.user.xp -= state.user.xpNext;
    state.user.level += 1;
    state.user.xpNext = xpNextFor(state.user.level);
    leveled = true;
  }
  return leveled;
}
function bump(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
}
function updateHeader(animate = false) {
  const prev = {
    coin: $("#coinValue")?.textContent, seed: $("#seedValue")?.textContent,
    material: $("#materialValue")?.textContent, red: $("#redflowerValue")?.textContent
  };
  if ($("#levelOrb")) $("#levelOrb").textContent = state.user.level;
  if ($("#cityLevelLabel")) $("#cityLevelLabel").textContent = `Lv.${state.user.level} · ${LEVEL_NAMES[state.user.level] || "共益家园"}`;
  if ($("#cityXpLabel")) $("#cityXpLabel").textContent = `${fmt(state.user.xp)} / ${fmt(state.user.xpNext)} 家园经验`;
  if ($("#streakValue")) $("#streakValue").textContent = state.user.streak;
  if ($("#coinValue")) $("#coinValue").textContent = fmt(state.user.coins);
  if ($("#seedValue")) $("#seedValue").textContent = fmt(seedTotal());
  if ($("#materialValue")) $("#materialValue").textContent = fmt(state.user.materials);
  if ($("#redflowerValue")) $("#redflowerValue").textContent = fmt(state.user.redflowers);
  if ($("#cityNeedCount")) $("#cityNeedCount").textContent = String(PROJECTS.length);
  if ($("#pmProgress")) $("#pmProgress").style.width = `${clamp((state.user.xp / state.user.xpNext) * 100, 0, 100)}%`;
  if ($("#pmNote")) $("#pmNote").textContent = state.user.level >= 7 ? "家园已经长成它最好的样子" : `距离下一家园等级还差 ${fmt(state.user.xpNext - state.user.xp)} 经验`;
  const challengeLeft = state.team?.joined && state.team.challenge && state.team.challenge.current < state.team.challenge.target;
  $("#teamNavDot")?.classList.toggle("show", Boolean(challengeLeft));
  $("#meNavDot")?.classList.toggle("show", Boolean(state.notifications));
  if (animate) {
    if (prev.coin !== String(fmt(state.user.coins))) bump("coinValue");
    if (prev.seed !== String(fmt(seedTotal()))) bump("seedValue");
    if (prev.material !== String(fmt(state.user.materials))) bump("materialValue");
    if (prev.red !== String(fmt(state.user.redflowers))) bump("redflowerValue");
  }
}

function renderCityGoal() {
  const chip = $("#cityGoalChip");
  if (!chip) return;
  const unlocked = state.user.level >= 5;
  const pct = unlocked ? 100 : clamp((state.user.xp / state.user.xpNext) * 100, 4, 100);
  chip.innerHTML = `<span class="goal-ico">${ico("i-target")}</span>
    <div><span>${unlocked ? "新的家园空间" : "下一处家园空间"}</span><b>${unlocked ? "河畔剧场已解锁" : "河畔剧场 · Lv.5 解锁"}</b></div>
    <div class="goal-mini-track"><i style="width:${pct}%"></i></div>`;
}

function updateHomeGardenChip() {
  const chip = $(".home-garden-chip");
  if (!chip) return;
  const blooms = state.garden.plots.filter((p) => p.seed).length;
  const growing = state.garden.plots.filter((p) => p.seed && p.stage < 3).length;
  chip.querySelector("em").textContent = blooms ? `${blooms} 块地有植物 · ${growing} 株正在生长` : "去种下第一颗种子";
}

function renderCity() {
  const scene = $("#cityScene");
  if (!scene) return;
  scene.innerHTML = buildCitySVG();
  renderCityInspector();
  renderCityToday();
  renderCityGoal();
  updateHomeGardenChip();
  if ($("#cityUnlockedCount")) $("#cityUnlockedCount").textContent = String(BUILDING_DEFS.length + (state.user.level >= 5 ? 1 : 0));
  if ($("#cityTodayCount")) $("#cityTodayCount").textContent = `${adoptedTodayCount()}/3`;
  if ($("#cityXpRemaining")) $("#cityXpRemaining").textContent = state.user.level >= 7 ? "已满级" : String(state.user.xpNext - state.user.xp);
  updateHeader();
}

function renderCityToday() {
  const host = $("#cityTodayCard");
  if (!host) return;
  const today = adoptedTodayCount();
  const nextTask = TASKS.find((t) => t.mode === "online" && !reviewFor(t.id)) || TASKS.find((t) => t.mode === "online" && reviewFor(t.id)?.status === "revision");
  host.innerHTML = `<div class="ctc-top">
      <span class="ctc-kicker">${ico("i-sparkle")} 家园手账</span>
      <span class="ctc-progress"><span class="ctc-dots">${[0,1,2].map((i) => `<i class="${i < today ? "on" : ""}"></i>`).join("")}</span>${today}/3</span>
    </div>
    <h3>${today ? "今天，家园已经长了一点。" : "今天，让家园再长一点。"}</h3>
    <button class="ctc-action" type="button" data-action="open-garden">
      <span class="ctc-task-ico">${ico("i-flower")}</span>
      <span class="ctc-action-copy"><b>去菜地浇水</b><em>${state.garden.plots.filter((p) => p.seed && p.stage >= 3).length} 株可收获 · 今天也能种下新的</em></span>
      ${ico("i-arrow")}
    </button>
    <button class="ctc-action" type="button" data-view="team">
      <span class="ctc-task-ico">${ico("i-users")}</span>
      <span class="ctc-action-copy"><b>小队挑战 ${state.team?.challenge?.current || 0}/${state.team?.challenge?.target || 5}</b><em>和朋友一起完成本周阅读行动</em></span>
      ${ico("i-arrow")}
    </button>`;
}

function renderCityInspector() {
  const host = $("#cityInspector");
  if (!host) return;
  const id = state.selectedBuilding;
  if (!id || !BUILDING_BY_ID[id]) {
    host.classList.add("is-closed");
    host.innerHTML = "";
    return;
  }
  const def = BUILDING_BY_ID[id];
  const level = state.buildings[id].level;
  const max = level >= def.max;
  const next = max ? null : def.costs[level + 1];
  const canAfford = next ? state.user.coins >= next.coins && state.user.materials >= next.materials : false;
  const benefit = max ? "这座建筑已经长成了它最好的样子。" : def.benefits[level + 1];
  const costHtml = next ? `<div class="upgrade-cost">
      <span class="cost-item coin ${state.user.coins < next.coins ? "insufficient" : ""}">${ico("i-coin")} ${fmt(next.coins)}</span>
      <span class="cost-item material ${state.user.materials < next.materials ? "insufficient" : ""}">${ico("i-material")} ${fmt(next.materials)}</span>
      <span class="cost-spacer"></span>
      <span class="pill sun">+${def.xp} 家园经验</span>
    </div>` : "";
  const button = max
    ? `<div class="inspector-maxed">${ico("i-sparkle")} 这处空间已经满级。它现在拥有的样子，来自被机构采纳的公益行动。</div>`
    : `<button class="btn btn-primary btn-wide upgrade-btn" type="button" data-upgrade="${id}" ${canAfford ? "" : "disabled"}>
        ${canAfford ? `升级到 Lv.${level + 1}` : "资源还不够，去完成一件小事吧"} ${ico("i-arrow")}
      </button>`;
  host.classList.remove("is-closed");
  host.innerHTML = `<div class="inspector-head">
      <span class="inspector-mode"><i></i> 我的家园 · 虚拟空间</span>
      <button class="inspector-close" type="button" data-close-inspector aria-label="关闭建筑详情">${ico("i-close")}</button>
    </div>
    <div class="inspector-art" style="--art-a:${def.palette.a};--art-b:${def.palette.b};--art-c:${def.palette.ink}">
      <span class="art-pin"><i></i> 梧桐里 · 独立进度</span>
      <span class="level-badge">Lv.${level} / ${def.max}</span>
      <svg viewBox="-135 -200 270 225" aria-hidden="true">${buildingGroup(id, def, level)}</svg>
    </div>
    <div class="inspector-title-row">
      <div><h2 class="inspector-title">${esc(def.name)}</h2><p class="inspector-sub">${esc(def.subtitle)}</p></div>
      <div class="inspector-level"><b>Lv.${level}</b><span>家园等级</span></div>
    </div>
    <p class="inspector-desc">${esc(def.desc)}</p>
    <div class="level-row">
      <div class="level-row-top"><span>空间成长</span><b>${level} / ${def.max}</b></div>
      <div class="level-track">${Array.from({ length: def.max }, (_, i) => `<span class="level-step ${i < level ? "on" : ""}"></span>`).join("")}</div>
    </div>
    <div class="inspector-block">
      <div class="inspector-block-label">${ico("i-sparkle")} ${max ? "已经满级" : `Lv.${level + 1} 将解锁`}</div>
      <b>${esc(benefit)}</b>
      ${max ? `<p>继续参与公益行动，可以建设家园里的其他角落。</p>` : `<p>升级会消耗金币与建筑材料，并获得 ${def.xp} 点家园经验。</p>`}
    </div>
    ${id === "garden" ? `<div class="inspector-garden-link"><div class="inspector-block-label">${ico("i-flower")} 我的菜地</div><p>8 块土地 · 5 株在生长 · 2 株可收获</p><button class="btn btn-soft btn-wide btn-sm" type="button" data-action="open-garden">进入我的菜地 ${ico("i-arrow")}</button></div>` : ""}
    ${costHtml}
    ${button}
    <div class="inspector-block real">
      <div class="inspector-block-label">${ico("i-heart")} 现实关联 · 独立进度</div>
      <b>${esc(def.real.title)}</b>
      <p>${esc(def.real.text)}</p>
      <button class="real-link" type="button" data-open-project>${ico("i-arrow")} 查看现实项目</button>
    </div>
    <p class="inspector-footnote">游戏内升级仅改变虚拟家园外观，不会自动改变任何现实公益项目的建设状态或筹款进度。</p>`;
}

function selectBuilding(id) {
  if (!BUILDING_BY_ID[id]) return;
  state.selectedBuilding = id;
  save();
  $$('.city-object[data-building]').forEach((el) => el.classList.toggle("is-selected", el.dataset.building === id));
  renderCityInspector();
}

function closeCityInspector() {
  state.selectedBuilding = null;
  save();
  $$('.city-object[data-building]').forEach((el) => el.classList.remove("is-selected"));
  const host = $("#cityInspector");
  if (host) host.classList.add("is-closed");
}

function upgradeBuilding(id) {
  const def = BUILDING_BY_ID[id];
  const level = state.buildings[id].level;
  if (!def || level >= def.max) return;
  const cost = def.costs[level + 1];
  if (!cost) return;
  if (state.user.coins < cost.coins || state.user.materials < cost.materials) {
    toast("金币或建筑材料还不够，完成被采纳的公益任务可以获得它们。", "i-info");
    return;
  }
  state.user.coins -= cost.coins;
  state.user.materials -= cost.materials;
  state.buildings[id].level += 1;
  const levelUp = addXp(def.xp);
  state.selectedBuilding = id;
  save();
  renderAll();
  spawnPetals(26);
  if (levelUp) toast(`家园升级到 Lv.${state.user.level}！河畔剧场解锁了`, "i-sparkle");
  openUpgradeModal(def, state.buildings[id].level);
}

function buySeedFromShop(seedId, price) {
  const seed = SEED_DEFS[seedId];
  if (!seed) return;
  if (state.user.coins < price) { toast("金币还不够。完成公益任务、收获植物都可以获得金币。", "i-coin"); return; }
  state.user.coins -= price;
  state.seeds[seedId] = (state.seeds[seedId] || 0) + 1;
  state.garden.selectedSeed = seedId;
  save();
  renderAll();
  updateHeader(true);
  toast(`买了一颗「${seed.name}」· -${price} 金币`, "i-seed");
}

function openUpgradeModal(def, newLevel) {
  const body = `<div class="modal-head">
      <div><p class="modal-kicker">家园成长 · 空间升级</p><h2 id="modalTitle">${esc(def.name)}，<br><em>长高了一点。</em></h2></div>
      <button class="round-close" type="button" data-close-modal aria-label="关闭">${ico("i-close")}</button>
    </div>
    <div class="modal-body">
      <div class="upgrade-hero">
        <span class="upgrade-lv">Lv.${newLevel}</span>
        <svg viewBox="-135 -200 270 225" aria-hidden="true">${buildingGroup(def.id, def, newLevel)}</svg>
        <span class="upgrade-spark s1">✦</span><span class="upgrade-spark s2">✦</span><span class="upgrade-spark s3">✦</span>
      </div>
      <div class="upgrade-copy">
        <p class="eyebrow">新的家园空间</p>
        <h3>${esc(def.benefits[newLevel] || "新的空间已经打开")}</h3>
        <p>家园升级属于虚拟游戏系统，它记录了你参与并被机构采纳的公益行动。现实中的学校、阅读角和社区设施，仍需要公益机构完成执行并确认交付。</p>
        <div class="upgrade-rewards">
          <span>${ico("i-sparkle")} +${def.xp} 家园经验</span>
          <span>${ico("i-star")} 家园 Lv.${state.user.level}</span>
        </div>
      </div>
      <div class="modal-actions upgrade-actions">
        <button class="btn btn-primary" type="button" data-close-modal>继续打理家园 ${ico("i-arrow")}</button>
        <button class="btn btn-ghost" type="button" data-open-project>看看现实项目</button>
      </div>
      <p class="modal-note"><b>放心：</b>这次升级只发生在游戏里。它不会让现实中的项目多一堵墙，也不会把虚拟等级写成公益成果。</p>
    </div>`;
  openModal(body, "modal-narrow");
}

function addGameReceipt(text, icon = "i-sparkle") { toast(text, icon); }

function recenterCity() {
  const scene = $("#cityScene");
  if (!scene) return;
  scene.classList.remove("is-recentering");
  void scene.offsetWidth;
  scene.classList.add("is-recentering");
  window.setTimeout(() => scene.classList.remove("is-recentering"), 900);
  toast("这是梧桐里的中心广场。点一处建筑，看看它现在的样子。", "i-target");
}

/* ------------------------------------------------------------------
   Hong Kong illustrated map
   ------------------------------------------------------------------ */
function urbanBlocks(cx, cy, cols, rows, seed, opts = {}) {
  const bw = opts.bw || 28;
  const bh = opts.bh || 18;
  const gx = opts.gx || 8;
  const gy = opts.gy || 7;
  const colors = ["#e5d9bf", "#dbcbb0", "#d2c6ae", "#e9ddc6", "#cdd4bb", "#e2c7ab"];
  let s = "";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rand = seededRandom(seed + r * 17 + c * 31);
      if (rand < 0.12) continue;
      const w = bw * (0.72 + seededRandom(seed + r * 7 + c * 13) * 0.34);
      const h = bh * (0.72 + seededRandom(seed + r * 11 + c * 5) * 0.4);
      const x = cx - (cols * (bw + gx)) / 2 + c * (bw + gx) + seededRandom(seed + c * 3 + r * 9) * 3;
      const y = cy - (rows * (bh + gy)) / 2 + r * (bh + gy) + seededRandom(seed + r * 4 + c * 2) * 2;
      const fill = colors[Math.floor(seededRandom(seed + r * 31 + c * 7) * colors.length)];
      s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${fill}" stroke="#c3b396" stroke-width=".35" opacity=".96"/>`;
      if (rand > 0.72) s += `<path d="M${(x + 4).toFixed(1)} ${(y + h / 2).toFixed(1)}h${(w - 8).toFixed(1)}" stroke="#b9a687" stroke-width=".5" opacity=".45"/>`;
    }
  }
  return s;
}

function mapTree(x, y, s = 1, tone = "#7d9d6e") {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <circle cx="0" cy="-6" r="8" fill="${tone}"/><circle cx="7" cy="-2" r="6" fill="${tone}" opacity=".9"/><circle cx="-7" cy="0" r="5" fill="${tone}" opacity=".8"/>
    <path d="M0 0v4" stroke="#8b7050" stroke-width="1"/>
  </g>`;
}

function mapLabel(x, y, text, size = 11, opts = {}) {
  return `<text x="${x}" y="${y}" font-size="${size}" letter-spacing="${opts.ls ?? 3}" fill="${opts.fill || "#506353"}" font-family="'Songti SC','Noto Serif SC',serif" text-anchor="${opts.anchor || "middle"}" paint-order="stroke" stroke="rgba(245,239,224,.75)" stroke-width="3" stroke-linejoin="round" opacity="${opts.opacity ?? .9}">${esc(text)}</text>`;
}

function buildMapSVG() {
  const kowloon = "M -50 -40H1650v437c-120 16-218 48-318 47-109-1-160-33-250-20-101 14-122 50-221 51-92 1-121-33-217-30-110 4-168 26-263 19-98-7-172-43-286-31l-45 6V-40Z";
  const island = "M 88 684c135-43 294-15 425-32 137-18 263-27 402-28 151-1 313 16 443 68 98 39 182 89 241 147v211H31V789c22-43 38-74 57-105Z";
  const lantau = "M 19 829c64-36 139-27 191 8 48 32 78 78 54 112-25 36-92 53-151 34-62-20-96-65-94-106 1-19 0-34 0-48Z";
  const lamma = "M 1216 892c44-27 104-19 136 13 28 28 24 65-7 84-38 23-99 14-127-18-23-26-28-61-2-79Z";
  const cheungChau = "M 881 872c17-11 39-5 45 11 6 15-8 30-27 29-18-1-27-13-26-25 0-6 3-11 8-15Z";

  const buildings = [
    urbanBlocks(474, 278, 4, 4, 11, { bw: 26, bh: 18 }),
    urbanBlocks(604, 348, 5, 4, 47, { bw: 24, bh: 17 }),
    urbanBlocks(736, 452, 4, 2, 91, { bw: 25, bh: 16 }),
    urbanBlocks(944, 344, 6, 3, 29, { bw: 25, bh: 16 }),
    urbanBlocks(1186, 404, 4, 2, 63, { bw: 24, bh: 15 }),
    urbanBlocks(484, 786, 4, 3, 73, { bw: 26, bh: 18 }),
    urbanBlocks(742, 814, 6, 3, 17, { bw: 25, bh: 17 }),
    urbanBlocks(931, 818, 3, 2, 124, { bw: 24, bh: 16 }),
    urbanBlocks(1122, 975, 2, 2, 81, { bw: 23, bh: 15 })
  ].join("");

  const trees = [
    [328, 210, 1.1], [365, 228, .8], [700, 200, .9], [1050, 208, 1.1], [1320, 286, .8],
    [270, 385, .7], [828, 395, .8], [1080, 360, .6], [1250, 500, .7],
    [300, 790, .9], [620, 735, .75], [990, 738, .8], [1180, 888, .7], [1250, 960, .8],
    [840, 975, .65], [690, 890, .55], [390, 900, .6], [500, 950, .7]
  ].map(([x, y, s]) => mapTree(x, y, s)).join("");

  return `<svg viewBox="0 0 1600 1050" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="香港公益地图示意，包含港岛、九龙与多个社区公益地点">
    <defs>
      <linearGradient id="mapWater" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9d9d4"/><stop offset=".55" stop-color="#a8d0cd"/><stop offset="1" stop-color="#96c4c2"/></linearGradient>
      <linearGradient id="mapHill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c390"/><stop offset="1" stop-color="#8eac7d"/></linearGradient>
      <linearGradient id="mapHill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fbb89"/><stop offset="1" stop-color="#82a176"/></linearGradient>
    </defs>
    <rect width="1600" height="1050" fill="url(#mapWater)"/>
    <rect width="1600" height="1050" fill="url(#waterRipple)" opacity=".65"/>
    <g opacity=".28" fill="#eff7ed">
      <path d="M102 540c26-5 42 7 63 3M1170 570c24-6 41 3 63-2M1260 620c18-3 34 4 48 1"/>
      <path d="M720 580c20-4 34 5 50 2M117 1010c28-5 47 3 67-1"/>
    </g>

    <!-- land masses -->
    <g>
      <path d="${kowloon}" fill="#e7ddc6" stroke="#c8bda2" stroke-width="2"/>
      <path d="${island}" fill="#eee4ce" stroke="#c8bda2" stroke-width="2"/>
      <path d="${lantau}" fill="#e5dcc8" stroke="#c9bea5" stroke-width="1.6"/>
      <path d="${lamma}" fill="#e5dcc8" stroke="#c9bea5" stroke-width="1.6"/>
      <path d="${cheungChau}" fill="#e4dbc6" stroke="#c9bea5" stroke-width="1.4"/>
    </g>

    <!-- green hills -->
    <g opacity=".92">
      <path d="M532 -30c108 3 186 36 254 92 62 50 152 52 208 116 40 45 92 77 148 94-114 20-258 20-358-9-125-37-181-118-253-169C463 49 424 18 398 -30Z" fill="url(#mapHill)"/>
      <path d="M866 -30c80 12 147 46 198 96 53 52 134 66 205 63-87 42-191 58-282 37-97-22-158-87-204-144Z" fill="url(#mapHill2)" opacity=".75"/>
      <path d="M1140 -20c80 4 141 34 200 83 68 57 132 66 228 67l82 1v108c-159-6-281-17-373-65-75-39-117-91-170-127Z" fill="url(#mapHill)" opacity=".72"/>
      <path d="M126 783c88-54 194-64 288-38 73 21 136 65 219 65 48 0 86-13 132-30 72-27 157-33 233 1 50 22 96 64 148 73-92 31-208 44-316 37-133-9-259-39-394-35-106 3-201 21-284 4-16-4-27-29-26-77Z" fill="url(#mapHill)"/>
      <path d="M891 862c80-23 155-8 208 36 44 36 109 50 181 46-71 58-181 75-272 55-74-16-132-64-117-137Z" fill="url(#mapHill2)" opacity=".8"/>
      <g fill="none" stroke="#f1f3dc" stroke-width="1.2" opacity=".38">
        <path d="M580 22c35 45 66 77 112 103M650 8c30 58 69 94 123 120M970 45c29 35 60 62 103 83M210 820c35 13 67 35 94 64M963 921c31 2 58 13 80 31"/>
      </g>
    </g>

    <!-- urban texture -->
    <g opacity=".78">${buildings}</g>
    <path d="M692 373h74v42h-74Z" fill="#aec893" opacity=".75"/><path d="M1016 812h89v51h-89Z" fill="#aec893" opacity=".8"/><path d="M812 746h50v34h-50Z" fill="#aec893" opacity=".8"/>
    <path d="M391 1036c90-9 153-2 219 7" stroke="#d7cdb8" stroke-width="9" stroke-linecap="round" opacity=".6"/>
    <g>${trees}</g>

    <!-- roads -->
    <g fill="none" stroke-linecap="round">
      <g stroke="#c9bda3" stroke-width="9" opacity=".55">
        <path d="M343 132c30 94 92 158 151 210 57 51 112 79 133 148"/>
        <path d="M619 30c-7 90 4 185 34 255 26 60 74 109 78 190"/>
        <path d="M978 132c-2 90 16 153 5 226"/>
        <path d="M284 790c112-5 201 -26 291-12 83 13 147 61 237 58 82-3 141-31 219-39 75-8 144 12 205 36"/>
        <path d="M396 882c-7 35-4 81 11 124"/>
      </g>
      <g stroke="#f7f0dd" stroke-width="6.2" opacity=".95">
        <path d="M343 132c30 94 92 158 151 210 57 51 112 79 133 148"/>
        <path d="M619 30c-7 90 4 185 34 255 26 60 74 109 78 190"/>
        <path d="M978 132c-2 90 16 153 5 226"/>
        <path d="M284 790c112-5 201-26 291-12 83 13 147 61 237 58 82-3 141-31 219-39 75-8 144 12 205 36"/>
        <path d="M396 882c-7 35-4 81 11 124"/>
      </g>
      <g stroke="#e0d4b9" stroke-width="1.1" stroke-dasharray="3 9" opacity=".8">
        <path d="M343 132c30 94 92 158 151 210 57 51 112 79 133 148"/>
        <path d="M284 790c112-5 201-26 291-12 83 13 147 61 237 58 82-3 141-31 219-39 75-8 144 12 205 36"/>
      </g>
    </g>

    <!-- MTR lines -->
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M280 366c106-36 217-4 309 14 55 11 100 4 145 29 63 35 81 97 84 173 3 77-17 143-6 207" stroke="#cf836c" stroke-width="3.4" opacity=".8"/>
      <path d="M348 806c89-24 156-38 232-22 88 19 145 57 226 58 92 2 157-30 243-23 80 7 131 33 193 51" stroke="#6f9f9a" stroke-width="3.4" opacity=".82"/>
      <path d="M673 398c122-30 242-38 355-11 97 23 185 68 291 84" stroke="#d4ac5c" stroke-width="3" opacity=".75" stroke-dasharray="1 0"/>
      <g fill="#f9f4e8" stroke="#bfae90" stroke-width="1.3">
        <circle cx="280" cy="366" r="4"/><circle cx="438" cy="386" r="4"/><circle cx="600" cy="404" r="4"/><circle cx="745" cy="433" r="4"/><circle cx="829" cy="596" r="4"/><circle cx="823" cy="803" r="4"/><circle cx="817" cy="1010" r="4"/>
        <circle cx="348" cy="806" r="4"/><circle cx="580" cy="784" r="4"/><circle cx="806" cy="842" r="4"/><circle cx="1032" cy="865" r="4"/><circle cx="1225" cy="892" r="4"/>
      </g>
    </g>

    <!-- harbour details -->
    <g>
      <path d="M730 500C695 552 650 608 602 660" fill="none" stroke="#f5f0df" stroke-width="2" stroke-dasharray="7 9" opacity=".72"/>
      <path d="M882 498c16 18 28 35 42 53" fill="none" stroke="#f5f0df" stroke-width="1.6" stroke-dasharray="5 8" opacity=".5"/>
      <g transform="translate(796 584) rotate(-18)">
        <path d="M-25 4h50l-7 11H-17Z" fill="#f4ecda" stroke="#8f8067" stroke-width="1"/>
        <path d="M-8 -8h16v12H-8Z" fill="#c67d61"/><path d="M-2 -17v9M10 -13v5" stroke="#776b57" stroke-width="1.2"/>
        <path d="M-31 17h60" stroke="#7ea9a4" stroke-width="1.2" opacity=".7"/>
      </g>
      <g transform="translate(698 640) rotate(9)">
        <path d="M-18 2h36l-6 8h-24Z" fill="#e5d8ba" stroke="#968367" stroke-width=".9"/>
        <path d="M-3 -9h7v9h-7Z" fill="#c68060"/>
      </g>
      <text x="798" y="626" font-size="16" fill="#4d7f78" font-family="'Songti SC',serif" letter-spacing="10" opacity=".7" text-anchor="middle" paint-order="stroke" stroke="rgba(230,244,238,.5)" stroke-width="3">维多利亚港</text>
    </g>

    <!-- landmarks -->
    <g transform="translate(580 716)">
      <circle cx="0" cy="-27" r="22" fill="none" stroke="#b6a37f" stroke-width="1.2"/>
      <g stroke="#b6a37f" stroke-width=".8"><path d="M0 -49v44M-22 -27h44M-16 -43l32 32M16 -43l-32 32"/></g>
      <circle cx="0" cy="-27" r="4" fill="#c88768"/><path d="M-9 0 0 -6l9 6" fill="none" stroke="#a58d68" stroke-width="2.4"/>
      <text x="0" y="17" text-anchor="middle" font-size="7" fill="#7f755e" letter-spacing="2">中环</text>
    </g>
    <g transform="translate(773 454)">
      <rect x="-4" y="-32" width="8" height="35" fill="#efe4cc" stroke="#a68e6b"/>
      <path d="M-8 -32 0 -43l8 11Z" fill="#c48565"/>
      <circle cx="0" cy="-20" r="3" fill="#f5eed9" stroke="#a68e6b" stroke-width=".6"/>
      <path d="M-10 3h20" stroke="#a68e6b" stroke-width="1.2"/>
      <text x="0" y="15" text-anchor="middle" font-size="7" fill="#7f755e" letter-spacing="2">尖沙咀</text>
    </g>
    <g transform="translate(1120 988)">
      <path d="M-21 11c8-7 14-9 21-9s14 2 21 9" fill="none" stroke="#8ba17d" stroke-width="2"/>
      <path d="M-13 7V-6h26V7" fill="#d9d4bc" stroke="#9d8b6b" stroke-width=".8"/>
      <path d="M-17 -6h34" stroke="#b28766" stroke-width="2.4"/>
      <text x="0" y="25" text-anchor="middle" font-size="7" fill="#7f755e" letter-spacing="2">赤柱</text>
    </g>
    <g transform="translate(489 838)">
      <path d="M-29 14c5-28 16-47 29-54 13 7 24 26 29 54" fill="none" stroke="#9cb888" stroke-width="8" opacity=".45"/>
      <text x="0" y="27" text-anchor="middle" font-size="7" fill="#77876f" letter-spacing="2">太平山</text>
    </g>
    <g transform="translate(886 124)">
      <path d="M-39 12c8-12 14-22 24-22 4 0 7 4 10 4s6-5 12-1c7 5 12 11 18 19Z" fill="#7f9e77" opacity=".9"/>
      <text x="0" y="28" text-anchor="middle" font-size="7" fill="#6f8168" letter-spacing="2">狮子山</text>
    </g>

    <!-- district labels -->
    ${mapLabel(451, 238, "深水埗", 12, { ls: 4 })}
    ${mapLabel(582, 306, "旺角", 12, { ls: 5 })}
    ${mapLabel(666, 438, "油麻地", 10, { ls: 3 })}
    ${mapLabel(978, 306, "九龙城", 11, { ls: 3 })}
    ${mapLabel(1247, 354, "观塘", 12, { ls: 4 })}
    ${mapLabel(420, 1006, "西环", 11, { ls: 4 })}
    ${mapLabel(682, 754, "中环", 9, { ls: 3, opacity: .55 })}
    ${mapLabel(929, 762, "湾仔 · 铜锣湾", 10, { ls: 2 })}
    ${mapLabel(994, 938, "南区", 10, { ls: 4, opacity: .65 })}
    ${mapLabel(1322, 1008, "舂坎角", 7, { ls: 2, opacity: .45 })}

    <!-- ferry & embellishments -->
    <g opacity=".7">
      <path d="M744 506c14 11 22 27 30 46" fill="none" stroke="#f4efdf" stroke-width="1.2" stroke-dasharray="3 7"/>
      <circle cx="747" cy="507" r="2" fill="#f4efdf"/>
    </g>

    <!-- compass -->
    <g transform="translate(1510 148)" opacity=".68">
      <circle cx="0" cy="0" r="31" fill="rgba(250,245,232,.5)" stroke="#ac9e83" stroke-width=".8"/>
      <path d="M0 -23 5 -3 0 2-5-3Z" fill="#b57658"/><path d="M0 23 5 3 0-2-5 3Z" fill="#9ca88e"/>
      <text x="0" y="-35" text-anchor="middle" font-size="7" fill="#7d7b65" letter-spacing="2">北</text>
    </g>

    <!-- grain & attribution -->
    <rect width="1600" height="1050" fill="url(#mapGrain)" opacity=".7"/>
    <g opacity=".6">
      <text x="48" y="1010" font-size="7.5" letter-spacing="3" fill="#7f8069" font-family="'Songti SC',serif">CITY BLOOM · 香港公益地图示意 · 非真实地理数据</text>
      <text x="48" y="1024" font-size="6.5" letter-spacing="2" fill="#8c8d76" font-family="'Songti SC',serif">地点、机构与需求均为演示模拟，正式接入前不会展示真实个人资料</text>
    </g>
  </svg>`;
}

/* ------------------------------------------------------------------
   Map interactions
   ------------------------------------------------------------------ */
let mapTransform = { x: 0, y: 0, scale: 1, min: 0.3, max: 2.4, baseScale: 1 };
let mapDrag = null;
let mapMoved = false;
let mapInitialized = false;
let mapFitted = false;
let mobileMapPanelDismissed = false;

function initMapWorld() {
  const world = $("#mapWorld");
  if (!world) return;
  world.innerHTML = buildMapSVG() + `<div class="map-pins" id="mapPins"></div>`;
  renderPins();
  mapInitialized = true;
  bindMapInteractions();
}

function visiblePlaces() {
  const q = state.map.query.trim().toLowerCase();
  return MAP_PLACES.filter((p) => {
    if (state.map.type !== "all" && p.type !== state.map.type) return false;
    if (state.map.onlineOnly) {
      const task = p.taskId ? TASK_BY_ID[p.taskId] : null;
      if (!task || task.mode !== "online") return false;
    }
    if (!q) return true;
    const haystack = [p.name, p.short, p.district, p.org, p.story, p.need, p.typeLabel, p.taskId ? TASK_BY_ID[p.taskId].title : ""].join(" ").toLowerCase();
    return haystack.includes(q);
  });
}

function renderPins() {
  const host = $("#mapPins");
  if (!host) return;
  const places = visiblePlaces();
  host.innerHTML = places.map((p) => {
    const task = p.taskId ? TASK_BY_ID[p.taskId] : null;
    const done = task ? completedToday(task.id) : p.status === "done";
    const color = p.type === "children" ? "#cf8c66" : p.type === "elder" ? "#c4a05d" : p.type === "reading" ? "#6f9673" : p.type === "environment" ? "#5f958a" : p.type === "community" ? "#9a8064" : "#7f8c6d";
    return `<button class="map-pin ${state.map.selected === p.id ? "is-selected" : ""} ${done ? "is-done" : ""}" type="button" data-place="${p.id}" data-status="${p.status}" style="left:${p.x}px;top:${p.y}px;--pin-color:${color}" aria-label="${esc(p.name)}，${esc(p.typeLabel)}，${done ? "今日已完成" : p.status === "urgent" ? "急需帮助" : "进行中"}">
      <span class="pin-halo" aria-hidden="true"></span>
      <span class="pin-body">${ico(p.icon)}</span>
      <span class="pin-dot" aria-hidden="true"></span>
      <span class="pin-label"><b>${esc(p.short)}</b><em>${done ? "今日已完成" : p.status === "urgent" ? "急需帮助" : p.status === "done" ? "已达成" : p.distance + " · " + p.typeLabel}</em></span>
    </button>`;
  }).join("");
  const count = $("#mapResultCount");
  if (count) count.innerHTML = `<b>${places.length}</b> 个${state.map.onlineOnly ? "可线上参与的" : "附近"}需求`;
  const mapEmpty = $("#mapEmptyHint");
  if (places.length === 0) {
    if (!mapEmpty) {
      const hint = document.createElement("div");
      hint.id = "mapEmptyHint";
      hint.className = "map-empty-hint";
      hint.innerHTML = `${ico("i-search")}<h4>这一带暂时没有匹配的地点</h4><p>试试换一个区域、放宽筛选，或者关掉「只看线上」。</p>`;
      $("#mapCanvas")?.appendChild(hint);
    }
  } else {
    mapEmpty?.remove();
  }
  $("#exploreHint")?.style && ($("#exploreHint").style.opacity = places.length ? "" : "0");
}

function fitMap() {
  const canvas = $("#mapCanvas");
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const worldW = 1600, worldH = 1050;
  const scale = Math.max(rect.width / worldW, rect.height / worldH) * 1.01;
  mapTransform.scale = clamp(scale, 0.28, 2.2);
  mapTransform.baseScale = mapTransform.scale;
  mapTransform.min = mapTransform.scale * 0.72;
  mapTransform.max = Math.max(2.2, mapTransform.scale * 2.7);
  const gutter = window.innerWidth > 980 ? 365 : 0;
  const visibleWidth = Math.max(300, rect.width - gutter);
  mapTransform.x = (visibleWidth - worldW * mapTransform.scale) / 2;
  mapTransform.y = (rect.height - worldH * mapTransform.scale) / 2 + 42;
  clampMap();
  applyMapTransform();
  mapFitted = true;
}

function clampMap() {
  const canvas = $("#mapCanvas");
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const w = 1600 * mapTransform.scale;
  const h = 1050 * mapTransform.scale;
  const pad = 60;
  if (w <= rect.width) mapTransform.x = (rect.width - w) / 2;
  else mapTransform.x = clamp(mapTransform.x, rect.width - w - pad, pad);
  if (h <= rect.height) mapTransform.y = (rect.height - h) / 2;
  else mapTransform.y = clamp(mapTransform.y, rect.height - h - pad, pad);
}

function applyMapTransform() {
  const world = $("#mapWorld");
  if (!world) return;
  world.style.transform = `translate3d(${mapTransform.x}px, ${mapTransform.y}px, 0) scale(${mapTransform.scale})`;
  const base = mapTransform.baseScale || mapTransform.scale || 1;
  const label = $("#zoomLabel");
  if (label) label.textContent = `${Math.round((mapTransform.scale / base) * 100)}%`;
}

function zoomMap(factor, originX, originY) {
  const canvas = $("#mapCanvas");
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const px = originX ?? rect.width / 2;
  const py = originY ?? rect.height / 2;
  const old = mapTransform.scale;
  const next = clamp(old * factor, mapTransform.min || .3, mapTransform.max || 2.4);
  if (Math.abs(next - old) < .0001) return;
  const wx = (px - mapTransform.x) / old;
  const wy = (py - mapTransform.y) / old;
  mapTransform.scale = next;
  mapTransform.x = px - wx * next;
  mapTransform.y = py - wy * next;
  clampMap();
  applyMapTransform();
}

function focusMapOn(placeId, zoom = 1.16) {
  const p = PLACE_BY_ID[placeId];
  const canvas = $("#mapCanvas");
  if (!p || !canvas) return;
  const rect = canvas.getBoundingClientRect();
  const scale = clamp(Math.max(rect.width / 1600, rect.height / 1050) * zoom, mapTransform.min, mapTransform.max);
  const targetX = rect.width * (window.innerWidth < 760 ? .5 : .42);
  const targetY = rect.height * (window.innerWidth < 760 ? .3 : .46);
  mapTransform.scale = scale;
  mapTransform.x = targetX - p.x * scale;
  mapTransform.y = targetY - p.y * scale;
  clampMap();
  applyMapTransform();
}

function selectPlace(id, options = {}) {
  const p = PLACE_BY_ID[id];
  if (!p) return;
  state.map.selected = id;
  state.map.panelCollapsed = false;
  mobileMapPanelDismissed = false;
  save();
  renderPins();
  renderMissionPanel();
  if (options.focus) focusMapOn(id);
  if (window.innerWidth <= 760) $("#missionPanel")?.classList.remove("is-collapsed");
}

function renderMissionPanel() {
  const host = $("#missionPanel");
  if (!host) return;
  host.classList.toggle("is-collapsed", Boolean(state.map.panelCollapsed || (window.innerWidth <= 760 && mobileMapPanelDismissed)));
  const p = PLACE_BY_ID[state.map.selected];
  if (!p) {
    host.innerHTML = `<div class="mission-empty">${ico("i-pin")}<h3>从地图上选一个地点</h3><p>每个发光的小点，都是附近真实存在的一种需要。本演示使用模拟地点与需求。</p></div>`;
    return;
  }
  const task = p.taskId ? TASK_BY_ID[p.taskId] : null;
  const taskDone = task ? completedToday(task.id) : false;
  const taskReserved = task ? reservedToday(task.id) : false;
  const isDonePlace = p.status === "done";
  const colors = p.type === "children" ? { a: "#f3dfc4", b: "#eed0ba", ink: "#a26749" } : p.type === "elder" ? { a: "#f0e4cb", b: "#ead7bf", ink: "#8d6c4d" } : p.type === "reading" ? { a: "#e0e9d2", b: "#f1ddbd", ink: "#4c6f4e" } : p.type === "environment" ? { a: "#d8e9e2", b: "#e9dfc5", ink: "#47726a" } : { a: "#e9e3d2", b: "#ead6c2", ink: "#7a654a" };
  const minutes = task ? task.minutes : 0;
  const statusText = isDonePlace ? "今日已达成" : p.status === "urgent" ? "72 小时内需要" : "正在进行中";
  const cta = task && task.mode === "online"
    ? (taskDone
      ? `<button class="mission-cta secondary" type="button" data-view="impact">今天已完成 · 看看现实进展 ${ico("i-arrow")}</button>`
      : `<button class="mission-cta" type="button" data-task="${task.id}">立即帮助 ${ico("i-arrow")}</button><p class="mission-smallnote">在线完成 · 约 ${minutes} 分钟 · 完成需通过模拟验收</p>`)
    : task && task.mode === "offline"
      ? (taskReserved
        ? `<button class="mission-cta secondary" type="button" data-task="${task.id}">已预约 · 查看活动信息 ${ico("i-arrow")}</button>`
        : `<button class="mission-cta" type="button" data-task="${task.id}">预约线下名额 ${ico("i-arrow")}</button><p class="mission-smallnote">演示版仅展示预约 · 不会向真实机构提交信息</p>`)
      : `<button class="mission-cta muted" type="button" data-view="impact">看看它现在的样子 ${ico("i-arrow")}</button>`;
  const updates = task && taskDone
    ? [{ text: "你今天已经完成了这里的行动，奖励已存入城市与花园。", date: "今天 · 来自你" }]
    : isDonePlace
      ? [{ text: "上环共享厨房已完成第一阶段改造，目前由社区轮值运营。", date: "11 月 22 日 · 机构更新" }, { text: "每周二、四为 60 位长者提供热饭。", date: "11 月 26 日 · 模拟数据" }]
      : [{ text: p.background, date: "地点背景 · 模拟资料" }, { text: `目前已有 ${p.participants} 位邻居以不同方式参与。`, date: "项目进度 · 模拟数据" }];
  host.innerHTML = `<button class="mission-handle" type="button" data-panel-toggle aria-label="展开或收起地点详情"></button>
    <button class="mission-close" type="button" data-panel-close aria-label="关闭地点详情">${ico("i-close")}</button>
    <div class="mission-scroll">
      <div class="mission-art" style="--art-a:${colors.a};--art-b:${colors.b};--art-ink:${colors.ink}">
        <span class="art-hills"></span><span class="art-hills two"></span>
        <span class="mission-org">${esc(p.org)}</span>
        <span class="mission-stamp ${isDonePlace ? "done" : ""}"><i></i>${statusText}</span>
        <span class="mission-symbol">${ico(p.icon)}</span>
        <span class="art-stamp-note">地点与需求为演示模拟</span>
      </div>
      <div class="mission-body">
        <p class="mission-kicker">${ico("i-pin")} ${esc(p.district)} · ${esc(p.distance)} <span class="verified">${ico("i-check")} 示例机构</span></p>
        <h2 class="mission-title">${esc(p.name)}</h2>
        <p class="mission-sub">${esc(p.address)}</p>
        <p class="mission-story">${esc(p.story)}</p>
        <div class="mission-progress">
          <div class="mission-progress-top"><span>${isDonePlace ? "本阶段已完成" : "公众参与进度"}</span><b>${isDonePlace ? 100 : p.progress}%</b></div>
          <div class="mission-track"><i style="width:${isDonePlace ? 100 : p.progress}%"></i></div>
          <div class="mission-progress-meta"><span>${isDonePlace ? "机构已确认交付" : `${p.participants} 位邻居参与`}</span><span>${isDonePlace ? "模拟成果数据" : "目标：更多邻居加入"}</span></div>
        </div>
        <div class="mission-need">${ico("i-sparkle")}<p><b>此刻需要：</b>${esc(p.need)}</p></div>
        ${task ? `<div class="mission-task">
          <div class="mission-task-kicker">${ico("i-clock")} ${task.mode === "online" ? "线上微型行动" : "线下志愿行动"} · ${task.minutes} 分钟</div>
          <p class="mission-task-title">${esc(task.title)}</p>
          <div class="mission-task-meta"><span>${ico("i-coin")} ${task.reward.coins || "—"} 金币</span><span>${ico("i-seed")} 1 颗种子</span><span>${ico("i-online")} ${task.mode === "online" ? "可在线完成" : "需现场签到"}</span></div>
        </div>` : ""}
        ${cta}
        <div class="mission-updates">
          <h4>${ico("i-bell")} 最近进展</h4>
          ${updates.map((u) => `<div class="update-row"><i class="update-dot"></i><div><p>${esc(u.text)}</p><span>${esc(u.date)}</span></div></div>`).join("")}
        </div>
        <div class="mission-steps" aria-label="参与流程">
          <div><i>1</i><span>选择一件小事</span></div>
          <b></b>
          <div><i>2</i><span>完成并模拟验收</span></div>
          <b></b>
          <div><i>3</i><span>记录公益影响</span></div>
        </div>
        <p class="mission-smallnote">涉及儿童与长者的服务必须经过合作机构审核，并通过机构提供的安全渠道进行。演示版不展示任何真实受助者信息。</p>
      </div>
    </div>`;
}

function bindMapInteractions() {
  const canvas = $("#mapCanvas");
  if (!canvas) return;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (e.target.closest(".map-pin")) return;
    mapDrag = { startX: e.clientX, startY: e.clientY, originX: mapTransform.x, originY: mapTransform.y, moved: false };
    mapMoved = false;
    canvas.classList.add("is-dragging");
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!mapDrag) return;
    const dx = e.clientX - mapDrag.startX;
    const dy = e.clientY - mapDrag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) { mapDrag.moved = true; mapMoved = true; }
    mapTransform.x = mapDrag.originX + dx;
    mapTransform.y = mapDrag.originY + dy;
    clampMap();
    applyMapTransform();
  });
  const endDrag = (e) => {
    if (!mapDrag) return;
    canvas.classList.remove("is-dragging");
    if (canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    mapDrag = null;
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    zoomMap(Math.exp(-e.deltaY * .0012), e.clientX - rect.left, e.clientY - rect.top);
    const hint = $("#exploreHint");
    if (hint) hint.style.opacity = "0";
  }, { passive: false });
  canvas.addEventListener("click", (e) => {
    if (mapMoved) { mapMoved = false; return; }
    const pin = e.target.closest(".map-pin");
    if (pin) {
      selectPlace(pin.dataset.place);
      const hint = $("#exploreHint");
      if (hint) hint.style.opacity = "0";
    }
  });
}

function syncMapControls() {
  $$("#mapFilterRow .filter-chip").forEach((c) => c.classList.toggle("is-active", c.dataset.type === state.map.type));
  const toggle = $("#onlineToggle");
  if (toggle) toggle.setAttribute("aria-pressed", String(state.map.onlineOnly));
  const input = $("#mapSearch");
  if (input) input.value = state.map.query;
  const clear = $("#mapSearchClear");
  if (clear) clear.hidden = !state.map.query;
}

/* ------------------------------------------------------------------
   Daily tasks
   ------------------------------------------------------------------ */
const WEEK_LABELS = ["日", "一", "二", "三", "四", "五", "六"];
function taskRewardText(task, key) {
  if (key === "coins") return task.reward.coins ? `${task.reward.coins} 金币` : "";
  return "";
}
function renderRewardMinis(task) {
  const r = task.reward || {};
  return [
    r.coins ? `<span class="reward-mini coin">${ico("i-coin")} +${r.coins}</span>` : "",
    r.materials ? `<span class="reward-mini material">${ico("i-material")} +${r.materials}</span>` : "",
    r.xp ? `<span class="reward-mini xp">${ico("i-sparkle")} +${r.xp} 经验</span>` : "",
    r.seed ? `<span class="reward-mini seed">${ico("i-seed")} ${SEED_DEFS[r.seed].name}</span>` : "",
    r.redflower ? `<span class="reward-mini" style="color:var(--clay-deep)">${ico("i-redflower")} 小红花 +${r.redflower}</span>` : ""
  ].filter(Boolean).join("");
}

function dailyCardHTML(task, index) {
  const done = completedToday(task.id);
  return `<article class="daily-card ${done ? "is-done" : ""}" data-task-card="${task.id}">
    <span class="daily-num">0${index + 1}</span>
    <span class="daily-art" style="--card-a:${task.card.a};--card-b:${task.card.b};--card-ink:${task.card.ink}">${ico(task.icon)}</span>
    <div class="daily-copy">
      <div class="daily-meta"><span class="pill">${ico("i-clock")} ${task.minutes} 分钟 · 线上</span><span>${esc(task.org)}</span><span>${PLACE_BY_ID[task.locationId]?.participants || 0} 位邻居参与</span></div>
      <h3>${esc(task.title)}</h3>
      <p>${esc(task.desc)}</p>
      <div class="daily-rewards">${renderRewardMinis(task)}</div>
    </div>
    <button class="daily-go" type="button" data-task="${task.id}" ${done ? "disabled" : ""}>${done ? "今日已完成" : "立即参与"} ${done ? ico("i-check") : ico("i-arrow")}</button>
  </article>`;
}

function renderMoreTask(task) {
  const done = isTaskDone(task.id);
  const reserved = reservedToday(task.id);
  const offline = task.mode === "offline";
  const status = done ? "今日已完成" : offline ? (reserved ? "已预约" : "线下预约") : "立即参与";
  return `<article class="task-tile ${done ? "is-done" : ""}" data-task-card="${task.id}" style="--card-a:${task.card.a};--card-ink:${task.card.ink}">
    <div class="task-tile-top">
      <span class="task-kind" style="--card-a:${task.card.a};--card-ink:${task.card.ink}">${ico(task.icon)}</span>
      <span class="pill ${offline ? "sun" : ""}">${offline ? `${ico("i-pin")} 线下` : `${ico("i-online")} 线上`} · ${task.minutes} 分钟</span>
    </div>
    <h3>${esc(task.title)}</h3>
    <p>${esc(task.desc)}</p>
    <div class="task-tile-foot">
      <span class="task-meta">${task.reward && task.reward.coins ? `${ico("i-coin")} +${task.reward.coins} · ${ico("i-sparkle")} +${task.reward.xp} 经验` : `${ico("i-info")} 预约后到场参与`}</span>
      <button type="button" data-task="${task.id}" ${done || (offline && reserved) ? "disabled" : ""}>${status} ${done ? ico("i-check") : ico("i-arrow")}</button>
    </div>
  </article>`;
}

function renderTasksHero() {
  const host = $("#tasksHeroSide");
  if (!host) return;
  const now = new Date();
  const todayDone = dailyDoneCount() > 0;
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const label = i === 0 ? "今" : WEEK_LABELS[d.getDay()];
    const done = i > 0 ? state.user.streak >= i : todayDone;
    days.push(`<div class="sp-day ${i === 0 ? (todayDone ? "done today" : "today") : done ? "done" : ""}"><span>${label}</span><i>${done ? "✓" : d.getDate()}</i></div>`);
  }
  const note = todayDone ? "今天已经点亮。明天再来，城市会记得。" : "今天再来一次，就能点亮第 7 天。";
  host.innerHTML = `<div class="streak-panel">
    <div class="sp-top">
      <span class="sp-flame">${ico("i-flame")}</span>
      <div class="sp-count"><b>${state.user.streak}</b><span>天连续参与</span></div>
      <span class="sp-best">最佳 ${state.user.bestStreak} 天</span>
    </div>
    <div class="sp-week">${days.join("")}</div>
    <p class="sp-note"><span class="pulse-dot"></span>${note}</p>
  </div>`;
}

function buildCalendar() {
  const now = new Date();
  const year = now.getFullYear(), month = now.getMonth();
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  ["一", "二", "三", "四", "五", "六", "日"].forEach((d) => cells.push(`<span class="cal-wd">${d}</span>`));
  for (let i = 0; i < startOffset; i++) cells.push(`<span class="cal-day muted"></span>`);
  const historyDates = new Set(state.history.map((h) => h.date));
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const isToday = day === now.getDate();
    const isDone = historyDates.has(iso) || (isToday && dailyDoneCount() > 0);
    cells.push(`<span class="cal-day ${isToday ? "today" : isDone ? "done" : ""}">${day}</span>`);
  }
  return cells.join("");
}

function renderTasksSide() {
  const host = $("#tasksSide");
  if (!host) return;
  const done = dailyDoneCount();
  const claimed = state.tasks.chestClaimed === todayKey();
  const chestDisabled = done < 3 || claimed;
  const now = new Date();
  const monthName = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"][now.getMonth()];
  host.innerHTML = `<div class="chest-card">
      <div class="chest-top">
        <span class="chest-icon">${ico("i-basket")}</span>
        <div class="chest-title"><b>今日花园宝箱</b><span>完成 3 件小事后打开</span></div>
      </div>
      <p>每天只准备一份。里面的种子和金币，会跟着你完成的小事一起长出来。</p>
      <div class="chest-track">${[0, 1, 2].map((i) => `<i class="${i < done ? "on" : ""}"></i>`).join("")}</div>
      <button class="chest-btn" type="button" data-action="claim-chest" ${chestDisabled ? "disabled" : ""}>${claimed ? "今日宝箱已领取" : done < 3 ? `还差 ${3 - done} 件小事` : "打开宝箱 · +100 金币"}</button>
      <span class="chest-lock-note" style="display:none"></span>
    </div>
    <div class="calendar-card">
      <div class="calendar-head"><h3>${monthName} · 参与日历</h3><span>第 ${isoWeekNumber(now)} 周</span></div>
      <div class="calendar-grid">${buildCalendar()}</div>
      <div class="calendar-legend"><span><i class="cal-legend-done"></i>参与</span><span><i class="cal-legend-today"></i>今天</span><span><i style="background:rgba(25,63,51,.08)"></i>待续</span></div>
    </div>
    <div class="trust-mini">
      <h4>${ico("i-shield")} 为什么任务需要验收？</h4>
      <p>不是每个点击都能算作公益行动。提交内容会经过合作机构复核，重复提交或无意义内容不会获得奖励。</p>
      <button type="button" data-action="trust">看看数据边界 ${ico("i-arrow")}</button>
    </div>
    <div class="task-quote"><p>“不要小看一次认真完成的 5 分钟。它可能是某个人今天收到的第一份帮助。”</p><span>— 深水埗街坊书房 · 阿珍</span></div>`;
}
function startOffsetForMonth(d) {
  return (new Date(d.getFullYear(), d.getMonth(), 1).getDay() + 6) % 7;
}
function isoWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

function renderTasks() {
  renderTasksHero();
  renderTasksSide();
  const daily = $("#dailyList");
  if (daily) daily.innerHTML = FEATURED_TASKS.map(dailyCardHTML).join("");
  const more = $("#moreTasks");
  if (more) {
    const filter = state.tasks.filter || "all";
    const list = TASKS.filter((t) => !t.featured && (filter === "all" || t.mode === filter));
    more.innerHTML = list.length ? list.map(renderMoreTask).join("") : `<div class="task-tile" style="grid-column:1/-1;min-height:auto"><h3>这一类今天暂时没有任务</h3><p>试试切换到「全部任务」，或者去公益地图看看附近的需求。</p></div>`;
    $$(".task-tab").forEach((tab) => {
      const active = tab.dataset.taskFilter === filter;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
  }
}

/* task draft & modal */
let taskDraft = null;
function newTaskDraft() {
  return { books: [], answers: {}, consent: false, template: null, text: "", headline: null, palette: null };
}

let reviewTimers = {};

function taskStatusLabel(status) {
  return ({ reviewing: "审核中", adopted: "已被机构采纳", approved: "已通过", revision: "需要修改", submitted: "已提交" })[status] || "待提交";
}

function statusClass(status) {
  return status === "adopted" ? "adopted" : status === "reviewing" ? "reviewing" : status === "revision" ? "revision" : "plain";
}

function openTask(taskId) {
  const task = TASK_BY_ID[taskId];
  if (!task) return;
  if (task.mode === "offline") return openOfflineTask(task);
  const review = reviewFor(task.id);
  if (review && ["reviewing", "adopted", "approved"].includes(review.status)) return openTaskStatusModal(task);
  taskDraft = newTaskDraft();
  openTaskModal(task);
}

function isDraftComplete(task) {
  if (!taskDraft) return false;
  if (task.kind === "reading") return taskDraft.books.length === 3;
  if (task.kind === "english") return task.questions.every((_, i) => taskDraft.answers[i] !== undefined) && taskDraft.consent;
  if (task.kind === "quiz" || task.kind === "proofread") return task.questions.every((_, i) => taskDraft.answers[i] !== undefined);
  if (task.kind === "poster") return taskDraft.headline !== null && taskDraft.palette !== null;
  if (task.kind === "elder") return taskDraft.template !== null && taskDraft.text.trim().length >= 8;
  return false;
}

function renderTaskWork(task) {
  if (task.kind === "reading") {
    return `<p class="task-prompt"><b>选 3 本</b>你愿意推荐给社区阅读角孩子的绘本。它们会经过馆员复核，再放进下一批借阅袋。</p>
      <div class="book-choice-grid">${task.books.map((b, i) => `<button class="book-choice ${taskDraft.books.includes(i) ? "is-on" : ""}" type="button" data-book="${i}" style="--book-bg:${b.color}">
        <span class="book-spine">${ico("i-book")}</span><span class="book-copy"><b>${esc(b.title)}</b><em>${esc(b.note)}</em></span><span class="book-check">${taskDraft.books.includes(i) ? ico("i-check") : ""}</span>
      </button>`).join("")}</div>
      <div class="book-count"><span>已选 <b id="bookCount">${taskDraft.books.length}</b> / 3 本</span><span>不要求“正确答案”，只需要真实的判断。</span></div>`;
  }
  if (task.kind === "quiz" || task.kind === "proofread") {
    return `${task.kind === "proofread" ? `<div class="proof-draft"><span class="proof-label">待校对内容</span><p>${esc(task.draft)}</p></div>` : ""}
      ${task.questions.map((q, qi) => `<div class="task-question">
      <h4>${qi + 1}. ${esc(q.q)}</h4>
      <div class="task-options">${q.options.map((o, oi) => `<button class="task-option ${taskDraft.answers[qi] === oi ? "is-on" : ""}" type="button" data-answer="${qi}:${oi}"><span class="opt-letter">${String.fromCharCode(65 + oi)}</span><span>${esc(o)}</span></button>`).join("")}</div>
    </div>`).join("")}`;
  }
  if (task.kind === "poster") {
    const h = taskDraft.headline !== null ? task.headlines[taskDraft.headline] : "选择一句标题";
    const pal = task.palettes[taskDraft.palette ?? 0];
    return `<p class="task-prompt"><b>选一句标题和一套配色。</b>不需要完美，选你希望邻居在社区公告栏前停下来的那个版本。</p>
      <div class="choice-grid">${task.headlines.map((x, i) => `<button class="choice-chip ${taskDraft.headline === i ? "is-on" : ""}" type="button" data-headline="${i}">${esc(x)}</button>`).join("")}</div>
      <div class="palette-row">${task.palettes.map((p, i) => `<button class="palette-chip ${taskDraft.palette === i ? "is-on" : ""}" type="button" data-palette="${i}"><span class="palette-dots"><i style="background:${p.bg}"></i><i style="background:${p.accent}"></i></span>${esc(p.name)}</button>`).join("")}</div>
      <div class="poster-preview" id="posterPreview" style="--poster-bg:${pal.bg}">
        <span class="poster-kicker">${esc(task.org)} · 社区公益行动</span>
        <h4>${esc(h)}</h4>
        <p>${esc(task.event)} · 免费参加</p>
      </div>`;
  }
  return "";
}

function taskStatusPips(task) {
  const total = task.kind === "reading" ? 3 : task.questions?.length || 2;
  const progress = task.kind === "reading" ? taskDraft.books.length : task.questions ? Object.keys(taskDraft.answers).length : (taskDraft.headline !== null ? 1 : 0) + (taskDraft.palette !== null ? 1 : 0);
  return Array.from({ length: total }, (_, i) => `<i class="${i < progress ? "on" : ""}"></i>`).join("");
}

function taskModalHTML(task) {
  return `<div class="modal-head">
      <div><p class="modal-kicker">线上微公益 · 提交后需机构确认</p><h2 id="modalTitle">${esc(task.title)}</h2></div>
      <button class="round-close" type="button" data-close-modal aria-label="关闭任务">${ico("i-close")}</button>
    </div>
    <div class="task-modal-intro">
      <span class="task-modal-icon" style="--card-a:${task.card.a};--card-ink:${task.card.ink}">${ico(task.icon)}</span>
      <div><div class="task-modal-meta"><span class="pill">${ico("i-clock")} 约 ${task.minutes} 分钟</span><span>${esc(task.org)}</span></div><p>${esc(task.desc)}</p></div>
    </div>
    <div class="task-brief">
      <div><span>需要提交</span><b>${esc(task.deliverable)}</b></div>
      <div><span>机构审核</span><b>${esc(task.reviewMethod)}</b></div>
      <div><span>成果去向</span><b>${esc(task.usage)}</b></div>
    </div>
    <div class="task-safety">${ico("i-shield")}<span>${esc(task.safety)}</span></div>
    <div class="task-work">
      <div class="task-work-head"><b>行动内容</b><span class="task-progress-pips">${taskStatusPips(task)}</span></div>
      <div class="task-work-body" id="taskWorkBody">${renderTaskWork(task)}</div>
    </div>
    <div class="task-validated">${ico("i-shield")} 演示版会模拟机构审核；只有状态变为「已被机构采纳」后，才会增加项目线上成果和发放游戏奖励。</div>
    <div class="modal-foot">
      <div class="task-reward-row"><span class="task-reward-label">采纳后获得</span>${renderRewardMinis(task)}</div>
      <button class="btn btn-primary" type="button" data-submit-task ${isDraftComplete(task) ? "" : "disabled"}>提交给机构审核 ${ico("i-arrow")}</button>
    </div>`;
}

function openTaskModal(task) {
  openModal(taskModalHTML(task), "modal-wide task-modal");
  bindTaskModal(task);
}

function refreshTaskModal(task) {
  const body = $("#taskWorkBody");
  if (body) body.innerHTML = renderTaskWork(task);
  const submit = $("[data-submit-task]");
  if (submit) submit.disabled = !isDraftComplete(task);
  const pips = $(".task-work .task-progress-pips");
  if (pips) pips.innerHTML = taskStatusPips(task);
}

function bindTaskModal(task) {
  const shell = $("#modalShell");
  if (!shell) return;
  const signal = modalAbort?.signal;
  shell.addEventListener("click", (e) => {
    const book = e.target.closest("[data-book]");
    if (book) {
      const i = Number(book.dataset.book);
      if (taskDraft.books.includes(i)) taskDraft.books = taskDraft.books.filter((x) => x !== i);
      else if (taskDraft.books.length >= 3) { toast("最多选择 3 本，先取消一本再选。", "i-info"); return; }
      else taskDraft.books.push(i);
      refreshTaskModal(task);
      return;
    }
    const answer = e.target.closest("[data-answer]");
    if (answer) {
      const [qi, oi] = answer.dataset.answer.split(":").map(Number);
      taskDraft.answers[qi] = oi;
      refreshTaskModal(task);
      return;
    }
    const headline = e.target.closest("[data-headline]");
    if (headline) { taskDraft.headline = Number(headline.dataset.headline); refreshTaskModal(task); return; }
    const palette = e.target.closest("[data-palette]");
    if (palette) { taskDraft.palette = Number(palette.dataset.palette); refreshTaskModal(task); return; }
    const submit = e.target.closest("[data-submit-task]");
    if (submit) return handleTaskSubmit(task);
  }, { signal });
}

function handleTaskSubmit(task) {
  if (!isDraftComplete(task)) { toast("还需要完成行动内容。", "i-info"); return; }
  if (task.questions && (task.kind === "quiz" || task.kind === "proofread")) {
    const wrong = task.questions.map((q, i) => taskDraft.answers[i] !== q.answer ? i : -1).filter((i) => i >= 0);
    if (wrong.length) {
      $$(".task-option").forEach((btn) => {
        const [qi, oi] = btn.dataset.answer?.split(":").map(Number) || [];
        if (qUnansweredWrong(task, qi, oi)) btn.classList.add("is-wrong");
      });
      toast(`还有 ${wrong.length} 道需要再想一想。已经标出了可以再调整的地方。`, "i-info");
      return;
    }
  }
  submitTaskForReview(task);
}

function qUnansweredWrong(task, qi, oi) {
  if (!taskDraft || taskDraft.answers[qi] === undefined) return false;
  return task.questions[qi] && taskDraft.answers[qi] === oi && oi !== task.questions[qi].answer;
}

function submitTaskForReview(task) {
  const now = new Date();
  state.reviews[task.id] = {
    status: "reviewing", submittedAt: now.toISOString(), title: task.title, projectId: task.projectId,
    rewardGiven: false, reviewNote: "机构正在核对成果内容与使用场景。"
  };
  state.notifications = (state.notifications || 0) + 1;
  save();
  if (reviewTimers[task.id]) clearTimeout(reviewTimers[task.id]);
  closeModal();
  openReviewModal(task);
  reviewTimers[task.id] = window.setTimeout(() => adoptTask(task.id, true), 2600);
}

function reviewNoteFor(task) {
  const notes = {
    "read-recommend": "3 本绘本均已进入下一批借阅袋，馆员补充了适龄提示。",
    "proofread": "3 处修改已并入活动通知，社区中心已确认发布。",
    "accessibility": "3 条提示已更新到无障碍出行指南，并标注了更新时间。",
    "elder-guide": "社工已采用其中的步骤，制作成社区服务台提示卡。",
    "poster": "标题与配色已进入活动宣传物料，由机构确认后发布。",
    "translation": "修改后的工具说明已打印并贴到共享工具柜。"
  };
  return notes[task.id] || "机构已确认成果可用于项目。";
}

function openReviewModal(task) {
  const shell = $("#modalShell");
  openModal(`<div class="modal-head">
      <div><p class="modal-kicker">成果已提交 · 机构确认中</p><h2 id="modalTitle">这份成果，<br><em>正在被认真核对。</em></h2></div>
      <button class="round-close" type="button" data-close-modal aria-label="关闭">${ico("i-close")}</button>
    </div>
    <div class="modal-body review-body">
      <div class="review-orb">${ico("i-sparkle")}<span></span><span></span><span></span></div>
      <div class="review-task-title">${esc(task.title)}</div>
      <p class="review-copy">已提交给「${esc(task.org)}」。演示版会在这里模拟一次机构审核，通常需要几秒钟；只有审核完成后，成果才会被计入真实项目进度。</p>
      <div class="review-steps">
        <div class="is-done"><i>${ico("i-check")}</i><span>已提交</span></div>
        <div class="is-active"><i></i><span>机构核对</span></div>
        <div><i></i><span>采纳并记录</span></div>
      </div>
      <div class="review-timer"><span class="pulse-dot"></span> 正在核对成果与使用场景 · 演示审核</div>
      <p class="modal-note">不需要一直停留在这个页面。审核完成后，成果状态会更新到「我的」档案和对应项目进度中。</p>
    </div>`, "modal-narrow");
  const shell2 = $("#modalShell");
  if (shell2) shell2.dataset.reviewTask = task.id;
}

function adoptTask(taskId, show = true) {
  const task = TASK_BY_ID[taskId];
  const review = state.reviews[taskId];
  if (!task || !review || review.status !== "reviewing") return;
  if (reviewTimers[taskId]) { clearTimeout(reviewTimers[taskId]); delete reviewTimers[taskId]; }
  review.status = "adopted";
  review.reviewedAt = new Date().toISOString();
  review.reviewNote = reviewNoteFor(task);
  state.notifications = Math.max(0, (state.notifications || 0) - 1);
  const levelUp = review.rewardGiven ? false : grantAdoptionRewards(task);
  review.rewardGiven = true;
  state.projectDelta[task.projectId] = state.projectDelta[task.projectId] || { online: 0, offline: 0, donation: 0 };
  state.projectDelta[task.projectId].online += 1;
  if (state.team?.joined) {
    state.team.contributions.online += 1;
    state.team.challenge.current = Math.min(state.team.challenge.target, state.team.challenge.current + 1);
  }
  state.user.lastActionDate = todayKey();
  state.history.unshift({
    id: `h-${Date.now()}`, date: todayKey(), time: nowTime(), title: task.title,
    detail: `已被${task.org}采纳`, projectId: task.projectId, minutes: task.minutes,
    icon: task.icon, type: "线上微公益", status: "adopted"
  });
  save();
  renderAll();
  spawnPetals(34);
  const modalOpenForTask = !$("#modalOverlay")?.hidden && $("#modalShell")?.dataset.reviewTask === taskId;
  if (show && modalOpenForTask) openAdoptionModal(task, levelUp);
  else toast(`「${task.short}」已被机构采纳，奖励已发放`, "i-check");
}

function grantAdoptionRewards(task) {
  if (!state.user.lastActionDate || state.user.lastActionDate !== todayKey()) {
    if (state.user.lastActionDate === isoDaysAgo(1)) state.user.streak += 1;
    else state.user.streak = 1;
    state.user.bestStreak = Math.max(state.user.bestStreak, state.user.streak);
  }
  const r = task.reward || {};
  state.user.coins += r.coins || 0;
  state.user.materials += r.materials || 0;
  state.user.redflowers += r.redflower || 0;
  if (r.seed) state.seeds[r.seed] = (state.seeds[r.seed] || 0) + 1;
  const levelUp = addXp(r.xp || 0);
  return levelUp;
}

function openAdoptionModal(task, levelUp = false) {
  const seed = task.reward?.seed ? SEED_DEFS[task.reward.seed] : null;
  openModal(`<div class="reward-modal">
      <button class="round-close reward-close" type="button" data-close-modal aria-label="关闭">${ico("i-close")}</button>
      <div class="reward-burst" aria-hidden="true"></div>
      <span class="reward-kicker">${ico("i-check")} 机构已采纳 · 演示审核</span>
      <h2 id="modalTitle">你的成果被采纳了，<br><em>现实里多了一点光。</em></h2>
      <p>「${esc(task.short)}」已由 ${esc(task.org)} 采纳：${esc(reviewNoteFor(task))} 这条记录现在计入项目线上成果。</p>
      ${seed ? `<div class="reward-seed-wrap"><div class="seed-packet" style="--packet-bg:${seed.bg}">
        <div class="packet-top"><span>CITY BLOOM</span><span>种子编号 ${Object.keys(SEED_DEFS).indexOf(task.reward.seed) + 1}</span></div>
        <div class="packet-art">${seedArt(task.reward.seed)}</div>
        <div class="packet-name"><b>${esc(seed.name)}</b><em>${esc(seed.latin)}</em></div>
        <div class="packet-foot"><span>种在家园里</span><span>·</span><span>开在心里</span></div>
      </div></div>` : ""}
      <div class="reward-resources">
        <span class="reward-res coin">${ico("i-coin")} +${task.reward.coins}</span>
        <span class="reward-res material">${ico("i-material")} +${task.reward.materials}</span>
        <span class="reward-res xp">${ico("i-sparkle")} +${task.reward.xp} 家园经验</span>
        ${task.reward.seed ? `<span class="reward-res seed">${ico("i-seed")} ${esc(SEED_DEFS[task.reward.seed].name)} ×1</span>` : ""}
        ${task.reward.redflower ? `<span class="reward-res" style="color:var(--clay-deep)">${ico("i-redflower")} 小红花 +1（模拟）</span>` : ""}
      </div>
      <div class="reward-impact">${ico("i-heart")}<p><b>这才是真正的进展：</b>你的成果已被机构采用，并计入「${esc(PROJECT_BY_ID[task.projectId]?.name || task.org)}」的线上成果进度。游戏奖励只是额外的回声，不是公益成果本身。</p></div>
      ${levelUp ? `<div class="reward-levelup">${ico("i-sparkle")} 家园升到了 Lv.${state.user.level} · 河畔剧场解锁</div>` : ""}
      <div class="reward-actions">
        <button class="btn btn-primary" type="button" data-action="go-garden" data-close-modal>去菜地种下 ${ico("i-arrow")}</button>
        <button class="btn btn-ghost" type="button" data-view="me" data-close-modal>看看我的档案</button>
      </div>
      <p class="reward-foot">奖励已保存 · 小红花为待正式接入的模拟体验</p>
    </div>`, "modal-narrow");
}

function openTaskStatusModal(task) {
  const review = reviewFor(task.id);
  if (!review) return openTask(task.id);
  if (review.status === "revision") { taskDraft = newTaskDraft(); return openTaskModal(task); }
  const adopted = review.status === "adopted";
  openModal(`<div class="modal-head">
      <div><p class="modal-kicker">任务状态 · ${esc(taskStatusLabel(review.status))}</p><h2 id="modalTitle">${esc(task.title)}</h2></div>
      <button class="round-close" type="button" data-close-modal aria-label="关闭">${ico("i-close")}</button>
    </div>
    <div class="modal-body">
      <div class="task-status-hero ${statusClass(review.status)}">
        <span class="status-icon">${ico(adopted ? "i-check" : "i-sparkle")}</span>
        <div><b>${adopted ? "已被机构采纳" : "机构正在审核"}</b><p>${adopted ? esc(review.reviewNote || reviewNoteFor(task)) : "机构正在核对成果内容与使用场景。"}</p></div>
      </div>
      <div class="review-steps">
        <div class="is-done"><i>${ico("i-check")}</i><span>已提交</span></div>
        <div class="${adopted ? "is-done" : "is-active"}"><i>${adopted ? ico("i-check") : ""}</i><span>机构核对</span></div>
        <div class="${adopted ? "is-done" : ""}"><i>${adopted ? ico("i-check") : ""}</i><span>采纳并记录</span></div>
      </div>
      ${adopted ? `<div class="task-status-note">${ico("i-heart")} 这份成果已经计入「${esc(PROJECT_BY_ID[task.projectId]?.name || task.org)}」的线上成果。奖励已发放到家园。</div>` : `<p class="modal-note">审核完成后，成果状态会更新到「我的档案」。演示版会自动完成这一步。</p>`}
      <div class="modal-actions" style="margin-top:16px">
        <button class="btn btn-primary" type="button" data-project-open="${task.projectId}" data-close-modal>看看项目进度 ${ico("i-arrow")}</button>
        <button class="btn btn-ghost" type="button" data-close-modal>关闭</button>
      </div>
    </div>`, "modal-narrow");
}

function openOfflineTask(task) {
  const signed = (state.activitiesSigned || []).includes(task.id);
  if (signed) {
    openModal(`<div class="modal-head"><div><p class="modal-kicker">已报名 · 等待现场核验</p><h2 id="modalTitle">${esc(task.title)}</h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
      <div class="modal-body">
        <div class="offline-ticket">
          <span class="offline-badge">${ico("i-check")} 报名已记录（演示）</span>
          <h3>${esc(task.schedule)}</h3>
          <p>${esc(task.address)}</p>
          <div class="offline-meta"><span>${ico("i-pin")} ${esc(task.org)}</span><span>${ico("i-users")} ${esc(task.capacity)}</span></div>
          <div class="offline-meta"><span>${ico("i-shield")} ${esc(task.reviewMethod)}</span></div>
        </div>
        <div class="modal-note">线下行动需要到场签到并完成服务，之后才会形成被机构核验的公益贡献。当前演示版不会提交真实报名信息，也不会提前发放游戏奖励。</div>
        <button class="btn btn-primary btn-wide" type="button" data-close-modal>知道了</button>
      </div>`, "modal-narrow");
    return;
  }
  openModal(`<div class="modal-head"><div><p class="modal-kicker">线下志愿服务 · 需现场核验</p><h2 id="modalTitle">${esc(task.title)}</h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="task-modal-intro">
      <span class="task-modal-icon" style="--card-a:${task.card.a};--card-ink:${task.card.ink}">${ico(task.icon)}</span>
      <div><div class="task-modal-meta"><span class="pill sun">${ico("i-pin")} 线下 · ${Math.round(task.minutes / 60 * 10) / 10} 小时</span><span>${esc(task.org)}</span></div><p>${esc(task.desc)}</p></div>
    </div>
    <div class="task-safety">${ico("i-shield")}<span>${esc(task.safety)}</span></div>
    <div class="modal-body">
      <div class="offline-ticket">
        <span class="offline-badge">${ico("i-calendar")} 可报名场次</span>
        <h3>${esc(task.schedule)}</h3>
        <p>${esc(task.address)}</p>
        <div class="offline-meta"><span>${ico("i-pin")} ${esc(task.org)}</span><span>${ico("i-users")} ${esc(task.capacity)}</span></div>
        <div class="offline-meta"><span>${ico("i-check")} ${esc(task.reviewMethod)}</span></div>
      </div>
      <label class="consent-row"><input type="checkbox" data-offline-consent><span>我已阅读活动说明，并理解演示版不会向真实机构提交报名信息。若为正式接入版本，我需要在现场完成签到。</span></label>
      <div class="modal-note"><b>诚实说明：</b>线下任务不会因为点击就自动完成，也不会提前发放金币、种子或经验。只有到场完成服务并经过机构核验，才应形成公益记录。</div>
      <div class="modal-actions" style="margin-top:15px">
        <button class="btn btn-primary" type="button" data-signup-offline="${task.id}" disabled>预约名额 ${ico("i-arrow")}</button>
        <button class="btn btn-ghost" type="button" data-close-modal>再想想</button>
      </div>
    </div>`, "modal-narrow");
  const shell = $("#modalShell");
  const consent = shell.querySelector("[data-offline-consent]");
  const signup = shell.querySelector("[data-signup-offline]");
  consent?.addEventListener("change", () => { signup.disabled = !consent.checked; });
  signup?.addEventListener("click", () => {
    if (!state.activitiesSigned.includes(task.id)) state.activitiesSigned.push(task.id);
    save(); renderAll(); closeModal();
    toast("报名意向已记录（演示，不会提交给真实机构）", "i-calendar");
  });
}

function openActivitySignup(activityId) {
  const activity = ACTIVITY_BY_ID[activityId];
  if (!activity) return;
  const signed = (state.activitiesSigned || []).includes(activityId);
  if (signed) {
    openModal(`<div class="modal-head"><div><p class="modal-kicker">已报名 · 等待现场核验</p><h2 id="modalTitle">${esc(activity.title)}</h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
      <div class="modal-body"><div class="offline-ticket"><span class="offline-badge">${ico("i-check")} 报名已记录（演示）</span><h3>${esc(activity.date)} · ${esc(activity.time)}</h3><p>${esc(activity.address)}</p><div class="offline-meta"><span>${ico("i-pin")} ${esc(activity.org)}</span><span>${ico("i-clock")} ${esc(activity.duration)}</span></div></div><div class="modal-note">线下服务需现场签到并由机构确认，完成前不会形成真实公益贡献。</div><button class="btn btn-primary btn-wide" type="button" data-close-modal>知道了</button></div>`, "modal-narrow");
    return;
  }
  openModal(`<div class="modal-head"><div><p class="modal-kicker">线下志愿活动 · 需机构核验</p><h2 id="modalTitle">${esc(activity.title)}</h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <div class="offline-ticket">
        <span class="offline-badge">${ico("i-calendar")} 活动信息</span>
        <h3>${esc(activity.date)} · ${esc(activity.time)}</h3>
        <p>${esc(activity.address)}</p>
        <div class="offline-meta"><span>${ico("i-pin")} ${esc(activity.org)}</span><span>${ico("i-clock")} ${esc(activity.duration)}</span><span>${ico("i-users")} ${esc(activity.slots)}</span></div>
      </div>
      <div class="activity-content">${ico("i-heart")}<p>${esc(activity.content)}</p></div>
      <div class="pm-money"><div class="money-row"><span>签到方式</span><b>现场签到</b></div><div class="money-row"><span>完成核验</span><b style="font-size:8px;max-width:260px;text-align:right">${esc(activity.verification)}</b></div></div>
      <label class="consent-row"><input type="checkbox" data-activity-consent><span>我已阅读活动说明，并理解演示版不会向真实机构提交报名信息。正式版本需要现场签到与机构核验。</span></label>
      <button class="btn btn-primary btn-wide" style="margin-top:14px" type="button" data-signup-activity="${activity.id}" disabled>预约名额 ${ico("i-arrow")}</button>
      <p class="miss-note">完成活动后，由机构确认才会计入线下志愿服务记录。</p>
    </div>`, "modal-narrow");
  const shell = $("#modalShell");
  const consent = shell.querySelector("[data-activity-consent]");
  const signup = shell.querySelector("[data-signup-activity]");
  consent?.addEventListener("change", () => { signup.disabled = !consent.checked; });
  signup?.addEventListener("click", () => {
    if (!state.activitiesSigned.includes(activity.id)) state.activitiesSigned.push(activity.id);
    save(); renderAll(); closeModal();
    toast("报名意向已记录（演示，不会提交给真实机构）", "i-calendar");
  });
}

function renderGarden() {
  const plots = state.garden.plots;
  const bloomCount = plots.filter((p) => p.seed && p.stage >= 3).length;
  const harvestTotal = Object.values(state.garden.harvested || {}).reduce((a, b) => a + b, 0);
  const stats = $("#gardenStats");
  if (stats) {
    stats.innerHTML = `<div class="garden-stat"><span class="garden-stat-icon clay">${ico("i-flower")}</span><div><b>${bloomCount}</b><span>盛开的花朵</span></div></div>
      <div class="garden-stat"><span class="garden-stat-icon sun">${ico("i-basket")}</span><div><b>${harvestTotal}</b><span>累计收成</span></div></div>
      <div class="garden-stat level-stat"><div class="lvl-top"><b>花园 Lv.${state.user.gardenLevel}</b><span>${state.user.gardenXp} / ${state.user.gardenXpNext}</span></div><div class="garden-level-track"><i style="width:${clamp((state.user.gardenXp / state.user.gardenXpNext) * 100, 0, 100)}%"></i></div></div>`;
  }
  renderGardenGrid();
  renderSeedList();
  renderPlotPanel();
  renderSeedbook();
  updateHeader();
}

function renderGardenGrid() {
  const host = $("#farmGrid");
  if (!host) return;
  host.innerHTML = state.garden.plots.map((plot, i) => {
    const selected = state.garden.selectedPlot === i;
    if (!plot.seed) {
      return `<button class="farm-plot ${selected ? "is-selected" : ""}" type="button" data-plot="${i}" aria-label="第 ${i + 1} 块空地，点击种下${esc(SEED_DEFS[state.garden.selectedSeed]?.name || "种子")}">
        <span class="plot-inner"></span>
        <span class="plot-empty-plus">${ico("i-plus")}</span>
        <span class="plot-hint">点一下种下 ${esc(SEED_DEFS[state.garden.selectedSeed]?.name || "种子")}</span>
      </button>`;
    }
    const seed = SEED_DEFS[plot.seed] || SEED_DEFS.cosmos;
    const stage = plot.stage || 0;
    const status = stage >= 3 ? "可收获" : stage === 2 ? "快开花了" : stage === 1 ? "生长中" : "刚种下";
    return `<button class="farm-plot ${selected ? "is-selected" : ""}" type="button" data-plot="${i}" aria-label="第 ${i + 1} 块地，${esc(seed.name)}，${status}，点击${stage >= 3 ? "收获" : "浇水"}">
      <span class="plot-inner"></span>
      <span class="plot-status ${stage >= 3 ? "ready" : "grow"}">${stage >= 3 ? "盛开 · 可收获" : `生长 ${stage}/3`}</span>
      <span class="plot-plant ${stage >= 3 ? "is-bloom" : ""}">${flowerSVG(plot.seed, stage)}</span>
      <span class="plot-water">${[0, 1, 2].map((d) => `<i class="${d < (plot.water || 0) ? "on" : ""}"></i>`).join("")}</span>
      <span class="plot-hint">${stage >= 3 ? "点一下收获" : "点一下浇水"}</span>
    </button>`;
  }).join("");
}

function renderSeedList() {
  const host = $("#seedList");
  if (!host) return;
  const total = seedTotal();
  if ($("#seedTotal")) $("#seedTotal").textContent = `${total} 颗`;
  host.innerHTML = Object.entries(SEED_DEFS).map(([id, seed]) => {
    const count = state.seeds[id] || 0;
    const selected = state.garden.selectedSeed === id;
    return `<button class="seed-row ${selected ? "is-selected" : ""} ${count === 0 ? "is-empty" : ""}" type="button" data-seed="${id}" style="--seed-bg:${seed.bg};--seed-main:${seed.main}" ${count === 0 ? "disabled" : ""}>
      <span class="seed-thumb">${seedArt(id)}</span>
      <span class="seed-copy"><b>${esc(seed.name)} ${seed.rare ? "· 稀有" : ""}</b><em>${esc(seed.latin)}</em></span>
      <span class="seed-count">× ${count}</span>
    </button>`;
  }).join("");
  const help = $("#seedHelp");
  if (help) help.textContent = seedTotal() > 0 ? `已选择「${SEED_DEFS[state.garden.selectedSeed]?.name || "向日葵"}」。点空地种下，再点植物浇水。` : "种子用完了。完成每日公益任务，会有新的种子回到这里。";
}

function renderPlotPanel() {
  const host = $("#plotPanel");
  if (!host) return;
  const idx = state.garden.selectedPlot;
  if (idx === null || idx === undefined || !state.garden.plots[idx]) {
    host.className = "plot-panel is-empty";
    host.innerHTML = `${ico("i-flower")}<h3>从一块空地开始</h3><p>在种子背包里选一颗种子，再点花园里的空地。它会在你每天做一点小事的时候，慢慢长大。</p>`;
    return;
  }
  host.className = "plot-panel";
  const plot = state.garden.plots[idx];
  if (!plot.seed) {
    const selected = SEED_DEFS[state.garden.selectedSeed];
    host.innerHTML = `<div class="side-title"><div><p class="eyebrow">第 ${String(idx + 1).padStart(2, "0")} 块地</p><h2>一块空地</h2></div><span class="count-chip">空着</span></div>
      <p class="side-help">现在选择的种子是「${esc(selected?.name || "无")}」。${selected ? `背包里还有 ${state.seeds[state.garden.selectedSeed] || 0} 颗。` : ""}</p>
      <div class="plot-actions"><button class="btn btn-primary" type="button" data-plant="${idx}">种下 ${esc(selected?.name || "种子")} ${ico("i-seed")}</button></div>
      <p class="plot-done-note">虚拟花园的种植只是游戏行为，不代表现实中种下了一株植物。</p>`;
    return;
  }
  const seed = SEED_DEFS[plot.seed];
  const stage = plot.stage || 0;
  const ready = stage >= 3;
  host.innerHTML = `<div class="plot-plant-row">
      <span class="plot-big-art" style="--seed-bg:${seed.bg}">${seedArt(plot.seed)}</span>
      <div class="plot-copy"><h3>${esc(seed.name)}</h3><span>${esc(seed.desc)}</span></div>
    </div>
    <div class="plot-stage-label"><span>成长阶段</span><b>${ready ? "已盛开" : `${stage} / 3`}</b></div>
    <div class="plot-stage-track">${[0, 1, 2].map((i) => `<i class="${i < stage ? "on" : ""}"></i>`).join("")}</div>
    <div class="plot-actions">
      ${ready
        ? `<button class="btn btn-clay" type="button" data-harvest="${idx}">收获这朵花 ${ico("i-basket")}</button>`
        : `<button class="btn btn-primary" type="button" data-water="${idx}">浇一次水 ${ico("i-water")}</button>`}
    </div>
    <p class="plot-done-note">${ready ? "收获后会收进植物图鉴，并带回 35 金币和花园经验。" : "再浇 " + (3 - stage) + " 次水，它就会盛开。也可以直接点击花园里的植物。"}</p>`;
}

function renderSeedbook() {
  const host = $("#seedbook");
  if (!host) return;
  const harvested = state.garden.harvested || {};
  const collected = Object.values(harvested).filter((v) => v > 0).length;
  host.innerHTML = `<div class="seedbook-head"><div><p class="eyebrow">植物图鉴</p><h2>你收集过的花。</h2></div><span>已收集 ${collected} / ${Object.keys(SEED_DEFS).length} 种</span></div>
    <div class="seed-gallery">${Object.entries(SEED_DEFS).map(([id, seed]) => {
      const count = harvested[id] || 0;
      const locked = count === 0 && !(state.seeds[id] > 0);
      return `<div class="seed-card ${locked ? "locked" : ""}" style="--seed-bg:${seed.bg}">
        <div class="seed-card-art">${seedArt(id)}</div>
        <b>${esc(seed.name)}</b>
        <span>${count > 0 ? `已收获 ${count} 朵` : locked ? "尚未收集" : "种子已入袋"}</span>
        <span class="unlock-note">${count > 0 ? seed.cause : locked ? seed.rare ? "来自公益项目的稀有花种" : "完成对应任务后解锁" : "去花园种下它"}</span>
      </div>`;
    }).join("")}</div>`;
}

function bindGarden() {
  $("#farmGrid")?.addEventListener("click", (e) => {
    const plot = e.target.closest("[data-plot]");
    if (!plot) return;
    const i = Number(plot.dataset.plot);
    const p = state.garden.plots[i];
    if (!p) return;
    if (!p.seed) {
      plantSelected(i);
    } else if ((p.stage || 0) >= 3) {
      harvestPlot(i);
    } else {
      waterPlot(i);
    }
  });
  $("#seedList")?.addEventListener("click", (e) => {
    const row = e.target.closest("[data-seed]");
    if (!row) return;
    state.garden.selectedSeed = row.dataset.seed;
    save(); renderSeedList(); renderGardenGrid(); renderPlotPanel();
  });
  $("#plotPanel")?.addEventListener("click", (e) => {
    const plant = e.target.closest("[data-plant]");
    if (plant) return plantSelected(Number(plant.dataset.plant));
    const water = e.target.closest("[data-water]");
    if (water) return waterPlot(Number(water.dataset.water));
    const harvest = e.target.closest("[data-harvest]");
    if (harvest) return harvestPlot(Number(harvest.dataset.harvest));
  });
}

function plantSelected(idx) {
  const p = state.garden.plots[idx];
  if (!p || p.seed) return;
  const seedId = state.garden.selectedSeed;
  const seed = SEED_DEFS[seedId];
  if (!seed) return;
  if ((state.seeds[seedId] || 0) <= 0) {
    const next = Object.entries(state.seeds).find(([, n]) => n > 0);
    if (next) {
      state.garden.selectedSeed = next[0];
      toast(`这种种子用完了，已为你选中「${SEED_DEFS[next[0]].name}」。`, "i-seed");
      renderSeedList();
    } else {
      toast("种子用完了，完成每日公益任务可以获得新种子。", "i-seed");
      return;
    }
    return;
  }
  state.seeds[seedId] -= 1;
  p.seed = seedId; p.stage = 0; p.water = 0;
  state.garden.selectedPlot = idx;
  if ((state.seeds[seedId] || 0) === 0) {
    const next = Object.entries(state.seeds).find(([, n]) => n > 0);
    if (next) state.garden.selectedSeed = next[0];
  }
  save(); renderGarden();
  toast(`种下了「${seed.name}」。浇 3 次水，它就会开花。`, "i-seed");
}

function waterPlot(idx) {
  const p = state.garden.plots[idx];
  if (!p || !p.seed) return;
  if ((p.stage || 0) >= 3) return harvestPlot(idx);
  p.stage = Math.min(3, (p.stage || 0) + 1);
  p.water = Math.min(3, (p.water || 0) + 1);
  state.garden.selectedPlot = idx;
  state.user.gardenXp += 10;
  const leveled = gardenLevelCheck();
  addXp(6);
  save(); renderGarden();
  const plant = $(`[data-plot="${idx}"] .plot-plant`);
  if (plant) { plant.classList.remove("pop"); void plant.offsetWidth; plant.classList.add("pop"); }
  if (p.stage >= 3) toast(`「${SEED_DEFS[p.seed].name}」开花了。现在可以收获。`, "i-flower");
  else toast(`浇了一次水。${SEED_DEFS[p.seed].name} 还会再长一点。`, "i-water");
  if (leveled) toast(`花园升到 Lv.${state.user.gardenLevel}`, "i-sparkle");
}

function harvestPlot(idx) {
  const p = state.garden.plots[idx];
  if (!p || !p.seed || (p.stage || 0) < 3) return;
  const seed = SEED_DEFS[p.seed];
  state.garden.harvested[p.seed] = (state.garden.harvested[p.seed] || 0) + 1;
  state.user.coins += 35;
  state.user.gardenXp += 25;
  addXp(8);
  const leveled = gardenLevelCheck();
  const harvestedName = seed.name;
  state.garden.plots[idx] = { seed: null, stage: 0, water: 0 };
  state.garden.selectedPlot = idx;
  save(); renderGarden();
  spawnPetals(24);
  toast(`收获了「${harvestedName}」：+35 金币 · +25 花园经验`, "i-basket");
  if (leveled) toast(`花园升到 Lv.${state.user.gardenLevel}`, "i-sparkle");
}

function gardenLevelCheck() {
  let leveled = false;
  while (state.user.gardenXp >= state.user.gardenXpNext) {
    state.user.gardenXp -= state.user.gardenXpNext;
    state.user.gardenLevel += 1;
    state.user.gardenXpNext = Math.round(state.user.gardenXpNext * 1.35);
    leveled = true;
  }
  return leveled;
}

/* ------------------------------------------------------------------
   Real impact
   ------------------------------------------------------------------ */
function impactNumbers() {
  const actions = state.history.length;
  const minutes = state.history.reduce((sum, h) => sum + (h.minutes || 0), 0);
  const projects = new Set([...state.project.supported, ...state.history.map((h) => h.projectId).filter(Boolean)]).size;
  return { actions, minutes, projects, letters: LETTERS.length };
}
function milestoneBadge(m) {
  if (m.state === "done") return `<span class="milestone-badge">已完成</span>`;
  if (m.state === "active") return `<span class="milestone-badge">进行中</span>`;
  return `<span class="milestone-badge">${m.confirmed ? "待执行" : "待确认"}</span>`;
}
function milestoneListHTML(modal = false) {
  return PROJECT.milestones.map((m) => {
    const media = m.media || "";
    const detailBtn = !modal && m.state === "active" ? `<button class="milestone-detail-btn" type="button" data-open-project>${ico("i-arrow-up")} 查看阶段说明</button>` : "";
    return `<div class="milestone ${m.state}">
      <span class="milestone-node"><i></i></span>
      <div class="milestone-head"><h3>${m.title}</h3>${milestoneBadge(m)}${m.money && m.money !== "¥ 0" ? `<span class="milestone-money">${esc(m.money)}</span>` : ""}<span class="milestone-date">${esc(m.date)}</span></div>
      <p>${esc(m.desc)}</p>
      ${media && m.state !== "pending" ? `<div class="milestone-media"><span class="milestone-photo">${milestonePhotoSVG(m.state === "active" ? "data" : "walk")}</span><div><b>${esc(media)}</b><span>${m.state === "done" ? "机构已确认 · 可查看记录" : "机构更新 · 模拟数据"}</span></div></div>` : ""}
      ${m.state === "active" ? `<p class="milestone-note">达到目标只代表具备启动条件，仍需机构确认执行方案。当前不会显示未发生的建设成果。</p>` : ""}
      ${m.state === "pending" ? `<p class="milestone-pending-note">${ico("i-lock")} ${m.confirmed ? "尚未发生 · 不展示成果照片" : "待执行机构确认后更新"}</p>` : ""}
      ${detailBtn}
    </div>`;
  }).join("");
}

function renderImpact() {
  const host = $("#impactPage");
  if (!host) return;
  const stats = impactNumbers();
  const publicPct = (PROJECT.participants / PROJECT.targetParticipants) * 100;
  const fundPct = (PROJECT.raised / PROJECT.targetRaised) * 100;
  const latestLetter = LETTERS.find((l) => !isLetterRead(l.id)) || LETTERS[0];
  const otherLetters = LETTERS.filter((l) => l.id !== latestLetter.id);
  const recentHistory = state.history.slice(0, 6);
  const supported = state.project.supported;
  host.innerHTML = `<div class="impact-hero">
      <div class="impact-hero-copy">
        <p class="eyebrow"><span class="eyebrow-line"></span> 你的现实影响</p>
        <h1>你的每一份善意，<br><em>都留下了痕迹。</em></h1>
        <p>这里不是排行榜。它是一份记录：你做过哪些具体的事，以及那些事后来有没有真的抵达某个人。</p>
        <div class="impact-hero-cta">
          <button class="btn btn-primary" type="button" data-open-project>看看你支持的阅读室 ${ico("i-arrow")}</button>
          <span class="impact-latest-note"><i></i> 项目更新于 ${prettyDate(PROJECT.updated)}</span>
        </div>
      </div>
      <aside class="impact-total">
        <span class="impact-total-label">你的公益痕迹</span>
        <div class="impact-total-main"><strong>${fmt(stats.minutes)}</strong><span>分钟有效参与</span></div>
        <div class="impact-total-grid">
          <div class="impact-total-cell"><b>${stats.actions}</b><span>完成行动</span></div>
          <div class="impact-total-cell"><b>${stats.projects}</b><span>参与项目</span></div>
          <div class="impact-total-cell"><b>${stats.letters}</b><span>公益来信</span></div>
        </div>
        <div class="impact-redflower-row" data-redflower role="button" tabindex="0">
          <span class="impact-redflower-ico">${ico("i-redflower")}</span>
          <div><b>小红花 · ${state.user.redflowers} 朵（模拟）</b><span>腾讯公益生态 · 待正式接入</span></div>
          ${ico("i-arrow")}
        </div>
      </aside>
    </div>

    <article class="dream-card">
      <div class="dream-art">
        <span class="dream-art-tag"><i></i> 正在进行 · 模拟公益项目</span>
        <div class="dream-art-scene">${readingRoomArt()}</div>
        <div class="dream-art-caption"><span><b>阅读室效果示意</b>非实景照片 · 机构确认后才开始建设</span><em>效果示意</em></div>
      </div>
      <div class="dream-copy">
        <div class="dream-meta"><span class="pill clay">${ico("i-heart")} 第二阶段 · 筹款进行中</span><span class="dream-org">${esc(PROJECT.org)}</span></div>
        <h2>一起为乡村儿童<br>建造一间阅读室</h2>
        <p>部分乡村学校缺少适合儿童阅读的空间。我们希望一起筹齐建设资金，也邀请公众用任务参与阅读包共创。项目由合作机构执行，每一个阶段都必须经过确认。</p>
        <div class="dream-quote">“一群普通人，也可以完成一件了不起的事。但一间阅读室不会因为进度条走满就自动出现。”</div>
        <div class="dual-progress">
          <div class="dual-block">
            <div class="dual-label">${ico("i-users")} ① 公众参与进度</div>
            <div class="dual-top"><b>${fmt(PROJECT.participants)}<small> / ${fmt(PROJECT.targetParticipants)} 人</small></b><span>${publicPct.toFixed(1)}%</span></div>
            <div class="dual-track"><i style="width:${publicPct}%"></i></div>
            <div class="dual-meta"><span>有效参与需机构复核</span><span>还有 318 人</span></div>
          </div>
          <div class="dual-block real">
            <div class="dual-label">${ico("i-shield")} ② 真实执行进度</div>
            <div class="dual-top"><b>¥${fmt(PROJECT.raised)}<small> / ¥${fmt(PROJECT.targetRaised)}</small></b><span>${fundPct.toFixed(1)}%</span></div>
            <div class="dual-track"><i style="width:${fundPct}%"></i></div>
            <div class="dual-meta"><span>已确认支出 ¥${fmt(PROJECT.confirmedSpent)}</span><span>尚未启动建设</span></div>
          </div>
        </div>
        <div class="dual-note">${ico("i-info")}这两个进度独立计算。金币、经验值、小红花和虚拟建筑等级，都不会被折算成真实捐款或建设成果。</div>
        <div class="dream-actions">
          <button class="btn btn-primary" type="button" data-open-project>查看完整项目 ${ico("i-arrow")}</button>
          <button class="btn btn-ghost" type="button" data-support>参与这个梦想</button>
          ${state.project.joined ? `<span class="dream-supported">${ico("i-check")} 你已在同行 · 记录 ${state.project.userActions} 次行动</span>` : ""}
        </div>
      </div>
    </article>

    <div class="impact-mid">
      <section class="milestone-card">
        <div class="card-head"><div><p class="eyebrow">项目时间线</p><h2>一间阅读室，从需求到交付</h2></div><button class="mini-link" type="button" data-open-project>完整时间线 ${ico("i-arrow")}</button></div>
        <div class="milestone-list">${milestoneListHTML()}</div>
      </section>
      <aside class="letters-card">
        <div class="card-head"><div><p class="eyebrow">来自项目现场的信</p><h2>公益来信</h2></div><button class="mini-link" type="button" data-all-letters>全部来信 ${ico("i-arrow")}</button></div>
        <article class="letter-feature" data-letter="${latestLetter.id}" role="button" tabindex="0">
          <span class="letter-stamp">信</span>
          <span class="letter-kicker"><i></i>${isLetterRead(latestLetter.id) ? "来自项目组的近况" : "一封新的来信"} · ${esc(latestLetter.date)}</span>
          <h3>${esc(latestLetter.title)}</h3>
          <p>${esc(latestLetter.excerpt)}</p>
          <div class="letter-feature-foot"><span>${esc(latestLetter.from)}</span><span class="letter-read-link">读这封信 ${ico("i-arrow")}</span></div>
        </article>
        <div class="letter-mini-list">
          ${otherLetters.map((l) => `<button class="letter-mini" type="button" data-letter="${l.id}"><span class="letter-mini-icon">${ico("i-envelope")}</span><div><b>${esc(l.title)}</b><span>${esc(l.from)} · ${esc(l.date)}</span></div>${isLetterRead(l.id) ? "" : `<i class="letter-unread"></i>`}</button>`).join("")}
        </div>
        <button class="letter-all-btn" type="button" data-all-letters>查看全部 ${LETTERS.length} 封公益来信</button>
        <div class="funding-mini">
          <div class="funding-mini-head"><div><span>资金快照</span><b>这个项目目前还没有开始建设</b></div><em>模拟</em></div>
          <div class="funding-row"><span>已筹集</span><b>¥${fmt(PROJECT.raised)} <small>/ ¥${fmt(PROJECT.targetRaised)}</small></b></div>
          <div class="funding-bar"><i style="width:${fundPct}%"></i></div>
          <div class="funding-row"><span>已确认支出</span><b>¥${fmt(PROJECT.confirmedSpent)}</b></div>
          <div class="funding-row"><span>账面可用余额</span><b>¥${fmt(PROJECT.raised - PROJECT.confirmedSpent)}</b></div>
          <p>资金用途与支出记录将在机构确认后逐项公开。目标达到不等于建筑完成。</p>
        </div>
        <div class="dual-note" style="margin-top:12px">${ico("i-info")}来信内容为演示模拟，用于展示项目方如何持续向公众反馈。真实项目应由机构发布可核验的进展。</div>
      </aside>
    </div>

    <section class="change-section">
      <div class="change-band">
        <div class="change-copy">
          <p class="eyebrow" style="color:rgba(255,250,240,.5)">你参与建成的一件事</p>
          <h2>你曾支持的那间阅读角，<br><em>已经开放 32 天了。</em></h2>
          <p>${esc(COMPLETED_PROJECT.quote)}</p>
          <button class="change-read-btn" type="button" data-completed>看看它现在的样子 ${ico("i-arrow")}</button>
        </div>
        <div class="change-stats">
          <div class="change-stat"><b>${fmt(COMPLETED_PROJECT.books)}</b><span>本可借阅的书</span><em>机构确认的采购数量</em></div>
          <div class="change-stat"><b>${COMPLETED_PROJECT.children}</b><span>位常来阅读的孩子</span><em>服务记录 · 模拟</em></div>
          <div class="change-stat"><b>${COMPLETED_PROJECT.borrowed}</b><span>次绘本借阅</span><em>开放 32 天累计</em></div>
          <div class="change-stat"><b>32</b><span>天持续开放</span><em>由街坊轮值维护</em></div>
          <div class="change-stat wide"><span class="micro-flower">${ico("i-flower")}</span><div><b>这是一个已经走完全程的项目</b><span>${esc(COMPLETED_PROJECT.before)} → ${esc(COMPLETED_PROJECT.after)}</span></div></div>
        </div>
      </div>
      <div class="personal-grid">
        <section class="journal-card">
          <div class="card-head"><div><p class="eyebrow">参与记录</p><h2>我的公益手账</h2></div><button class="mini-link" type="button" data-history>全部记录 ${ico("i-arrow")}</button></div>
          <div class="journal-list">
            ${recentHistory.map((h) => `<div class="journal-row">
              <span class="journal-icon ${h.type === "项目支持" ? "clay" : h.type === "线上任务" ? "" : "sun"}">${ico(h.icon || "i-check")}</span>
              <div><b>${esc(h.title)}</b><span>${esc(h.detail)} · ${relativeDate(h.date)} ${esc(h.time || "")}</span></div>
              <span class="journal-tag">${esc(h.type)}</span>
            </div>`).join("")}
          </div>
        </section>
        <div style="display:flex;flex-direction:column;gap:12px">
          <section class="project-list-card">
            <div class="card-head"><div><p class="eyebrow">同行项目</p><h2>我支持的项目</h2></div></div>
            <div class="project-list">
              <button class="project-mini" type="button" data-open-project>
                <span class="project-mini-art" style="--mini-bg:#e5ecd7;--mini-ink:#4f7353">${ico("i-book")}</span>
                <div><b>${esc(PROJECT.short)}</b><span>第二阶段 · 筹款进行中</span></div>
                <span class="mini-progress"><i style="width:${fundPct}%"></i></span>
              </button>
              <button class="project-mini" type="button" data-completed>
                <span class="project-mini-art" style="--mini-bg:#f3e4c9;--mini-ink:#936f43">${ico("i-check")}</span>
                <div><b>深水埗巷口阅读角</b><span>已完成 · 已开放 32 天</span></div>
                <span class="mini-progress"><i style="width:100%;background:var(--sun)"></i></span>
              </button>
              <button class="project-mini" type="button" data-view="map">
                <span class="project-mini-art" style="--mini-bg:#dbe9e1;--mini-ink:#4d746a">${ico("i-leaf")}</span>
                <div><b>西环社区花园</b><span>持续参与 · 本月有种植日</span></div>
                <span class="mini-progress"><i style="width:67%;background:#6f9b8b"></i></span>
              </button>
            </div>
          </section>
          <section class="redflower-card">
            <div class="rf-head"><span class="rf-icon">${ico("i-redflower")}</span><div><b>小红花 · 另一套生态</b><span>腾讯公益现有参与体系入口</span></div></div>
            <p>正式接入后，你可以在合规授权下查看与使用小红花权益。CITY BLOOM 不会自行创造兑换规则，也不会把小红花等同于游戏金币。</p>
            <div class="rf-stats"><div><b>${state.user.redflowers}</b><span>朵体验值（模拟）</span></div><div><b>${LETTERS.length}</b><span>封公益来信</span></div></div>
            <button class="rf-btn" type="button" data-redflower>了解小红花与正式接入 ${ico("i-arrow")}</button>
            <p class="rf-tag">待正式接入 · 当前不代表已获得腾讯公益授权</p>
          </section>
        </div>
      </div>
    </section>

    <section class="trust-section">
      <div class="trust-head"><div><p class="eyebrow"><span class="eyebrow-line"></span> 诚实设计</p><h2>哪些是游戏，哪些是现实？</h2><p>一个公益产品最重要的设计，不是让进度条更好看，而是让人永远分得清：什么是游戏，什么是已经发生的真实改变。</p></div><button class="btn btn-ghost btn-sm" type="button" data-action="trust">完整数据说明 ${ico("i-arrow")}</button></div>
      <div class="trust-grid">
        <div class="trust-col">
          <div class="trust-col-head"><span>${ico("i-city")}</span>游戏模拟数据</div>
          <ul><li>城市等级、金币、建筑升级</li><li>花园植物、种子与收获</li><li>小红书体验值</li></ul>
          <span class="trust-badge sim">用于游戏体验</span>
        </div>
        <div class="trust-col real">
          <div class="trust-col-head"><span>${ico("i-heart")}</span>公益项目模拟数据</div>
          <ul><li>示例筹款金额与参与人数</li><li>示例建设阶段与机构说明</li><li>示例来信与受益人反馈</li></ul>
          <span class="trust-badge sim">演示数据</span>
        </div>
        <div class="trust-col pending">
          <div class="trust-col-head"><span>${ico("i-shield")}</span>未来真实接入</div>
          <ul><li>腾讯公益项目与小红花授权</li><li>机构身份、资金与里程碑确认</li><li>真实照片、视频与反馈</li></ul>
          <span class="trust-badge wait">待正式接入</span>
        </div>
      </div>
      <p class="trust-foot">${ico("i-info")}当前演示使用本地模拟数据，未接入腾讯公益内部系统，也未获得任何真实公益机构或腾讯公益的授权。真实接入只能通过官方授权接口、合作机构或公开可核验的数据完成。</p>
    </section>`;
}

function openProjectModal() {
  const publicPct = (PROJECT.participants / PROJECT.targetParticipants) * 100;
  const fundPct = (PROJECT.raised / PROJECT.targetRaised) * 100;
  const supportBtn = state.project.joined
    ? `<button class="btn btn-primary" type="button" data-support>继续参与 ${ico("i-arrow")}</button>`
    : `<button class="btn btn-primary" type="button" data-support>加入同行者 ${ico("i-arrow")}</button>`;
  openModal(`<div class="project-modal-hero">
      <button class="round-close" type="button" data-close-modal aria-label="关闭" style="position:absolute;right:18px;top:18px;z-index:5">${ico("i-close")}</button>
      <span class="project-modal-kicker">腾讯公益生态 · 模拟项目展示 · 待正式接入</span>
      <h2>${esc(PROJECT.title)}</h2>
      <div class="project-modal-meta"><span class="pill clay">${esc(PROJECT.status)}</span><span class="pill">${esc(PROJECT.org)}</span><span class="pill ghost">${esc(PROJECT.location)}</span></div>
      <div class="project-modal-art">${readingRoomArt()}</div>
    </div>
    <div class="project-modal-body">
      <div class="pm-dual">
        <div class="dual-block"><div class="dual-label">${ico("i-users")} 公众参与进度</div><div class="dual-top"><b>${fmt(PROJECT.participants)}<small> / ${fmt(PROJECT.targetParticipants)} 人</small></b><span>${publicPct.toFixed(1)}%</span></div><div class="dual-track"><i style="width:${publicPct}%"></i></div><div class="dual-meta"><span>完成公益任务的人数</span><span>目标 1,000 人</span></div></div>
        <div class="dual-block real"><div class="dual-label">${ico("i-shield")} 真实项目执行进度</div><div class="dual-top"><b>¥${fmt(PROJECT.raised)}<small> / ¥${fmt(PROJECT.targetRaised)}</small></b><span>${fundPct.toFixed(1)}%</span></div><div class="dual-track"><i style="width:${fundPct}%"></i></div><div class="dual-meta"><span>已确认支出 ¥${fmt(PROJECT.confirmedSpent)}</span><span>尚未启动建设</span></div></div>
      </div>
      <div class="dual-note">${ico("i-info")}达到筹款目标只代表具备启动条件。执行机构确认方案、完成采购与建设，并上传交付记录之后，才可以标记为「已建成」。当前阶段不会显示任何未发生的建设成果。</div>
      <div class="project-top-actions">${supportBtn}<button class="btn btn-ghost" type="button" data-share>邀请朋友 ${ico("i-share")}</button><span class="project-supported-note" style="margin-top:0">${ico("i-heart")}你已记录 ${state.project.userActions} 次行动</span></div>
      <div class="target-flow">
        <span class="target-flow-label">${ico("i-info")} 达到启动条件之后</span>
        <div><b>01</b><span>机构确认执行方案</span></div><i>→</i>
        <div><b>02</b><span>采购与建设</span></div><i>→</i>
        <div><b>03</b><span>上传可核验进展</span></div><i>→</i>
        <div><b>04</b><span>验收后标记交付</span></div>
      </div>
      <div class="pm-milestones"><h3>项目里程碑 · 7 个阶段</h3><div class="milestone-list">${milestoneListHTML(true)}</div></div>
      <div class="pm-money">
        <div class="money-row"><span>目标筹款</span><b>¥${fmt(PROJECT.targetRaised)}</b></div>
        <div class="money-row"><span>当前已筹（模拟）</span><b>¥${fmt(PROJECT.raised)}</b></div>
        <div class="money-row"><span>已确认支出（模拟）</span><b>¥${fmt(PROJECT.confirmedSpent)}</b></div>
        <div class="money-row"><span>账面可用余额（模拟）</span><b>¥${fmt(PROJECT.raised - PROJECT.confirmedSpent)}</b></div>
        <div class="money-row"><span>目标成果</span><b style="font-size:8px;text-align:right">完成一间儿童阅读室</b></div>
        <div class="money-row"><span>目标受益儿童</span><b style="font-size:8px;text-align:right">320 人（尚未发生）</b></div>
        <div class="money-row"><span>资金用途</span><b style="font-size:8px;max-width:260px;text-align:right">阅读室改造 · 图书与书架 · 阅读活动 · 机构执行成本</b></div>
      </div>
      <p class="pm-notice">${ico("i-info")}以上金额、人数、阶段与来信均为演示模拟数据，不代表真实腾讯公益项目。正式接入后，真实资金必须通过授权渠道展示，并由机构提供可核验的使用记录。</p>
      <div class="project-supported-note">${ico("i-heart")}你为这个项目记录了 ${state.project.userActions} 次行动。游戏奖励已单独入账，不会改变上面的真实筹款进度。</div>
    </div>`, "modal-wide");
}

function openSupportModal() {
  openModal(`<div class="modal-head">
      <div><p class="modal-kicker">参与一个公益梦想</p><h2 id="modalTitle">不需要捐款，<br><em>也可以成为同行者。</em></h2></div>
      <button class="round-close" type="button" data-close-modal aria-label="关闭">${ico("i-close")}</button>
    </div>
    <div class="modal-body">
      <p style="font-size:10.5px;line-height:1.75;color:var(--ink-3)">你可以用时间、技能和传播参与一个公益项目。以下每一种支持方式，都会以不同方式被记录；它们都不等于一笔真实捐款。</p>
      <div class="support-options">
        <button type="button" class="support-option" data-task="read-recommend">
          <span class="support-ico">${ico("i-book")}</span><div><b>完成一次阅读任务</b><span>为乡村儿童挑选绘本，约 5 分钟</span></div>${ico("i-arrow")}
        </button>
        <button type="button" class="support-option" data-share>
          <span class="support-ico clay">${ico("i-share")}</span><div><b>把这个项目告诉一个朋友</b><span>让更多人看见，但不制造压力</span></div>${ico("i-arrow")}
        </button>
        <button type="button" class="support-option" data-follow-project>
          <span class="support-ico sun">${ico("i-heart")}</span><div><b>${state.project.joined ? "继续关注项目进展" : "关注这个项目"}</b><span>项目有新的机构更新时，收到公益来信</span></div>${ico("i-arrow")}
        </button>
        <button type="button" class="support-option" data-donation-info>
          <span class="support-ico">${ico("i-shield")}</span><div><b>了解正式捐款方式</b><span>演示版不收款，正式版本需跳转授权公益页面</span></div>${ico("i-arrow")}
        </button>
      </div>
      <div class="pm-notice">${ico("i-info")}本演示不提供真实捐款、支付或筹款入口。任何真实捐赠都应在获得授权的腾讯公益项目页面完成，并遵循该项目公开的规则。</div>
      <p class="modal-note"><b>关于“关注”：</b>关注只是本地记录，不会向真实机构提供你的个人信息；正式接入后，需要单独的授权与隐私说明。</p>
    </div>`, "modal-narrow");
}

function openDonationInfoModal() {
  openModal(`<div class="modal-head"><div><p class="modal-kicker">关于捐款</p><h2 id="modalTitle">这个演示，<br><em>不收集真实捐款。</em></h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <div class="info-points">
        <div class="info-point"><span>01</span><div><b>为什么不做模拟支付？</b><p>公益捐款一旦发生，就必须有真实的收款主体、票据、资金监管和项目披露。用假支付演示会让人误以为真的捐了钱。</p></div></div>
        <div class="info-point"><span>02</span><div><b>正式版本会怎么做？</b><p>只跳转到经授权的腾讯公益项目页或合作机构官方渠道，不在演示内收集银行卡、支付信息或身份资料。</p></div></div>
        <div class="info-point"><span>03</span><div><b>游戏奖励会变成捐款吗？</b><p>不会。金币、经验值、小红花体验值都不会被换算成真实金额，也不会自动进入任何公益项目。</p></div></div>
      </div>
      <div class="pm-notice">${ico("i-shield")}当前页面没有任何真实支付能力，也不代表任何公益机构正在接受捐款。</div>
      <div class="modal-actions" style="margin-top:15px"><button class="btn btn-primary" type="button" data-close-modal>知道了 ${ico("i-check")}</button></div>
    </div>`, "modal-narrow");
}

function openCompletedProjectModal() {
  const c = COMPLETED_PROJECT;
  openModal(`<div class="modal-head">
      <div><p class="modal-kicker">DELIVERED · 已交付项目示意</p><h2 id="modalTitle">深水埗巷口阅读角<br><em>已经开放 32 天。</em></h2></div>
      <button class="round-close" type="button" data-close-modal>${ico("i-close")}</button>
    </div>
    <div class="modal-body">
      <div class="completed-art">${readingCornerArt()}</div>
      <div class="completed-stats">
        <div><b>${fmt(c.books)}</b><span>本可借阅的书</span></div>
        <div><b>${c.children}</b><span>位常来阅读的孩子</span></div>
        <div><b>${c.borrowed}</b><span>次绘本借阅</span></div>
        <div><b>32</b><span>天持续开放</span></div>
      </div>
      <div class="completed-quote">“${esc(c.quote)}”<span>— ${esc(c.org)}</span></div>
      <div class="pm-money">
        <div class="money-row"><span>改造前</span><b style="font-size:8px;font-weight:600;text-align:right;max-width:280px">${esc(c.before)}</b></div>
        <div class="money-row"><span>交付后</span><b style="font-size:8px;font-weight:600;text-align:right;max-width:280px">${esc(c.after)}</b></div>
        <div class="money-row"><span>项目状态</span><b>已交付 · 持续运营</b></div>
      </div>
      <p class="pm-notice">${ico("i-info")}${esc(c.note)}</p>
      <div class="modal-actions" style="margin-top:15px"><button class="btn btn-primary" type="button" data-share>把这个成果分享给朋友 ${ico("i-share")}</button><button class="btn btn-ghost" type="button" data-close-modal>关闭</button></div>
    </div>`, "modal-wide");
}

function openLetterModal(id) {
  const letter = LETTERS.find((l) => l.id === id);
  if (!letter) return;
  if (!isLetterRead(id)) {
    state.lettersRead.push(id);
    save();
    renderImpact();
  }
  openModal(`<div class="modal-head">
      <div><p class="modal-kicker">来自项目的一封信 ${!isLetterRead(id) ? "· 新" : ""}</p><h2 id="modalTitle">${esc(letter.title)}</h2></div>
      <button class="round-close" type="button" data-close-modal>${ico("i-close")}</button>
    </div>
    <div class="letter-paper">
      <span class="letter-date">${esc(letter.date)} · ${esc(letter.from)}</span>
      <div class="letter-salutation">亲爱的小芽：</div>
      <div class="letter-photo">${smallReadingSceneSVG(letter.photo)}<span>${letter.photo === "drawing" ? "孩子画的阅读室" : letter.photo === "measure" ? "项目实地测量 · 效果示意" : "阅读角实景示意"}</span></div>
      ${letter.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
      <div class="letter-sign">${letter.sign.replace(/\n/g, "<br>")}</div>
      <div class="letter-drawn">${ico("i-info")} 这是一封用于演示展示的模拟来信。真实项目应由公益机构发布，并明确标注时间、项目和可核验信息。</div>
    </div>
    <div class="modal-foot"><span style="font-size:8px;color:var(--ink-4)">公益来信会一直保存在这里</span><div class="modal-actions"><button class="btn btn-sm btn-primary" type="button" data-open-project>看看项目全貌 ${ico("i-arrow")}</button><button class="btn btn-sm btn-ghost" type="button" data-close-modal>合上信</button></div></div>`, "modal-narrow");
}

function openLettersModal() {
  openModal(`<div class="modal-head"><div><p class="modal-kicker">公益来信</p><h2 id="modalTitle">那些来自远方的消息。</h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <div class="letter-list">
        ${LETTERS.map((l) => `<button class="letter-list-row" type="button" data-letter="${l.id}">
          <span class="letter-list-icon">${isLetterRead(l.id) ? ico("i-envelope") : ico("i-bell")}</span>
          <div><b>${esc(l.title)}</b><span>${esc(l.from)} · ${esc(l.date)}</span><p>${esc(l.excerpt)}</p></div>
          ${!isLetterRead(l.id) ? `<i class="letter-unread"></i>` : ""}
        </button>`).join("")}
      </div>
      <p class="pm-notice">${ico("i-info")}这些来信为演示模拟内容，用于展示“项目进展—机构反馈—受益人声音”的长期连接。真实接入时，每条来信都应与可核验的项目和机构对应。</p>
    </div>`, "modal-narrow");
}

function openRedflowerModal() {
  openModal(`<div class="rf-modal-head">
      <button class="round-close" type="button" data-close-modal style="position:absolute;right:18px;top:18px;z-index:3">${ico("i-close")}</button>
      <span class="rf-modal-icon">${ico("i-redflower")}</span>
      <h2 id="modalTitle">小红花，<br>是另一套正在接入的体系。</h2>
      <p>腾讯公益的小红花属于其现有公益参与体系。CITY BLOOM 希望在未来通过正式授权连接它，但不会自行假设接口、兑换规则或权益。</p>
      <span class="rf-wait-badge">${ico("i-info")} 待正式接入 · 当前为模拟展示</span>
    </div>
    <div class="rf-modal-body">
      <div class="rf-balance"><strong>${state.user.redflowers}</strong><span>朵小红花体验值（模拟）<br>不代表真实腾讯公益小红花余额</span></div>
      <div class="rf-options">
        <button class="rf-option" type="button" data-tencent-info><span class="rf-option-icon clay">${ico("i-redflower")}</span><div><b>了解小红花与接入边界</b><span>哪些是正式规则，哪些是演示里的模拟</span></div>${ico("i-arrow")}</button>
        <button class="rf-option" type="button" data-action="rf-garden"><span class="rf-option-icon">${ico("i-flower")}</span><div><b>回到我的家园</b><span>家园菜地与小红花花园是两个独立系统</span></div>${ico("i-arrow")}</button>
        <button class="rf-option" type="button" data-view="me"><span class="rf-option-icon sun">${ico("i-smile")}</span><div><b>看看我的公益档案</b><span>查看真实公益参与与任务审核记录</span></div>${ico("i-arrow")}</button>
      </div>
      <div class="rf-note"><b>为什么不能直接兑换？</b>小红花可能涉及腾讯公益平台规则、账号体系与合作授权。本项目没有获得这些授权，因此不会把小红花写成金币来源，也不会承诺任何兑换权益。正式接入前，所有数量都只是本地演示状态。</div>
    </div>`, "modal-narrow");
}

function openTencentInfoModal() {
  openModal(`<div class="modal-head"><div><p class="modal-kicker">腾讯公益生态说明</p><h2 id="modalTitle">关于小红花，<br><em>现阶段可以说什么。</em></h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <div class="info-points">
        <div class="info-point"><span>01</span><div><b>它属于腾讯公益的现有体系</b><p>小红花是腾讯公益平台中的公益参与与回馈机制。其获取、使用与权益由平台正式规则决定，CITY BLOOM 无法自行定义。</p></div></div>
        <div class="info-point"><span>02</span><div><b>本演示没有接入腾讯公益接口</b><p>页面中的小红花数量、任务奖励和“小红花花园”入口都是产品概念演示，不代表已获得腾讯公益授权，也不产生真实小红花。</p></div></div>
        <div class="info-point"><span>03</span><div><b>未来接入需要明确规则</b><p>至少需要授权接口、账号关联、用户知情同意、公益行为验证与权益规则。届时也必须区分模拟数据与真实记录。</p></div></div>
      </div>
      <div class="pm-notice">${ico("i-shield")}任何涉及腾讯公益和小红花的正式能力，都应以腾讯公益官方页面和授权文档为准。本演示目前仅展示产品设计方向。</div>
    </div>`, "modal-narrow");
}

function openTrustModal() {
  openModal(`<div class="modal-head"><div><p class="modal-kicker">数据与公益说明</p><h2 id="modalTitle">让人分得清，<br><em>比做得好看更重要。</em></h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <div class="trust-explainer">
        <div class="trust-col"><div class="trust-col-head"><span>${ico("i-city")}</span>游戏模拟数据</div><p>家园等级、金币、建筑材料、植物成长、建筑升级和种子，都是本地游戏状态。它们只影响虚拟家园与菜地，不构成公益成果。</p></div>
        <div class="trust-col real"><div class="trust-col-head"><span>${ico("i-heart")}</span>公益项目模拟数据</div><p>本演示中的项目金额、参与人数、建设阶段、受益人数、照片和来信均为演示数据，不代表任何真实腾讯公益项目或执行机构。</p></div>
        <div class="trust-col pending"><div class="trust-col-head"><span>${ico("i-shield")}</span>未来真实接入</div><p>真实接入必须通过腾讯公益或合作机构的授权接口、正式项目页和可核验的机构记录，并清楚标注更新时间与来源。</p></div>
      </div>
      <div class="info-points" style="margin-top:14px">
        <div class="info-point"><span>01</span><div><b>目标 ≠ 建成</b><p>筹款达到目标只表示项目具备启动条件。只有机构确认启动、完成采购建设、提交交付记录后，才可以在产品中显示“已建成”。</p></div></div>
        <div class="info-point"><span>02</span><div><b>游戏奖励 ≠ 捐款</b><p>金币、经验值、小红花体验值不会折算成真实金额，也不会自动改变真实项目的筹款或建设进度。</p></div></div>
        <div class="info-point"><span>03</span><div><b>行动需要验证</b><p>任务完成需要机构复核、任务验收或有效行为验证。重复提交、无意义内容或一键领取都不会被记为真实公益参与。</p></div></div>
      </div>
      <p class="pm-notice">${ico("i-info")}本演示使用浏览器本地存储保存进度，不收集真实个人资料，不向任何机构上传任务内容，也不具备支付能力。</p>
    </div>`, "modal-wide");
}

function openAboutModal() {
  openModal(`<div class="modal-head"><div><p class="modal-kicker">关于这个概念原型</p><h2 id="modalTitle">CITY BLOOM<br><em>城市共益</em></h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <p style="font-family:var(--font-serif);font-size:14px;line-height:1.8;color:var(--ink-2)">在深圳发现真实的公益需求，和朋友一起完成线上微公益、线下志愿，再回到自己的家园种下一朵花。</p>
      <div class="info-points" style="margin-top:16px">
        <div class="info-point"><span>01</span><div><b>城市</b><p>在深圳十个区的地图上发现真实公益需求、线上任务和线下活动。</p></div></div>
        <div class="info-point"><span>02</span><div><b>小队</b><p>邀请朋友组成公益小队，一起完成挑战，把线上采纳、线下核验和公益捐赠分开记录。</p></div></div>
        <div class="info-point"><span>03</span><div><b>家园</b><p>用被机构采纳的行动带来的游戏奖励，打理自己的 有空间感的菜地和小屋。</p></div></div>
        <div class="info-point"><span>04</span><div><b>诚实边界</b><p>虚拟家园不会冒充现实成果；小红花、腾讯公益、微信、QQ 等接入都会明确标注“待正式接入”。</p></div></div>
      </div>
      <p class="pm-notice">${ico("i-sparkle")}这是产品概念演示，不是腾讯公益官方产品，也未获得任何公益机构的真实项目授权。所有项目、机构、地点、来信与数据均为模拟。</p>
    </div>`, "modal-wide");
}

function openCityHelpModal() {
  openModal(`<div class="modal-head"><div><p class="modal-kicker">家园怎么玩</p><h2 id="modalTitle">先做一件小事，<br><em>再让家园长高。</em></h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <div class="info-points">
        <div class="info-point"><span>01</span><div><b>点击建筑，看看它的故事</b><p>点击家园里的建筑，右侧面板会告诉你它的等级和下一阶段。菜地入口也可以从家园进入。</p></div></div>
        <div class="info-point"><span>02</span><div><b>用被采纳的公益奖励升级它</b><p>任务成果被机构采纳后会获得金币、建筑材料与经验。升级只改变虚拟家园，不会伪造现实公益成果。</p></div></div>
        <div class="info-point"><span>03</span><div><b>家园等级 5 会解锁河畔剧场</b><p>继续完成被采纳的公益行动、升级家园，会解锁新的公共空间。</p></div></div>
      </div>
      <div class="pm-notice">${ico("i-info")}家园、菜地和金币是游戏；公益项目与任务记录是演示数据；腾讯公益与小红花接口尚未接入。</div>
    </div>`, "modal-narrow");
}

function openHistoryModal() {
  openModal(`<div class="modal-head"><div><p class="modal-kicker">我的公益手账</p><h2 id="modalTitle">你认真做过的每一件小事。</h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <div class="journal-list">
        ${state.history.map((h) => `<div class="journal-row">
          <span class="journal-icon ${h.type === "项目支持" ? "clay" : h.type === "线上任务" ? "" : "sun"}">${ico(h.icon || "i-check")}</span>
          <div><b>${esc(h.title)}</b><span>${esc(h.detail)} · ${prettyDate(h.date, true)} ${esc(h.time || "")}</span></div>
          <span class="journal-tag">${esc(h.type)}</span>
        </div>`).join("")}
      </div>
      <p class="pm-notice">${ico("i-info")}这些记录保存在本地浏览器。真实版本中，每条公益参与记录都应来自可验证的任务验收或机构确认。</p>
    </div>`, "modal-wide");
}

function openShareModal() {
  const url = `${location.origin}${location.pathname}#impact`;
  openModal(`<div class="modal-head"><div><p class="modal-kicker">邀请朋友</p><h2 id="modalTitle">善意不需要很大，<br><em>但可以被传递。</em></h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <p style="font-size:10.5px;line-height:1.7;color:var(--ink-3)">把这个演示分享给一个朋友。分享页面只是网页链接，不会向对方发送任何骚扰信息，也不会自动填写你的个人资料。</p>
      <div class="share-box"><input id="shareLink" readonly value="${esc(url)}"><button type="button" data-copy-share>复制链接</button></div>
      <div class="info-points" style="margin-top:13px">
        <div class="info-point"><span>01</span><div><b>邀请的是了解，不是捐款</b><p>朋友可以自己决定要不要参与公益任务；演示版不会自动替任何人捐款。</p></div></div>
      </div>
      <p class="pm-notice">${ico("i-info")}分享功能在演示中只复制本地链接，不接入真实社交平台。</p>
    </div>`, "modal-narrow");
  $("#modalShell [data-copy-share]")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast("链接已复制", "i-check");
    } catch (err) {
      const input = $("#shareLink"); input?.select();
      try { document.execCommand("copy"); toast("链接已复制", "i-check"); }
      catch (e) { toast("请手动复制链接", "i-share"); }
    }
  });
}

/* ------------------------------------------------------------------
   Modals, toasts, routing, boot
   ------------------------------------------------------------------ */
let modalAbort = null;
let lastFocused = null;
function openModal(html, variant = "") {
  const overlay = $("#modalOverlay");
  const shell = $("#modalShell");
  if (!overlay || !shell) return;
  closeProfileMenu();
  modalAbort?.abort();
  modalAbort = new AbortController();
  lastFocused = document.activeElement;
  shell.className = `modal-shell ${variant}`.trim();
  delete shell.dataset.reviewTask;
  shell.innerHTML = html;
  overlay.hidden = false;
  document.body.classList.add("is-locked");
  shell.scrollTop = 0;
  requestAnimationFrame(() => {
    const close = shell.querySelector("[data-close-modal]");
    (close || shell).focus({ preventScroll: true });
  });
}
function closeModal() {
  const overlay = $("#modalOverlay");
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  document.body.classList.remove("is-locked");
  const shell = $("#modalShell");
  if (shell) shell.innerHTML = "";
  if (lastFocused && typeof lastFocused.focus === "function") {
    try { lastFocused.focus({ preventScroll: true }); } catch (err) { /* noop */ }
  }
}
function toast(text, icon = "i-sparkle") {
  const region = $("#toastRegion");
  if (!region) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `${ico(icon)}<span>${esc(text)}</span>`;
  region.appendChild(el);
  while (region.children.length > 3) region.firstElementChild.remove();
  window.setTimeout(() => {
    el.classList.add("is-out");
    window.setTimeout(() => el.remove(), 260);
  }, 3300);
}
const PETAL_COLORS = ["#e7a6a0", "#f0c96d", "#d98c70", "#a9bf91", "#e8d2a4", "#cda6bb"];
function spawnPetals(count = 26) {
  const layer = $("#petalLayer");
  if (!layer) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "petal";
    p.style.left = `${10 + Math.random() * 80}vw`;
    p.style.background = PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)];
    p.style.animationDuration = `${2.6 + Math.random() * 2.6}s`;
    p.style.animationDelay = `${Math.random() * .35}s`;
    p.style.setProperty("--drift", `${-100 + Math.random() * 240}px`);
    p.style.setProperty("--spin", `${180 + Math.random() * 540}deg`);
    p.style.transform = `scale(${.6 + Math.random() * .7})`;
    layer.appendChild(p);
    window.setTimeout(() => p.remove(), 5600);
  }
}


/* ------------------------------------------------------------------
   Project detail
   ------------------------------------------------------------------ */
function genericProjectArt(project) {
  const color = PROJECT_COLORS[project.type] || "#6d9475";
  const icons = { education: "i-book", elder: "i-elder", environment: "i-leaf", community: "i-org", accessibility: "i-map", donation: "i-heart" };
  return `<svg viewBox="0 0 520 340" class="generic-project-art" aria-label="项目效果示意图">
    <defs><linearGradient id="pgrad-${project.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dce9d2"/><stop offset="1" stop-color="#f0dfc2"/></linearGradient></defs>
    <rect width="520" height="340" fill="url(#pgrad-${project.id})"/>
    <circle cx="415" cy="74" r="35" fill="#f5d890" opacity=".65"/>
    <path d="M0 250c90-58 155-52 244-18s166 5 276-45v153H0Z" fill="#b7ce9a" opacity=".8"/>
    <path d="M0 278c104-38 182-24 279-7 104 18 176-9 241-36v105H0Z" fill="#a1bd8b" opacity=".72"/>
    <path d="M78 274c33-72 85-96 143-84 25 6 47 22 65 46" fill="none" stroke="#f0e5cd" stroke-width="12" stroke-linecap="round" opacity=".85"/>
    <g transform="translate(128 205)">
      <path d="M0 30V-42L61-72l61 30V30" fill="#f2e4c8" stroke="#937a58" stroke-width="2"/>
      <path d="M-10 -42 61 -83l71 41Z" fill="${color}" opacity=".8"/>
      <rect x="21" y="-13" width="30" height="43" fill="#8b6b4b"/>
      <rect x="72" y="-13" width="29" height="22" fill="#a9c8bc" stroke="#917a5c" stroke-width="1"/>
      <circle cx="61" cy="5" r="14" fill="none" stroke="${color}" stroke-width="3" opacity=".55"/>
    </g>
    <g transform="translate(350 230)">
      <circle cx="0" cy="-36" r="38" fill="rgba(255,250,240,.56)" stroke="${color}" stroke-width="1.3"/>
      <g transform="translate(-13 -49) scale(1.1)" fill="none" stroke="${color}" stroke-width="1.8">${icons[project.type] === "i-book" ? '<path d="M2 3c4-1.5 7-1 10 1 3-2 6-2.5 10-1v13c-4-1.5-7-1-10 1-3-2-6-2.5-10-1V3Z"/><path d="M12 4v13"/>' : icons[project.type] === "i-leaf" ? '<path d="M20 4C9 4 4 8.3 4 14.2c0 3.4 2.7 5.8 5.9 5.8C16 20 20 13.4 20 4Z"/><path d="M4.5 21c2.1-6.4 6.2-10.4 11.5-13"/>' : icons[project.type] === "i-elder" ? '<circle cx="9" cy="6" r="3"/><path d="M7 20c0-5 1-8 4-8 2 0 3 2 3 4 0 1 1 2 2 2M18 4v16M15 20h6"/>' : icons[project.type] === "i-org" ? '<path d="M3.5 20V8.2l8-3.7 8 3.7V20M2 20h20M8 20v-4.4a4 4 0 0 1 8 0V20"/>' : '<path d="M3.5 5.5 9 3.7l6 2.2 5.5-1.8v14.4L15 20.3l-6-2.2-5.5 1.8V5.5Z"/>'}</g>
      <circle cx="0" cy="-35" r="47" fill="none" stroke="${color}" stroke-width="1" opacity=".25" stroke-dasharray="3 6"/>
    </g>
    <g transform="translate(74 289)" fill="#f4eedc" opacity=".8"><circle cx="0" cy="0" r="9"/><circle cx="23" cy="8" r="6"/><circle cx="44" cy="-2" r="7"/></g>
    <text x="26" y="320" font-size="7" letter-spacing="2" fill="#7c7b65" font-family="'Songti SC',serif">项目效果示意 · 非实景照片</text>
  </svg>`;
}

function projectArt(p) {
  return p.image === "reading" ? readingRoomArt() : genericProjectArt(p);
}

function projectStages(p) {
  if (p.stages?.length) return p.stages;
  const labels = ["需求确认", "资源筹备", "现场建设", "验收开放"];
  const descs = [
    "由合作机构完成需求走访，确认受益对象、服务范围与执行边界。",
    "同步推进线上成果、线下志愿者与项目资金，三个进度分别计算。",
    "达到启动条件后，由执行机构确认方案并进入采购或现场施工。",
    "完成验收和开放前检查，并由机构与社区共同确认交付。",
  ];
  const current = Math.max(1, Math.min(4, p.stageIndex || 2));
  return labels.map((title, i) => ({
    title, state: i + 1 < current ? "done" : i + 1 === current ? "active" : "pending",
    date: i + 1 < current ? p.updated || "已完成" : i + 1 === current ? "进行中" : "待执行",
    desc: descs[i], photo: ["visit", "resources", "build", "open"][i], org: p.org
  }));
}

function taskStatusPill(task) {
  const review = reviewFor(task.id);
  if (!review) return `<span class="task-status-pill">可参与</span>`;
  return `<span class="task-status-pill ${statusClass(review.status)}">${esc(taskStatusLabel(review.status))}</span>`;
}

function projectTaskRow(task) {
  const review = reviewFor(task.id);
  const adopted = review?.status === "adopted";
  const reviewing = review?.status === "reviewing";
  const label = adopted ? "已采纳" : reviewing ? "审核中" : review?.status === "revision" ? "需要修改" : "去完成";
  return `<button class="project-task-row ${adopted ? "is-adopted" : ""}" type="button" data-task="${task.id}">
    <span class="project-task-icon" style="--card-a:${task.card.a};--card-ink:${task.card.ink}">${ico(task.icon)}</span>
    <span class="project-task-info"><b>${esc(task.short)}</b><em>${task.minutes} 分钟 · ${esc(task.mode === "online" ? "线上提交" : "线下参与")}</em></span>
    ${taskStatusPill(task)}
    <span class="project-task-action">${label} ${ico("i-arrow")}</span>
  </button>`;
}

function projectActivityRow(activity) {
  const signed = (state.activitiesSigned || []).includes(activity.id);
  return `<div class="project-activity-row">
    <span class="project-task-icon sun">${ico("i-calendar")}</span>
    <div><b>${esc(activity.title)}</b><em>${esc(activity.date)} · ${esc(activity.time)} · ${esc(activity.duration)}</em></div>
    <button class="pill ${signed ? "" : "clay"}" type="button" data-activity="${activity.id}">${signed ? "已报名" : "报名"}</button>
  </div>`;
}

function projectTriBlock(p, key) {
  const labels = { online: "线上成果", offline: "线下服务", donation: "公益捐赠" };
  const icons = { online: "i-check", offline: "i-users", donation: "i-heart" };
  const val = p[key];
  const current = projectValue(p.id, key);
  const pct = projectPct(p.id, key);
  const valueText = key === "donation" ? `¥${fmt(current)}` : fmt(current);
  const targetText = key === "donation" ? `¥${fmt(val.target)}` : `${fmt(val.target)} ${val.unit}`;
  return `<div class="tri-block ${key}">
    <div class="tri-label">${ico(icons[key])} ${labels[key]}</div>
    <div class="tri-value"><b>${valueText}</b><span>/ ${targetText}</span><em>${pct.toFixed(0)}%</em></div>
    <div class="tri-track"><i style="width:${pct}%"></i></div>
    <p>${esc(val.label)} · 独立进度</p>
  </div>`;
}

function projectTeamStrip(p) {
  const teams = ["一平方米阅读小队", "周末花园小分队", "银龄数字搭子", "盐田海岸守望", "坪山工具库伙伴"].slice(0, Math.max(1, Math.min(5, p.teamCount || 1)));
  return `<div class="project-teams">
    <div class="project-teams-head"><h4>${ico("i-users")} 正在支持这个项目的小队</h4><span>${p.teamCount || 1} 支小队</span></div>
    <div class="project-team-avatars">${teams.map((name, i) => `<span class="team-avatar-sm" style="--av-color:${["#d67957","#7d9b75","#c9a15e","#6d9d9b","#88769b"][i]}">${name[0]}</span>`).join("")}</div>
    <p>多支小队可以同时支持同一个真实项目，每支小队的贡献会分别核验，不会合并成一个虚拟积分。</p>
  </div>`;
}

function openProjectDetail(projectId) {
  const p = PROJECT_BY_ID[projectId];
  if (!p) return;
  const district = DISTRICT_BY_ID[p.district];
  const tasks = (p.taskIds || []).map((id) => TASK_BY_ID[id]).filter(Boolean);
  const activities = (p.activityIds || []).map((id) => ACTIVITY_BY_ID[id]).filter(Boolean);
  const stages = projectStages(p);
  const updates = p.updates?.length ? p.updates : [
    { date: p.updated ? prettyDate(p.updated) : "最近", text: "合作机构更新了项目需求与资源筹备进展。", photo: "resources" },
    { date: "稍早", text: "项目已完成需求确认，线上、线下与资金三条进度分别记录。", photo: "visit" }
  ];
  openModal(`<div class="project-detail">
    <div class="project-detail-hero">
      <button class="round-close" type="button" data-close-modal aria-label="关闭项目详情" style="position:absolute;right:18px;top:18px;z-index:6">${ico("i-close")}</button>
      <div class="project-detail-heading">
        <p class="modal-kicker">${esc(district?.name || "")} · ${esc(p.typeLabel)} · 演示项目</p>
        <h2 id="modalTitle">${esc(p.name)}</h2>
        <p>${esc(p.org)} · ${esc(p.address)}</p>
        <div class="project-detail-tags"><span class="pill clay">${esc(p.statusText)}</span><span class="pill">${ico("i-users")} ${esc(p.beneficiaries)}</span><span class="pill sun">${p.teamCount || 1} 支小队支持</span></div>
      </div>
      <div class="project-detail-art">${projectArt(p)}</div>
    </div>
    <div class="project-detail-body">
      <div class="project-brief">
        <div><span>项目目标</span><p>${esc(p.story)}</p></div>
        <div><span>当前最需要</span><p>${esc(p.need)}</p></div>
      </div>
      <div class="project-tri-grid">${["online","offline","donation"].map((k) => projectTriBlock(p, k)).join("")}</div>
      <div class="project-gate-note">${ico("i-info")}三个进度独立计算。筹款达到目标只代表具备启动条件，不等于项目已经建成；只有机构确认执行、完成建设并验收后，才能标记为已开放。</div>
      <div class="project-action-bar">
        <button class="btn btn-clay" type="button" data-donate="${p.id}">${ico("i-heart")} 通过腾讯公益支持（演示）</button>
        <button class="btn btn-primary" type="button" data-view="team">${ico("i-users")} 邀请小队一起参与</button>
        <button class="btn btn-ghost" type="button" data-share-project="${p.id}">${ico("i-share")} 分享项目</button>
      </div>
      <div class="project-engagement">
        <section class="project-engagement-block">
          <div class="project-section-head"><h3>${ico("i-task")} 线上微公益</h3><span>${tasks.length} 个可用入口</span></div>
          ${tasks.length ? tasks.map(projectTaskRow).join("") : `<p class="project-empty">这个项目当前更需要线下志愿者与资金支持。</p>`}
        </section>
        <section class="project-engagement-block">
          <div class="project-section-head"><h3>${ico("i-calendar")} 线下志愿活动</h3><span>${activities.length} 个场次</span></div>
          ${activities.length ? activities.map(projectActivityRow).join("") : `<p class="project-empty">当前没有开放报名的线下场次，可以先关注项目进展。</p>`}
        </section>
      </div>
      <div class="project-timeline-section">
        <div class="project-section-head"><h3>${ico("i-pin")} 项目落地时间线</h3><span>更新于 ${prettyDate(p.updated || "2026-11-29")}</span></div>
        <div class="project-stage-grid">${stages.map((st, i) => `<div class="project-stage ${st.state}">
          <span class="stage-number">0${i + 1}</span>
          <span class="stage-status">${st.state === "done" ? "已完成" : st.state === "active" ? "进行中" : "待执行"}</span>
          <h4>${esc(st.title)}</h4>
          <p>${esc(st.desc)}</p>
          <div class="stage-meta"><span>${esc(st.date)}</span><span>${esc(st.org)}</span></div>
          ${st.state === "pending" ? `<div class="stage-locked">${ico("i-lock")} 尚未发生 · 不展示成果照片</div>` : `<div class="stage-photo">${milestonePhotoSVG(st.photo === "resources" ? "data" : "walk")}</div>`}
        </div>`).join("")}</div>
      </div>
      <div class="project-updates-section">
        <div class="project-section-head"><h3>${ico("i-bell")} 最近进展</h3><span>机构动态 · 演示内容</span></div>
        <div class="project-update-list">${updates.map((u) => `<div class="project-update-row"><span class="project-update-dot"></span><div><b>${esc(u.text)}</b><em>${esc(u.date)} · ${esc(p.org)}</em></div></div>`).join("")}</div>
      </div>
      ${projectTeamStrip(p)}
      <div class="project-disclaimer">${ico("i-info")}本项目、机构、金额、进度、照片与反馈为产品概念演示数据，不代表真实腾讯公益项目或已获得授权。正式版本应通过腾讯公益与机构官方数据接入，并保留更新时间与来源。</div>
    </div>
  </div>`, "modal-wide project-detail-modal");
}

function openDonationFlow(projectId) {
  const p = PROJECT_BY_ID[projectId] || PROJECT;
  openModal(`<div class="modal-head">
      <div><p class="modal-kicker">腾讯公益 · 捐赠流程演示</p><h2 id="modalTitle">支持「${esc(p.short)}」</h2></div>
      <button class="round-close" type="button" data-close-modal aria-label="关闭">${ico("i-close")}</button>
    </div>
    <div class="modal-body">
      <div class="donation-summary">
        <div><span>项目目标</span><b>¥${fmt(p.donation.target)}</b></div>
        <div><span>已确认捐赠</span><b>¥${fmt(projectValue(p.id, "donation"))}</b></div>
        <div><span>尚需筹集</span><b>¥${fmt(Math.max(0, p.donation.target - projectValue(p.id, "donation")))}</b></div>
      </div>
      <div class="tri-track donation-wide"><i style="width:${projectPct(p.id, "donation")}%"></i></div>
      <p class="donation-note">正式版本将通过腾讯公益授权项目页完成捐赠。当前演示不收集支付信息，也不会产生真实扣款。</p>
      <div class="donation-amounts">${[20,50,100,200].map((n) => `<button type="button" data-amount="${n}">¥${n}</button>`).join("")}<button type="button" data-amount="custom">自定义</button></div>
      <div class="donation-step">
        <div class="donation-step-icon">${ico("i-heart")}</div>
        <div><b>这笔支持会去哪里？</b><p>用于该项目的公开筹款目标与执行预算。真实资金使用应由机构在官方项目页披露，并接受相应监管。</p></div>
      </div>
      <button class="btn btn-clay btn-wide" type="button" id="donationContinue">继续前往腾讯公益（演示） ${ico("i-arrow")}</button>
      <p class="modal-note">点击不会打开支付页面，也不会新增真实捐赠记录。正式接入需腾讯公益授权与官方跳转。</p>
    </div>`, "modal-narrow");
  const shell = $("#modalShell");
  shell.querySelectorAll("[data-amount]").forEach((b) => b.addEventListener("click", () => {
    shell.querySelectorAll("[data-amount]").forEach((x) => x.classList.toggle("is-on", x === b));
  }));
  shell.querySelector("#donationContinue")?.addEventListener("click", () => {
    openModal(`<div class="modal-head"><div><p class="modal-kicker">演示流程 · 未发生支付</p><h2 id="modalTitle">正式版本将在这里<br><em>跳转到腾讯公益。</em></h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
      <div class="modal-body">
        <div class="donation-end">${ico("i-shield")}</div>
        <p class="review-copy">这是一个完整的操作流程演示：选择金额 → 前往官方项目页 → 由腾讯公益完成支付与记录 → 项目机构更新资金使用。演示版不会继续跳转，也没有产生真实捐赠。</p>
        <div class="pm-notice">${ico("i-info")}正式接入后，捐赠记录只有在获得腾讯公益授权并完成官方支付后才会出现在「我的」页面。</div>
        <div class="modal-actions" style="margin-top:16px"><button class="btn btn-primary" type="button" data-close-modal>我了解了</button><button class="btn btn-ghost" type="button" data-project-open="${p.id}" data-close-modal>返回项目</button></div>
      </div>`, "modal-narrow");
  });
}

function openProjectShare(projectId) {
  const p = PROJECT_BY_ID[projectId] || PROJECT;
  const url = `${location.origin}${location.pathname}#city`;
  openModal(`<div class="modal-head"><div><p class="modal-kicker">分享项目 · 让更多人看见</p><h2 id="modalTitle">${esc(p.name)}</h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <p style="font-size:10.5px;line-height:1.75;color:var(--ink-3)">分享只是让更多人了解这个需求，不会自动替任何人捐款。正式版本可接入微信或 QQ 分享能力。</p>
      <div class="share-box"><input readonly value="${esc(url)}" id="projectShareLink"><button type="button" id="copyProjectShare">复制链接</button></div>
      <div class="pm-notice">${ico("i-info")}分享链接在演示版中只复制本地页面地址，不会向社交平台发送信息。</div>
    </div>`, "modal-narrow");
  $("#copyProjectShare")?.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(url); toast("链接已复制", "i-check"); }
    catch (err) { try { document.execCommand("copy"); toast("链接已复制", "i-check"); } catch (e) { toast("请手动复制链接", "i-share"); } }
  });
}

/* ------------------------------------------------------------------
   Team
   ------------------------------------------------------------------ */
function teamInitials(name) { return (name || "友").slice(0, 1); }
function memberAvatar(m, size = "") {
  return `<span class="member-avatar ${size}" style="--av-color:${m.color || "#d8c7a8"}">${esc(m.avatar || teamInitials(m.name))}${m.online ? '<i class="member-online"></i>' : ""}</span>`;
}

function teamGardenArt(team) {
  const pct = clamp((team.facility?.current / team.facility?.target) * 100, 0, 100);
  return `<svg viewBox="0 0 520 280" class="team-garden-art" aria-label="小队树屋效果示意">
    <defs><linearGradient id="teamSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bdd7d3"/><stop offset=".56" stop-color="#e7e3c9"/><stop offset="1" stop-color="#eed7b9"/></linearGradient></defs>
    <rect width="520" height="280" fill="url(#teamSky)"/>
    <circle cx="425" cy="55" r="26" fill="#f8d891" opacity=".65"/>
    <path d="M0 195c70-42 143-39 212-12s155 19 308-35v132H0Z" fill="#b7cf9d"/>
    <path d="M0 225c96-26 165-12 247 3s166-8 273-45v97H0Z" fill="#9fbd8c"/>
    <path d="M72 249c42-48 84-64 131-50 42 13 70 40 91 66" fill="none" stroke="#f2e7ce" stroke-width="10" stroke-linecap="round" opacity=".82"/>
    <g transform="translate(224 150)">
      <path d="M0 66V-40" stroke="#846547" stroke-width="10"/>
      <path d="M-64 -26h128l-16-30H-48Z" fill="#c98a63"/>
      <path d="M-48 -26h96V18h-96Z" fill="#e9d6ad"/>
      <rect x="-14" y="-10" width="28" height="28" fill="#8d6b4a"/>
      <path d="M-42 18 0 42l42-24" fill="none" stroke="#9a7a52" stroke-width="4"/>
      <path d="M-72 66h144" stroke="#c5a87e" stroke-width="2" opacity=".5"/>
      <circle cx="45" cy="-43" r="6" fill="#f4d58e"/><path d="M45 -49v-9" stroke="#6e8e63" stroke-width="2"/>
    </g>
    <g transform="translate(82 220)">
      <ellipse cx="0" cy="4" rx="30" ry="8" fill="#6f6650" opacity=".12"/>
      <path d="M0 5v-27" stroke="#6c8d5d" stroke-width="2"/>
      <circle cx="-11" cy="-21" r="12" fill="#7d9e6d"/><circle cx="9" cy="-27" r="14" fill="#8cac78"/><circle cx="22" cy="-17" r="9" fill="#789a69"/>
    </g>
    <g transform="translate(345 226) scale(.9)">
      <ellipse cx="0" cy="3" rx="18" ry="5" fill="#6f6650" opacity=".1"/>
      <path d="M0 4v-25" stroke="#6b8a5c" stroke-width="2"/>
      <circle cx="-9" cy="-17" r="10" fill="#7f9f6f"/><circle cx="7" cy="-22" r="11" fill="#8eac7a"/>
    </g>
    <g fill="#dfa59b"><circle cx="148" cy="238" r="4"/><circle cx="163" cy="232" r="3"/><circle cx="178" cy="241" r="4"/></g>
    <g fill="#ebc46b"><circle cx="310" cy="240" r="4"/><circle cx="325" cy="235" r="3"/><circle cx="340" cy="243" r="3"/></g>
    <g transform="translate(250 68)">
      <rect x="-83" y="-2" width="166" height="26" rx="13" fill="rgba(255,250,240,.66)" stroke="rgba(255,255,255,.6)" stroke-width=".8"/>
      <text x="0" y="14" text-anchor="middle" font-size="9" fill="#4a6b55" font-family="'Songti SC',serif" letter-spacing="1">小队树屋 · ${team.facility?.current || 0}/${team.facility?.target || 6}</text>
    </g>
    <g transform="translate(42 78)" opacity=".75"><path d="M0 0c3-5 7-5 10 0 3-5 7-5 10 0" fill="none" stroke="#596a57" stroke-width="1"/><path d="M25 14c3-5 7-5 10 0 3-5 7-5 10 0" fill="none" stroke="#596a57" stroke-width="1"/></g>
    <text x="20" y="264" font-size="6.5" fill="#7d7e68" letter-spacing="2" font-family="'Songti SC',serif">虚拟小队空间 · 完成挑战解锁新装饰</text>
  </svg>`;
}

function renderTeam() {
  const host = $("#teamPage");
  if (!host) return;
  const team = state.team;
  if (!team?.joined) {
    host.innerHTML = `<div class="team-empty">
      <p class="eyebrow"><span class="eyebrow-line"></span> 好友小队</p>
      <h1>和朋友一起，<br><em>做一件更大的小事。</em></h1>
      <p>加入一支小队，或用你的兴趣发起一支新的队伍。3–20 个人，就能把一个真实项目往前推一点。</p>
      <div class="team-empty-actions"><button class="btn btn-primary" type="button" data-team-discover>发现公开小队 ${ico("i-arrow")}</button><button class="btn btn-ghost" type="button" data-team-create>创建自己的小队</button></div>
    </div>`;
    updateHeader();
    return;
  }
  const challengePct = clamp((team.challenge.current / team.challenge.target) * 100, 0, 100);
  const facilityPct = clamp((team.facility.current / team.facility.target) * 100, 0, 100);
  const project = PROJECT_BY_ID[team.projectId || "reading-corner"] || PROJECT;
  const nextTask = TASKS.find((t) => t.mode === "online" && !reviewFor(t.id)) || TASKS.find((t) => t.mode === "online" && reviewFor(t.id)?.status === "revision");
  host.innerHTML = `<div class="team-hero">
    <div class="team-hero-copy">
      <p class="eyebrow"><span class="eyebrow-line"></span> 我的公益小队 · 演示版</p>
      <div class="team-identity">
        <span class="team-emblem" style="--team-color:${team.color}">${esc(team.emblem || "阅")}</span>
        <div><h1>${esc(team.name)}</h1><p>${esc(team.motto || "一起把一件小事做完。")}</p></div>
      </div>
      <div class="team-avatars">${team.members.slice(0, 8).map((m) => memberAvatar(m)).join("")}<span class="team-member-count">${team.members.length} 位成员</span></div>
    </div>
    <div class="team-hero-side">
      <div class="team-level"><span>小队等级</span><b>Lv.${team.level}</b></div>
      <div class="team-rank"><span>小队排行</span><b>#${team.rank}<em> / ${team.totalTeams}</em></b></div>
      <div class="team-hero-actions"><button class="btn btn-primary" type="button" data-team-invite>${ico("i-users")} 邀请好友</button><button class="btn btn-ghost" type="button" data-team-discover>发现小队</button></div>
    </div>
  </div>

  <div class="team-contribution-band">
    <div class="team-contribution-copy"><p class="eyebrow" style="color:rgba(255,250,240,.5)">小队贡献 · 分开记录，才是真的</p><h2>小队一起做成的，<br><em>不只是游戏里的分数。</em></h2><p>线上采纳、线下核验和公益捐赠分别记录。每一类都需要真实机构或官方渠道确认，不能相加成一个虚拟积分。</p></div>
    <div class="team-contribution-cards">
      <div class="team-contrib-card"><span class="tcc-icon">${ico("i-check")}</span><b>${team.contributions.online}</b><em>份线上成果被采纳</em><small>机构复核后计入</small></div>
      <div class="team-contrib-card"><span class="tcc-icon sun">${ico("i-users")}</span><b>${team.contributions.offline}</b><em>人次线下服务核验</em><small>现场签到与机构确认</small></div>
      <div class="team-contrib-card"><span class="tcc-icon clay">${ico("i-heart")}</span><b>¥${fmt(team.contributions.donation)}</b><em>官方公益捐赠（演示）</em><small>待官方授权同步</small></div>
    </div>
  </div>

  <div class="team-grid">
    <section class="team-challenge-card">
      <div class="section-head"><div><p class="eyebrow">本周挑战</p><h2>${esc(team.challenge.title)}</h2></div><span class="challenge-badge">${team.challenge.current}/${team.challenge.target}</span></div>
      <p class="team-challenge-desc">${esc(team.challenge.desc)}</p>
      <div class="team-progress"><i style="width:${challengePct}%"></i></div>
      <div class="team-challenge-foot"><span>${ico("i-sparkle")} 完成奖励：${esc(team.challenge.reward)}</span><button class="btn btn-soft btn-sm" type="button" data-task="${nextTask?.id || "proofread"}">去完成一次 ${ico("i-arrow")}</button></div>
      <div class="team-challenge-days">${[1,2,3,4,5,6,7].map((d) => `<span class="${d <= Math.min(team.challenge.current, 7) ? "is-on" : ""}">${d === 7 ? "日" : `第${d}天`}</span>`).join("")}</div>
    </section>
    <section class="team-project-card">
      <div class="section-head"><div><p class="eyebrow">小队正在支持</p><h2>${esc(project.name)}</h2></div><span class="pill clay">${esc(project.statusText)}</span></div>
      <p class="team-project-org">${esc(project.org)} · ${esc(DISTRICT_BY_ID[project.district]?.name || "")}</p>
      <div class="team-project-tris">
        <div><span>线上成果</span><b>${Math.round(projectPct(project.id, "online"))}%</b><i><em style="width:${projectPct(project.id, "online")}%"></em></i></div>
        <div><span>线下服务</span><b>${Math.round(projectPct(project.id, "offline"))}%</b><i><em style="width:${projectPct(project.id, "offline")}%"></em></i></div>
        <div><span>公益捐赠</span><b>${Math.round(projectPct(project.id, "donation"))}%</b><i><em style="width:${projectPct(project.id, "donation")}%"></em></i></div>
      </div>
      <div class="team-project-foot"><span>${ico("i-users")} ${project.teamCount} 支小队也在支持</span><button class="btn btn-ghost btn-sm" type="button" data-project-open="${project.id}">查看项目 ${ico("i-arrow")}</button></div>
    </section>
  </div>

  <div class="team-grid team-grid-wide">
    <section class="team-members-card">
      <div class="section-head"><div><p class="eyebrow">小队成员</p><h2>一起做事的人</h2></div><button class="mini-link" type="button" data-team-invite>邀请更多 ${ico("i-arrow")}</button></div>
      <div class="member-list">${team.members.map((m) => `<div class="member-row">${memberAvatar(m, "sm")}<div><b>${esc(m.name)}</b><span>${esc(m.role)}</span></div><i class="${m.online ? "is-online" : ""}">${m.online ? "在线" : "稍后"}</i></div>`).join("")}</div>
      <p class="team-mini-note">${ico("i-info")} 成员头像、在线状态与邀请均为演示数据；正式版本需接入微信 / QQ 好友关系与授权。</p>
    </section>
    <section class="team-garden-card">
      <div class="section-head"><div><p class="eyebrow">小队花园</p><h2>一起把树屋建起来</h2></div><span class="challenge-badge">${team.facility.current}/${team.facility.target}</span></div>
      <div class="team-garden-visual">${teamGardenArt(team)}</div>
      <p class="team-garden-copy">${esc(team.facility.desc)}</p>
      <div class="team-progress"><i style="width:${facilityPct}%"></i></div>
      <div class="team-garden-foot"><span>完成本周挑战，解锁树屋夜灯</span><button class="btn btn-soft btn-sm" type="button" data-team-garden>给树屋浇水 ${ico("i-water")}</button></div>
    </section>
  </div>

  <div class="team-grid team-grid-wide">
    <section class="team-activity-card">
      <div class="section-head"><div><p class="eyebrow">小队动态</p><h2>最近发生</h2></div><span class="mini-link">仅显示已核验 / 已采纳</span></div>
      <div class="team-activity-list">${team.recent.map((r) => `<div class="team-activity-row"><span>${ico(r.icon || "i-check")}</span><div><b>${esc(r.text)}</b><em>${esc(r.date)}</em></div></div>`).join("")}</div>
    </section>
    <aside class="team-leaderboard-card">
      <div class="section-head"><div><p class="eyebrow">本周公益小队榜</p><h2>一起往前一点</h2></div><span class="rank">#${team.rank}</span></div>
      <div class="leaderboard-row"><span>01</span><b>盐田海岸守望</b><em>16 人 · 42 次</em></div>
      <div class="leaderboard-row"><span>02</span><b>银龄数字搭子</b><em>11 人 · 36 次</em></div>
      <div class="leaderboard-row"><span>03</span><b>周末花园小分队</b><em>8 人 · 29 次</em></div>
      <div class="leaderboard-row is-me"><span>12</span><b>${esc(team.name)}</b><em>${team.members.length} 人 · ${team.contributions.online} 份</em></div>
      <p class="team-mini-note">排行榜只依据经机构核验的有效行动，不把游戏金币或虚拟奖励计入排名。</p>
    </aside>
  </div>
  <p class="team-footnote">${ico("i-info")} 小队贡献、挑战、排行与树屋仅为演示数据。正式版本中的所有真实贡献都必须经过机构核验或官方渠道确认。</p>`;
  updateHeader();
}

function openTeamInvite() {
  const team = state.team;
  openModal(`<div class="modal-head"><div><p class="modal-kicker">邀请好友 · 一起做件小事</p><h2 id="modalTitle">把小队，<br><em>再长大一点。</em></h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <div class="team-invite-code"><span>小队邀请码</span><b>花开·柒号</b><button type="button" id="copyInviteCode">复制</button></div>
      <p style="font-size:10.5px;line-height:1.75;color:var(--ink-3)">把邀请码发给朋友，或从下面选择一位演示好友。真实版本可接入微信 / QQ 邀请，但不会在未授权的情况下读取好友关系。</p>
      <div class="invite-social"><button type="button" data-social-invite="微信">微信邀请</button><button type="button" data-social-invite="QQ">QQ 邀请</button><button type="button" data-team-discover>发现公开小队</button></div>
      <div class="invite-friends">${INVITE_FRIENDS.map((f) => {
        const already = team.members.some((m) => m.name === f.name);
        return `<div class="invite-friend-row"><span class="member-avatar sm" style="--av-color:${f.color}">${f.avatar}</span><div><b>${f.name}</b><span>${f.note}</span></div><button class="btn btn-soft btn-sm" type="button" data-invite-friend="${esc(f.name)}" ${already ? "disabled" : ""}>${already ? "已在小队" : "邀请"}</button></div>`;
      }).join("")}</div>
      <p class="modal-note">演示版邀请只会增加本地模拟成员。真实成员加入需要通过微信 / QQ 登录和邀请授权。</p>
    </div>`, "modal-narrow");
  $("#copyInviteCode")?.addEventListener("click", () => toast("邀请码已复制（演示）", "i-check"));
}

function inviteFriend(name) {
  const friend = INVITE_FRIENDS.find((f) => f.name === name);
  if (!friend || !state.team) return;
  if (state.team.members.some((m) => m.name === name)) { toast("这位朋友已经在小队里了。", "i-info"); return; }
  if (state.team.members.length >= 20) { toast("小队最多 20 位成员。", "i-info"); return; }
  state.team.members.push({ name: friend.name, role: "新成员", avatar: friend.avatar, color: friend.color, online: true });
  state.team.recent.unshift({ date: "刚刚", text: `${friend.name} 接受了邀请，加入小队。`, icon: "i-users" });
  save(); closeModal(); renderAll();
  toast(`${friend.name} 已加入小队（演示）`, "i-users");
}

function openCreateTeam() {
  openModal(`<div class="modal-head"><div><p class="modal-kicker">创建小队 · 3–20 人</p><h2 id="modalTitle">给这支小队<br><em>起一个名字。</em></h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <label class="team-form-label">小队名称<input id="teamNameInput" maxlength="18" placeholder="例如：一平方米阅读小队"></label>
      <label class="team-form-label">小队徽记<div class="team-emblem-picker">${["阅","花","海","光","树"].map((x, i) => `<button type="button" data-emblem="${x}" class="${i === 0 ? "is-on" : ""}">${x}</button>`).join("")}</div></label>
      <div class="team-form-tip">${ico("i-info")} 创建后可邀请 2–19 位朋友。小队贡献会分为线上采纳、线下核验和公益捐赠三类记录。</div>
      <button class="btn btn-primary btn-wide" type="button" id="createTeamBtn">创建小队 ${ico("i-arrow")}</button>
    </div>`, "modal-narrow");
  let emblem = "阅";
  $$("#modalShell [data-emblem]").forEach((b) => b.addEventListener("click", () => {
    emblem = b.dataset.emblem;
    $$("#modalShell [data-emblem]").forEach((x) => x.classList.toggle("is-on", x === b));
  }));
  $("#createTeamBtn")?.addEventListener("click", () => {
    const name = $("#teamNameInput")?.value.trim() || "小芽的公益小队";
    state.team = {
      joined: true, id: "team-self", name, emblem, color: "#7d9b75", level: 1, rank: 86, totalTeams: 86,
      motto: "从一件小事开始，和朋友一起把它做完。",
      members: [{ name: "小芽", role: "发起人", avatar: "芽", color: "#f3d498", online: true }],
      contributions: { online: 0, offline: 0, donation: 0 },
      challenge: { title: "7 天儿童阅读支持挑战", desc: "每位成员完成 1 次有效阅读行动，小队一起点亮 7 天。", current: 0, target: 5, unit: "次有效行动", reward: "共同解锁「小队树屋」" },
      facility: { name: "小队树屋", current: 0, target: 6, desc: "完成挑战后，树屋会多一盏夜灯和一层可以看星星的小平台。" },
      projectId: "reading-corner", recent: [{ date: "刚刚", text: "你创建了这支小队。邀请朋友，一起完成第一个挑战。", icon: "i-sparkle" }]
    };
    save(); closeModal(); setView("team"); renderAll();
    toast("小队创建好了。邀请朋友一起加入吧。", "i-users");
  });
}

function openDiscoverTeams() {
  openModal(`<div class="modal-head"><div><p class="modal-kicker">发现小队 · 按兴趣和地区</p><h2 id="modalTitle">找到一支<br><em>气味相投的小队。</em></h2></div><button class="round-close" type="button" data-close-modal>${ico("i-close")}</button></div>
    <div class="modal-body">
      <p style="font-size:10.5px;line-height:1.75;color:var(--ink-3)">公开小队可以按公益方向和所在区加入。演示版中的小队、人数和贡献均为示例数据。</p>
      <div class="public-team-list">${PUBLIC_TEAMS.map((t) => `<div class="public-team-row"><span class="team-emblem sm" style="--team-color:${t.color}">${t.emblem}</span><div><b>${esc(t.name)}</b><span>${esc(t.focus)} · ${esc(t.location)}</span><em>${t.members} 位成员 · Lv.${t.level}</em></div><button class="btn btn-soft btn-sm" type="button" data-join-team="${t.id}">加入</button></div>`).join("")}</div>
      <button class="btn btn-ghost btn-wide" type="button" data-team-create>创建自己的小队</button>
      <p class="modal-note">正式版本会在加入前展示小队规则、公益方向和成员授权范围。</p>
    </div>`, "modal-narrow");
}

function joinPublicTeam(teamId) {
  const t = PUBLIC_TEAMS.find((x) => x.id === teamId);
  if (!t) return;
  state.team = {
    joined: true, id: t.id, name: t.name, emblem: t.emblem, color: t.color, level: t.level, rank: 12, totalTeams: 86,
    motto: t.focus,
    members: [
      { name: "小芽", role: "新成员", avatar: "芽", color: "#f3d498", online: true },
      { name: "阿栗", role: "发起人", avatar: "栗", color: "#d8c7a8", online: true },
      { name: "木木", role: "志愿者", avatar: "木", color: "#b8cfb2", online: false }
    ],
    contributions: { online: 14, offline: 8, donation: 800 },
    challenge: { title: "7 天儿童阅读支持挑战", desc: "每位成员完成 1 次有效阅读行动，小队一起点亮 7 天。", current: 2, target: 5, unit: "次有效行动", reward: "共同解锁「小队树屋」" },
    facility: { name: "小队树屋", current: 2, target: 6, desc: "和队友一起把树屋建起来。" },
    projectId: "reading-corner",
    recent: [{ date: "刚刚", text: `你加入了「${t.name}」。`, icon: "i-users" }]
  };
  save(); closeModal(); setView("team"); renderAll();
  toast(`已加入「${t.name}」（演示）`, "i-users");
}

function waterTeamGarden() {
  if (!state.team?.joined) return;
  if (state.team.facility.current < state.team.facility.target) {
    state.team.facility.current += 1;
    save(); renderTeam(); spawnPetals(14);
    toast("给小队树屋浇了水。完成挑战会解锁更多装饰。", "i-water");
  } else {
    toast("小队树屋已经长成啦，正在等下一个挑战。", "i-sparkle");
  }
}

/* ------------------------------------------------------------------
   My profile
   ------------------------------------------------------------------ */
function achievementUnlocked(a) {
  if (a.type === "online") return adoptedCount() >= a.need;
  if (a.type === "offline") return state.user.offlineVerified >= a.need;
  if (a.type === "team") return state.team?.joined ? 1 : 0 >= a.need;
  if (a.type === "garden") return Object.values(state.garden.harvested || {}).reduce((a, b) => a + b, 0) >= a.need;
  if (a.type === "streak") return state.user.streak >= a.need;
  return false;
}
function adoptedCount() { return Object.values(state.reviews).filter((r) => r.status === "adopted").length; }
function reviewingCount() { return Object.values(state.reviews).filter((r) => r.status === "reviewing").length; }
function verifiedOfflineText() { return `${state.user.offlineVerified} 次 · ${state.user.offlineHours} 小时`; }

function renderMe() {
  const host = $("#mePage");
  if (!host) return;
  const reviews = Object.entries(state.reviews)
    .map(([id, r]) => ({ id, ...r, task: TASK_BY_ID[id] }))
    .filter((r) => r.task)
    .sort((a, b) => String(b.submittedAt || "").localeCompare(String(a.submittedAt || "")));
  const adopted = adoptedCount();
  const reviewing = reviewingCount();
  const achievements = ACHIEVEMENTS.map((a) => ({ ...a, unlocked: achievementUnlocked(a) }));
  const supportedIds = [...new Set([
    ...reviews.filter((r) => r.projectId).map((r) => r.projectId),
    state.team?.projectId
  ].filter(Boolean))].slice(0, 4);
  const supported = supportedIds.map((id) => PROJECT_BY_ID[id]).filter(Boolean);
  const team = state.team;
  host.innerHTML = `<div class="me-hero">
    <div class="me-profile">
      <span class="me-avatar">芽<i class="online-dot"></i></span>
      <div><p class="eyebrow"><span class="eyebrow-line"></span> 深圳 · 小芽的公益档案</p><h1>小芽，<br><em>把善意种成了日常。</em></h1><p>“不着急做很大的事。先认真做完眼前这一件。”</p><div class="me-tags"><span>${ico("i-flame")} 连续参与 ${state.user.streak} 天</span><span>${ico("i-garden")} 家园 Lv.${state.user.level}</span><span>${ico("i-users")} ${team?.joined ? esc(team.name) : "还没有加入小队"}</span></div></div>
    </div>
    <div class="me-summary-card">
      <span class="eyebrow" style="color:rgba(255,250,240,.5)">我的公益痕迹</span>
      <div class="me-summary-main"><strong>${adopted}</strong><span>份成果被机构采纳</span></div>
      <div class="me-summary-grid"><div><b>${reviewing}</b><span>份审核中</span></div><div><b>${state.user.offlineVerified}</b><span>次线下服务核验</span></div><div><b>${state.user.redflowers}</b><span>朵小红花（模拟）</span></div></div>
      <button class="me-redflower-row" type="button" data-action="redflower">${ico("i-redflower")} 腾讯公益小红花 · 待正式接入 ${ico("i-arrow")}</button>
    </div>
  </div>

  <div class="me-contribution-grid">
    <div class="me-contribution-card online"><span class="me-contrib-icon">${ico("i-check")}</span><span>线上公益成果</span><b>${adopted}<small>份</small></b><p>已被公益机构采纳</p><em>不是所有提交都会自动算作贡献</em></div>
    <div class="me-contribution-card offline"><span class="me-contrib-icon">${ico("i-calendar")}</span><span>线下志愿服务</span><b>${state.user.offlineVerified}<small>次</small></b><p>${verifiedOfflineText()}已完成核验</p><em>需现场签到 + 机构确认</em></div>
    <div class="me-contribution-card donation"><span class="me-contrib-icon">${ico("i-heart")}</span><span>官方公益捐赠</span><b>${state.user.donationVerified ? `¥${fmt(state.user.donationVerified)}` : "未绑定"}</b><p>腾讯公益官方记录</p><em>正式接入后可同步</em></div>
    <button class="me-contribution-card redflower" type="button" data-action="redflower"><span class="me-contrib-icon">${ico("i-redflower")}</span><span>小红花</span><b>${state.user.redflowers}<small>朵</small></b><p>公益参与体验值</p><em>不代表真实小红花余额 · 待正式接入</em></button>
  </div>

    <div class="me-reward-strip">
    <span class="me-reward-label">${ico("i-garden")} 家园回声</span>
    <div><b>${fmt(state.user.coins)}</b><em>金币</em></div>
    <div><b>${seedTotal()}</b><em>种子</em></div>
    <div><b>${fmt(state.user.materials)}</b><em>建筑材料</em></div>
    <div><b>Lv.${state.user.level}</b><em>家园等级</em></div>
    <p>只用于虚拟家园，不会变成真实公益金额</p>
  </div>
  <div class="me-grid">
    <section class="me-reviews-card">
      <div class="card-head"><div><p class="eyebrow">我的提交</p><h2>任务审核记录</h2></div><span class="me-review-summary">${adopted} 已采纳 · ${reviewing} 审核中</span></div>
      <div class="me-review-list">${reviews.map((r) => `<button class="me-review-row" type="button" data-review-task="${r.id}">
        <span class="me-review-icon ${statusClass(r.status)}">${ico(r.status === "adopted" ? "i-check" : r.status === "reviewing" ? "i-sparkle" : "i-info")}</span>
        <div><b>${esc(r.title || r.task.title)}</b><span>${esc(PROJECT_BY_ID[r.projectId]?.short || r.task.org)} · ${esc(prettyDate((r.submittedAt || "").slice(0,10)))}</span><em>${r.status === "adopted" ? esc(r.reviewNote || "已由机构确认采纳") : r.status === "reviewing" ? "机构正在核对成果" : "需要修改后重新提交"}</em></div>
        <span class="status-chip ${statusClass(r.status)}">${esc(taskStatusLabel(r.status))}</span>
        ${ico("i-arrow")}
      </button>`).join("")}</div>
      <p class="me-card-note">${ico("i-info")} 只有状态为「已被机构采纳」的线上成果，才会被计入项目真实进度和线下/线上贡献统计。</p>
    </section>
    <aside class="me-projects-card">
      <div class="card-head"><div><p class="eyebrow">我支持的公益项目</p><h2>正在发生的改变</h2></div></div>
      <div class="project-list">${supported.map((p) => `<button class="project-mini" type="button" data-project-open="${p.id}">
        <span class="project-mini-art" style="--mini-bg:${p.type === "education" ? "#e5ecd7" : p.type === "elder" ? "#f2e2c3" : "#dbe9e1"};--mini-ink:${p.type === "education" ? "#4f7353" : p.type === "elder" ? "#936f43" : "#4d746a"}">${ico(p.icon)}</span>
        <div><b>${esc(p.name)}</b><span>${esc(p.statusText)}</span></div>
        <span class="mini-progress"><i style="width:${projectPct(p.id, "online")}%"></i></span>
      </button>`).join("") || `<p class="project-empty">完成一次线上行动后，会在这里看到你支持的项目。</p>`}</div>
      <div class="me-team-mini"><div class="me-team-mini-head"><span class="team-emblem sm" style="--team-color:${team?.color || "#7d9b75"}">${esc(team?.emblem || "阅")}</span><div><b>${esc(team?.name || "还没有加入小队")}</b><span>${team?.joined ? `${team.members.length} 位成员 · 本周挑战 ${team.challenge.current}/${team.challenge.target}` : "邀请朋友一起做公益"}</span></div></div><button class="btn btn-ghost btn-sm btn-wide" type="button" data-view="team">${team?.joined ? "回到小队" : "加入小队"} ${ico("i-arrow")}</button></div>
    </aside>
  </div>

  <section class="me-achievements">
    <div class="card-head"><div><p class="eyebrow">成就徽章</p><h2>那些认真留下的痕迹</h2></div><span class="me-achievement-count">${achievements.filter((a) => a.unlocked).length} / ${achievements.length} 已解锁</span></div>
    <div class="achievement-grid">${achievements.map((a) => `<div class="achievement ${a.unlocked ? "is-unlocked" : ""}"><span class="achievement-icon">${ico(a.icon)}</span><div><b>${esc(a.title)}</b><p>${esc(a.desc)}</p><em>${a.unlocked ? "已解锁" : "继续参与"}</em></div></div>`).join("")}</div>
  </section>

  <div class="me-bottom-grid">
    <section class="me-week-card"><div class="card-head"><div><p class="eyebrow">本周公益总结</p><h2>一点点，也算数</h2></div><span class="week-label">第 49 周</span></div><div class="week-stats"><div><b>${adopted}</b><span>累计成果被采纳</span></div><div><b>${state.user.streak}</b><span>天连续参与</span></div><div><b>${supported.length}</b><span>个支持项目</span></div></div><p>${ico("i-sparkle")} 你和 ${team?.members.length || 1} 位队友一起，正在支持「${esc(PROJECT_BY_ID[team?.projectId || "reading-corner"]?.name || "社区公益项目")}」。不需要每天捐款，也不需要每天打卡；有空的时候，做一件真的事就好。</p></section>
    <section class="me-trust-card"><span class="me-trust-icon">${ico("i-shield")}</span><h2>边界，比好看更重要</h2><p>虚拟家园和公益贡献是两套系统。金币、种子、家园等级不会改变现实项目；线上成果必须被机构采纳，线下服务必须现场核验，捐赠必须通过腾讯公益官方渠道。</p><button class="btn btn-ghost btn-sm" type="button" data-action="trust">完整数据说明 ${ico("i-arrow")}</button></section>
  </div>
  <p class="me-footnote">${ico("i-info")} 当前所有项目、机构、金额、志愿者、照片与来信均为演示数据。小红花为待正式接入的模拟体验；本演示不提供真实捐款、支付或筹款能力。</p>`;
  updateHeader();
}


/* ------------------------------------------------------------------
   Shenzhen city map
   ------------------------------------------------------------------ */
const DISTRICT_COLORS = {
  nanshan: "#dfe8d2", futian: "#ece2cc", luohu: "#e4d9c4", baoan: "#e6ddc7",
  longgang: "#dce5d1", yantian: "#d8e6de", dapeng: "#d5e4d6", guangming: "#e3e4cc",
  longhua: "#e6dac5", pingshan: "#dbe2cf"
};
const PROJECT_COLORS = {
  education: "#6d9475", elder: "#c99f54", environment: "#5d938a",
  community: "#9a7f60", accessibility: "#88769b", donation: "#cf7c5f"
};
let cityMapTransform = { x: 0, y: 0, scale: 1, baseScale: 1, min: .3, max: 2.4 };
let cityMapDrag = null;
let cityMapMoved = false;
let cityMapInitialized = false;
let mobileCityPanelDismissed = false;

function buildShenzhenMapSVG() {
  const districtPaths = DISTRICTS.map((d) => `<path class="district-shape" data-district="${d.id}" d="${d.path}" fill="${DISTRICT_COLORS[d.id] || "#e5dcc8"}" fill-opacity=".86" stroke="#b8ab90" stroke-width="1.5"/>`).join("");
  const blocks = [
    urbanBlocks(298, 480, 4, 3, 17, { bw: 27, bh: 18 }),
    urbanBlocks(520, 270, 3, 2, 33, { bw: 24, bh: 16 }),
    urbanBlocks(720, 330, 3, 3, 48, { bw: 24, bh: 16 }),
    urbanBlocks(960, 390, 4, 3, 71, { bw: 24, bh: 16 }),
    urbanBlocks(1240, 420, 3, 2, 22, { bw: 23, bh: 15 }),
    urbanBlocks(1370, 650, 3, 2, 56, { bw: 22, bh: 15 }),
    urbanBlocks(1080, 610, 3, 2, 83, { bw: 23, bh: 15 }),
    urbanBlocks(990, 630, 2, 2, 11, { bw: 24, bh: 16 }),
    urbanBlocks(860, 610, 2, 2, 37, { bw: 23, bh: 15 }),
    urbanBlocks(650, 620, 3, 2, 91, { bw: 24, bh: 16 })
  ].join("");
  const trees = [
    [210, 340, 1.05], [240, 360, .65], [390, 240, .72], [470, 220, .58],
    [590, 310, .7], [660, 220, .65], [860, 300, .8], [1080, 330, .7],
    [1200, 300, .6], [1320, 500, .8], [1420, 600, .7], [1130, 690, .55],
    [930, 705, .7], [780, 700, .55], [470, 700, .6], [330, 690, .55],
    [140, 600, .7], [1220, 720, .5], [1420, 760, .55], [1040, 720, .45]
  ].map(([x, y, s]) => mapTree(x, y, s, "#7d9d6e")).join("");

  return `<svg viewBox="0 0 1600 1150" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="深圳公益需求示意地图，包含十个行政区与公益项目地点">
    <defs>
      <linearGradient id="szWater" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8d9d4"/><stop offset=".55" stop-color="#a9d1ce"/><stop offset="1" stop-color="#94c3c0"/></linearGradient>
      <linearGradient id="szLand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eee5d0"/><stop offset="1" stop-color="#e3d8c0"/></linearGradient>
      <linearGradient id="szHill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a7c18c"/><stop offset="1" stop-color="#88a677"/></linearGradient>
      <filter id="szSoft"><feGaussianBlur stdDeviation="7"/></filter>
    </defs>
    <rect width="1600" height="1150" fill="url(#szWater)"/>
    <rect width="1600" height="1150" fill="url(#waterRipple)" opacity=".6"/>
    <g fill="#eef8f1" opacity=".28">
      <path d="M130 870c28-5 48 7 71 2M560 930c26-5 44 4 66-1M1290 900c22-4 39 4 58 1"/>
      <path d="M260 1030c21-4 34 5 50 2M1430 1010c18-3 30 3 45 0"/>
    </g>

    <!-- Shenzhen land -->
    <path d="M 80 260 C 190 140 340 90 520 150 C 650 90 780 130 900 90 C 1080 50 1260 100 1380 200 L 1510 360 L 1510 560 C 1450 610 1450 700 1360 750 L 1290 840 C 1200 870 1130 810 1080 770 C 990 720 920 760 830 740 C 740 720 710 700 650 730 C 560 780 470 760 390 720 C 300 680 200 670 140 600 C 90 540 60 400 80 260Z" fill="url(#szLand)" stroke="#c8bca1" stroke-width="2"/>
    <g>${districtPaths}</g>

    <!-- mountains and reservoirs -->
    <g opacity=".9">
      <path d="M 240 390c43-48 95-62 145-35 35 19 54 55 36 86-22 38-77 48-128 31-46-16-76-48-53-82Z" fill="url(#szHill)" opacity=".58"/>
      <path d="M 618 507c55-59 124-74 183-38 44 27 62 70 32 106-36 44-107 49-160 22-46-23-78-58-55-90Z" fill="url(#szHill)" opacity=".62"/>
      <path d="M 948 478c56-62 127-68 180-30 39 28 52 70 22 103-37 40-99 44-148 20-43-21-73-57-54-93Z" fill="url(#szHill)" opacity=".58"/>
      <path d="M 1178 550c55-70 137-78 194-37 44 31 56 83 23 119-42 46-115 46-169 17-44-24-71-64-48-99Z" fill="url(#szHill)" opacity=".62"/>
      <path d="M 1310 665c43-55 104-61 146-24 31 27 35 65 9 93-31 34-82 32-117 12-33-19-53-49-38-81Z" fill="url(#szHill)" opacity=".52"/>
      <g fill="none" stroke="#f0f3dc" stroke-width="1.1" opacity=".36">
        <path d="M278 400c20 15 37 31 51 52M650 519c21 19 43 32 69 39M990 500c23 15 43 30 61 47M1210 580c26 14 47 30 68 54"/>
      </g>
      <text x="318" y="448" font-size="9" fill="#56745c" letter-spacing="3" font-family="'Songti SC',serif" opacity=".68">凤凰山</text>
      <text x="700" y="560" font-size="9" fill="#56745c" letter-spacing="3" font-family="'Songti SC',serif" opacity=".68">塘朗山</text>
      <text x="1016" y="530" font-size="9" fill="#56745c" letter-spacing="3" font-family="'Songti SC',serif" opacity=".68">梧桐山</text>
      <text x="1300" y="640" font-size="8" fill="#56745c" letter-spacing="2" font-family="'Songti SC',serif" opacity=".62">七娘山</text>
    </g>

    <!-- waterways & bays -->
    <path d="M 60 780C 150 800 230 798 310 780 380 764 430 770 480 740 530 710 570 700 620 720 680 745 720 760 780 750 850 738 900 760 960 775 1020 790 1070 775 1110 740 1150 706 1210 700 1270 735 1320 764 1370 770 1450 742 1470 735 1490 735 1510 745L 1510 1150 60 1150Z" fill="url(#szWater)" stroke="#d6e8df" stroke-width="2"/>
    <path d="M 480 741c40 28 68 65 66 103-2 49-52 76-104 64-51-11-83-52-73-93 7-30 36-56 111-74Z" fill="url(#szWater)" opacity=".9"/>
    <path d="M 1110 742c35-28 81-35 124-15 32 15 50 41 53 67-47 25-119 25-158-4-16-12-24-29-19-48Z" fill="url(#szWater)" opacity=".85"/>
    <g fill="none" stroke="#eff8f1" stroke-width="1.3" opacity=".55">
      <path d="M 130 850c27-5 47 5 69 2M580 900c18-4 33 3 49 0M1290 870c22-4 38 4 58 0"/>
      <path d="M 760 1030c22-5 38 4 57 1M1180 1050c18-4 33 3 51 0"/>
    </g>
    <text x="760" y="842" font-size="16" fill="#4f7f78" font-family="'Songti SC',serif" letter-spacing="9" opacity=".7" text-anchor="middle">深圳湾</text>
    <text x="1240" y="842" font-size="14" fill="#4f7f78" font-family="'Songti SC',serif" letter-spacing="7" opacity=".65" text-anchor="middle">大鹏湾</text>
    <text x="190" y="980" font-size="13" fill="#4f7f78" font-family="'Songti SC',serif" letter-spacing="8" opacity=".55" text-anchor="middle">珠江口</text>
    <text x="860" y="1095" font-size="12" fill="#4f7f78" font-family="'Songti SC',serif" letter-spacing="8" opacity=".5" text-anchor="middle">香港</text>

    <!-- urban texture -->
    <g opacity=".82">${blocks}</g>
    <g>${trees}</g>

    <!-- roads -->
    <g fill="none" stroke-linecap="round">
      <g stroke="#c7baa0" stroke-width="9" opacity=".5">
        <path d="M 125 470C 280 450 385 470 500 480 645 492 760 470 885 468 1010 466 1150 480 1290 500 1380 514 1440 540 1490 575"/>
        <path d="M 250 210C 300 320 300 430 300 540 300 620 250 680 220 740"/>
        <path d="M 615 190C 610 300 655 385 700 460 750 540 760 640 730 720"/>
        <path d="M 985 155C 950 265 965 385 1000 470 1040 560 1045 650 1020 740"/>
        <path d="M 1250 210C 1210 320 1230 420 1270 500 1310 580 1350 640 1410 720"/>
      </g>
      <g stroke="#f7f0dd" stroke-width="6" opacity=".92">
        <path d="M 125 470C 280 450 385 470 500 480 645 492 760 470 885 468 1010 466 1150 480 1290 500 1380 514 1440 540 1490 575"/>
        <path d="M 250 210C 300 320 300 430 300 540 300 620 250 680 220 740"/>
        <path d="M 615 190C 610 300 655 385 700 460 750 540 760 640 730 720"/>
        <path d="M 985 155C 950 265 965 385 1000 470 1040 560 1045 650 1020 740"/>
        <path d="M 1250 210C 1210 320 1230 420 1270 500 1310 580 1350 640 1410 720"/>
      </g>
      <g stroke="#d9caaa" stroke-width="1" stroke-dasharray="3 9" opacity=".7">
        <path d="M 125 470C 280 450 385 470 500 480 645 492 760 470 885 468 1010 466 1150 480 1290 500 1380 514 1440 540 1490 575"/>
        <path d="M 250 210C 300 320 300 430 300 540 300 620 250 680 220 740"/>
        <path d="M 615 190C 610 300 655 385 700 460 750 540 760 640 730 720"/>
      </g>
    </g>

    <!-- rail -->
    <g fill="none" stroke-linecap="round">
      <path d="M 185 650C 320 610 455 620 585 640 710 660 850 640 980 660 1100 678 1200 690 1320 665" stroke="#cc826d" stroke-width="3" opacity=".72"/>
      <path d="M 420 300C 585 335 730 350 875 375 1030 400 1180 405 1330 440" stroke="#6c9d98" stroke-width="2.7" opacity=".7"/>
      <path d="M 730 300C 720 430 740 555 760 685" stroke="#d4ab5a" stroke-width="2.4" opacity=".65" stroke-dasharray="1 0"/>
      <g fill="#faf5e9" stroke="#bfae90" stroke-width="1.2">
        <circle cx="185" cy="650" r="4"/><circle cx="430" cy="623" r="4"/><circle cx="585" cy="640" r="4"/><circle cx="760" cy="650" r="4"/><circle cx="980" cy="660" r="4"/><circle cx="1180" cy="681" r="4"/>
        <circle cx="585" cy="335" r="3.7"/><circle cx="875" cy="375" r="3.7"/><circle cx="1080" cy="400" r="3.7"/>
      </g>
    </g>

    <!-- district labels -->
    ${DISTRICTS.map((d) => mapLabel(d.label.x, d.label.y, d.name, 12, { ls: 4, opacity: .82 })).join("")}
    <g font-family="'Songti SC',serif" fill="#7a7c68" opacity=".55">
      <text x="145" y="310" font-size="7" letter-spacing="3">宝安国际机场</text>
      <text x="670" y="710" font-size="7" letter-spacing="2">深圳湾口岸</text>
      <text x="1180" y="510" font-size="7" letter-spacing="2">莲塘口岸</text>
      <text x="1000" y="280" font-size="7" letter-spacing="2">龙岗河</text>
    </g>
    <g transform="translate(1496 1040)" opacity=".6">
      <circle r="29" fill="rgba(250,245,232,.5)" stroke="#ac9e83" stroke-width=".8"/>
      <path d="M0 -21 5 -3 0 2-5-3Z" fill="#b57658"/><path d="M0 21 5 3 0-2-5 3Z" fill="#9ca88e"/>
      <text y="-34" text-anchor="middle" font-size="7" fill="#7d7b65" letter-spacing="2">北</text>
    </g>
    <rect width="1600" height="1150" fill="url(#mapGrain)" opacity=".65"/>
    <g opacity=".58">
      <text x="48" y="1110" font-size="7.5" letter-spacing="3" fill="#7f8069" font-family="'Songti SC',serif">CITY BLOOM · 深圳公益需求示意地图</text>
      <text x="48" y="1124" font-size="6.5" letter-spacing="2" fill="#8c8d76" font-family="'Songti SC',serif">区域轮廓与项目地点为演示示意，非真实地理数据</text>
    </g>
  </svg>`;
}

function initCityMap() {
  const world = $("#mapWorld");
  if (!world) return;
  world.innerHTML = buildShenzhenMapSVG() + `<div class="map-pins" id="cityPins"></div>`;
  renderCityPins();
  renderDistrictPanel();
  renderDailyRec();
  bindCityMap();
  cityMapInitialized = true;
}

function visibleCityProjects() {
  const q = state.cityMap.query.trim().toLowerCase();
  return PROJECTS.filter((p) => {
    if (state.cityMap.type !== "all" && p.type !== state.cityMap.type) return false;
    if (state.cityMap.onlineOnly && !(p.taskIds || []).some((id) => TASK_BY_ID[id]?.mode === "online")) return false;
    if (!q) return true;
    const hay = [p.name, p.short, p.org, p.need, p.story, DISTRICT_BY_ID[p.district]?.name, ...(p.taskIds || []).map((id) => TASK_BY_ID[id]?.title)].join(" ").toLowerCase();
    return hay.includes(q);
  });
}

function renderCityPins() {
  const host = $("#cityPins");
  if (!host) return;
  const projects = visibleCityProjects();
  host.innerHTML = projects.map((p) => {
    const pct = Math.round(projectPct(p.id, "online"));
    const color = PROJECT_COLORS[p.type] || "#6d9475";
    return `<button class="map-pin city-project-pin" type="button" data-project="${p.id}" style="left:${p.x}px;top:${p.y}px;--pin-color:${color}" aria-label="${esc(p.name)}，${esc(DISTRICT_BY_ID[p.district]?.name || "")}，${esc(p.typeLabel)}，点击查看项目">
      <span class="pin-halo" aria-hidden="true"></span>
      <span class="pin-body">${ico(p.icon)}</span>
      <span class="pin-dot" aria-hidden="true"></span>
      <span class="pin-label"><b>${esc(p.short)}</b><em>${esc(p.typeLabel)} · ${pct}%</em></span>
    </button>`;
  }).join("");
  const count = $("#mapResultCount");
  if (count) count.innerHTML = `<b>${projects.length}</b> 个${state.cityMap.onlineOnly ? "可线上参与的" : ""}公益项目`;
  const empty = $("#mapEmptyHint");
  if (!projects.length) {
    if (!empty) {
      const hint = document.createElement("div");
      hint.id = "mapEmptyHint";
      hint.className = "map-empty-hint";
      hint.innerHTML = `${ico("i-search")}<h4>暂时没有匹配的项目</h4><p>换一个区域或类别，或者关闭「只看可线上参与」。</p>`;
      $("#mapCanvas")?.appendChild(hint);
    }
  } else empty?.remove();
}

function districtProjects(districtId) { return PROJECTS.filter((p) => p.district === districtId); }

function renderDistrictPanel() {
  const host = $("#missionPanel");
  if (!host) return;
  const d = DISTRICT_BY_ID[state.cityMap.selectedDistrictId] || DISTRICTS[0];
  const projects = districtProjects(d.id);
  const onlineTasks = projects.flatMap((p) => (p.taskIds || []).map((id) => TASK_BY_ID[id])).filter((t) => t?.mode === "online");
  const activities = projects.flatMap((p) => (p.activityIds || []).map((id) => ACTIVITY_BY_ID[id])).filter(Boolean);
  host.classList.toggle("is-collapsed", Boolean(state.cityMap.panelCollapsed || (window.innerWidth <= 760 && mobileCityPanelDismissed)));
  host.innerHTML = `<button class="mission-handle" type="button" data-panel-toggle aria-label="展开或收起区域详情"></button>
    <button class="mission-close" type="button" data-panel-close aria-label="关闭区域详情">${ico("i-close")}</button>
    <div class="mission-scroll">
      <div class="district-hero" style="--district-color:${PROJECT_COLORS[projects[0]?.type] || "#6d9475"}">
        <span class="district-hero-orbit"></span>
        <span class="district-hero-tag">深圳 · ${esc(d.name)}</span>
        <span class="district-hero-name">${esc(d.name)}</span>
        <span class="district-hero-caption">${projects.length} 个公益项目正在发生</span>
      </div>
      <div class="mission-body district-body">
        <p class="mission-kicker">${ico("i-pin")} 深圳 · ${esc(d.name)} <span class="verified">${ico("i-check")} 演示地图</span></p>
        <h2 class="mission-title">这里的需要，<br><em>正在发生。</em></h2>
        <p class="district-summary">${esc(d.summary)}</p>
        <div class="district-stats">
          <div><b>${projects.length}</b><span>公益项目</span></div>
          <div><b>${onlineTasks.length}</b><span>线上任务</span></div>
          <div><b>${activities.length}</b><span>线下活动</span></div>
        </div>
        <div class="district-needs">
          <h4>${ico("i-heart")} 当前需要帮助的群体</h4>
          <div class="need-chips">${d.groups.map((g) => `<span>${esc(g)}</span>`).join("")}</div>
        </div>
        <div class="district-projects">
          <div class="district-section-head"><h4>推荐公益项目</h4><span>${projects.length} 个</span></div>
          ${projects.map((p) => `<button class="district-project-row" type="button" data-project="${p.id}">
            <span class="district-project-icon" style="--proj-color:${PROJECT_COLORS[p.type] || "#6d9475"}">${ico(p.icon)}</span>
            <span class="district-project-copy"><b>${esc(p.name)}</b><em>${esc(p.statusText)} · ${esc(p.beneficiaries)}</em></span>
            <span class="district-project-pct">${Math.round(projectPct(p.id, "online"))}%</span>
            ${ico("i-arrow")}
          </button>`).join("")}
        </div>
        <div class="district-recent">
          <h4>${ico("i-sparkle")} 区域近期进展</h4>
          <p>${esc(d.recent)}</p>
          <span>演示数据 · 最近的线下活动：${esc(d.activity)}</span>
        </div>
        <button class="mission-cta" type="button" data-open-city-project="${projects[0]?.id || "reading-corner"}">看看第一个项目 ${ico("i-arrow")}</button>
        <p class="mission-smallnote">行政区轮廓、项目地点、机构与需求均为演示示意，正式版本可替换为腾讯地图与真实项目数据。</p>
      </div>
    </div>`;
}

function renderDailyRec() {
  const host = $("#dailyRecCard");
  if (!host) return;
  const task = TASKS.find((t) => t.mode === "online" && !reviewFor(t.id)) || TASKS.find((t) => t.mode === "online" && reviewFor(t.id)?.status === "revision");
  if (!task) {
    host.innerHTML = `<div class="daily-rec-head">${ico("i-check")} 今天的推荐已完成</div><p>去看看你的小队或菜地吧。</p>`;
    return;
  }
  host.innerHTML = `<div class="daily-rec-head"><span>${ico("i-sparkle")} 今日推荐 · ${task.minutes} 分钟</span><em>小公益，也算数</em></div>
    <h3>${esc(task.title)}</h3>
    <p>${esc(task.org)} · ${esc(DISTRICT_BY_ID[task.district]?.name || "")}</p>
    <div class="daily-rec-foot"><span>${renderRewardMinis(task)}</span><button type="button" data-task="${task.id}">去看看 ${ico("i-arrow")}</button></div>`;
  updateCityPulse();
}

function updateCityPulse() {
  const el = $("#cityPulse");
  if (!el) return;
  const online = PROJECTS.reduce((sum, p) => sum + projectValue(p.id, "online"), 0);
  const teams = PROJECTS.reduce((sum, p) => sum + (p.teamCount || 0), 0);
  el.innerHTML = `<span><b>1,284</b> 人本周参与</span><i></i><span><b>${teams}</b> 支小队在行动</span><i></i><span><b>${PROJECTS.length}</b> 个公益需求</span>`;
}

function fitCityMap() {
  const canvas = $("#mapCanvas");
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const w = 1600, h = 1150;
  const scale = Math.max(rect.width / w, rect.height / h) * 1.01;
  cityMapTransform.scale = clamp(scale, .25, 2.2);
  cityMapTransform.baseScale = cityMapTransform.scale;
  cityMapTransform.min = cityMapTransform.scale * .72;
  cityMapTransform.max = Math.max(2.2, cityMapTransform.scale * 2.7);
  const gutter = window.innerWidth > 980 ? 370 : 0;
  const visibleWidth = Math.max(300, rect.width - gutter);
  cityMapTransform.x = (visibleWidth - w * cityMapTransform.scale) / 2;
  cityMapTransform.y = (rect.height - h * cityMapTransform.scale) / 2 + 46;
  clampCityMap();
  applyCityMapTransform();
}

function clampCityMap() {
  const canvas = $("#mapCanvas");
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const w = 1600 * cityMapTransform.scale;
  const h = 1150 * cityMapTransform.scale;
  const pad = 60;
  if (w <= rect.width) cityMapTransform.x = (rect.width - w) / 2;
  else cityMapTransform.x = clamp(cityMapTransform.x, rect.width - w - pad, pad);
  if (h <= rect.height) cityMapTransform.y = (rect.height - h) / 2;
  else cityMapTransform.y = clamp(cityMapTransform.y, rect.height - h - pad, pad);
}

function applyCityMapTransform() {
  const world = $("#mapWorld");
  if (!world) return;
  world.style.transform = `translate3d(${cityMapTransform.x}px, ${cityMapTransform.y}px, 0) scale(${cityMapTransform.scale})`;
  const base = cityMapTransform.baseScale || cityMapTransform.scale || 1;
  if ($("#zoomLabel")) $("#zoomLabel").textContent = `${Math.round((cityMapTransform.scale / base) * 100)}%`;
}

function zoomCityMap(factor, originX, originY) {
  const canvas = $("#mapCanvas");
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const px = originX ?? rect.width / 2;
  const py = originY ?? rect.height / 2;
  const old = cityMapTransform.scale;
  const next = clamp(old * factor, cityMapTransform.min || .3, cityMapTransform.max || 2.4);
  if (Math.abs(next - old) < .0001) return;
  const wx = (px - cityMapTransform.x) / old;
  const wy = (py - cityMapTransform.y) / old;
  cityMapTransform.scale = next;
  cityMapTransform.x = px - wx * next;
  cityMapTransform.y = py - wy * next;
  clampCityMap();
  applyCityMapTransform();
}

function selectDistrict(id) {
  const d = DISTRICT_BY_ID[id];
  if (!d) return;
  state.cityMap.selectedDistrictId = id;
  state.cityMap.panelCollapsed = false;
  mobileCityPanelDismissed = false;
  $$(".district-shape").forEach((el) => el.classList.toggle("is-selected", el.dataset.district === id));
  save();
  renderDistrictPanel();
  const p = projectsInDistrict(id)[0];
  if (p) focusCityMapOn(p.x, p.y - 80);
}

function projectsInDistrict(id) { return PROJECTS.filter((p) => p.district === id); }

function focusCityMapOn(x, y, zoom = 1.08) {
  const canvas = $("#mapCanvas");
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const scale = clamp(Math.max(rect.width / 1600, rect.height / 1150) * zoom, cityMapTransform.min, cityMapTransform.max);
  cityMapTransform.scale = scale;
  const targetX = rect.width * (window.innerWidth < 760 ? .5 : .41);
  const targetY = rect.height * (window.innerWidth < 760 ? .28 : .46);
  cityMapTransform.x = targetX - x * scale;
  cityMapTransform.y = targetY - y * scale;
  clampCityMap();
  applyCityMapTransform();
}

function bindCityMap() {
  const canvas = $("#mapCanvas");
  if (!canvas) return;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (e.target.closest(".map-pin")) return;
    cityMapDrag = { startX: e.clientX, startY: e.clientY, originX: cityMapTransform.x, originY: cityMapTransform.y };
    cityMapMoved = false;
    canvas.classList.add("is-dragging");
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!cityMapDrag) return;
    const dx = e.clientX - cityMapDrag.startX;
    const dy = e.clientY - cityMapDrag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) cityMapMoved = true;
    cityMapTransform.x = cityMapDrag.originX + dx;
    cityMapTransform.y = cityMapDrag.originY + dy;
    clampCityMap();
    applyCityMapTransform();
  });
  const end = (e) => {
    if (!cityMapDrag) return;
    canvas.classList.remove("is-dragging");
    if (canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    cityMapDrag = null;
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    zoomCityMap(Math.exp(-e.deltaY * .0012), e.clientX - rect.left, e.clientY - rect.top);
  }, { passive: false });
  canvas.addEventListener("click", (e) => {
    if (cityMapMoved) { cityMapMoved = false; return; }
    const pin = e.target.closest("[data-project]");
    if (pin) { openProjectDetail(pin.dataset.project); return; }
    const district = e.target.closest("[data-district]");
    if (district) selectDistrict(district.dataset.district);
  });
  $("#zoomIn")?.addEventListener("click", () => zoomCityMap(1.18));
  $("#zoomOut")?.addEventListener("click", () => zoomCityMap(.85));
  $("#missionPanel")?.addEventListener("click", (e) => {
    if (e.target.closest("[data-panel-close]")) {
      state.cityMap.panelCollapsed = true; mobileCityPanelDismissed = true; save();
      $("#missionPanel").classList.add("is-collapsed"); return;
    }
    if (e.target.closest("[data-panel-toggle]")) {
      state.cityMap.panelCollapsed = !state.cityMap.panelCollapsed;
      mobileCityPanelDismissed = state.cityMap.panelCollapsed; save();
      $("#missionPanel").classList.toggle("is-collapsed", state.cityMap.panelCollapsed); return;
    }
    const project = e.target.closest("[data-project]") || e.target.closest("[data-open-city-project]");
    if (project) openProjectDetail(project.dataset.project || project.dataset.openCityProject);
  });
  $("#mapFilterRow")?.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-type]");
    if (!chip) return;
    state.cityMap.type = chip.dataset.type; save();
    $$("#mapFilterRow .filter-chip").forEach((c) => c.classList.toggle("is-active", c === chip));
    renderCityPins();
  });
  $("#onlineToggle")?.addEventListener("click", () => {
    state.cityMap.onlineOnly = !state.cityMap.onlineOnly;
    $("#onlineToggle").setAttribute("aria-pressed", String(state.cityMap.onlineOnly));
    save(); renderCityPins();
  });
  $("#mapSearch")?.addEventListener("input", (e) => {
    state.cityMap.query = e.target.value;
    $("#mapSearchClear").hidden = !state.cityMap.query;
    renderCityPins();
  });
  $("#mapSearchClear")?.addEventListener("click", () => {
    state.cityMap.query = ""; $("#mapSearch").value = ""; $("#mapSearchClear").hidden = true; renderCityPins(); $("#mapSearch").focus();
  });
  window.addEventListener("resize", () => {
    if (cityMapInitialized && $("#view-city")?.classList.contains("is-active")) fitCityMap();
  });
}

function syncCityMapControls() {
  $$("#mapFilterRow .filter-chip").forEach((c) => c.classList.toggle("is-active", c.dataset.type === state.cityMap.type));
  $("#onlineToggle")?.setAttribute("aria-pressed", String(state.cityMap.onlineOnly));
  if ($("#mapSearch")) $("#mapSearch").value = state.cityMap.query;
  if ($("#mapSearchClear")) $("#mapSearchClear").hidden = !state.cityMap.query;
  $$(".district-shape").forEach((el) => el.classList.toggle("is-selected", el.dataset.district === state.cityMap.selectedDistrictId));
}

function setView(view) {
  const allowed = ["city", "team", "home", "garden", "me"];
  if (!allowed.includes(view)) return;
  closeModal();
  closeProfileMenu();
  $$(".view").forEach((el) => el.classList.toggle("is-active", el.id === `view-${view}`));
  const navView = view === "garden" ? "home" : view;
  $$(".mini-nav button").forEach((el) => el.classList.toggle("is-active", el.dataset.view === navView));
  if (view === "city") {
    syncCityMapControls();
    renderCityPins();
    renderDistrictPanel();
    renderDailyRec();
    requestAnimationFrame(() => fitCityMap());
  }
  if (view === "team") renderTeam();
  if (view === "home") renderCity();
  if (view === "garden") renderGarden();
  if (view === "me") renderMe();
  updateHeader();
  window.scrollTo({ top: 0, behavior: view === "team" || view === "me" ? "smooth" : "auto" });
  try { history.replaceState(null, "", `#${view}`); } catch (err) { /* file:// noop */ }
}

function renderAll() {
  renderCity();
  renderTeam();
  renderGarden();
  renderMe();
  if (cityMapInitialized) {
    renderCityPins();
    renderDistrictPanel();
    renderDailyRec();
    updateCityPulse();
  }
  updateHeader();
}

function closeProfileMenu() {
  const menu = $("#profileMenu");
  const btn = $("#avatarBtn");
  if (menu) menu.hidden = true;
  if (btn) btn.setAttribute("aria-expanded", "false");
}
function toggleProfileMenu() {
  const menu = $("#profileMenu");
  const btn = $("#avatarBtn");
  if (!menu || !btn) return;
  const show = menu.hidden;
  menu.hidden = !show;
  btn.setAttribute("aria-expanded", String(show));
}

function openResetModal() {
  openModal(`<div class="confirm-modal">
      <span class="confirm-icon">${ico("i-sparkle")}</span>
      <h2 id="modalTitle">重新开始这段体验？</h2>
      <p>家园、任务提交记录、公益档案、小队和菜地都会被清空。这个动作无法撤销。</p>
      <div class="confirm-actions"><button class="btn btn-ghost" type="button" data-close-modal>先不重置</button><button class="btn btn-clay" type="button" data-reset-confirm>重置演示</button></div>
    </div>`, "modal-narrow");
}

function openResourceInfo(kind) {
  if (kind === "coin") toast("金币用来升级虚拟家园。完成被机构采纳的公益任务或收获植物可以获得。", "i-coin");
  else if (kind === "material") toast("建筑材料用来升级家园空间。被机构采纳的线上任务会给你更多。", "i-material");
}

function handleCommonClick(e) {
  const viewEl = e.target.closest("[data-view]");
  if (viewEl) { e.preventDefault(); setView(viewEl.dataset.view); return true; }
  const taskEl = e.target.closest("[data-task]");
  if (taskEl) { e.preventDefault(); closeProfileMenu(); openTask(taskEl.dataset.task); return true; }
  const actionEl = e.target.closest("[data-action]");
  if (actionEl) {
    const action = actionEl.dataset.action;
    if (action === "open-garden" || action === "go-garden") setView("garden");
    if (action === "redflower") openRedflowerModal();
    if (action === "trust") openTrustModal();
    if (action === "about") openAboutModal();
    if (action === "reset") openResetModal();
    if (action === "help") openCityHelpModal();
    if (action === "coin-info") openResourceInfo("coin");
    if (action === "material-info") openResourceInfo("material");
    if (action === "rf-garden") { closeModal(); setView("home"); }
    return true;
  }
  const projectOpen = e.target.closest("[data-project-open]");
  if (projectOpen) { e.preventDefault(); openProjectDetail(projectOpen.dataset.projectOpen); return true; }
  if (e.target.closest("[data-open-project]")) { openProjectDetail(PROJECT.id); return true; }
  const donate = e.target.closest("[data-donate]");
  if (donate) { openDonationFlow(donate.dataset.donate); return true; }
  const shareProject = e.target.closest("[data-share-project]");
  if (shareProject) { openProjectShare(shareProject.dataset.shareProject); return true; }
  const activity = e.target.closest("[data-activity]");
  if (activity) { openActivitySignup(activity.dataset.activity); return true; }
  const reviewTask = e.target.closest("[data-review-task]");
  if (reviewTask) { const t = TASK_BY_ID[reviewTask.dataset.reviewTask]; if (t) openTaskStatusModal(t); return true; }
  if (e.target.closest("[data-team-invite]")) { openTeamInvite(); return true; }
  if (e.target.closest("[data-team-create]")) { openCreateTeam(); return true; }
  if (e.target.closest("[data-team-discover]")) { openDiscoverTeams(); return true; }
  const joinTeam = e.target.closest("[data-join-team]");
  if (joinTeam) { joinPublicTeam(joinTeam.dataset.joinTeam); return true; }
  const invite = e.target.closest("[data-invite-friend]");
  if (invite) { inviteFriend(invite.dataset.inviteFriend); return true; }
  const social = e.target.closest("[data-social-invite]");
  if (social) { toast(`正式版本将接入${social.dataset.socialInvite}邀请；演示版不会拉起外部应用。`, "i-share"); return true; }
  if (e.target.closest("[data-team-garden]")) { waterTeamGarden(); return true; }
  if (e.target.closest("[data-reset-confirm]")) { resetState(); return true; }
  if (e.target.closest("[data-close-inspector]")) { closeCityInspector(); return true; }
  const upgrade = e.target.closest("[data-upgrade]");
  if (upgrade) { upgradeBuilding(upgrade.dataset.upgrade); return true; }
  const buySeed = e.target.closest("[data-buy-seed]");
  if (buySeed) { buySeedFromShop(buySeed.dataset.buySeed, Number(buySeed.dataset.price)); return true; }
  const tencentInfo = e.target.closest("[data-tencent-info]");
  if (tencentInfo) { openTencentInfoModal(); return true; }
  if (e.target.closest("[data-close-modal]")) { closeModal(); return true; }
  return false;
}

function bindGlobalEvents() {
  const app = $("#app");
  app.addEventListener("click", (e) => {
    if (handleCommonClick(e)) return;
    if (e.target.closest("#avatarBtn")) { e.stopPropagation(); toggleProfileMenu(); return; }
    if (!e.target.closest("#profileMenu")) closeProfileMenu();
  });
  $("#redflowerBtn")?.addEventListener("click", openRedflowerModal);
  $("#coinBtn")?.addEventListener("click", () => openResourceInfo("coin"));
  $("#materialBtn")?.addEventListener("click", () => openResourceInfo("material"));
  $("#cityCenterBtn")?.addEventListener("click", recenterCity);
  $("#cityHelpBtn")?.addEventListener("click", openCityHelpModal);
  $("#cityScene")?.addEventListener("click", (e) => {
    const locked = e.target.closest("[data-locked-theater]");
    if (locked) { toast("河畔剧场还需要家园等级 5。继续参与公益行动，让它出现。", "i-lock"); return; }
    const theater = e.target.closest("[data-theater]");
    if (theater) { toast("河畔剧场已解锁。周末会有一场邻居音乐会。", "i-sparkle"); return; }
    const obj = e.target.closest("[data-building]");
    if (obj) selectBuilding(obj.dataset.building);
  });
  $("#cityScene")?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const obj = e.target.closest("[data-building]");
    if (obj) { e.preventDefault(); selectBuilding(obj.dataset.building); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!$("#modalOverlay")?.hidden) closeModal();
      else closeProfileMenu();
    }
  });
  window.addEventListener("click", (e) => { if (!e.target.closest(".profile-wrap")) closeProfileMenu(); });
  window.addEventListener("hashchange", () => {
    const v = location.hash.replace("#", "");
    if (["city", "team", "home", "garden", "me"].includes(v)) setView(v);
  });
}

function bindModalEvents() {
  const overlay = $("#modalOverlay");
  if (!overlay) return;
  overlay.addEventListener("click", (e) => { handleCommonClick(e); });
}

function resumePendingReviews() {
  Object.entries(state.reviews).forEach(([id, review]) => {
    if (review.status !== "reviewing" || review.rewardGiven) return;
    const submitted = new Date(review.submittedAt).getTime();
    const elapsed = Date.now() - submitted;
    const remaining = Math.max(250, 2600 - elapsed);
    if (reviewTimers[id]) clearTimeout(reviewTimers[id]);
    reviewTimers[id] = window.setTimeout(() => adoptTask(id, false), elapsed > 2600 ? 120 : remaining);
  });
}

function boot() {
  state = loadState();
  if (window.innerWidth <= 760) mobileCityPanelDismissed = true;
  initCityMap();
  syncCityMapControls();
  renderAll();
  bindGarden();
  bindGlobalEvents();
  bindModalEvents();
  const hash = location.hash.replace("#", "");
  const start = ["city", "team", "home", "garden", "me"].includes(hash) ? hash : "city";
  setView(start);
  resumePendingReviews();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
