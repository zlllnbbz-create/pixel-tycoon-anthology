/* ============================================================================
   SIX AUTHENTIC KAIROSOFT-STYLE SIMULATION GAMES CATALOG (v3 HD)
   With Game-Specific Domain Vocabulary & Live Chronicle Quotes
   ============================================================================ */
(function () {
  'use strict';

  window.KAIRO_GAMES = {
    onsen: {
      id: 'onsen',
      title: '温泉物语2 · 汤烟名宿',
      shortTitle: '温泉物语2',
      desc: '统筹露天岩风吕、障子和室与樱花庭院，调配名汤秘方迎接全国旅评团！',
      highlights: '露天岩风吕 · 红帘汤字玄关 · 樱花庭院相性',
      terms: {
        synergy: '庭院相性',
        fee: '入浴收费',
        royalty: '名汤周收益',
        pop: '旅馆人气',
        res: '汤治灵感',
        fever: '赏樱热潮',
        demoBtn: '一键扩建庭院相性'
      },
      quotes: [
        '汤客：「露天岩风吕配着樱花枯山水，浑身疲惫都消散了！」',
        '旅评家：「泡完汤再打一场温泉乒乓，这动线设计堪称名宿典范！」',
        '女将：「露天风吕与樱花庭院相邻，已触发【花见名汤庭】相性加成！」'
      ],
      floorStyle: 'tatami',
      exteriorFloor: 'grass',
      propStyle: 'sakura',
      wallFill: '#fbf0da',
      wallShade: '#ead8b8',
      gateColor: '#d94436',
      workerHat: 'hair',
      guestHat: 'towel',
      synthTitle: '名汤泉质与贵宾招待合成',
      statAName: '泉质暖度',
      statBName: '庭院风雅',
      slot1: ['硫磺涌泉底', '碳酸清泉底', '草津药泉底', '白浊牛奶泉'],
      slot2: ['柚子香氛包', '宇治绿茶浴', '玫瑰花瓣浴', '桧木精油露'],
      slot3: ['招待美食作家', '招待人气偶像', '招待推理名家', '招待财阀会长'],
      facilities: [
        { id: 'f1', name: '露天岩风吕', cost: 1300, income: 140, res: 2, appeal: 24, arch: 'rock_onsen', c1: '#46dff2', c2: '#d9a468', c3: '#ff9ebb' },
        { id: 'f2', name: '障子和室房', cost: 1150, income: 120, res: 2, appeal: 19, arch: 'tatami_room', c1: '#e05646', c2: '#b03a2e', c3: '#3a7ca5' },
        { id: 'f3', name: '樱花枯山水', cost: 1450, income: 100, res: 3, appeal: 32, arch: 'sakura_zen', c1: '#ff9ebb', c2: '#d9688e', c3: '#ffd4e3' },
        { id: 'f4', name: '和伞甘味席', cost: 1550, income: 145, res: 2, appeal: 24, arch: 'parasol_cafe', c1: '#d94436', c2: '#68c763', c3: '#a63024' },
        { id: 'f5', name: '温泉乒乓台', cost: 1850, income: 165, res: 2, appeal: 26, arch: 'pingpong_court', c1: '#2374c7', c2: '#1b5a9c', c3: '#ffca38' },
        { id: 'f6', name: '冰牛奶贩卖机', cost: 1400, income: 130, res: 2, appeal: 21, arch: 'vending_nook', c1: '#38a1eb', c2: '#2272ab', c3: '#ffffff' },
        { id: 'f7', name: '怀石料理阁', cost: 2750, income: 260, res: 4, appeal: 36, arch: 'tang_pavilion', c1: '#4a7556', c2: '#33523b', c3: '#d94436' },
        { id: 'f8', name: '黄金汤烟开罗像', cost: 3400, income: 300, res: 5, appeal: 48, arch: 'grand_monument', c1: '#e34936', c2: '#b53324', c3: '#ffca38' }
      ],
      combos: [
        { id: 'c1', name: '花见名汤庭', a: 'f1', b: 'f3', bonus: 0.42, desc: '露天岩风吕 + 樱花枯山水：汤客满足与入浴料 +42%' },
        { id: 'c2', name: '出浴冰牛奶', a: 'f1', b: 'f6', bonus: 0.36, desc: '露天岩风吕 + 冰牛奶贩卖机：汤后畅饮收益 +36%' },
        { id: 'c3', name: '温泉乒乓夜', a: 'f2', b: 'f5', bonus: 0.40, desc: '障子和室房 + 温泉乒乓台：连住娱乐收益 +40%' },
        { id: 'c4', name: '庭院下午茶', a: 'f3', b: 'f4', bonus: 0.38, desc: '樱花枯山水 + 和伞甘味席：赏樱茶席收益 +38%' },
        { id: 'c5', name: '一泊二食宿', a: 'f2', b: 'f7', bonus: 0.45, desc: '障子和室房 + 怀石料理阁：包厢营收 +45%' },
        { id: 'c6', name: '名汤巡礼圣地', a: 'f7', b: 'f8', bonus: 0.50, desc: '怀石料理阁 + 黄金汤烟开罗像：全馆人气 +50%' }
      ],
      staff: [
        { id: 's1', name: '源叔 · 汤守', skill: 25, cost: 0, hired: true, shirt: '#3a7ca5', hat: 'towel' },
        { id: 's2', name: '千鹤 · 女将', skill: 26, cost: 0, hired: true, shirt: '#eb6b8a', hat: 'hair' },
        { id: 's3', name: '松平 · 造园师', skill: 36, cost: 1900, hired: false, shirt: '#4ec244', hat: 'hair' },
        { id: 's4', name: '开罗君 · 温泉大使', skill: 52, cost: 3400, hired: false, shirt: '#e34936', hat: 'kairobot' }
      ],
      awards: [
        { id: 'a1', name: '箱根新锐秘汤赏', reqPop: 165, reqCb: 2, prize: 5000 },
        { id: 'a2', name: '全国名汤百选金奖', reqPop: 315, reqCb: 4, prize: 11200 },
        { id: 'a3', name: '日本第一温泉殿堂', reqPop: 490, reqCb: 5, prize: 24000 }
      ],
      starters: [[1, 1, 'f1'], [2, 1, 'f3'], [1, 3, 'f2'], [3, 3, 'f5']]
    },

    cakery: {
      id: 'cakery',
      title: '创意糕点部 · 梦幻西点',
      shortTitle: '创意糕点部',
      desc: '从石窑烘焙到三层鲜果奶油裱花，陈列玻璃蛋糕展柜冲击世界甜点金杯！',
      highlights: '三层甜点裱花 · 玻璃蛋糕柜 · 高帽西点师',
      terms: {
        synergy: '甜点连携',
        fee: '堂食单价',
        royalty: '名菓周分成',
        pop: '工坊人气',
        res: '烘焙灵感',
        fever: '甜品热潮',
        demoBtn: '一键扩建烘焙连携'
      },
      quotes: [
        '甜品控：「石窑刚出炉的海绵胚配上北海道鲜奶油，太幸福了！」',
        '美食记者：「玻璃展柜里的草莓蛋糕光泽诱人，让人忍不住全买下！」',
        '主厨：「食谱书架旁布置裱花台后，新配方灵感源源不断！」'
      ],
      floorStyle: 'pastry',
      exteriorFloor: 'grass',
      propStyle: 'tree',
      wallFill: '#fff4e8',
      wallShade: '#f0dcc7',
      gateColor: '#f06284',
      workerHat: 'chef',
      guestHat: 'hair',
      synthTitle: '三层梦幻西点配方研发台',
      statAName: '浓郁甘甜',
      statBName: '酥脆食感',
      slot1: ['松软海绵胚', '酥脆千层挞', '浓郁布丁底', '比利时华夫'],
      slot2: ['北海道鲜奶油', '宇治抹茶慕斯', '法式生巧甘纳许', '香草卡仕达酱'],
      slot3: ['红颜大草莓', '蜜渍栗子泥', '皇家金箔片', '缤纷蓝莓果'],
      facilities: [
        { id: 'f1', name: '玻璃蛋糕展柜', cost: 1250, income: 135, res: 2, appeal: 24, arch: 'cake_showcase', c1: '#ff5c7c', c2: '#8c5332', c3: '#ffd166' },
        { id: 'f2', name: '双层石窑烤箱', cost: 1450, income: 145, res: 3, appeal: 20, arch: 'brick_oven', c1: '#d66b4b', c2: '#9e452b', c3: '#ffd166' },
        { id: 'f3', name: '白桌布品鉴席', cost: 1350, income: 130, res: 2, appeal: 25, arch: 'parasol_cafe', c1: '#ff7096', c2: '#b57b45', c3: '#e04f75' },
        { id: 'f4', name: '鲜果冷饮柜', cost: 1400, income: 135, res: 2, appeal: 22, arch: 'vending_nook', c1: '#ff758f', c2: '#cc4b65', c3: '#ffffff' },
        { id: 'f5', name: '秘传食谱书架', cost: 1750, income: 120, res: 4, appeal: 26, arch: 'bookshelf_wall', c1: '#ff7597', c2: '#38a1eb', c3: '#ffca38' },
        { id: 'f6', name: '玫瑰甜点花庭', cost: 2100, income: 185, res: 3, appeal: 34, arch: 'sakura_zen', c1: '#ff8fab', c2: '#d95375', c3: '#ffe5ec' },
        { id: 'f7', name: '大师裱花研发台', cost: 2650, income: 245, res: 5, appeal: 33, arch: 'manga_desk', c1: '#ff7597', c2: '#c94b6b', c3: '#ffca38' },
        { id: 'f8', name: '黄金糕点开罗塔', cost: 3500, income: 310, res: 4, appeal: 48, arch: 'grand_monument', c1: '#ff7597', c2: '#d94c70', c3: '#ffffff' }
      ],
      combos: [
        { id: 'c1', name: '现烤出炉香', a: 'f1', b: 'f2', bonus: 0.42, desc: '玻璃蛋糕展柜 + 双层石窑烤箱：销量与单价 +42%' },
        { id: 'c2', name: '下午茶绝配', a: 'f3', b: 'f4', bonus: 0.38, desc: '白桌布品鉴席 + 鲜果冷饮柜：堂食客单价 +38%' },
        { id: 'c3', name: '花香品鉴苑', a: 'f3', b: 'f6', bonus: 0.42, desc: '白桌布品鉴席 + 玫瑰甜点花庭：店铺魅力 +42%' },
        { id: 'c4', name: '幻之食谱室', a: 'f5', b: 'f7', bonus: 0.45, desc: '秘传食谱书架 + 大师裱花研发台：灵感与品质 +45%' },
        { id: 'c5', name: '匠心烘焙线', a: 'f2', b: 'f7', bonus: 0.40, desc: '双层石窑烤箱 + 大师裱花研发台：出品收益 +40%' },
        { id: 'c6', name: '梦幻甜点橱窗', a: 'f1', b: 'f8', bonus: 0.50, desc: '玻璃蛋糕展柜 + 黄金糕点开罗塔：全店人气 +50%' }
      ],
      staff: [
        { id: 's1', name: '佐藤 · 烘焙师', skill: 26, cost: 0, hired: true, shirt: '#ff7597', hat: 'chef' },
        { id: 's2', name: '美咲 · 裱花师', skill: 25, cost: 0, hired: true, shirt: '#38a1eb', hat: 'chef' },
        { id: 's3', name: '皮埃尔 · 甜品长', skill: 37, cost: 1950, hired: false, shirt: '#eba937', hat: 'chef' },
        { id: 's4', name: '开罗君 · 美食家', skill: 52, cost: 3500, hired: false, shirt: '#e34936', hat: 'kairobot' }
      ],
      awards: [
        { id: 'a1', name: '街角人气金泡芙奖', reqPop: 165, reqCb: 2, prize: 5000 },
        { id: 'a2', name: '全国甜点大赏优胜', reqPop: 315, reqCb: 4, prize: 11500 },
        { id: 'a3', name: '世界西点殿堂金杯', reqPop: 490, reqCb: 5, prize: 24500 }
      ],
      starters: [[1, 1, 'f1'], [2, 1, 'f2'], [1, 3, 'f3'], [3, 2, 'f4']]
    },

    manga: {
      id: 'manga',
      title: '漫画一本道 · 连载工坊',
      shortTitle: '漫画一本道',
      desc: '铺设浅蓝地毯原稿桌与红色饮料机，把控周刊连载冲刺问鼎金漫大赏！',
      highlights: '浅蓝地毯绘图桌 · 红色贩卖机 · 连载截稿冲刺',
      terms: {
        synergy: '工位连携',
        fee: '连载稿酬',
        royalty: '单行本版税',
        pop: '读者人气',
        res: '取材知识',
        fever: '连载热潮',
        demoBtn: '一键扩建连载工位'
      },
      quotes: [
        '责任编辑：「距离截稿还有3小时，原稿桌配红色饮料机效率拉满！」',
        '狂热读者：「这一话的跨页分镜太燃了，单行本首发必须买三套！」',
        '助手小葵：「资料书架就在手边，背景网点考据速度快了一倍！」'
      ],
      floorStyle: 'manga',
      exteriorFloor: 'grass',
      propStyle: 'tree',
      wallFill: '#fbf3e2',
      wallShade: '#e8d9be',
      gateColor: '#3a86c9',
      workerHat: 'beret',
      guestHat: 'hair',
      synthTitle: '周刊新连载企划与单行本合成',
      statAName: '画技分镜',
      statBName: '故事张力',
      slot1: ['异界幻想舞台', '热血高校舞台', '未来都市舞台', '江户剑戟舞台'],
      slot2: ['王道冒险主题', '悬疑推理主题', '爆笑日常主题', '青春竞技主题'],
      slot3: ['跨页震撼分镜', '细腻唯美画风', '神转折伏笔流', '热血燃系台词'],
      facilities: [
        { id: 'f1', name: '原稿绘图工位', cost: 1150, income: 125, res: 3, appeal: 20, arch: 'manga_desk', c1: '#38a1eb', c2: '#236da3', c3: '#ffca38' },
        { id: 'f2', name: '满载资料书架', cost: 1350, income: 115, res: 4, appeal: 23, arch: 'bookshelf_wall', c1: '#ef5b46', c2: '#38a1eb', c3: '#4ec244' },
        { id: 'f3', name: '红色饮料贩卖机', cost: 1300, income: 125, res: 2, appeal: 22, arch: 'vending_nook', c1: '#e34936', c2: '#a82c1d', c3: '#ffffff' },
        { id: 'f4', name: '榻榻米休眠室', cost: 1500, income: 135, res: 2, appeal: 25, arch: 'tatami_room', c1: '#4ec244', c2: '#338a2c', c3: '#ffca38' },
        { id: 'f5', name: '数位彩稿工作台', cost: 2050, income: 190, res: 4, appeal: 28, arch: 'manga_desk', c1: '#9b6be0', c2: '#6b42a8', c3: '#52f2b8' },
        { id: 'f6', name: '街机扭蛋取材角', cost: 2200, income: 200, res: 3, appeal: 31, arch: 'arcade_gacha', c1: '#ef5b46', c2: '#3a7ca5', c3: '#ffca38' },
        { id: 'f7', name: '单行本签售阁', cost: 2750, income: 255, res: 3, appeal: 36, arch: 'tang_pavilion', c1: '#3a7ca5', c2: '#265470', c3: '#ffca38' },
        { id: 'f8', name: '金漫开罗君金像', cost: 3400, income: 300, res: 5, appeal: 48, arch: 'grand_monument', c1: '#e34936', c2: '#b53324', c3: '#ffca38' }
      ],
      combos: [
        { id: 'c1', name: '考据资料角', a: 'f1', b: 'f2', bonus: 0.40, desc: '原稿绘图工位 + 满载资料书架：画技与稿酬 +40%' },
        { id: 'c2', name: '截稿熬夜组', a: 'f1', b: 'f3', bonus: 0.38, desc: '原稿绘图工位 + 红色饮料贩卖机：赶稿效率 +38%' },
        { id: 'c3', name: '摸鱼取材源', a: 'f4', b: 'f6', bonus: 0.42, desc: '榻榻米休眠室 + 街机扭蛋取材角：创意爆发 +42%' },
        { id: 'c4', name: '卷头彩页组', a: 'f2', b: 'f5', bonus: 0.45, desc: '满载资料书架 + 数位彩稿工作台：单行本版税 +45%' },
        { id: 'c5', name: '主笔助手席', a: 'f1', b: 'f5', bonus: 0.36, desc: '原稿绘图工位 + 数位彩稿工作台：协同产出 +36%' },
        { id: 'c6', name: '百万册签售会', a: 'f7', b: 'f8', bonus: 0.50, desc: '单行本签售阁 + 金漫开罗君金像：销量人气 +50%' }
      ],
      staff: [
        { id: 's1', name: '手冢 · 热血主笔', skill: 26, cost: 0, hired: true, shirt: '#ffca38', hat: 'beret' },
        { id: 's2', name: '小葵 · 勾线助手', skill: 24, cost: 0, hired: true, shirt: '#38a1eb', hat: 'hair' },
        { id: 's3', name: '鸟山 · 分镜鬼才', skill: 37, cost: 1900, hired: false, shirt: '#ef5b46', hat: 'beret' },
        { id: 's4', name: '开罗君 · 传说责编', skill: 52, cost: 3500, hired: false, shirt: '#e34936', hat: 'kairobot' }
      ],
      awards: [
        { id: 'a1', name: '周刊新人漫画佳作', reqPop: 165, reqCb: 2, prize: 4900 },
        { id: 'a2', name: '千万册单行本金奖', reqPop: 315, reqCb: 4, prize: 11200 },
        { id: 'a3', name: '世界漫画名人殿堂', reqPop: 490, reqCb: 5, prize: 24000 }
      ],
      starters: [[1, 1, 'f1'], [2, 1, 'f2'], [0, 3, 'f3'], [3, 3, 'f4']]
    },

    mall: {
      id: 'mall',
      title: '百货商场2 · 摩天名店',
      shortTitle: '百货商场2',
      desc: '招商精品时装、甜品珠宝柜与扭蛋电玩城，引爆百货特卖狂热潮！',
      highlights: '精品时装模特柜 · 扭蛋电玩 · 特卖FEVER潮',
      terms: {
        synergy: '专柜相性',
        fee: '专柜坪效',
        royalty: '品牌周租金',
        pop: '商厦人气',
        res: '商管企划',
        fever: '特卖狂热',
        demoBtn: '一键扩建相性专柜'
      },
      quotes: [
        '时尚白领：「一楼时装专柜紧邻珠宝甜品柜，逛街动线太顺心了！」',
        '年轻情侣：「扭蛋电玩城旁边就是板前寿司，周末约会首选这里！」',
        '店长：「周年特卖活动上线后，全楼层坪效创下历史新高！」'
      ],
      floorStyle: 'mall',
      exteriorFloor: 'promenade',
      propStyle: 'tree',
      wallFill: '#f4f7fc',
      wallShade: '#dde5f0',
      gateColor: '#38a1eb',
      workerHat: 'hair',
      guestHat: 'hair',
      synthTitle: '商厦主题特卖与品牌招商企划',
      statAName: '商厦坪效',
      statBName: '集客魅力',
      slot1: ['周年店庆大促', '国际时装周展', '环球美食嘉年华', '潮玩动漫狂欢节'],
      slot2: ['地铁直通广告', '网红直播探店', '会员双倍积分', '满减福袋派送'],
      slot3: ['限定联名礼盒', '顶流明星剪彩', '免单锦鲤抽奖', '夜间灯光音乐秀'],
      facilities: [
        { id: 'f1', name: '潮流时装专柜', cost: 1300, income: 140, res: 2, appeal: 24, arch: 'fashion_boutique', c1: '#ef5b46', c2: '#38a1eb', c3: '#ffca38' },
        { id: 'f2', name: '珠宝甜品展柜', cost: 1450, income: 150, res: 2, appeal: 25, arch: 'cake_showcase', c1: '#ff5c8a', c2: '#9b6be0', c3: '#52f2b8' },
        { id: 'f3', name: '中庭遮阳咖啡', cost: 1350, income: 130, res: 2, appeal: 23, arch: 'parasol_cafe', c1: '#2e8b57', c2: '#b57b45', c3: '#1f633d' },
        { id: 'f4', name: '中庭音乐喷泉', cost: 1600, income: 110, res: 3, appeal: 32, arch: 'rock_onsen', c1: '#57d9ff', c2: '#cfd8e3', c3: '#ffca38' },
        { id: 'f5', name: '扭蛋电玩游艺厅', cost: 2050, income: 190, res: 3, appeal: 30, arch: 'arcade_gacha', c1: '#ff5945', c2: '#6b4ce6', c3: '#52f2b8' },
        { id: 'f6', name: '旗舰书店文创', cost: 1750, income: 145, res: 4, appeal: 26, arch: 'bookshelf_wall', c1: '#3a7ca5', c2: '#ff9f1c', c3: '#4ec244' },
        { id: 'f7', name: '板前寿司名店', cost: 2750, income: 260, res: 3, appeal: 36, arch: 'tang_pavilion', c1: '#d96b43', c2: '#9e4829', c3: '#38a1eb' },
        { id: 'f8', name: '黄金招财开罗像', cost: 3500, income: 315, res: 5, appeal: 49, arch: 'grand_monument', c1: '#ffca38', c2: '#d49415', c3: '#38a1eb' }
      ],
      combos: [
        { id: 'c1', name: '名媛购物街', a: 'f1', b: 'f2', bonus: 0.42, desc: '潮流时装专柜 + 珠宝甜品展柜：客单坪效 +42%' },
        { id: 'c2', name: '中庭休憩广场', a: 'f3', b: 'f4', bonus: 0.38, desc: '中庭遮阳咖啡 + 中庭音乐喷泉：驻留消费 +38%' },
        { id: 'c3', name: '周末约会圣地', a: 'f5', b: 'f7', bonus: 0.45, desc: '扭蛋电玩游艺厅 + 板前寿司名店：客流暴增 +45%' },
        { id: 'c4', name: '文艺慢生活区', a: 'f3', b: 'f6', bonus: 0.40, desc: '中庭遮阳咖啡 + 旗舰书店文创：口碑企划 +40%' },
        { id: 'c5', name: '潮玩青年楼层', a: 'f1', b: 'f5', bonus: 0.38, desc: '潮流时装专柜 + 扭蛋电玩游艺厅：连带消费 +38%' },
        { id: 'c6', name: '地标黄金中庭', a: 'f4', b: 'f8', bonus: 0.50, desc: '中庭音乐喷泉 + 黄金招财开罗像：全馆魅力 +50%' }
      ],
      staff: [
        { id: 's1', name: '绘里 · 导购组长', skill: 25, cost: 0, hired: true, shirt: '#f05d7b', hat: 'hair' },
        { id: 's2', name: '高桥 · 招商经理', skill: 26, cost: 0, hired: true, shirt: '#3a7ca5', hat: 'hair' },
        { id: 's3', name: '安娜 · 陈列总监', skill: 37, cost: 1950, hired: false, shirt: '#9b6be0', hat: 'beret' },
        { id: 's4', name: '开罗君 · 商界大亨', skill: 52, cost: 3600, hired: false, shirt: '#e34936', hat: 'kairobot' }
      ],
      awards: [
        { id: 'a1', name: '城市新锐商业体奖', reqPop: 165, reqCb: 2, prize: 5000 },
        { id: 'a2', name: '全国五星百货金奖', reqPop: 315, reqCb: 4, prize: 11500 },
        { id: 'a3', name: '亚洲摩天商业殿堂', reqPop: 495, reqCb: 5, prize: 25000 }
      ],
      starters: [[1, 1, 'f1'], [2, 1, 'f2'], [2, 3, 'f4'], [3, 3, 'f3']]
    },

    changan: {
      id: 'changan',
      title: '长安坊市录 · 盛唐建造',
      shortTitle: '长安坊市录',
      desc: '依循盛唐里坊制建造朱红飞檐酒肆、牡丹水榭与蜀锦庄，重现万国来朝！',
      highlights: '盛唐飞檐翘角 · 里坊联动 · 丝路万国来朝',
      terms: {
        synergy: '里坊联动',
        fee: '坊市商税',
        royalty: '丝路岁币',
        pop: '长安声望',
        res: '政令策论',
        fever: '上元盛景',
        demoBtn: '一键扩建里坊联动'
      },
      quotes: [
        '新科进士：「胡姬酒肆外便是牡丹曲水庭，真乃曲江第一风雅坊！」',
        '西域胡商：「东市蜀锦配西市商驿，丝路驼队昼夜络绎不绝！」',
        '京兆坊正：「上元灯火点亮朱雀街，各国遣唐使纷纷上表赞叹！」'
      ],
      floorStyle: 'changan',
      exteriorFloor: 'promenade',
      propStyle: 'lantern',
      wallFill: '#f7ead4',
      wallShade: '#e3d0b1',
      gateColor: '#c9382b',
      workerHat: 'tang',
      guestHat: 'tang',
      synthTitle: '盛唐坊市政令与丝路商贸策',
      statAName: '商贸繁荣',
      statBName: '礼乐声望',
      slot1: ['东市丝路商队', '曲江流饮诗会', '翰林科举恩科', '上元灯火夜宴'],
      slot2: ['蜀锦云霞缎', '越窑秘色青瓷', '西域夜光琉璃', '阳羡紫笋贡茶'],
      slot3: ['波斯使节团', '扶桑遣唐使', '长安翰林墨客', '京畿皇商巨贾'],
      facilities: [
        { id: 'f1', name: '胡姬飞檐酒肆', cost: 1300, income: 140, res: 2, appeal: 24, arch: 'tang_pavilion', c1: '#c93b2b', c2: '#96281c', c3: '#ffca38' },
        { id: 'f2', name: '牡丹曲水名园', cost: 1450, income: 110, res: 3, appeal: 32, arch: 'sakura_zen', c1: '#f05475', c2: '#b8324f', c3: '#ffe066' },
        { id: 'f3', name: '东市蜀锦华服庄', cost: 1600, income: 155, res: 2, appeal: 25, arch: 'fashion_boutique', c1: '#d93f32', c2: '#7858d6', c3: '#ffca38' },
        { id: 'f4', name: '崇文翰林书院', cost: 1800, income: 135, res: 4, appeal: 27, arch: 'bookshelf_wall', c1: '#3a7ca5', c2: '#ffca38', c3: '#4ec244' },
        { id: 'f5', name: '曲江煎茶雅席', cost: 1500, income: 140, res: 2, appeal: 25, arch: 'parasol_cafe', c1: '#3d994e', c2: '#c93b2b', c3: '#296e36' },
        { id: 'f6', name: '华清御汤泉池', cost: 2300, income: 215, res: 3, appeal: 34, arch: 'rock_onsen', c1: '#52e3e8', c2: '#d9c5b2', c3: '#f05475' },
        { id: 'f7', name: '西市丝路商驿', cost: 2750, income: 265, res: 4, appeal: 36, arch: 'tang_pavilion', c1: '#2a7866', c2: '#1b5245', c3: '#ffca38' },
        { id: 'f8', name: '朱雀开罗金印台', cost: 3500, income: 320, res: 5, appeal: 50, arch: 'grand_monument', c1: '#d93f32', c2: '#9e281e', c3: '#ffca38' }
      ],
      combos: [
        { id: 'c1', name: '醉赏牡丹坊', a: 'f1', b: 'f2', bonus: 0.42, desc: '胡姬飞檐酒肆 + 牡丹曲水名园：坊市商税 +42%' },
        { id: 'c2', name: '东市锦绣街', a: 'f1', b: 'f3', bonus: 0.38, desc: '胡姬飞檐酒肆 + 东市蜀锦华服庄：商贸收益 +38%' },
        { id: 'c3', name: '曲江流饮席', a: 'f4', b: 'f5', bonus: 0.40, desc: '崇文翰林书院 + 曲江煎茶雅席：诗文声望 +40%' },
        { id: 'c4', name: '骊山赐浴苑', a: 'f2', b: 'f6', bonus: 0.45, desc: '牡丹曲水名园 + 华清御汤泉池：王公打赏 +45%' },
        { id: 'c5', name: '丝路万国集', a: 'f3', b: 'f7', bonus: 0.45, desc: '东市蜀锦华服庄 + 西市丝路商驿：胡商贸易 +45%' },
        { id: 'c6', name: '开元盛世天街', a: 'f7', b: 'f8', bonus: 0.50, desc: '西市丝路商驿 + 朱雀开罗金印台：全城声望 +50%' }
      ],
      staff: [
        { id: 's1', name: '李淳 · 京兆坊正', skill: 26, cost: 0, hired: true, shirt: '#3a7ca5', hat: 'tang' },
        { id: 's2', name: '玉环 · 霓裳乐师', skill: 25, cost: 0, hired: true, shirt: '#f05475', hat: 'hair' },
        { id: 's3', name: '康诺 · 波斯商首', skill: 37, cost: 1950, hired: false, shirt: '#eba937', hat: 'tang' },
        { id: 's4', name: '开罗君 · 遣唐特使', skill: 53, cost: 3600, hired: false, shirt: '#e34936', hat: 'kairobot' }
      ],
      awards: [
        { id: 'a1', name: '京畿模范里坊旌表', reqPop: 165, reqCb: 2, prize: 5200 },
        { id: 'a2', name: '丝路第一繁华都会', reqPop: 315, reqCb: 4, prize: 11500 },
        { id: 'a3', name: '贞观开元盛世金印', reqPop: 495, reqCb: 5, prize: 25000 }
      ],
      starters: [[1, 1, 'f1'], [2, 1, 'f2'], [1, 3, 'f3'], [3, 3, 'f4']]
    },

    pirate: {
      id: 'pirate',
      title: '大海贼探险 · 甲板物语',
      shortTitle: '大海贼探险',
      desc: '在远洋旗舰甲板架设重炮、舵轮宝库与锻造炉，水手实时迎战登船海怪！',
      highlights: '远洋木船船体 · 重炮锻造协同 · 右舷海怪BOSS战',
      terms: {
        synergy: '舱室协同',
        fee: '战利赏金',
        royalty: '航路贸易金',
        pop: '舰队威望',
        res: '航海图志',
        fever: '顺风满帆',
        demoBtn: '一键扩建武装舱室'
      },
      quotes: [
        '瞭望水手：「右舷发现箱头海怪登船！前甲板重炮准备齐射！」',
        '航海士：「舵轮宝库连通海图柜后，新航路秘宝发现率大幅飙升！」',
        '船长德雷克：「锻造炉火力全开，击退海怪夺取王室黄金宝箱！」'
      ],
      floorStyle: 'pirate',
      exteriorFloor: 'ocean',
      propStyle: 'mast',
      wallFill: '#c78846',
      wallShade: '#9e662e',
      gateColor: '#2d3748',
      workerHat: 'pirate',
      guestHat: 'pirate',
      hasDeckBoss: true,
      synthTitle: '未知海域远征航线与秘宝合成',
      statAName: '舰队火力',
      statBName: '寻宝气运',
      slot1: ['珊瑚迷雾群岛', '黄金香料航路', '风暴骷髅海峡', '传说亚特兰蒂斯'],
      slot2: ['重炮排枪齐射', '接舷白刃突击', '王室私掠特许', '深海声呐寻宝'],
      slot3: ['古代黄金罗盘', '深海人鱼秘宝', '海贼王霸者印', '开罗传说星钻'],
      facilities: [
        { id: 'f1', name: '重型甲板火炮', cost: 1300, income: 145, res: 2, appeal: 24, arch: 'deck_cannon', c1: '#4c545c', c2: '#c97a36', c3: '#ffca38' },
        { id: 'f2', name: '船长舵轮宝库', cost: 1450, income: 150, res: 3, appeal: 26, arch: 'pirate_helm', c1: '#ffca38', c2: '#8c5326', c3: '#ef5b46' },
        { id: 'f3', name: '武器锻造熔炉', cost: 1500, income: 140, res: 3, appeal: 22, arch: 'brick_oven', c1: '#6c757d', c2: '#495057', c3: '#ff9924' },
        { id: 'f4', name: '水手朗姆酒席', cost: 1350, income: 130, res: 2, appeal: 24, arch: 'parasol_cafe', c1: '#d94436', c2: '#8c5326', c3: '#2b5876' },
        { id: 'f5', name: '大航海海图柜', cost: 1750, income: 130, res: 4, appeal: 26, arch: 'bookshelf_wall', c1: '#38a1eb', c2: '#ffca38', c3: '#ef5b46' },
        { id: 'f6', name: '船员卧铺船舱', cost: 1400, income: 125, res: 2, appeal: 21, arch: 'tatami_room', c1: '#38a1eb', c2: '#23689b', c3: '#ffca38' },
        { id: 'f7', name: '战利品交易所', cost: 2700, income: 260, res: 4, appeal: 36, arch: 'cake_showcase', c1: '#ffd700', c2: '#52f2b8', c3: '#ff4d6d' },
        { id: 'f8', name: '黄金海贼开罗像', cost: 3500, income: 320, res: 5, appeal: 50, arch: 'grand_monument', c1: '#2d232e', c2: '#1a141b', c3: '#ffca38' }
      ],
      combos: [
        { id: 'c1', name: '舰首火力网', a: 'f1', b: 'f3', bonus: 0.42, desc: '重型甲板火炮 + 武器锻造熔炉：讨伐赏金与炮火 +42%' },
        { id: 'c2', name: '黄金领航室', a: 'f2', b: 'f5', bonus: 0.42, desc: '船长舵轮宝库 + 大航海海图柜：远征发现率 +42%' },
        { id: 'c3', name: '出航庆功宴', a: 'f4', b: 'f6', bonus: 0.38, desc: '水手朗姆酒席 + 船员卧铺船舱：船员士气赏金 +38%' },
        { id: 'c4', name: '秘宝鉴赏舱', a: 'f2', b: 'f7', bonus: 0.45, desc: '船长舵轮宝库 + 战利品交易所：秘宝交易额 +45%' },
        { id: 'c5', name: '无敌武装船', a: 'f1', b: 'f2', bonus: 0.38, desc: '重型甲板火炮 + 船长舵轮宝库：舰队威望 +38%' },
        { id: 'c6', name: '七海霸者旗舰', a: 'f7', b: 'f8', bonus: 0.50, desc: '战利品交易所 + 黄金海贼开罗像：全船威望 +50%' }
      ],
      staff: [
        { id: 's1', name: '德雷克 · 船长', skill: 27, cost: 0, hired: true, shirt: '#d93f32', hat: 'pirate' },
        { id: 's2', name: '巴博萨 · 炮手', skill: 25, cost: 0, hired: true, shirt: '#38a1eb', hat: 'pirate' },
        { id: 's3', name: '安妮 · 航海士', skill: 38, cost: 1950, hired: false, shirt: '#9b6be0', hat: 'pirate' },
        { id: 's4', name: '开罗君 · 海贼王', skill: 54, cost: 3600, hired: false, shirt: '#e34936', hat: 'kairobot' }
      ],
      awards: [
        { id: 'a1', name: '近海讨伐王室勋章', reqPop: 165, reqCb: 2, prize: 5200 },
        { id: 'a2', name: '大航海时代黄金锚', reqPop: 315, reqCb: 4, prize: 11800 },
        { id: 'a3', name: '七海制霸传说旗舰', reqPop: 495, reqCb: 5, prize: 25500 }
      ],
      starters: [[1, 1, 'f2'], [2, 1, 'f5'], [3, 2, 'f1'], [1, 3, 'f3']]
    }
  };
})();
