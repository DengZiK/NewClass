import express from 'express'
import cors from 'cors'
import sqlite3 from 'sqlite3'
import fs from 'fs'
import path from 'path'
import * as XLSX from 'xlsx'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DB_FILE = path.join(__dirname, 'data.sqlite')
const KEY_FILE_PUBLIC = path.join(__dirname, 'public', 'key.xlsx')
const KEY_FILE_ROOT = path.join(__dirname, 'key.xlsx')
const KEY_FILE = fs.existsSync(KEY_FILE_PUBLIC) ? KEY_FILE_PUBLIC : KEY_FILE_ROOT

const app = express()
app.use(cors())
app.use(express.json({ limit: '10mb' }))

const db = new sqlite3.Database(DB_FILE)
const run = (sql, params = []) => new Promise((resolve, reject) => db.run(sql, params, function (err) {
  if (err) return reject(err)
  resolve(this)
}))
const get = (sql, params = []) => new Promise((resolve, reject) => db.get(sql, params, (err, row) => {
  if (err) return reject(err)
  resolve(row)
}))
const all = (sql, params = []) => new Promise((resolve, reject) => db.all(sql, params, (err, rows) => {
  if (err) return reject(err)
  resolve(rows)
}))

function normalizeJson(value, fallback = []) {
  if (!value) return fallback
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

function serializeJson(value) {
  return JSON.stringify(value || [])
}

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

async function createTables() {
  await run(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE,
    password TEXT,
    role TEXT,
    displayName TEXT
  )`)
  await run(`CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY,
    name TEXT,
    studentId TEXT,
    gender TEXT,
    phone TEXT,
    address TEXT,
    className TEXT,
    dormitory TEXT,
    building TEXT,
    idCard TEXT,
    createdBy TEXT,
    createdAt TEXT
  )`)  // 迁移：添加 building 列（如果不存在）
  try { await run(`ALTER TABLE students ADD COLUMN building TEXT DEFAULT ''`); console.log('已添加 building 列') } catch (_) {}
  try { await run(`ALTER TABLE students ADD COLUMN leagueMember TEXT DEFAULT ''`); console.log('已添加 leagueMember 列') } catch (_) {}  await run(`CREATE TABLE IF NOT EXISTS activities (
    id TEXT PRIMARY KEY,
    title TEXT,
    type TEXT,
    date TEXT,
    location TEXT,
    description TEXT,
    participants TEXT,
    photos TEXT,
    createdBy TEXT,
    createdAt TEXT
  )`)
  await run(`CREATE TABLE IF NOT EXISTS custom_activity_types (
    name TEXT PRIMARY KEY
  )`)
  await run(`CREATE TABLE IF NOT EXISTS honors (
    id TEXT PRIMARY KEY,
    title TEXT,
    level TEXT,
    date TEXT,
    description TEXT,
    studentId TEXT,
    studentName TEXT,
    files TEXT,
    createdBy TEXT,
    createdAt TEXT
  )`)
}

async function seedUsers() {
  const users = []
  if (fs.existsSync(KEY_FILE)) {
    try {
      const raw = fs.readFileSync(KEY_FILE)
      const workbook = XLSX.read(raw, { type: 'buffer' })
      const sheet = workbook.Sheets[workbook.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 })
      rows.slice(1).forEach(([username, password, role]) => {
        if (!username || !password) return
        users.push({
          id: makeId(),
          username: String(username).trim(),
          password: String(password).trim(),
          role: String(role || '').trim() === 'admin' ? 'admin' : 'user',
          displayName: String(username).trim(),
        })
      })
    } catch (error) {
      console.error('读取 key.xlsx 失败:', error)
    }
  }

  if (users.length === 0) {
    users.push({ id: makeId(), username: 'admin', password: 'admin0902', role: 'admin', displayName: '管理员' })
    users.push({ id: makeId(), username: 'user', password: 'user123', role: 'user', displayName: '普通用户' })
  }

  for (const user of users) {
    await run(
      `INSERT OR IGNORE INTO users (id, username, password, role, displayName) VALUES (?, ?, ?, ?, ?)`,
      [user.id, user.username, user.password, user.role, user.displayName]
    )
  }
}

async function getUserByUsername(username) {
  return get('SELECT username, role, displayName FROM users WHERE username = ?', [username])
}

async function seedDemoData() {
  const existing = await get('SELECT id FROM students LIMIT 1')
  if (existing) return
  const admin = await getUserByUsername('admin')
  const adminName = admin?.username || 'admin'

  const demoStudents = [
    { name: '张三', studentId: '2024001', gender: '男', phone: '13800001001', address: '北京市海淀区', className: '高一(1)班', dormitory: 'A栋101', idCard: '110108200601011234', leagueMember: '是' },
    { name: '李四', studentId: '2024002', gender: '女', phone: '13800001002', address: '上海市浦东新区', className: '高一(1)班', dormitory: 'B栋202', idCard: '310115200603154567', leagueMember: '是' },
    { name: '王五', studentId: '2024003', gender: '男', phone: '13800001003', address: '广州市天河区', className: '高一(1)班', dormitory: 'A栋102', idCard: '440106200508209876', leagueMember: '否' },
    { name: '赵六', studentId: '2024004', gender: '女', phone: '13800001004', address: '深圳市南山区', className: '高一(1)班', dormitory: 'B栋203', idCard: '440305200512053210', leagueMember: '是' },
    { name: '孙七', studentId: '2024005', gender: '男', phone: '13800001005', address: '成都市武侯区', className: '高一(1)班', dormitory: 'A栋103', idCard: '510107200610104321', leagueMember: '否' },
  ]

  const studentIds = []
  for (const student of demoStudents) {
    const id = makeId()
    studentIds.push(id)
    await run(
      `INSERT INTO students (id, name, studentId, gender, phone, address, className, dormitory, idCard, leagueMember, createdBy, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, student.name, student.studentId, student.gender, student.phone, student.address, student.className, student.dormitory, student.idCard, student.leagueMember || '', adminName, new Date().toISOString()]
    )
  }

  await run(`INSERT OR IGNORE INTO custom_activity_types (name) VALUES (?)`, ['主题班会'])
  await run(`INSERT OR IGNORE INTO custom_activity_types (name) VALUES (?)`, ['社团活动'])

  const activities = [
    { title: '2024年秋季运动会', type: '体育比赛', date: '2024-10-15', location: '学校操场', description: '班级在运动会中获得团体总分第二名，接力赛第一名', photos: [
      { name: '运动会合影.jpg', size: 1024, type: 'image/jpeg', data: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZGRlOGYwIi8+PHRleHQgeD0iMjAwIiB5PSIxMzAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9IiM5NGEzYjgiPuS9k+iCsuiBlOe9keW9seWVpjwvdGV4dD48dGV4dCB4PSIyMDAiIHk9IjE2MCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk0YTNiOCI+5Lqk5rWB5LyaPC90ZXh0Pjwvc3ZnPg==' },
      { name: '接力赛冲刺.jpg', size: 2048, type: 'image/jpeg', data: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjBlOGQ4Ii8+PHRleHQgeD0iMjAwIiB5PSIxMzAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9IiNlODc5NDEiPuaypeaOmui1m+WGsuWIhumUiDwvdGV4dD48dGV4dCB4PSIyMDAiIHk9IjE2MCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1zaXplPSIxNCIgZmlsbD0iI2U4Nzk0MSI+56ys5LiA5ZCNPC90ZXh0Pjwvc3ZnPg==' },
    ] },
    { title: '学雷锋志愿服务', type: '志愿服务', date: '2024-11-05', location: '社区养老院', description: '全班同学前往社区养老院开展志愿服务活动，帮助老人打扫卫生、表演节目' },
    { title: '班级春游', type: '班级活动', date: '2025-04-20', location: '西山森林公园', description: '组织全班同学春游踏青，开展户外拓展活动' },
  ]

  for (const activity of activities) {
    await run(
      `INSERT INTO activities (id, title, type, date, location, description, participants, photos, createdBy, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [makeId(), activity.title, activity.type, activity.date, activity.location, activity.description, serializeJson(studentIds), serializeJson(activity.photos || []), adminName, new Date().toISOString()]
    )
  }

  const demoHonors = [
    { title: '优秀班集体', level: '校级', date: '2025-06-01', description: '荣获校级优秀班集体称号', studentIndex: -1 },
    { title: '文明班级', level: '市级', date: '2024-12-20', description: '评为市级文明班级', studentIndex: -1 },
    { title: '三好学生', level: '校级', date: '2025-01-10', description: '表现优秀', studentIndex: 0 },
    { title: '优秀志愿者', level: '市级', date: '2024-12-05', description: '积极参与志愿服务', studentIndex: 1 },
    { title: '学习标兵', level: '区级', date: '2024-11-20', description: '学习成绩优异', studentIndex: 2 },
  ]

  for (const honor of demoHonors) {
    let sid = null
    let sname = null
    if (honor.studentIndex >= 0) {
      sid = studentIds[honor.studentIndex]
      const student = await get('SELECT name FROM students WHERE id = ?', [sid])
      sname = student?.name || ''
    }
    await run(
      `INSERT INTO honors (id, title, level, date, description, studentId, studentName, files, createdBy, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [makeId(), honor.title, honor.level, honor.date, honor.description, sid, sname, serializeJson([]), adminName, new Date().toISOString()]
    )
  }
}

async function init() {
  await createTables()
  await seedUsers()
  await seedDemoData()
}

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body
  if (!username || !password) return res.status(400).json({ success: false, error: '用户名和密码不能为空' })
  const row = await get('SELECT username, role, displayName FROM users WHERE username = ? AND password = ?', [username, password])
  if (!row) return res.status(401).json({ success: false, error: '用户名或密码错误' })
  res.json({ success: true, user: row })
})

app.use('/api', async (req, res, next) => {
  if (req.path === '/login') return next()
  const username = req.header('x-username')
  if (!username) return res.status(401).json({ error: '未登录' })
  const user = await get('SELECT username, role, displayName FROM users WHERE username = ?', [username])
  if (!user) return res.status(401).json({ error: '无效用户' })
  req.user = user
  next()
})

function filterOwnerQuery(baseSql, user) {
  // 管理员和普通用户都能看到全部数据（用户只有查看权限，写操作已由各路由单独校验）
  return baseSql
}

app.get('/api/students', async (req, res) => {
  const rows = await all('SELECT * FROM students ORDER BY createdAt DESC')
  res.json(rows)
})

app.post('/api/students', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可添加学生' })
  const student = req.body
  const id = makeId()
  await run(`INSERT INTO students (id, name, studentId, gender, phone, address, className, dormitory, building, idCard, leagueMember, createdBy, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, student.name, student.studentId, student.gender, student.phone, student.address, student.className, student.dormitory, student.building, student.idCard, student.leagueMember || '', req.user.username, new Date().toISOString()])
  const row = await get('SELECT * FROM students WHERE id = ?', [id])
  res.json(row)
})

app.put('/api/students/:id', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可编辑学生' })
  const { id } = req.params
  const student = await get('SELECT * FROM students WHERE id = ?', [id])
  if (!student) return res.status(404).json({ error: '学生不存在' })
  if (req.user.role !== 'admin' && student.createdBy !== req.user.username) return res.status(403).json({ error: '没有权限' })
  const data = req.body
  await run(`UPDATE students SET name=?, studentId=?, gender=?, phone=?, address=?, className=?, dormitory=?, building=?, idCard=?, leagueMember=? WHERE id=?`,
    [data.name, data.studentId, data.gender, data.phone, data.address, data.className, data.dormitory, data.building, data.idCard, data.leagueMember || '', id])
  const row = await get('SELECT * FROM students WHERE id = ?', [id])
  res.json(row)
})

app.delete('/api/students/:id', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可删除学生' })
  const { id } = req.params
  const student = await get('SELECT * FROM students WHERE id = ?', [id])
  if (!student) return res.status(404).json({ error: '学生不存在' })
  if (req.user.role !== 'admin' && student.createdBy !== req.user.username) return res.status(403).json({ error: '没有权限' })
  await run('DELETE FROM students WHERE id = ?', [id])
  res.json({ success: true })
})

app.delete('/api/students', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可批量删除学生' })
  if (req.user.role === 'admin') {
    await run('DELETE FROM students')
  } else {
    await run('DELETE FROM students WHERE createdBy = ?', [req.user.username])
  }
  res.json({ success: true, count: 0 })
})

app.get('/api/activities', async (req, res) => {
  const rows = await all('SELECT * FROM activities ORDER BY createdAt DESC')
  rows.forEach((row) => { row.participants = normalizeJson(row.participants); row.photos = normalizeJson(row.photos) })
  res.json(rows)
})

app.post('/api/activities', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可添加活动' })
  const activity = req.body
  const id = makeId()
  await run(`INSERT INTO activities (id, title, type, date, location, description, participants, photos, createdBy, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, activity.title, activity.type, activity.date, activity.location, activity.description, serializeJson(activity.participants), serializeJson(activity.photos), req.user.username, new Date().toISOString()])
  const row = await get('SELECT * FROM activities WHERE id = ?', [id])
  row.participants = normalizeJson(row.participants)
  row.photos = normalizeJson(row.photos)
  res.json(row)
})

app.put('/api/activities/:id', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可编辑活动' })
  const { id } = req.params
  const activity = await get('SELECT * FROM activities WHERE id = ?', [id])
  if (!activity) return res.status(404).json({ error: '活动不存在' })
  if (req.user.role !== 'admin' && activity.createdBy !== req.user.username) return res.status(403).json({ error: '没有权限' })
  const data = req.body
  await run(`UPDATE activities SET title=?, type=?, date=?, location=?, description=?, participants=?, photos=? WHERE id=?`,
    [data.title, data.type, data.date, data.location, data.description, serializeJson(data.participants), serializeJson(data.photos), id])
  const row = await get('SELECT * FROM activities WHERE id = ?', [id])
  row.participants = normalizeJson(row.participants)
  row.photos = normalizeJson(row.photos)
  res.json(row)
})

app.delete('/api/activities/:id', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可删除活动' })
  const { id } = req.params
  const activity = await get('SELECT * FROM activities WHERE id = ?', [id])
  if (!activity) return res.status(404).json({ error: '活动不存在' })
  if (req.user.role !== 'admin' && activity.createdBy !== req.user.username) return res.status(403).json({ error: '没有权限' })
  await run('DELETE FROM activities WHERE id = ?', [id])
  res.json({ success: true })
})

app.delete('/api/activities', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可批量删除活动' })
  if (req.user.role === 'admin') {
    await run('DELETE FROM activities')
  } else {
    await run('DELETE FROM activities WHERE createdBy = ?', [req.user.username])
  }
  res.json({ success: true, count: 0 })
})

app.get('/api/custom-activity-types', async (req, res) => {
  const rows = await all('SELECT name FROM custom_activity_types ORDER BY name ASC')
  res.json(rows.map((row) => row.name))
})

app.post('/api/custom-activity-types', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可管理活动类型' })
  const { name } = req.body
  if (!name) return res.status(400).json({ error: '类型名称不能为空' })
  await run('INSERT OR IGNORE INTO custom_activity_types (name) VALUES (?)', [name])
  res.json({ success: true })
})

app.delete('/api/custom-activity-types/:name', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可管理活动类型' })
  await run('DELETE FROM custom_activity_types WHERE name = ?', [req.params.name])
  res.json({ success: true })
})

app.get('/api/honors', async (req, res) => {
  const rows = await all('SELECT * FROM honors ORDER BY date DESC')
  rows.forEach((row) => { row.files = normalizeJson(row.files) })
  res.json(rows)
})

app.get('/api/honors-by-student/:studentId', async (req, res) => {
  let sql, params
  if (req.user.role === 'admin') {
    sql = 'SELECT * FROM honors WHERE studentId = ? ORDER BY date DESC'
    params = [req.params.studentId]
  } else {
    sql = 'SELECT * FROM honors WHERE studentId = ? AND createdBy = ? ORDER BY date DESC'
    params = [req.params.studentId, req.user.username]
  }
  const rows = await all(sql, params)
  rows.forEach((row) => { row.files = normalizeJson(row.files) })
  res.json(rows)
})

app.post('/api/honors', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可添加荣誉' })
  const honor = req.body
  const id = makeId()
  await run(`INSERT INTO honors (id, title, level, date, description, studentId, studentName, files, createdBy, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, honor.title, honor.level, honor.date, honor.description, honor.studentId || null, honor.studentName || null, serializeJson(honor.files), req.user.username, new Date().toISOString()])
  const row = await get('SELECT * FROM honors WHERE id = ?', [id])
  row.files = normalizeJson(row.files)
  res.json(row)
})

app.put('/api/honors/:id', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可编辑荣誉' })
  const { id } = req.params
  const honor = await get('SELECT * FROM honors WHERE id = ?', [id])
  if (!honor) return res.status(404).json({ error: '荣誉不存在' })
  if (req.user.role !== 'admin' && honor.createdBy !== req.user.username) return res.status(403).json({ error: '没有权限' })
  const data = req.body
  await run(`UPDATE honors SET title=?, level=?, date=?, description=?, studentId=?, studentName=?, files=? WHERE id=?`,
    [data.title, data.level, data.date, data.description, data.studentId || null, data.studentName || null, serializeJson(data.files), id])
  const row = await get('SELECT * FROM honors WHERE id = ?', [id])
  row.files = normalizeJson(row.files)
  res.json(row)
})

app.delete('/api/honors/:id', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可删除荣誉' })
  const { id } = req.params
  const honor = await get('SELECT * FROM honors WHERE id = ?', [id])
  if (!honor) return res.status(404).json({ error: '荣誉不存在' })
  if (req.user.role !== 'admin' && honor.createdBy !== req.user.username) return res.status(403).json({ error: '没有权限' })
  await run('DELETE FROM honors WHERE id = ?', [id])
  res.json({ success: true })
})

app.delete('/api/honors', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: '仅管理员可批量删除荣誉' })
  if (req.user.role === 'admin') {
    await run('DELETE FROM honors')
  } else {
    await run('DELETE FROM honors WHERE createdBy = ?', [req.user.username])
  }
  res.json({ success: true, count: 0 })
})

const distPath = path.join(__dirname, 'dist')
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath))
  app.get(/.*/, (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

const PORT = process.env.PORT || 4000
init().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`)
  })
}).catch((error) => {
  console.error('Server initialization failed:', error)
  process.exit(1)
})
