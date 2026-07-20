import { useState, useEffect, useRef } from 'react'
import { getStudents, addStudent, updateStudent, deleteStudent, deleteAllStudents } from '../utils/storage'
import { useAuth } from '../contexts/AuthContext'
import * as XLSX from 'xlsx'
import DeleteConfirmModal from '../components/DeleteConfirmModal'
import './Students.css'

const emptyForm = {
  name: '',
  studentId: '',
  gender: '男',
  phone: '',
  className: '',
  building: '',
  dormitory: '',
  idCard: '',
  leagueMember: '',
}

export default function Students() {
  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [batchClear, setBatchClear] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const [importPreview, setImportPreview] = useState([])
  const [importErrors, setImportErrors] = useState([])
  const [importFileName, setImportFileName] = useState('')
  const [sortMode, setSortMode] = useState('auto') // 'auto' | 'manual'
  const [dragId, setDragId] = useState(null)
  const [dragOverId, setDragOverId] = useState(null)
  const [detailStudent, setDetailStudent] = useState(null)
  const fileInputRef = useRef(null)
  const { user, isAdmin } = useAuth()

  const loadStudents = async () => {
    const all = await getStudents()
    setStudents(all)
  }

  useEffect(() => { loadStudents() }, [user, isAdmin])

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

  const cityMap = {
    '1101': '北京市', '1201': '天津市', '3101': '上海市', '5001': '重庆市',
    '3201': '南京市', '3202': '无锡市', '3205': '苏州市', '3301': '杭州市', '3302': '宁波市',
    '3502': '厦门市', '3701': '济南市', '3702': '青岛市', '4201': '武汉市',
    '4401': '广州市', '4403': '深圳市', '4406': '佛山市', '4419': '东莞市',
    '5101': '成都市', '6101': '西安市', '4101': '郑州市', '4301': '长沙市',
    '2101': '沈阳市', '2102': '大连市', '2201': '长春市', '2301': '哈尔滨市',
    '3401': '合肥市', '3501': '福州市', '3601': '南昌市', '5201': '贵阳市',
    '5301': '昆明市', '6201': '兰州市', '6301': '西宁市', '6401': '银川市',
    '6501': '乌鲁木齐市', '4501': '南宁市', '4601': '海口市',
    '1301': '石家庄市', '1401': '太原市', '1501': '呼和浩特市',
  }

  const getNativePlace = (idCard) => {
    if (!idCard || idCard.length < 6) return ''
    const provinceCode = idCard.substring(0, 2)
    const cityCode = idCard.substring(0, 4)
    const province = provinceMap[provinceCode] || ''
    const city = cityMap[cityCode] || ''
    if (city && city !== province) return city
    return province || `未知（代码 ${provinceCode}）`
  }

  // ========== 筛选排序 ==========

  const filtered = students.filter((s) => {
      const q = search.toLowerCase()
      return (
        s.name.includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.className.includes(q) ||
        s.phone.includes(q)
      )
    })

  const sorted = sortMode === 'auto'
    ? [...filtered].sort((a, b) => a.studentId.localeCompare(b.studentId, undefined, { numeric: true }))
    : filtered

  const openAdd = () => {
    setEditingId(null)
    setForm(emptyForm)
    setShowModal(true)
  }

  const openEdit = (student) => {
    setEditingId(student.id)
    setForm({
      name: student.name,
      studentId: student.studentId,
      gender: student.gender,
      phone: student.phone,
      className: student.className,
      building: student.building || '',
      dormitory: student.dormitory || '',
      idCard: student.idCard || '',
      leagueMember: student.leagueMember || '',
    })
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name || !form.studentId) return

    if (editingId) {
      await updateStudent(editingId, form)
    } else {
      await addStudent({ ...form, createdBy: user.username })
    }
    setShowModal(false)
    await loadStudents()
  }

  const handleDelete = async () => {
    await deleteStudent(deleteConfirm.id)
    setDeleteConfirm(null)
    await loadStudents()
  }

  const handleBatchClear = async () => {
    await deleteAllStudents()
    setBatchClear(false)
    await loadStudents()
  }

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  // ========== Excel 导入 ==========

  const handleImportFile = (e) => {
    const file = e.target.files[0]
    if (!file) return

    setImportErrors([])
    setImportPreview([])
    setImportFileName(file.name)
    const isCSV = file.name.toLowerCase().endsWith('.csv')

    if (isCSV) {
      const reader = new FileReader()
      reader.onload = (evt) => {
        try {
          const text = String(evt.target.result).replace(/^[\uFEFF\u00A0]+/, '')
          const workbook = XLSX.read(text, { type: 'string', raw: true })
          processWorkbook(workbook)
        } catch (err) {
          setImportErrors([`文件解析失败：${err.message}`])
          setImportPreview([])
        }
      }
      reader.readAsText(file, 'UTF-8')
    } else {
      const reader = new FileReader()
      reader.onload = (evt) => {
        try {
          const data = new Uint8Array(evt.target.result)
          const workbook = XLSX.read(data, { type: 'array' })
          processWorkbook(workbook)
        } catch (err) {
          setImportErrors([`文件解析失败：${err.message}`])
          setImportPreview([])
        }
      }
      reader.readAsArrayBuffer(file)
    }

    if (e.target) {
      e.target.value = ''
    }
  }

  const processWorkbook = (workbook) => {
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' })

    if (jsonData.length < 2) {
      setImportErrors(['文件内容为空或只有表头'])
      setImportPreview([])
      return
    }

    // 自动检测表头
    const rawHeaders = jsonData[0]
    const headerMap = detectHeaders(rawHeaders)

    // 检查关键表头是否找到
    if (headerMap.name === -1 || headerMap.studentId === -1) {
      const missing = []
      if (headerMap.name === -1) missing.push('"姓名"')
      if (headerMap.studentId === -1) missing.push('"学号"')
      const actualHeaders = rawHeaders.filter(h => h).join(', ')
      setImportErrors([`未能识别关键表头：${missing.join('、')}。请确保 Excel 第一行包含这些列名。实际表头：${actualHeaders}`])
      setImportPreview([])
      return
    }

    const rows = jsonData.slice(1).filter((row) => row.some((cell) => cell !== undefined && cell !== null && cell !== ''))

    const preview = []
    const errors = []

    rows.forEach((row, idx) => {
      const student = {}
      Object.keys(headerMap).forEach((key) => {
        const colIndex = headerMap[key]
        if (colIndex !== -1 && row[colIndex] !== undefined) {
          student[key] = String(row[colIndex]).trim()
        }
      })

      // 验证必填字段
      if (!student.name || !student.studentId) {
        errors.push(`第 ${idx + 2} 行：姓名或学号缺失，已跳过`)
        return
      }

      // 规范化（1=是, 0=否）
      const leagueRaw = (student.leagueMember || '').trim()
      const leagueVal = leagueRaw === '1' ? '是' : leagueRaw === '0' ? '否' : leagueRaw
      const normalized = {
        name: student.name,
        studentId: student.studentId,
        gender: student.gender === '女' ? '女' : '男',
        phone: student.phone || '',
        address: student.address || '',
        className: student.className || '',
        building: student.building || '',
        dormitory: student.dormitory || '',
        idCard: student.idCard || '',
        leagueMember: leagueVal,
        _row: idx + 2,
      }
      preview.push(normalized)
    })

    setImportPreview(preview)
    setImportErrors(errors)

    if (preview.length === 0 && errors.length === 0) {
      setImportErrors(['未能识别任何有效数据，请检查 Excel 表头格式'])
    }
  }

  const normalizeHeaderText = (value) => {
    return String(value || '').replace(/^[\uFEFF\u00A0]+/, '').trim().toLowerCase()
  }

  const detectHeaders = (rawHeaders) => {
    const map = {
      name: -1, studentId: -1, gender: -1,
      phone: -1, address: -1, className: -1,
      building: -1, dormitory: -1, idCard: -1,
      leagueMember: -1,
    }

    const keywordMap = {
      name: ['姓名', '名字', 'name', '学生姓名'],
      studentId: ['学号', '编号', 'id', 'studentid', 'student_id'],
      gender: ['性别', 'gender', 'sex'],
      phone: ['电话', '手机', '联系电话', 'phone', 'tel', '手机号'],
      address: ['地址', '家庭住址', '住址', 'address'],
      className: ['班级', 'class', '班级名称', 'classname'],
      building: ['楼号', '楼栋', '楼', '楼宇', '公寓', 'building', '栋号'],
      dormitory: ['宿舍', '寝室', '宿舍号', '寝室号', '房间', '房号', '房间号', 'dormitory', 'room'],
      idCard: ['身份证', '身份证号', '身份证号码', 'idcard', 'id_card'],
      leagueMember: ['团员', '政治面貌', '是否团员', 'league', '团员否'],
    }

    rawHeaders.forEach((h, i) => {
      if (h === undefined || h === null) return
      const header = normalizeHeaderText(h)
      Object.keys(keywordMap).forEach((key) => {
        if (keywordMap[key].some((kw) => header.includes(normalizeHeaderText(kw)))) {
          map[key] = i
        }
      })
    })

    return map
  }

  const handleConfirmImport = async () => {
    const failedRows = []
    let imported = 0

    for (const s of importPreview) {
      const { _row, ...student } = s
      try {
        await addStudent({ ...student, createdBy: user.username })
        imported++
      } catch (err) {
        failedRows.push(`第 ${s._row} 行导入失败：${err.message || '未知错误'}`)
      }
    }

    if (failedRows.length > 0) {
      setImportErrors(failedRows)
      return
    }

    setShowImportModal(false)
    setImportPreview([])
    setImportErrors([])
    setImportFileName('')
    await loadStudents()
  }

  const openImport = () => {
    setImportPreview([])
    setImportErrors([])
    setImportFileName('')
    setShowImportModal(true)
  }

  // ========== 拖拽排序 ==========

  const handleDragStart = (e, id) => {
    setDragId(id)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', id)
    // 延迟添加样式，避免拖拽图像异常
    requestAnimationFrame(() => {
      e.target.closest('tr')?.classList.add('dragging')
    })
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDragEnter = (e, id) => {
    e.preventDefault()
    if (id !== dragId) {
      setDragOverId(id)
    }
  }

  const handleDragLeave = (e) => {
    // 仅当离开整行时才清除
    const tr = e.currentTarget
    if (!tr.contains(e.relatedTarget)) {
      setDragOverId(null)
    }
  }

  const handleDrop = (e, targetId) => {
    e.preventDefault()
    if (!dragId || dragId === targetId) return

    const newList = [...students]
    const dragIndex = newList.findIndex((s) => s.id === dragId)
    const targetIndex = newList.findIndex((s) => s.id === targetId)

    if (dragIndex !== -1 && targetIndex !== -1) {
      const [moved] = newList.splice(dragIndex, 1)
      newList.splice(targetIndex, 0, moved)
      setStudents(newList)
    }

    setDragId(null)
    setDragOverId(null)
  }

  const handleDragEnd = (e) => {
    e.target.closest('tr')?.classList.remove('dragging')
    setDragId(null)
    setDragOverId(null)
  }

  const toggleSortMode = () => {
    setSortMode(sortMode === 'auto' ? 'manual' : 'auto')
  }

  return (
    <div className="students-page">
      <div className="page-header">
        <h1>👥 学生管理</h1>
        <p>管理班级学生的基本信息</p>
      </div>

      <div className="table-container">
        <div className="table-toolbar">
          <div className="search-box">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="搜索学生姓名、学号、班级..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {isAdmin && (
          <div className="btn-group">
            <button className="btn btn-outline" onClick={openImport}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              导入Excel
            </button>
            <button
              className={`btn btn-outline ${sortMode === 'manual' ? 'btn-active' : ''}`}
              onClick={toggleSortMode}
              title={sortMode === 'auto' ? '切换到手动拖拽排序' : '切换回学号自动排序'}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <line x1="3" y1="6" x2="3.01" y2="6" />
                <line x1="3" y1="12" x2="3.01" y2="12" />
                <line x1="3" y1="18" x2="3.01" y2="18" />
              </svg>
              {sortMode === 'auto' ? '拖拽排序' : '学号排序'}
            </button>
            <button className="btn btn-primary" onClick={openAdd}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              添加学生
            </button>
            <button className="btn btn-danger-outline" onClick={() => setBatchClear(true)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              一键清空
            </button>
          </div>
          )}
        </div>

        {sorted.length === 0 ? (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
            </svg>
            <p>{search ? '没有找到匹配的学生' : '暂无学生数据，点击"添加学生"开始'}</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                {sortMode === 'manual' && <th className="drag-col"></th>}
                <th>学号</th>
                <th>姓名</th>
                <th>性别</th>
                <th>班级</th>
                <th>团员</th>
                <th>联系电话</th>
                <th>楼号/房间号</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((s) => (
                <tr
                  key={s.id}
                  draggable={sortMode === 'manual'}
                  className={`${dragId === s.id ? 'dragging' : ''} ${dragOverId === s.id ? 'drag-over' : ''}`}
                  onDragStart={(e) => handleDragStart(e, s.id)}
                  onDragOver={handleDragOver}
                  onDragEnter={(e) => handleDragEnter(e, s.id)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, s.id)}
                  onDragEnd={handleDragEnd}
                >
                  {sortMode === 'manual' && (
                    <td className="drag-col">
                      <span className="drag-handle" title="拖拽排序">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="8" y1="6" x2="21" y2="6" />
                          <line x1="8" y1="12" x2="21" y2="12" />
                          <line x1="8" y1="18" x2="21" y2="18" />
                          <line x1="3" y1="6" x2="3.01" y2="6" />
                          <line x1="3" y1="12" x2="3.01" y2="12" />
                          <line x1="3" y1="18" x2="3.01" y2="18" />
                        </svg>
                      </span>
                    </td>
                  )}
                  <td><code className="student-id">{s.studentId}</code></td>
                  <td><strong>{s.name}</strong></td>
                  <td>
                    <span className={`tag ${s.gender === '男' ? 'tag-blue' : 'tag-pink'}`}>
                      {s.gender}
                    </span>
                  </td>
                  <td>{s.className}</td>
                  <td>
                    <span className={`tag ${s.leagueMember === '是' || s.leagueMember === '团员' || s.leagueMember === '1' ? 'tag-green' : 'tag-gray'}`}>
                      {s.leagueMember === '是' || s.leagueMember === '团员' || s.leagueMember === '1' ? '团员' : '群众'}
                    </span>
                  </td>
                  <td>{s.phone}</td>
                  <td>{s.building && s.dormitory ? `${s.building} ${s.dormitory}` : s.building || s.dormitory || '—'}</td>
                  <td>
                    <div className="btn-group">
                      <button className="btn btn-outline btn-sm" onClick={() => setDetailStudent(s)}>
                        详细
                      </button>
                      {isAdmin && (
                      <>
                      <button className="btn btn-outline btn-sm" onClick={() => openEdit(s)}>
                        编辑
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(s)}>
                        删除
                      </button>
                      </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* 添加/编辑弹窗 */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? '编辑学生信息' : '添加学生'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>学号 *</label>
                    <input
                      type="text"
                      placeholder="请输入学号"
                      value={form.studentId}
                      onChange={(e) => updateField('studentId', e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>姓名 *</label>
                    <input
                      type="text"
                      placeholder="请输入姓名"
                      value={form.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>性别</label>
                    <select value={form.gender} onChange={(e) => updateField('gender', e.target.value)}>
                      <option value="男">男</option>
                      <option value="女">女</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>班级</label>
                    <input
                      type="text"
                      placeholder="例如：高一(1)班"
                      value={form.className}
                      onChange={(e) => updateField('className', e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>联系电话</label>
                  <input
                    type="text"
                    placeholder="请输入联系电话"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>团员</label>
                  <select value={form.leagueMember} onChange={(e) => updateField('leagueMember', e.target.value)}>
                    <option value="">请选择</option>
                    <option value="是">是</option>
                    <option value="否">否</option>
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>楼号</label>
                    <input
                      type="text"
                      placeholder="例如：A栋"
                      value={form.building}
                      onChange={(e) => updateField('building', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>房间号</label>
                    <input
                      type="text"
                      placeholder="例如：101"
                      value={form.dormitory}
                      onChange={(e) => updateField('dormitory', e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>身份证号</label>
                    <input
                      type="text"
                      placeholder="18位身份证号码"
                      value={form.idCard}
                      onChange={(e) => updateField('idCard', e.target.value)}
                      maxLength={18}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>
                  取消
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingId ? '保存修改' : '添加'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 删除确认弹窗 */}
      {deleteConfirm && (
        <DeleteConfirmModal
          batch={false}
          itemName={deleteConfirm.name}
          itemType="学生"
          itemDetail={`学号：${deleteConfirm.studentId}`}
          onCancel={() => setDeleteConfirm(null)}
          onConfirm={handleDelete}
        />
      )}

      {/* 一键清空确认 */}
      {batchClear && (
        <DeleteConfirmModal
          batch={true}
          itemType="学生"
          count={students.length}
          onCancel={() => setBatchClear(false)}
          onConfirm={handleBatchClear}
        />
      )}

      {/* 详情弹窗 */}
      {detailStudent && (
        <div className="modal-overlay" onClick={() => setDetailStudent(null)}>
          <div className="modal modal-detail" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>📋 {detailStudent.name} 详细信息</h2>
              <button className="modal-close" onClick={() => setDetailStudent(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">学号</span>
                  <span className="detail-value">{detailStudent.studentId}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">姓名</span>
                  <span className="detail-value">{detailStudent.name}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">性别</span>
                  <span className="detail-value">{detailStudent.gender}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">班级</span>
                  <span className="detail-value">{detailStudent.className || '—'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">联系电话</span>
                  <span className="detail-value">{detailStudent.phone || '—'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">团员</span>
                  <span className="detail-value">
                    {detailStudent.leagueMember === '是' || detailStudent.leagueMember === '团员' || detailStudent.leagueMember === '1' ? '是' : '否'}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">楼号</span>
                  <span className="detail-value">{detailStudent.building || '—'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">房间号</span>
                  <span className="detail-value">{detailStudent.dormitory || '—'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">身份证号</span>
                  <span className="detail-value id-card-value">{detailStudent.idCard || '—'}</span>
                </div>
                <div className="detail-item detail-full">
                  <span className="detail-label">籍贯</span>
                  <span className="detail-value highlight">
                    {detailStudent.idCard
                      ? getNativePlace(detailStudent.idCard)
                      : '—（请先填写身份证号）'}
                    {detailStudent.idCard && detailStudent.idCard.length >= 6 && (
                      <span className="id-card-hint">（根据身份证号前6位自动识别）</span>
                    )}
                  </span>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => { setDetailStudent(null); openEdit(detailStudent); }}>
                编辑
              </button>
              <button className="btn btn-primary" onClick={() => setDetailStudent(null)}>关闭</button>
            </div>
          </div>
        </div>
      )}

      {/* Excel 导入弹窗 */}
      {showImportModal && (
        <div className="modal-overlay" onClick={() => setShowImportModal(false)}>
          <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>📥 从 Excel 导入学生数据</h2>
              <button className="modal-close" onClick={() => setShowImportModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {importPreview.length === 0 ? (
                <>
                  <div className="import-upload-zone">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="12" y1="18" x2="12" y2="12" />
                      <line x1="9" y1="15" x2="15" y2="15" />
                    </svg>
                    <p className="import-hint">支持 .xlsx / .xls / .csv 格式</p>
                    <p className="import-desc">表格第一行为表头，支持的列名：姓名、学号、性别、班级、联系电话、楼号、房间号、身份证号、团员</p>
                    <label className="btn btn-primary import-btn-label">
                      选择文件
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleImportFile}
                        ref={fileInputRef}
                        hidden
                      />
                    </label>
                    {importFileName && (
                      <p className="import-file-name">已选择：{importFileName}</p>
                    )}
                  </div>
                  {importErrors.length > 0 && (
                    <div className="import-errors">
                      <strong>⚠️ 解析提示：</strong>
                      {importErrors.map((err, i) => (
                        <p key={i}>{err}</p>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="import-summary">
                    <span className="tag tag-blue">共识别 {importPreview.length} 条有效数据</span>
                    {importFileName && <span className="import-file-tag">📄 {importFileName}</span>}
                  </div>
                  <div className="import-preview-table">
                    <table>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>学号</th>
                          <th>姓名</th>
                          <th>性别</th>
                          <th>班级</th>
                          <th>联系电话</th>
                          <th>楼号</th>
                          <th>房间号</th>
                        </tr>
                      </thead>
                      <tbody>
                        {importPreview.slice(0, 20).map((s, i) => (
                          <tr key={i}>
                            <td className="row-num">{s._row}</td>
                            <td><code>{s.studentId}</code></td>
                            <td>{s.name}</td>
                            <td><span className={`tag ${s.gender === '女' ? 'tag-pink' : 'tag-blue'}`}>{s.gender}</span></td>
                            <td>{s.className}</td>
                            <td>{s.phone}</td>
                            <td>{s.building || '—'}</td>
                            <td>{s.dormitory || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {importPreview.length > 20 && (
                      <p className="import-more">...还有 {importPreview.length - 20} 条数据未显示</p>
                    )}
                  </div>
                  {importErrors.length > 0 && (
                    <div className="import-errors">
                      <strong>⚠️ 以下行数据未能导入：</strong>
                      {importErrors.map((err, i) => (
                        <p key={i}>{err}</p>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => {
                setShowImportModal(false)
                setImportPreview([])
                setImportErrors([])
                setImportFileName('')
              }}>取消</button>
              {importPreview.length > 0 && (
                <button className="btn btn-success" onClick={handleConfirmImport}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  确认导入 {importPreview.length} 条
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
