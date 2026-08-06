/**
 * 地图项目数据：按城市归入省份点亮
 * 点击省份时侧栏展示该省全部项目
 */
export type MapProjectItem = {
  id: string
  title: string
  year: string
  category: string
  blurb: string
  details: string[]
  productId?: string
  status: 'delivered' | 'placeholder'
  cityName?: string
}

export type MapProvinceId =
  | 'CNBJ'
  | 'CNSH'
  | 'CNZJ'
  | 'CNHB'
  | 'CNFJ'
  | 'CNTW'
  | 'CNGD'
  | 'CNGX'
  | 'CNYN'
  | 'CNHI'
  | 'CNJX'
  | 'CNHN'

export type MapCity = {
  id: string
  name: string
  region: '华北' | '华东' | '华中' | '华南' | '西南'
  provinceId: MapProvinceId
  x: number
  y: number
  projects: MapProjectItem[]
}

const project = (
  id: string,
  title: string,
  year: string,
  category: string,
  blurb: string,
  details: string[],
  productId?: string,
  cityName?: string,
): MapProjectItem => ({
  id,
  title,
  year,
  category,
  blurb,
  details,
  productId,
  cityName,
  status: 'delivered',
})

export const MAP_CITIES: MapCity[] = [
  {
    id: 'beijing',
    name: '北京',
    region: '华北',
    provinceId: 'CNBJ',
    x: 682.3,
    y: 275.3,
    projects: [
      project(
        'bj-zhonghai',
        '中海金融中心三维可视化大屏',
        '2025',
        '数字孪生',
        '对项目进行三维建模，接入 IOT 与低碳平台数据，实时展示核心数据与三维内容。',
        ['三维建模', '对接 IOT 平台与低碳平台', '实时可视化运营展示'],
        'viz-3d',
        '北京',
      ),
    ],
  },
  {
    id: 'shanghai',
    name: '上海',
    region: '华东',
    provinceId: 'CNSH',
    x: 773.7,
    y: 417.7,
    projects: [
      project(
        'sh-qibao',
        '七宝万科商户服务系统',
        '2020',
        'SaaS CRM',
        '商户服务系统开发实施，对接 OA 系统完成数据打通。',
        ['商户服务系统开发实施', '对接 OA 系统', '数据打通'],
        'mall-crm',
        '上海七宝',
      ),
      project(
        'sh-nanxiang',
        '南翔印象城会员系统',
        '2020',
        'SaaS CRM',
        '会员系统实施开发，完成多业态数据打通。',
        ['会员系统实施开发', '多业态数据打通'],
        'mall-crm',
        '上海南翔',
      ),
      project(
        'sh-dahua',
        '大华集团大会员系统',
        '2020',
        'SaaS CRM',
        '大会员系统实施开发，完成多业态数据打通。',
        ['大会员系统实施开发', '多业态数据打通'],
        'mall-crm',
        '上海',
      ),
      project(
        'sh-vanke-city',
        '万科城市大会员系统',
        '2021',
        'SaaS CRM',
        '大会员系统实施开发，完成多业态数据打通。',
        ['大会员系统实施开发', '多业态数据打通'],
        'mall-crm',
        '上海',
      ),
      project(
        'sh-sanlin',
        '三林会员系统与商户服务系统',
        '2020',
        'SaaS CRM',
        '会员系统、商户服务系统开发。',
        ['会员系统开发', '商户服务系统开发'],
        'mall-crm',
        '上海三林',
      ),
    ],
  },
  {
    id: 'hangzhou',
    name: '杭州',
    region: '华东',
    provinceId: 'CNZJ',
    x: 757.1,
    y: 437.5,
    projects: [
      project(
        'hz-leti',
        '远洋乐堤港会员系统',
        '2018',
        'SaaS CRM',
        '会员系统实施开发，完成多业态数据打通。',
        ['会员体系落地', '多业态数据打通', '实施与开发交付'],
        'mall-crm',
        '杭州',
      ),
      project(
        'hz-jinhai',
        '金海城会员系统',
        '2018',
        'SaaS CRM',
        '开发会员系统，打通停车场与百货 POS 机盒子数据。',
        ['会员系统开发', '停车场数据打通', '百货 POS 盒子数据打通'],
        'mall-crm',
        '杭州',
      ),
      project(
        'hz-dasha',
        '杭州大厦会员系统',
        '2019',
        'SaaS CRM',
        '会员系统实施开发，完成多业态数据打通。',
        ['会员系统实施开发', '多业态数据打通'],
        'mall-crm',
        '杭州',
      ),
    ],
  },
  {
    id: 'wuhan',
    name: '武汉',
    region: '华中',
    provinceId: 'CNHB',
    x: 670.3,
    y: 442.5,
    projects: [
      project(
        'wh-niubinkai',
        '纽宾凯集团大会员系统',
        '2019–2021',
        'SaaS CRM',
        '开发大会员系统，打通商业、教育、酒店等多业态数据。',
        ['大会员系统开发', '商业 / 教育 / 酒店多业态数据打通'],
        'mall-crm',
        '武汉',
      ),
    ],
  },
  {
    id: 'ganzhou',
    name: '赣州',
    region: '华东',
    provinceId: 'CNJX',
    x: 687.9,
    y: 524.6,
    projects: [
      project(
        'gz-mixc',
        '赣州万象城',
        '2018',
        'SaaS CRM',
        '接入全场 POS 机盒子，打通会员系统进行积分。',
        ['全场 POS 盒子接入', '会员系统打通', '积分体系落地'],
        'mall-crm',
        '赣州',
      ),
    ],
  },
  {
    id: 'changsha',
    name: '长沙',
    region: '华中',
    provinceId: 'CNHN',
    x: 653.5,
    y: 485.8,
    projects: [
      project(
        'cs-xinhezuo',
        '长沙新合作会员系统',
        '2019',
        'SaaS CRM',
        '会员系统及多业态系统数据打通。',
        ['会员系统落地', '多业态系统数据打通'],
        'mall-crm',
        '长沙',
      ),
    ],
  },
  {
    id: 'xiamen',
    name: '厦门',
    region: '华东',
    provinceId: 'CNFJ',
    x: 740.1,
    y: 542.5,
    projects: [
      project(
        'xm-robinson',
        '罗宾森会员系统',
        '2019',
        'SaaS CRM',
        '会员系统实施开发，完成多业态数据打通。',
        ['会员系统实施开发', '多业态数据打通'],
        'mall-crm',
        '厦门',
      ),
      project(
        'xm-panji',
        '磐基商户服务系统',
        '2020',
        'SaaS CRM',
        '商户服务系统实施。',
        ['商户服务系统实施交付'],
        'mall-crm',
        '厦门',
      ),
    ],
  },
  {
    id: 'taiwan',
    name: '台湾',
    region: '华南',
    provinceId: 'CNTW',
    x: 787.4,
    y: 549.3,
    projects: [
      project(
        'tw-baopu',
        '宝铺可视化运营大屏',
        '2024',
        '数字孪生',
        '按宝铺项目三维建模，开发设备维养系统，形成设备资产数据运营管理系统。',
        ['项目三维建模', '设备维养系统开发', '设备资产数据运营管理'],
        'viz-3d',
        '台湾',
      ),
    ],
  },
  {
    id: 'guangzhou',
    name: '广州',
    region: '华南',
    provinceId: 'CNGD',
    x: 665.8,
    y: 574.1,
    projects: [
      project(
        'gz-one-link',
        '万菱汇会员系统',
        '2019',
        'SaaS CRM',
        '会员系统实施开发，完成多业态数据打通。',
        ['会员系统实施开发', '多业态数据打通'],
        'mall-crm',
        '广州',
      ),
      project(
        'gz-joycity',
        '黄埔大悦汇会员系统',
        '2022',
        'SaaS CRM',
        '会员系统实施开发，完成多业态数据打通。',
        ['会员系统实施开发', '多业态数据打通'],
        'mall-crm',
        '广州黄埔',
      ),
      project(
        'gz-igc',
        'IGC 猎德物联平台',
        '2025–2026',
        '数字孪生',
        '对项目及机电设备三维建模，实现数据采集，打通各平台接口，开发告警工单管理系统，形成可视化三维物联平台。',
        ['项目与机电设备三维建模', '数据采集与平台接口打通', '告警工单管理系统', '可视化三维物联平台'],
        'viz-3d',
        '广州猎德',
      ),
      project(
        'gz-hitachi',
        '日立黄埔中心展厅三维可视化大屏',
        '2026',
        '数字孪生',
        '接入电梯遥监系统数据，对项目三维建模，实时展示核心数据与三维内容。',
        ['电梯遥监系统数据接入', '项目三维建模', '实时核心数据与三维展示'],
        'viz-3d',
        '广州黄埔',
      ),
    ],
  },
  {
    id: 'shenzhen',
    name: '深圳',
    region: '华南',
    provinceId: 'CNGD',
    x: 679.5,
    y: 583.1,
    projects: [
      project(
        'sz-kk',
        '京基百纳集团会员系统',
        '2018–2020',
        'SaaS CRM',
        '会员系统实施及多业态数据打通，覆盖南山、罗湖、沙井店。',
        ['会员系统实施开发', '多业态数据打通', '南山 / 罗湖 / 沙井多店落地'],
        'mall-crm',
        '深圳',
      ),
      project(
        'sz-ccone',
        '创城 CCONE 会员系统',
        '2022',
        'SaaS CRM',
        '会员系统实施开发，完成多业态数据打通。',
        ['会员系统实施开发', '多业态数据打通'],
        'mall-crm',
        '深圳',
      ),
      project(
        'sz-jgh',
        '金光华会员系统',
        '2022',
        'SaaS CRM',
        '会员系统实施开发，完成多业态数据打通。',
        ['会员系统实施开发', '多业态数据打通'],
        'mall-crm',
        '深圳',
      ),
      project(
        'sz-hengyu',
        '恒裕会员系统',
        '2022',
        'SaaS CRM',
        '会员系统实施开发，完成多业态数据打通。',
        ['会员系统实施开发', '多业态数据打通'],
        'mall-crm',
        '深圳',
      ),
      project(
        'sz-cohl-hq',
        '中海总部大厦可视化大屏',
        '2023–2024',
        '数字孪生',
        '对接 IOT 平台及运营平台数据，实现大屏业务正常流转。',
        ['可视化大屏系统开发', '对接 IOT 与运营平台', '大屏业务流转'],
        'viz-3d',
        '深圳',
      ),
      project(
        'sz-xinghai-ops',
        '兴海运营管理平台三维可视化模块',
        '2024',
        '零代码三维',
        '嵌入运营平台，输出零代码三维工具，结合兴海 IOT 平台数据实现三维可视化运营。',
        ['三维可视化模块开发', '零代码三维工具输出', '对接兴海 IOT 平台'],
        'nocode-space',
        '深圳',
      ),
      project(
        'sz-xinghai-nation',
        '兴海全国三维数据大屏',
        '2024',
        '数字孪生',
        '接入兴海项目运营平台数据，形成全国可视化大屏。',
        ['全国三维数据大屏开发', '接入运营平台数据'],
        'viz-3d',
        '深圳',
      ),
      project(
        'sz-baoan',
        '宝安体育馆全运会运营大屏',
        '2025',
        '零代码三维',
        '对宝安体育馆三维建模，接入 IOT 平台，进行场馆设备资产运营管理，输出零代码三维工具，实时运维管理三维内容。',
        ['场馆三维建模', '对接 IOT 平台', '设备资产运营管理', '零代码三维工具输出'],
        'nocode-space',
        '深圳宝安',
      ),
    ],
  },
  {
    id: 'foshan',
    name: '佛山',
    region: '华南',
    provinceId: 'CNGD',
    x: 663.7,
    y: 576,
    projects: [
      project(
        'fs-yingxin',
        '盈信集团大会员系统',
        '2020',
        '商业 ERP',
        '大会员系统开发，覆盖顺德、高明、阳江商业会员系统落地，完成多系统数据打通。',
        ['大会员系统开发', '顺德 / 高明 / 阳江商业会员落地', '多系统数据打通'],
        'erp-ka',
        '佛山 / 阳江',
      ),
      project(
        'fs-midea',
        '顺德美的悦然广场会员系统',
        '2020',
        'SaaS CRM',
        '会员系统及多业态数据打通。',
        ['会员系统落地', '多业态数据打通'],
        'mall-crm',
        '佛山顺德',
      ),
      project(
        'fs-hexin',
        '和信广场 ERP 系统',
        '2021',
        '商业 ERP',
        'ERP 系统实施，对接 OA、财务系统数据打通，完成核心数据输出。',
        ['ERP 系统实施', '对接 OA / 财务系统', '核心数据输出'],
        'erp-ka',
        '佛山',
      ),
      project(
        'fs-oct',
        '顺德华侨城会员系统',
        '2022',
        'SaaS CRM',
        '会员系统实施开发，完成多业态数据打通。',
        ['会员系统实施开发', '多业态数据打通'],
        'mall-crm',
        '佛山顺德',
      ),
    ],
  },
  {
    id: 'nanning',
    name: '南宁',
    region: '华南',
    provinceId: 'CNGX',
    x: 587.2,
    y: 584.1,
    projects: [
      project(
        'nn-shengtd',
        '江南盛天地大会员系统',
        '2020',
        'SaaS CRM',
        '大会员系统及多业态数据打通。',
        ['大会员系统落地', '多业态数据打通'],
        'mall-crm',
        '南宁',
      ),
    ],
  },
  {
    id: 'kunming',
    name: '昆明',
    region: '西南',
    provinceId: 'CNYN',
    x: 498.5,
    y: 548.9,
    projects: [
      project(
        'km-xinying',
        '新迎新城会员系统',
        '2021',
        'SaaS CRM',
        '会员系统实施开发，完成多业态数据打通。',
        ['会员系统实施开发', '多业态数据打通'],
        'mall-crm',
        '昆明',
      ),
    ],
  },
  {
    id: 'haikou',
    name: '海口',
    region: '华南',
    provinceId: 'CNHI',
    x: 621.5,
    y: 630.6,
    projects: [
      project(
        'hk-huacai',
        '海南华彩 ERP 系统',
        '2022',
        '商业 ERP',
        'ERP 系统实施，对接 OA、财务系统数据打通。',
        ['ERP 系统实施', '对接 OA / 财务系统'],
        'erp-ka',
        '海南',
      ),
    ],
  },
]

export const MAP_REGIONS = ['全部', '华北', '华东', '华中', '华南', '西南'] as const

export const PROVINCE_SHORT_NAMES: Record<MapProvinceId, string> = {
  CNBJ: '北京',
  CNSH: '上海',
  CNZJ: '浙江',
  CNHB: '湖北',
  CNFJ: '福建',
  CNTW: '台湾',
  CNGD: '广东',
  CNGX: '广西',
  CNYN: '云南',
  CNHI: '海南',
  CNJX: '江西',
  CNHN: '湖南',
}

/** 与 china-map.json Albers 投影质心对齐（由 gen-china-map-data.mjs 生成） */
export const PROVINCE_CENTROIDS: Record<MapProvinceId, { x: number; y: number }> = {
  CNBJ: { x: 681.9, y: 270.3 },
  CNSH: { x: 773.9, y: 418.0 },
  CNZJ: { x: 759.7, y: 456.6 },
  CNHB: { x: 640.0, y: 438.2 },
  CNJX: { x: 696.7, y: 492.8 },
  CNHN: { x: 635.7, y: 498.2 },
  CNFJ: { x: 735.1, y: 515.6 },
  CNTW: { x: 787.3, y: 548.6 },
  CNGD: { x: 667.7, y: 570.7 },
  CNGX: { x: 593.3, y: 566.5 },
  CNYN: { x: 477.4, y: 546.7 },
  CNHI: { x: 612.8, y: 645.5 },
}

export type ProvinceLabel = {
  provinceId: MapProvinceId
  name: string
  region: MapCity['region']
  count: number
  x: number
  y: number
  projects: MapProjectItem[]
}

/** 按省份聚合：标注位置、项目数、全部项目列表 */
export function getProvinceLabels(cities: MapCity[]): ProvinceLabel[] {
  const byProvince = new Map<
    MapProvinceId,
    { count: number; region: MapCity['region']; projects: MapProjectItem[] }
  >()

  for (const city of cities) {
    if (city.projects.length === 0) continue
    const cur = byProvince.get(city.provinceId) ?? {
      count: 0,
      region: city.region,
      projects: [],
    }
    cur.count += city.projects.length
    cur.projects.push(...city.projects)
    byProvince.set(city.provinceId, cur)
  }

  return [...byProvince.entries()]
    .map(([provinceId, data]) => {
      const centroid = PROVINCE_CENTROIDS[provinceId]
      return {
        provinceId,
        name: PROVINCE_SHORT_NAMES[provinceId],
        region: data.region,
        count: data.count,
        x: centroid.x,
        y: centroid.y,
        projects: data.projects.sort((a, b) => b.year.localeCompare(a.year)),
      }
    })
    .sort((a, b) => b.count - a.count)
}

export function getPrimaryCityForProvince(cities: MapCity[], provinceId: string) {
  const matched = cities.filter((city) => city.provinceId === provinceId)
  if (matched.length === 0) return null
  return matched.reduce((best, city) =>
    city.projects.length > best.projects.length ? city : best,
  )
}

export function getProvinceLabel(
  cities: MapCity[],
  provinceId: string,
): ProvinceLabel | null {
  return getProvinceLabels(cities).find((item) => item.provinceId === provinceId) ?? null
}
