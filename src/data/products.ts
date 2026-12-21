import { Building2, Plane, Trees } from 'lucide-react'
import { asset } from '../lib/asset'

export const PRODUCT_CASES = [
  {
    id: 'flight',
    title: '飞越陆家嘴',
    category: 'Drone flight',
    cover: asset('experiences/flight.jpg'),
    icon: Plane,
    description: '沿黄浦江起飞，驾驶无人机穿行于陆家嘴三塔之间。',
    action: '进入飞行',
  },
  {
    id: 'garden',
    title: '松间庭院',
    category: 'Blender',
    cover: asset('experiences/front.webp'),
    icon: Trees,
    description: '绕过池畔黑松，看看后院的红枫与茶亭。',
    action: '漫游庭院',
  },
  {
    id: 'tower',
    title: '中海总部大厦',
    category: 'Digital twin',
    cover: asset('experiences/tower.webp'),
    icon: Building2,
    description: '切换楼宇视角，查看热力分布与设备点位。',
    action: '探索楼宇',
  },
] as const

export type ProductCase = (typeof PRODUCT_CASES)[number]
