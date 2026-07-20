import { useState, useEffect, useRef, useMemo } from 'react'
import {
  getStudents,
  getHonors, addHonor, updateHonor, deleteHonor, deleteAllHonors,
  getHonorsByStudent,
} from '../utils/storage'
import { useAuth } from '../contexts/AuthContext'
import DeleteConfirmModal from '../components/DeleteConfirmModal'
import './Honors.css'

const LEVEL_OPTIONS = ['国家级', '省级', '市级', '区级', '校级']
const LEVEL_COLORS = { '国家级': '#ef4444', '省级': '#f59e0b', '市级': '#10b981', '区级': '#3b82f6', '校级': '#8b5cf6' }

const emptyHonor = { title: '', level: '校级', date: '', description: '' }

export default function Honors() {
  const [honors, setHonors] = useState([])
  const [students, setStudents] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyHonor)
  const [selectedStudent, setSelectedStudent] = useState(null) // { id, name }
  const [detailHonor, setDetailHonor] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [batchClear, setBatchClear] = useState(false)
  const [filter, setFilter] = useState('all') // 'all' | 'group' | studentId
  const { user, isAdmin } = useAuth()

  const loadData = async () => {
    const [allHonors, allStudents] = await Promise.all([getHonors(), getStudents()])
    setHonors(allHonors)
    setStudents(allStudents)
  }

  useEffect(() => { loadData() }, [user, isAdmin])

  const reload = async () => { await loadData() }

  const openAdd = () => {
    setEditingId(null)
    setForm(emptyHonor)
    setSelectedStudent(null)
    setShowForm(true)
  }

  const openEdit = (h) => {
    setEditingId(h.id)
    setForm({ title: h.title, level: h.level, date: h.date, description: h.description })
    setSelectedStudent(h.studentId ? { id: h.studentId, name: h.studentName } : null)
    setShowForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title || !form.date) return
    const payload = {
      ...form,
      studentId: selectedStudent?.id || null,
      studentName: selectedStudent?.name || null,
    }
    if (editingId) {
      await updateHonor(editingId, payload)
    } else {
      await addHonor({ ...payload, createdBy: user.username })
    }
    setShowForm(false)
    await reload()
  }

  const handleDelete = async () => {
    await deleteHonor(deleteConfirm.id)
    setDeleteConfirm(null)
    await reload()
  }

  const handleBatchClear = async () => {
    await deleteAllHonors()
    setBatchClear(false)
    await reload()
  }

  // 筛选后的荣誉列表
  const filteredHonors = useMemo(() => {
    let list = [...honors].sort((a, b) => b.date.localeCompare(a.date))
    if (filter === 'group') {
      list = list.filter((h) => !h.studentId)
    } else if (filter !== 'all') {
      list = list.filter((h) => h.studentId === filter)
    }
    return list
  }, [honors, filter])

  // 统计每个学生的荣誉数量
  const studentHonorCounts = useMemo(() => {
    const counts = {}
    honors.forEach((h) => {
      if (h.studentId) {
        counts[h.studentId] = (counts[h.studentId] || 0) + 1
      }
    })
    return counts
  }, [honors])

  const groupCount = honors.filter((h) => !h.studentId).length

  return (
    <div className="honors-page">
      <div className="page-header">
        <h1>🏆 奖惩管理</h1>
        <p>记录班级荣誉与奖惩信息</p>
      </div>

      {/* 筛选栏 */}
      <div className="honors-filter-bar">
        <button className={`filter-chip ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
          全部 ({honors.length})
        </button>
        <button className={`filter-chip ${filter === 'group' ? 'active' : ''}`} onClick={() => setFilter('group')}>
          🏫 团体荣誉 ({groupCount})
        </button>
        {students
          .filter((s) => (studentHonorCounts[s.id] || 0) > 0)
          .sort((a, b) => (studentHonorCounts[b.id] || 0) - (studentHonorCounts[a.id] || 0))
          .map((s) => (
            <button
              key={s.id}
              className={`filter-chip ${filter === s.id ? 'active' : ''}`}
              onClick={() => setFilter(s.id)}
            >
              {s.name} ({studentHonorCounts[s.id] || 0})
            </button>
          ))}
      </div>

      {/* 工具栏 */}
      <div className="section-toolbar">
        <span className="honor-count">共 {filteredHonors.length} 项荣誉</span>
        {isAdmin && (
        <>
        <button className="btn btn-primary" onClick={openAdd}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          添加荣誉
        </button>
        <button className="btn btn-danger-outline" onClick={() => setBatchClear(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
          一键清空
        </button>
        </>
        )}
      </div>

      {/* 荣誉列表 */}
      {filteredHonors.length === 0 ? (
        <div className="empty-state"><p>暂无荣誉记录</p></div>
      ) : (
        <div className="honors-grid">
          {filteredHonors.map((h) => (
            <div key={h.id} className="honor-card card" onClick={() => setDetailHonor(h)}>
              <div className="honor-card-header">
                <span className="honor-level" style={{ background: LEVEL_COLORS[h.level] + '18', color: LEVEL_COLORS[h.level] }}>
                  {h.level}
                </span>
                <span className="honor-date">{h.date}</span>
              </div>
              <h3 className="honor-title">{h.title}</h3>
              <p className="honor-desc">{h.description || '暂无描述'}</p>
              <div className="honor-card-footer">
                {h.studentName ? (
                  <span className="honor-student-tag">👤 {h.studentName}</span>
                ) : (
                  <span className="honor-student-tag group-tag">🏫 团体</span>
                )}
                {h.files && h.files.length > 0 && (
                  <span className="honor-files-badge">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><polyline points="13 2 13 9 20 9" /></svg>
                    {h.files.length} 个附件
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 表单弹窗 */}
      {showForm && (
        <HonorForm
          form={form} setForm={setForm}
          editingId={editingId}
          selectedStudent={selectedStudent} onSelectStudent={setSelectedStudent}
          students={students}
          onSubmit={handleSubmit} onClose={() => setShowForm(false)}
          getHonors={getHonors}
        />
      )}

      {/* 详情弹窗 */}
      {detailHonor && (
        <HonorDetail
          honor={detailHonor} onClose={() => setDetailHonor(null)}
          onEdit={() => { setDetailHonor(null); openEdit(detailHonor) }}
          onDelete={(h) => { setDetailHonor(null); setDeleteConfirm(h) }}
          isAdmin={isAdmin}
        />
      )}

      {/* 删除确认 */}
      {deleteConfirm && (
        <DeleteConfirmModal
          batch={false}
          itemName={deleteConfirm.title}
          itemType="荣誉"
          itemDetail={deleteConfirm.studentName || '团体荣誉'}
          onCancel={() => setDeleteConfirm(null)}
          onConfirm={handleDelete}
        />
      )}

      {/* 一键清空确认 */}
      {batchClear && (
        <DeleteConfirmModal
          batch={true}
          itemType="荣誉"
          count={honors.length}
          onCancel={() => setBatchClear(false)}
          onConfirm={handleBatchClear}
        />
      )}
    </div>
  )
}

// ==================== 表单弹窗 ====================

function HonorForm({ form, setForm, editingId, selectedStudent, onSelectStudent, students, onSubmit, onClose, getHonors }) {
  const [files, setFiles] = useState([])
  const [existingFiles, setExistingFiles] = useState([])
  const [studentSearch, setStudentSearch] = useState('')
  const [showStudentDropdown, setShowStudentDropdown] = useState(false)
  const fileInputRef = useRef(null)
  const dropdownRef = useRef(null)

  useEffect(() => {
    if (!editingId) return
    const loadHonorFiles = async () => {
      const all = await getHonors()
      const found = all.find((h) => h.id === editingId)
      if (found && found.files) setExistingFiles(found.files)
    }
    loadHonorFiles()
  }, [editingId])

  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowStudentDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const filteredStudents = students.filter((s) => {
    const q = studentSearch.toLowerCase()
    return !q || s.name.includes(q) || s.studentId.toLowerCase().includes(q)
  })

  const handleAddFiles = (e) => {
    const selectedFiles = Array.from(e.target.files)
    const readers = selectedFiles.map((file) => {
      return new Promise((resolve) => {
        if (file.size > 5 * 1024 * 1024) {
          resolve({ name: file.name, size: file.size, type: file.type, data: '', error: '文件超过5MB限制' })
          return
        }
        const reader = new FileReader()
        reader.onload = () => resolve({ name: file.name, size: file.size, type: file.type, data: reader.result })
        reader.onerror = () => resolve({ name: file.name, size: file.size, type: file.type, data: '', error: '读取失败' })
        reader.readAsDataURL(file)
      })
    })
    Promise.all(readers).then((results) => setFiles((prev) => [...prev, ...results]))
    e.target.value = ''
  }

  const removeFile = (idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))
  const removeExistingFile = (idx) => setExistingFiles((prev) => prev.filter((_, i) => i !== idx))

  const handleFormSubmit = (e) => {
    e.preventDefault()
    if (!form.title || !form.date) return
    const allFiles = [...existingFiles, ...files].filter((f) => !f.error)
    setForm((prev) => ({ ...prev, files: allFiles }))
    setTimeout(() => onSubmit(e), 0)
  }

  const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))
  const totalFiles = existingFiles.length + files.length

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-detail" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{editingId ? '编辑荣誉' : '添加荣誉'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleFormSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>荣誉名称 *</label>
              <input type="text" placeholder="例如：三好学生" value={form.title} onChange={(e) => updateField('title', e.target.value)} required />
            </div>

            {/* 获奖人选择器 */}
            <div className="form-group">
              <label>获奖人（留空则为团体荣誉）</label>
              <div className="student-selector" ref={dropdownRef}>
                <div className="student-selector-input" onClick={() => setShowStudentDropdown(true)}>
                  {selectedStudent ? (
                    <span className="selected-student-chip">
                      <span className="chip-avatar" style={{ background: '#dbeafe', color: '#2563eb' }}>{selectedStudent.name[0]}</span>
                      {selectedStudent.name}
                      <button type="button" className="chip-remove" onClick={(e) => { e.stopPropagation(); onSelectStudent(null) }}>✕</button>
                    </span>
                  ) : (
                    <span className="student-placeholder">点击选择获奖学生...</span>
                  )}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
                </div>
                {showStudentDropdown && (
                  <div className="student-dropdown">
                    <div className="student-dropdown-search">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                      <input type="text" placeholder="搜索学生..." value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} autoFocus />
                    </div>
                    <ul className="student-dropdown-list">
                      {filteredStudents.map((s) => (
                        <li key={s.id} className={`student-dropdown-item ${selectedStudent?.id === s.id ? 'selected' : ''}`}
                          onClick={() => { onSelectStudent({ id: s.id, name: s.name }); setShowStudentDropdown(false); setStudentSearch('') }}>
                          <span className="student-dropdown-avatar" style={{ background: s.gender === '男' ? '#dbeafe' : '#fce7f3', color: s.gender === '男' ? '#2563eb' : '#db2777' }}>{s.name[0]}</span>
                          <span>{s.name}</span>
                          <span className="student-dropdown-id">{s.studentId}</span>
                        </li>
                      ))}
                      {filteredStudents.length === 0 && <li className="student-dropdown-empty">没有匹配的学生</li>}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>荣誉等级</label>
                <select value={form.level} onChange={(e) => updateField('level', e.target.value)}>
                  {LEVEL_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>获奖日期 *</label>
                <input type="date" value={form.date} onChange={(e) => updateField('date', e.target.value)} required />
              </div>
            </div>
            <div className="form-group">
              <label>荣誉描述</label>
              <textarea rows="3" placeholder="请描述获奖详情..." value={form.description} onChange={(e) => updateField('description', e.target.value)} />
            </div>
            <div className="form-group">
              <label>附件文件（支持图片、PDF、文档等）</label>
              <div className="file-upload-zone" onClick={() => fileInputRef.current?.click()}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                <span>点击或拖拽上传文件</span>
                <span className="file-size-hint">单个文件不超过 5MB</span>
                <input ref={fileInputRef} type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt" onChange={handleAddFiles} hidden />
              </div>
              {totalFiles > 0 && (
                <ul className="file-list">
                  {existingFiles.map((f, i) => (
                    <li key={'old-' + i} className="file-item">
                      <span className="file-icon">{getFileIcon(f.type)}</span>
                      <span className="file-name">{f.name}</span>
                      <span className="file-size">{formatSize(f.size)}</span>
                      <button type="button" className="file-remove" onClick={() => removeExistingFile(i)}>✕</button>
                    </li>
                  ))}
                  {files.map((f, i) => (
                    <li key={'new-' + i} className={`file-item ${f.error ? 'file-error' : ''}`}>
                      <span className="file-icon">{getFileIcon(f.type)}</span>
                      <span className="file-name">{f.name}</span>
                      <span className="file-size">{f.error || formatSize(f.size)}</span>
                      <button type="button" className="file-remove" onClick={() => removeFile(i)}>✕</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>取消</button>
            <button type="submit" className="btn btn-primary">{editingId ? '保存' : '添加'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ==================== 详情弹窗 ====================

function HonorDetail({ honor, onClose, onEdit, onDelete, isAdmin }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-detail" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🏅 荣誉详情</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">荣誉名称</span>
              <span className="detail-value">{honor.title}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">等级</span>
              <span className="detail-value" style={{ color: LEVEL_COLORS[honor.level], fontWeight: 600 }}>{honor.level}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">获奖人</span>
              <span className="detail-value">{honor.studentName || '🏫 团体荣誉'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">日期</span>
              <span className="detail-value">{honor.date}</span>
            </div>
            <div className="detail-item detail-full">
              <span className="detail-label">描述</span>
              <span className="detail-value">{honor.description || '暂无描述'}</span>
            </div>
            {honor.files && honor.files.length > 0 && (
              <div className="detail-item detail-full">
                <span className="detail-label">附件（{honor.files.length} 个）</span>
                <ul className="detail-file-list">
                  {honor.files.map((f, i) => (
                    <li key={i}>
                      <a href={f.data} download={f.name} className="file-download-link">
                        <span className="file-icon">{getFileIcon(f.type)}</span>
                        {f.name}
                        <span className="file-size">({formatSize(f.size)})</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
        <div className="modal-footer">
          {isAdmin && (
          <button className="btn btn-danger btn-sm" onClick={() => onDelete(honor)}>删除</button>
          )}
          <div>
            {isAdmin && (
            <button className="btn btn-outline" onClick={onEdit}>编辑</button>
            )}
            <button className="btn btn-primary" onClick={onClose}>关闭</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ==================== 工具函数 ====================

function formatSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function getFileIcon(type) {
  if (type.startsWith('image/')) return '🖼️'
  if (type.includes('pdf')) return '📄'
  if (type.includes('word') || type.includes('document')) return '📝'
  if (type.includes('excel') || type.includes('sheet')) return '📊'
  if (type.includes('powerpoint') || type.includes('presentation')) return '📽️'
  if (type.includes('text/')) return '📃'
  return '📎'
}
