<template>
  <div class="mac-card world-map-card">
    <div class="wm-header">
      <div class="wm-header-left">
        <span class="wm-title">访问 IP 地理分布</span>
        <el-radio-group v-model="mapScope" size="small" @change="onScopeChange">
          <el-radio-button value="china">中国省市</el-radio-button>
          <el-radio-button value="world">世界地图</el-radio-button>
        </el-radio-group>
        <el-button
          v-if="mapScope === 'china' && activeProvince"
          size="small"
          type="primary"
          plain
          @click="backToChina"
        >
          ‹ 返回全国（当前：{{ activeProvince }}）
        </el-button>
      </div>

      <div class="wm-legend">
        <span class="wm-leg-item"><i class="leg-dot public"></i>公网 IP</span>
        <span class="wm-leg-item"><i class="leg-dot local"></i>内网 / 本地</span>
        <span class="wm-badge">已定位 {{ validPoints.length }} 个来源</span>
        <div class="wm-zoom-btns">
          <button type="button" class="wm-zbtn" title="放大" @click="zoomMap(1.35)">+</button>
          <button type="button" class="wm-zbtn" title="缩小" @click="zoomMap(0.74)">−</button>
          <button type="button" class="wm-zbtn" title="重置视野" @click="resetView">重置</button>
        </div>
      </div>
    </div>

    <div class="wm-sub-tip">
      {{
        mapScope === 'china'
          ? (activeProvince
              ? `当前为「${activeProvince}」地级市视图，可滚轮缩放或点击上方「返回全国」`
              : '点击任意省份可下钻查看地级市分布，支持滚轮缩放与拖拽漫游')
          : '全球 170+ 国家/地区中文矢量视图，支持滚轮缩放、拖拽漫游与点击聚焦'
      }}
    </div>

    <div class="wm-body">
      <!-- 左侧：ECharts 中国省市 / 世界高精度矢量地图 -->
      <div class="wm-stage">
        <div ref="chartElRef" class="wm-echarts-box"></div>
        <div v-if="!validPoints.length" class="wm-empty-tip">
          暂无可定位的访问 IP 记录
        </div>
      </div>

      <!-- 右侧：来源定位明细列表 -->
      <div class="wm-side-list">
        <div class="wm-side-title">来源定位明细（点击聚焦）</div>
        <div class="wm-side-scroll" v-if="validPoints.length">
          <div
            v-for="pt in validPoints"
            :key="pt.ip"
            class="wm-side-row"
            :class="{ active: activeIp === pt.ip }"
            @click="focusPoint(pt)"
          >
            <span class="side-dot" :class="{ local: pt.is_local }"></span>
            <div class="side-info">
              <div class="side-loc" :title="pt.location">{{ pt.location || pt.country || '未知地区' }}</div>
              <div class="side-ip">{{ pt.ip }}</div>
            </div>
            <span class="side-count">{{ pt.count }}</span>
          </div>
        </div>
        <div v-else class="wm-side-empty">暂无定位数据</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts'
import { feature } from 'topojson-client'
import worldAtlas from 'world-atlas/countries-110m.json'
import chinaGeoJson from 'china-geojson/src/geojson/china.json'

const props = defineProps({
  points: {
    type: Array,
    default: () => [],
  },
})

const mapScope = ref('china') // 'china' | 'world'
const activeProvince = ref('')
const chartElRef = ref(null)
const activeIp = ref('')

let chartInstance = null
let resizeObserver = null
let themeObserver = null
let currentMapKey = 'china_full'
let currentZoom = 1.22

// 34 省地级市 GeoJSON 按需动态加载映射
const PROVINCE_LOADERS = {
  '安徽': () => import('china-geojson/src/geojson/an_hui_geo.json'),
  '澳门': () => import('china-geojson/src/geojson/ao_men_geo.json'),
  '北京': () => import('china-geojson/src/geojson/bei_jing_geo.json'),
  '重庆': () => import('china-geojson/src/geojson/chong_qing_geo.json'),
  '福建': () => import('china-geojson/src/geojson/fu_jian_geo.json'),
  '甘肃': () => import('china-geojson/src/geojson/gan_su_geo.json'),
  '广东': () => import('china-geojson/src/geojson/guang_dong_geo.json'),
  '广西': () => import('china-geojson/src/geojson/guang_xi_geo.json'),
  '贵州': () => import('china-geojson/src/geojson/gui_zhou_geo.json'),
  '海南': () => import('china-geojson/src/geojson/hai_nan_geo.json'),
  '黑龙江': () => import('china-geojson/src/geojson/hei_long_jiang_geo.json'),
  '河北': () => import('china-geojson/src/geojson/he_bei_geo.json'),
  '河南': () => import('china-geojson/src/geojson/he_nan_geo.json'),
  '湖北': () => import('china-geojson/src/geojson/hu_bei_geo.json'),
  '湖南': () => import('china-geojson/src/geojson/hu_nan_geo.json'),
  '江苏': () => import('china-geojson/src/geojson/jiang_su_geo.json'),
  '江西': () => import('china-geojson/src/geojson/jiang_xi_geo.json'),
  '吉林': () => import('china-geojson/src/geojson/ji_lin_geo.json'),
  '辽宁': () => import('china-geojson/src/geojson/liao_ning_geo.json'),
  '内蒙古': () => import('china-geojson/src/geojson/nei_meng_gu_geo.json'),
  '宁夏': () => import('china-geojson/src/geojson/ning_xia_geo.json'),
  '青海': () => import('china-geojson/src/geojson/qing_hai_geo.json'),
  '上海': () => import('china-geojson/src/geojson/shang_hai_geo.json'),
  '山东': () => import('china-geojson/src/geojson/shan_dong_geo.json'),
  '陕西': () => import('china-geojson/src/geojson/shan_xi_1_geo.json'),
  '山西': () => import('china-geojson/src/geojson/shan_xi_2_geo.json'),
  '四川': () => import('china-geojson/src/geojson/si_chuan_geo.json'),
  '台湾': () => import('china-geojson/src/geojson/tai_wan_geo.json'),
  '天津': () => import('china-geojson/src/geojson/tian_jin_geo.json'),
  '香港': () => import('china-geojson/src/geojson/xiang_gang_geo.json'),
  '新疆': () => import('china-geojson/src/geojson/xin_jiang_geo.json'),
  '西藏': () => import('china-geojson/src/geojson/xi_zang_geo.json'),
  '云南': () => import('china-geojson/src/geojson/yun_nan_geo.json'),
  '浙江': () => import('china-geojson/src/geojson/zhe_jiang_geo.json'),
}

const COUNTRY_ZH_MAP = {
  'China': '中国',
  'Taiwan': '中国台湾',
  'Hong Kong': '中国香港',
  'Macao': '中国澳门',
  'United States of America': '美国',
  'Canada': '加拿大',
  'Mexico': '墨西哥',
  'Greenland': '格陵兰',
  'Brazil': '巴西',
  'Argentina': '阿根廷',
  'Chile': '智利',
  'Colombia': '哥伦比亚',
  'Peru': '秘鲁',
  'Venezuela': '委内瑞拉',
  'Ecuador': '厄瓜多尔',
  'Bolivia': '玻利维亚',
  'Paraguay': '巴拉圭',
  'Uruguay': '乌拉圭',
  'Cuba': '古巴',
  'Panama': '巴拿马',
  'Russia': '俄罗斯',
  'United Kingdom': '英国',
  'Ireland': '爱尔兰',
  'France': '法国',
  'Germany': '德国',
  'Italy': '意大利',
  'Spain': '西班牙',
  'Portugal': '葡萄牙',
  'Netherlands': '荷兰',
  'Belgium': '比利时',
  'Switzerland': '瑞士',
  'Austria': '奥地利',
  'Poland': '波兰',
  'Ukraine': '乌克兰',
  'Belarus': '白俄罗斯',
  'Sweden': '瑞典',
  'Norway': '挪威',
  'Finland': '芬兰',
  'Denmark': '丹麦',
  'Iceland': '冰岛',
  'Czechia': '捷克',
  'Slovakia': '斯洛伐克',
  'Hungary': '匈牙利',
  'Romania': '罗马尼亚',
  'Bulgaria': '保加利亚',
  'Greece': '希腊',
  'Japan': '日本',
  'South Korea': '韩国',
  'North Korea': '朝鲜',
  'Mongolia': '蒙古',
  'India': '印度',
  'Pakistan': '巴基斯坦',
  'Bangladesh': '孟加拉国',
  'Sri Lanka': '斯里兰卡',
  'Nepal': '尼泊尔',
  'Myanmar': '缅甸',
  'Thailand': '泰国',
  'Vietnam': '越南',
  'Laos': '老挝',
  'Cambodia': '柬埔寨',
  'Malaysia': '马来西亚',
  'Singapore': '新加坡',
  'Indonesia': '印度尼西亚',
  'Philippines': '菲律宾',
  'Kazakhstan': '哈萨克斯坦',
  'Uzbekistan': '乌兹别克斯坦',
  'Afghanistan': '阿富汗',
  'Iran': '伊朗',
  'Iraq': '伊拉克',
  'Turkey': '土耳其',
  'Israel': '以色列',
  'Saudi Arabia': '沙特阿拉伯',
  'United Arab Emirates': '阿联酋',
  'Qatar': '卡塔尔',
  'Australia': '澳大利亚',
  'New Zealand': '新西兰',
  'Egypt': '埃及',
  'South Africa': '南非',
  'Nigeria': '尼日利亚',
  'Kenya': '肯尼亚',
  'Morocco': '摩洛哥',
  'Algeria': '阿尔及利亚',
  'Ethiopia': '埃塞俄比亚',
}

function crossesAntimeridian(ring) {
  if (!Array.isArray(ring) || ring.length < 2) return false
  for (let i = 1; i < ring.length; i++) {
    if (Math.abs(ring[i][0] - ring[i - 1][0]) > 180) return true
  }
  return false
}

function sanitizeGeometry(geometry) {
  if (!geometry) return null
  if (geometry.type === 'Polygon') {
    const rings = (geometry.coordinates || []).filter((ring) => !crossesAntimeridian(ring))
    return rings.length ? { ...geometry, coordinates: rings } : null
  }
  if (geometry.type === 'MultiPolygon') {
    const polys = (geometry.coordinates || [])
      .map((poly) => poly.filter((ring) => !crossesAntimeridian(ring)))
      .filter((poly) => poly.length > 0)
    return polys.length ? { ...geometry, coordinates: polys } : null
  }
  return geometry
}

function ensureBaseMapsRegistered() {
  if (!echarts.getMap('china_full')) {
    echarts.registerMap('china_full', chinaGeoJson)
  }
  if (!echarts.getMap('world_ne_zh')) {
    const geoJson = feature(worldAtlas, worldAtlas.objects.countries)
    geoJson.features = (geoJson.features || [])
      .filter((f) => String(f.id) !== '010' && f.properties?.name !== 'Antarctica')
      .map((f) => {
        const cleanGeo = sanitizeGeometry(f.geometry)
        if (!cleanGeo) return null
        const enName = f.properties?.name || ''
        return {
          ...f,
          geometry: cleanGeo,
          properties: {
            ...f.properties,
            name: COUNTRY_ZH_MAP[enName] || enName,
          },
        }
      })
      .filter(Boolean)
    echarts.registerMap('world_ne_zh', geoJson)
  }
}

const validPoints = computed(() => {
  return (props.points || [])
    .filter((p) => Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lon)))
    .map((p) => ({
      ...p,
      lat: Number(p.lat),
      lon: Number(p.lon),
      count: Number(p.count || 1),
    }))
})

const maxCount = computed(() => {
  return Math.max(1, ...validPoints.value.map((p) => p.count))
})

function isDarkMode() {
  return document.documentElement.getAttribute('data-theme') === 'dark'
}

function buildOption(customCenter = null, customZoom = null) {
  const dark = isDarkMode()
  const isChinaView = mapScope.value === 'china'
  const isProvinceDrill = isChinaView && Boolean(activeProvince.value)

  const publicData = []
  const localData = []
  for (const p of validPoints.value) {
    const ratio = p.count / maxCount.value
    const size = Math.round(9 + ratio * 11)
    const item = {
      name: p.location || p.country || p.ip,
      value: [p.lon, p.lat, p.count],
      symbolSize: size,
      raw: p,
    }
    if (p.is_local) localData.push(item)
    else publicData.push(item)
  }

  const defaultCenter = isProvinceDrill
    ? undefined
    : isChinaView
      ? [105, 35.5]
      : [20, 22]

  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      confine: true,
      backgroundColor: dark ? 'rgba(28, 28, 34, 0.94)' : 'rgba(255, 255, 255, 0.96)',
      borderColor: dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
      borderWidth: 1,
      textStyle: {
        color: dark ? '#f5f5f7' : '#1d1d1f',
        fontSize: 12,
      },
      formatter(params) {
        const raw = params?.data?.raw
        if (!raw) {
          if (!params?.name) return ''
          const drillHint =
            isChinaView && !isProvinceDrill && PROVINCE_LOADERS[params.name]
              ? '<div style="font-size:11px;opacity:0.65;margin-top:2px;">点击下钻查看地级市</div>'
              : ''
          return `<div style="font-weight:600">${params.name}</div>${drillHint}`
        }
        const badgeColor = raw.is_local ? '#28cd41' : '#007aff'
        const badgeText = raw.is_local ? '内网/本地' : '公网'
        return `
          <div style="min-width:180px;line-height:1.65;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:4px;border-bottom:1px solid ${dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'};padding-bottom:4px;">
              <strong style="font-family:monospace;font-size:13px;">${raw.ip}</strong>
              <span style="padding:1px 6px;border-radius:5px;font-size:10.5px;font-weight:600;color:#fff;background:${badgeColor};">${badgeText}</span>
            </div>
            <div>归属地：<strong>${raw.location || raw.country || '未知'}</strong></div>
            ${raw.isp ? `<div>运营商：<strong>${raw.isp}</strong></div>` : ''}
            <div>访问频次：<strong style="color:${badgeColor};">${raw.count} 次</strong></div>
            <div style="opacity:0.7;font-size:11px;font-family:monospace;">经纬度：${raw.lat}, ${raw.lon}</div>
          </div>
        `
      },
    },
    geo: {
      map: currentMapKey,
      roam: true,
      zoom: customZoom ?? currentZoom,
      center: customCenter ?? defaultCenter,
      scaleLimit: { min: 1, max: 10 },
      label: {
        show: isChinaView,
        fontSize: isProvinceDrill ? 10.5 : 9.5,
        color: dark ? 'rgba(235, 240, 250, 0.72)' : 'rgba(45, 58, 78, 0.72)',
      },
      itemStyle: {
        areaColor: dark ? '#242b3a' : '#ffffff',
        borderColor: dark ? '#3e4a63' : '#c0cfe2',
        borderWidth: isProvinceDrill ? 1.1 : 0.85,
      },
      emphasis: {
        label: {
          show: true,
          color: dark ? '#ffffff' : '#1d1d1f',
          fontSize: 11,
          fontWeight: 600,
        },
        itemStyle: {
          areaColor: dark ? '#313d54' : '#e6f0ff',
          borderColor: '#007aff',
          borderWidth: 1.2,
        },
      },
    },
    series: [
      {
        name: '公网 IP',
        type: 'effectScatter',
        coordinateSystem: 'geo',
        data: publicData,
        showEffectOn: 'render',
        rippleEffect: { brushType: 'stroke', scale: 3.4, period: 4 },
        itemStyle: {
          color: '#007aff',
          shadowBlur: 10,
          shadowColor: 'rgba(0, 122, 255, 0.45)',
        },
        zlevel: 2,
      },
      {
        name: '内网 / 本地',
        type: 'effectScatter',
        coordinateSystem: 'geo',
        data: localData,
        showEffectOn: 'render',
        rippleEffect: { brushType: 'stroke', scale: 3.2, period: 4.5 },
        itemStyle: {
          color: '#28cd41',
          shadowBlur: 10,
          shadowColor: 'rgba(40, 205, 65, 0.45)',
        },
        zlevel: 2,
      },
    ],
  }
}

function renderChart(center = null, zoom = null) {
  if (!chartInstance) return
  chartInstance.setOption(buildOption(center, zoom), { notMerge: true })
}

async function drillToProvince(provinceName) {
  const loader = PROVINCE_LOADERS[provinceName]
  if (!loader) return
  const mapKey = `china_prov_${provinceName}`
  if (!echarts.getMap(mapKey)) {
    const mod = await loader()
    echarts.registerMap(mapKey, mod.default || mod)
  }
  activeProvince.value = provinceName
  currentMapKey = mapKey
  currentZoom = 1.12
  renderChart(null, currentZoom)
}

function backToChina() {
  activeProvince.value = ''
  currentMapKey = 'china_full'
  currentZoom = 1.22
  renderChart([105, 35.5], currentZoom)
}

function onScopeChange(scope) {
  activeProvince.value = ''
  if (scope === 'china') {
    currentMapKey = 'china_full'
    currentZoom = 1.22
    renderChart([105, 35.5], currentZoom)
  } else {
    currentMapKey = 'world_ne_zh'
    currentZoom = 1.18
    renderChart([20, 22], currentZoom)
  }
}

function focusPoint(pt) {
  if (!pt || !chartInstance) return
  activeIp.value = pt.ip
  // 若点在中国境内且在世界视角，自动或聚焦至该点
  currentZoom = activeProvince.value ? 2.2 : 3.5
  renderChart([pt.lon, pt.lat], currentZoom)
}

function zoomMap(factor) {
  if (!chartInstance) return
  const opt = chartInstance.getOption()
  const curZoom = Number(opt?.geo?.[0]?.zoom || currentZoom)
  const curCenter = opt?.geo?.[0]?.center
  currentZoom = Math.min(10, Math.max(1, Number((curZoom * factor).toFixed(2))))
  chartInstance.setOption({ geo: { zoom: currentZoom, center: curCenter } })
}

function resetView() {
  activeIp.value = ''
  if (mapScope.value === 'china') {
    if (activeProvince.value) {
      currentZoom = 1.12
      renderChart(null, currentZoom)
    } else {
      backToChina()
    }
  } else {
    currentZoom = 1.18
    renderChart([20, 22], currentZoom)
  }
}

watch(
  validPoints,
  () => {
    renderChart()
  },
  { deep: true }
)

onMounted(() => {
  ensureBaseMapsRegistered()
  if (!chartElRef.value) return
  chartInstance = echarts.init(chartElRef.value)
  renderChart([105, 35.5], currentZoom)

  chartInstance.on('click', (params) => {
    const raw = params?.data?.raw
    if (raw?.ip) {
      activeIp.value = raw.ip
      return
    }
    // 在中国全国视图下点击任意省份，下钻至地级市视图
    if (mapScope.value === 'china' && !activeProvince.value && params?.name && PROVINCE_LOADERS[params.name]) {
      drillToProvince(params.name)
    }
  })

  resizeObserver = new ResizeObserver(() => {
    chartInstance?.resize()
  })
  resizeObserver.observe(chartElRef.value)

  themeObserver = new MutationObserver(() => {
    renderChart()
  })
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  })
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  themeObserver?.disconnect()
  chartInstance?.dispose()
  chartInstance = null
})
</script>

<style scoped>
.world-map-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.wm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.wm-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.wm-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--mac-text-primary);
}

.wm-sub-tip {
  font-size: 12px;
  color: var(--mac-text-secondary);
  margin-top: -2px;
}

.wm-legend {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--mac-text-secondary);
  flex-wrap: wrap;
}

.wm-leg-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.leg-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}

.leg-dot.public {
  background: #007aff;
}

.leg-dot.local {
  background: #28cd41;
}

.wm-badge {
  padding: 2px 9px;
  border-radius: 99px;
  background: rgba(0, 122, 255, 0.1);
  color: #0066d6;
  font-weight: 600;
  font-size: 11.5px;
}

.wm-zoom-btns {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.wm-zbtn {
  border: 1px solid var(--mac-divider);
  background: rgba(255, 255, 255, 0.85);
  color: var(--mac-text-primary);
  border-radius: 7px;
  padding: 2px 8px;
  font-size: 12px;
  cursor: pointer;
}

.wm-zbtn:hover {
  border-color: #007aff;
  color: #007aff;
}

.wm-body {
  display: flex;
  gap: 14px;
  min-height: 380px;
}

.wm-stage {
  flex: 1;
  min-width: 0;
  height: 390px;
  position: relative;
  border-radius: 12px;
  background: linear-gradient(180deg, #eef4fb 0%, #e4edf8 100%);
  border: 1px solid rgba(0, 0, 0, 0.06);
  overflow: hidden;
}

.wm-echarts-box {
  width: 100%;
  height: 100%;
}

.wm-empty-tip {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 12px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.86);
  font-size: 12px;
  color: #6e6e73;
  pointer-events: none;
}

.wm-side-list {
  width: 242px;
  flex-shrink: 0;
  height: 390px;
  border: 1px solid var(--mac-divider);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.58);
}

.wm-side-title {
  padding: 10px 12px;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--mac-text-primary);
  border-bottom: 1px solid var(--mac-divider);
}

.wm-side-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.wm-side-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.14s ease;
}

.wm-side-row:hover {
  background: rgba(0, 122, 255, 0.07);
}

.wm-side-row.active {
  background: rgba(0, 122, 255, 0.14);
}

.side-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #007aff;
  flex-shrink: 0;
}

.side-dot.local {
  background: #28cd41;
}

.side-info {
  flex: 1;
  min-width: 0;
}

.side-loc {
  font-size: 12px;
  font-weight: 600;
  color: var(--mac-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.side-ip {
  font-size: 11px;
  color: var(--mac-text-secondary);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.side-count {
  font-size: 11.5px;
  font-weight: 700;
  color: #007aff;
  font-variant-numeric: tabular-nums;
}

.wm-side-empty {
  padding: 24px 12px;
  font-size: 12px;
  color: var(--mac-text-secondary);
  text-align: center;
}

:global([data-theme="dark"]) .wm-stage {
  background: linear-gradient(180deg, #151a24 0%, #0f131c 100%);
  border-color: rgba(255, 255, 255, 0.08);
}

:global([data-theme="dark"]) .wm-zbtn {
  background: #24242c;
  border-color: rgba(255, 255, 255, 0.12);
  color: #e5e5ea;
}

:global([data-theme="dark"]) .wm-side-list {
  background: rgba(28, 28, 34, 0.72);
}

@media (max-width: 900px) {
  .wm-body {
    flex-direction: column;
  }
  .wm-side-list {
    width: 100%;
    height: 220px;
  }
}
</style>
