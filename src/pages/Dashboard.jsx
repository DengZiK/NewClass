import { useState, useEffect } from 'react'
import { getStudents, getActivities } from '../utils/storage'
import { useAuth } from '../contexts/AuthContext'
import './Dashboard.css'

export default function Dashboard() {
  const { user, isAdmin } = useAuth()
  const [stats, setStats] = useState({ totalStudents: 0, maleCount: 0, femaleCount: 0, totalActivities: 0, leagueCount: 0 })
  const [allStudents, setAllStudents] = useState([])

  useEffect(() => {
    const load = async () => {
      const students = await getStudents()
      const activities = await getActivities()
      const isLeague = (s) => s.leagueMember === '是' || s.leagueMember === '团员' || s.leagueMember === '1'
      setAllStudents(students)
      setStats({
        totalStudents: students.length,
        maleCount: students.filter((s) => s.gender === '男').length,
        femaleCount: students.filter((s) => s.gender === '女').length,
        totalActivities: activities.length,
        leagueCount: students.filter(isLeague).length,
      })
    }
    load()
  }, [user, isAdmin])

  const statCards = [
    {
      label: '学生总数',
      value: stats.totalStudents,
      icon: '👥',
      color: '#4f46e5',
      bg: '#eef2ff',
    },
    {
      label: '男生',
      value: stats.maleCount,
      icon: '👦',
      color: '#2563eb',
      bg: '#dbeafe',
    },
    {
      label: '女生',
      value: stats.femaleCount,
      icon: '👧',
      color: '#db2777',
      bg: '#fce7f3',
    },
    {
      label: '活动总数',
      value: stats.totalActivities,
      icon: '📋',
      color: '#10b981',
      bg: '#d1fae5',
    },
    {
      label: '团员人数',
      value: stats.leagueCount,
      icon: '🏅',
      color: '#f59e0b',
      bg: '#fef3c7',
    },
  ]

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1 className="dashboard-title">
          <img src="/lydx.jpg" alt="校徽" className="school-badge" />
          计科25级本科2班
        </h1>
        <p>欢迎使用班级管理系统，查看班级整体概况</p>
      </div>

      <div className="stats-grid">
        {statCards.map((card, i) => (
          <div key={i} className="stat-card card">
            <div className="stat-icon" style={{ background: card.bg, color: card.color }}>
              {card.icon}
            </div>
            <div className="stat-info">
              <span className="stat-value">{card.value}</span>
              <span className="stat-label">{card.label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h3 className="section-title">👫 男女比例</h3>
          <GenderChart male={stats.maleCount} female={stats.femaleCount} />
        </div>
        <div className="card">
          <h3 className="section-title">🏅 团员情况</h3>
          <LeagueChart students={allStudents} />
        </div>
        <div className="card chart-full">
          <h3 className="section-title">🗺️ 生源分布</h3>
          <OriginChart students={allStudents} />
        </div>
      </div>
    </div>
  )
}

const COLORS = ['#4f46e5','#db2777','#10b981','#f59e0b','#3b82f6','#8b5cf6','#ec4899','#06b6d4','#84cc16','#f97316','#6366f1','#14b8a6']

// ========== 身份证号解析籍贯 ==========
const provinceMap = {
  '11': '北京市', '12': '天津市', '13': '河北省', '14': '山西省', '15': '内蒙古',
  '21': '辽宁省', '22': '吉林省', '23': '黑龙江省',
  '31': '上海市', '32': '江苏省', '33': '浙江省', '34': '安徽省', '35': '福建省', '36': '江西省', '37': '山东省',
  '41': '河南省', '42': '湖北省', '43': '湖南省',
  '44': '广东省', '45': '广西', '46': '海南省',
  '50': '重庆市', '51': '四川省', '52': '贵州省', '53': '云南省', '54': '西藏',
  '61': '陕西省', '62': '甘肃省', '63': '青海省', '64': '宁夏', '65': '新疆',
  '71': '台湾省', '81': '香港', '82': '澳门',
}

function getNativePlace(idCard) {
  if (!idCard || idCard.length < 6) return ''
  const code = idCard.substring(0, 2)
  return provinceMap[code] || ''
}

function GenderChart({ male, female }) {
  const total = male + female
  if (total === 0) return <EmptyChart message="暂无学生数据" />

  const femalePercent = Math.round((female / total) * 100)
  const malePercent = 100 - femalePercent
  const r = 60
  const circ = 2 * Math.PI * r
  const femaleDash = (female / total) * circ

  return (
    <div className="chart-wrap">
      <svg viewBox="0 0 160 160" className="donut-svg">
        <circle cx="80" cy="80" r={r} fill="none" stroke="#f0f4ff" strokeWidth="22" />
        <circle cx="80" cy="80" r={r} fill="none" stroke="#db2777" strokeWidth="22"
          strokeDasharray={`${femaleDash} ${circ - femaleDash}`}
          transform="rotate(-90 80 80)" strokeLinecap="round" />
        <circle cx="80" cy="80" r={r} fill="none" stroke="#2563eb" strokeWidth="22"
          strokeDasharray={`${circ - femaleDash} ${femaleDash}`}
          strokeDashoffset={-femaleDash}
          transform="rotate(-90 80 80)" strokeLinecap="round" />
        <text x="80" y="75" textAnchor="middle" className="donut-num">{total}</text>
        <text x="80" y="98" textAnchor="middle" className="donut-sub">总人数</text>
      </svg>
      <div className="chart-legend">
        <div className="legend-item"><i style={{background:'#2563eb'}} />男生 {male}人 · {malePercent}%</div>
        <div className="legend-item"><i style={{background:'#db2777'}} />女生 {female}人 · {femalePercent}%</div>
      </div>
    </div>
  )
}

function OriginChart({ students }) {
  const map = {}
  students.forEach(s => {
    const place = getNativePlace(s.idCard)
    const key = place || '未知'
    map[key] = (map[key] || 0) + 1
  })
  const entries = Object.entries(map).sort((a, b) => b[1] - a[1])
  const total = students.length
  if (total === 0) return <EmptyChart message="暂无学生数据" />

  const r = 60; const cx = 80; const cy = 80; const circ = 2 * Math.PI * r
  let offset = 0
  const slices = entries.map(([name, count], i) => {
    const dash = (count / total) * circ
    const slice = { name, count, dash, offset, color: COLORS[i % COLORS.length] }
    offset += dash
    return slice
  })

  return (
    <div className="chart-wrap">
      <svg viewBox="0 0 160 160" className="donut-svg">
        {slices.map((s, i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth="22"
            strokeDasharray={`${s.dash} ${circ - s.dash}`}
            strokeDashoffset={-s.offset}
            transform="rotate(-90 80 80)" strokeLinecap="butt" />
        ))}
        <text x="80" y="75" textAnchor="middle" className="donut-num">{total}</text>
        <text x="80" y="98" textAnchor="middle" className="donut-sub">生源数</text>
      </svg>
      <div className="chart-legend origin-legend origin-right">
        {entries.map(([name, count], i) => (
          <div key={i} className="legend-item legend-tag">
            <i style={{background: COLORS[i % COLORS.length]}} />
            {name} {count}人 · {Math.round((count / total) * 100)}%
          </div>
        ))}
      </div>
    </div>
  )
}

function LeagueChart({ students }) {
  const isLeague = (s) => s.leagueMember === '是' || s.leagueMember === '团员' || s.leagueMember === '1'
  const leagueCount = students.filter(isLeague).length
  const nonLeagueCount = students.length - leagueCount
  const total = students.length
  if (total === 0) return <EmptyChart message="暂无学生数据" />

  const leaguePercent = Math.round((leagueCount / total) * 100)
  const nonLeaguePercent = 100 - leaguePercent
  const r = 60; const circ = 2 * Math.PI * r
  const leagueDash = (leagueCount / total) * circ

  return (
    <div className="chart-wrap">
      <svg viewBox="0 0 160 160" className="donut-svg">
        <circle cx="80" cy="80" r={r} fill="none" stroke="#fef3c7" strokeWidth="22" />
        <circle cx="80" cy="80" r={r} fill="none" stroke="#f59e0b" strokeWidth="22"
          strokeDasharray={`${leagueDash} ${circ - leagueDash}`}
          transform="rotate(-90 80 80)" strokeLinecap="round" />
        <circle cx="80" cy="80" r={r} fill="none" stroke="#94a3b8" strokeWidth="22"
          strokeDasharray={`${circ - leagueDash} ${leagueDash}`}
          strokeDashoffset={-leagueDash}
          transform="rotate(-90 80 80)" strokeLinecap="round" />
        <text x="80" y="75" textAnchor="middle" className="donut-num">{total}</text>
        <text x="80" y="98" textAnchor="middle" className="donut-sub">总人数</text>
      </svg>
      <div className="chart-legend">
        <div className="legend-item"><i style={{background:'#f59e0b'}} />团员 {leagueCount}人 · {leaguePercent}%</div>
        <div className="legend-item"><i style={{background:'#94a3b8'}} />非团员 {nonLeagueCount}人 · {nonLeaguePercent}%</div>
      </div>
    </div>
  )
}

function EmptyChart({ message }) {
  return <div className="empty-chart">{message}</div>
}
