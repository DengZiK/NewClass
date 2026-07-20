import { useState, useEffect, useRef } from 'react'
import {
  getActivities, getStudents,
  addActivity, updateActivity, deleteActivity, deleteAllActivities,
  getCustomActivityTypes, addCustomActivityType, deleteCustomActivityType,
} from '../utils/storage'
import { useAuth } from '../contexts/AuthContext'
import DeleteConfirmModal from '../components/DeleteConfirmModal'
import './Activities.css'

const ACTIVITY_TYPES = ['班级活动', '社会实践', '体育比赛', '文艺活动', '志愿服务', '学习竞赛', '其他']
const TYPE_COLORS = {
  '班级活动': '#3b82f6',
  '社会实践': '#f59e0b',
  '体育比赛': '#10b981',
  '文艺活动': '#8b5cf6',
  '志愿服务': '#ef4444',
  '学习竞赛': '#06b6d4',
  '其他': '#6b7280',
}

const CUSTOM_COLORS = ['#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16', '#e11d48', '#a855f7', '#0ea5e9']

function getTypeColor(type) {
  if (TYPE_COLORS[type]) return TYPE_COLORS[type]
  // 对自定义类型用名字 hash 取色
  let hash = 0
  for (let i = 0; i < type.length; i++) {
    hash = ((hash << 5) - hash + type.charCodeAt(i)) | 0
  }
  return CUSTOM_COLORS[Math.abs(hash) % CUSTOM_COLORS.length]
}

const emptyForm = {
  title: '',
  type: '班级活动',
  date: '',
  location: '',
  description: '',
  participants: [],
  photos: [],
}

export default function Activities() {
  const [activities, setActivities] = useState([])
  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [batchClear, setBatchClear] = useState(false)
  const [detailActivity, setDetailActivity] = useState(null)
  const [customTypes, setCustomTypes] = useState([])
  const [showAddTypeInput, setShowAddTypeInput] = useState(false)
  const [newTypeName, setNewTypeName] = useState('')
  const [photoFiles, setPhotoFiles] = useState([])
  const [existingPhotos, setExistingPhotos] = useState([])
  const photoInputRef = useRef(null)
  const [photoPreview, setPhotoPreview] = useState(null) // { photos, index }
  const { user, isAdmin } = useAuth()

  const loadData = async () => {
    const allActivities = await getActivities()
    const allStudents = await getStudents()
    const customTypes = await getCustomActivityTypes()
    setActivities(allActivities)
    setStudents(allStudents)
    setCustomTypes(customTypes)
  }

  useEffect(() => { loadData() }, [user, isAdmin])

  // 键盘导航：左右键切换照片，ESC关闭
  useEffect(() => {
    if (!photoPreview) return
    const handler = (e) => {
      if (e.key === 'Escape') setPhotoPreview(null)
      if (e.key === 'ArrowLeft') prevPhoto()
      if (e.key === 'ArrowRight') nextPhoto()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [photoPreview])

  const prevPhoto = () => {
    if (!photoPreview) return
    setPhotoPreview((prev) => ({
      ...prev,
      index: prev.index > 0 ? prev.index - 1 : prev.photos.length - 1,
    }))
  }

  const nextPhoto = () => {
    if (!photoPreview) return
    setPhotoPreview((prev) => ({
      ...prev,
      index: prev.index < prev.photos.length - 1 ? prev.index + 1 : 0,
    }))
  }

  const allTypes = [...ACTIVITY_TYPES, ...customTypes]

  const handleAddCustomType = async () => {
    const name = newTypeName.trim()
    if (!name) return
    if (allTypes.includes(name)) {
      setNewTypeName('')
      setShowAddTypeInput(false)
      return
    }
    await addCustomActivityType(name)
    const updatedTypes = await getCustomActivityTypes()
    setCustomTypes(updatedTypes)
    setForm((prev) => ({ ...prev, type: name }))
    setNewTypeName('')
    setShowAddTypeInput(false)
  }

  const handleDeleteCustomType = async (name) => {
    await deleteCustomActivityType(name)
    const updated = await getCustomActivityTypes()
    setCustomTypes(updated)
    if (form.type === name) {
      setForm((prev) => ({ ...prev, type: '班级活动' }))
    }
  }

  const filtered = activities.filter((a) => {
    const q = search.toLowerCase()
    return (
      a.title.toLowerCase().includes(q) ||
      a.location.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q)
    )
  })

  const openAdd = () => {
    setEditingId(null)
    setForm(emptyForm)
    setPhotoFiles([])
    setExistingPhotos([])
    setShowModal(true)
  }

  const openEdit = (activity) => {
    setEditingId(activity.id)
    setForm({
      title: activity.title,
      type: activity.type || '班级活动',
      date: activity.date,
      location: activity.location,
      description: activity.description,
      participants: activity.participants || [],
    })
    setPhotoFiles([])
    setExistingPhotos(activity.photos || [])
    setShowModal(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.title || !form.date) return

    const mergedPhotos = [...existingPhotos, ...photoFiles.filter((f) => !f.error)]
    const data = { ...form, photos: mergedPhotos, createdBy: user.username }

    if (editingId) {
      updateActivity(editingId, data)
    } else {
      addActivity(data)
    }
    setShowModal(false)
    loadData()
  }

  const handleDelete = () => {
    deleteActivity(deleteConfirm.id)
    setDeleteConfirm(null)
    loadData()
  }

  const handleBatchClear = async () => {
    await deleteAllActivities()
    setBatchClear(false)
    loadData()
  }

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const toggleParticipant = (studentId) => {
    setForm((prev) => {
      const participants = prev.participants.includes(studentId)
        ? prev.participants.filter((id) => id !== studentId)
        : [...prev.participants, studentId]
      return { ...prev, participants }
    })
  }

  const getStudentName = (id) => {
    const s = students.find((st) => st.id === id)
    return s ? s.name : '未知学生'
  }

  const selectAll = () => {
    setForm((prev) => ({
      ...prev,
      participants: students.map((s) => s.id),
    }))
  }

  const deselectAll = () => {
    setForm((prev) => ({ ...prev, participants: [] }))
  }

  const handleAddPhotos = (e) => {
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
    Promise.all(readers).then((results) => {
      setPhotoFiles((prev) => [...prev, ...results])
    })
    e.target.value = ''
  }

  const removePhotoFile = (idx) => {
    setPhotoFiles((prev) => prev.filter((_, i) => i !== idx))
  }

  const removeExistingPhoto = (idx) => {
    setExistingPhotos((prev) => prev.filter((_, i) => i !== idx))
  }

  const totalPhotos = existingPhotos.length + photoFiles.length

  return (
    <div className="activities-page">
      <div className="page-header">
        <h1>📋 活动记录</h1>
        <p>管理班级各类活动信息与参与情况</p>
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
              placeholder="搜索活动名称、地点..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {isAdmin && (
          <button className="btn btn-primary" onClick={openAdd}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            添加活动
          </button>
          )}
          {isAdmin && (
          <button className="btn btn-danger-outline" onClick={() => setBatchClear(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            一键清空
          </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <p>{search ? '没有找到匹配的活动' : '暂无活动记录，点击"添加活动"开始'}</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>活动名称</th>
                <th>类型</th>
                <th>日期</th>
                <th>地点</th>
                <th>参与人数</th>
                <th>活动描述</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.id}>
                  <td><strong>{a.title}</strong></td>
                  <td>
                    <span className="type-badge" style={{ background: getTypeColor(a.type || '班级活动') + '18', color: getTypeColor(a.type || '班级活动') }}>
                      {a.type || '班级活动'}
                    </span>
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      {a.date}
                      {a.photos && a.photos.length > 0 && (
                        <span className="photo-indicator" title={`${a.photos.length} 张照片`}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" />
                            <polyline points="21 15 16 10 5 21" />
                          </svg>
                          {a.photos.length}
                        </span>
                      )}
                    </span>
                  </td>
                  <td>{a.location}</td>
                  <td>
                    <span className="participant-count">
                      {a.participants ? a.participants.length : 0} 人
                    </span>
                  </td>
                  <td className="desc-cell">{a.description}</td>
                  <td>
                    <div className="btn-group">
                      <button className="btn btn-outline btn-sm" onClick={() => setDetailActivity(a)}>
                        详情
                      </button>
                      {isAdmin && (
                      <>
                      <button className="btn btn-outline btn-sm" onClick={() => openEdit(a)}>
                        编辑
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(a)}>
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
              <h2>{editingId ? '编辑活动' : '添加活动'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>活动名称 *</label>
                  <input
                    type="text"
                    placeholder="请输入活动名称"
                    value={form.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>活动类型</label>
                  <div className="type-selector">
                    {allTypes.map((t) => {
                      const color = getTypeColor(t)
                      const isCustom = customTypes.includes(t)
                      return (
                        <span key={t} className="type-option-wrapper">
                          <button
                            type="button"
                            className={`type-option ${form.type === t ? 'active' : ''}`}
                            style={{ '--type-color': color }}
                            onClick={() => updateField('type', t)}
                          >
                            {t}
                          </button>
                          {isCustom && isAdmin && (
                            <button
                              type="button"
                              className="type-option-del"
                              title="删除此类型"
                              onClick={() => handleDeleteCustomType(t)}
                            >
                              ✕
                            </button>
                          )}
                        </span>
                      )
                    })}
                    {showAddTypeInput ? (
                      <span className="type-add-input-wrapper">
                        <input
                          type="text"
                          className="type-add-input"
                          placeholder="新类型名称"
                          value={newTypeName}
                          maxLength={8}
                          onChange={(e) => setNewTypeName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleAddCustomType()
                            if (e.key === 'Escape') { setShowAddTypeInput(false); setNewTypeName('') }
                          }}
                          autoFocus
                        />
                        <button type="button" className="type-add-confirm" onClick={handleAddCustomType}>✓</button>
                        <button type="button" className="type-add-cancel" onClick={() => { setShowAddTypeInput(false); setNewTypeName('') }}>✕</button>
                      </span>
                    ) : (
                      isAdmin && (
                      <button
                        type="button"
                        className="type-option type-add-btn"
                        title="添加自定义类型"
                        onClick={() => setShowAddTypeInput(true)}
                      >
                        + 自定义
                      </button>
                      )
                    )}
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>活动日期 *</label>
                    <input
                      type="date"
                      value={form.date}
                      onChange={(e) => updateField('date', e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>活动地点</label>
                    <input
                      type="text"
                      placeholder="请输入活动地点"
                      value={form.location}
                      onChange={(e) => updateField('location', e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>活动描述</label>
                  <textarea
                    placeholder="请输入活动描述"
                    value={form.description}
                    onChange={(e) => updateField('description', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>活动照片</label>
                  <div className="photo-upload-zone" onClick={() => photoInputRef.current?.click()}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                    <span>点击上传活动照片</span>
                    <span className="photo-size-hint">支持 JPG/PNG/GIF，单张不超过 5MB</span>
                    <input ref={photoInputRef} type="file" multiple accept="image/*" onChange={handleAddPhotos} hidden />
                  </div>
                  {totalPhotos > 0 && (
                    <div className="photo-preview-grid">
                      {existingPhotos.map((f, i) => (
                        <div key={'old-' + i} className="photo-preview-item">
                          <img src={f.data} alt={f.name} />
                          <button type="button" className="photo-remove" onClick={() => removeExistingPhoto(i)}>✕</button>
                          <span className="photo-name">{f.name}</span>
                        </div>
                      ))}
                      {photoFiles.map((f, i) => (
                        <div key={'new-' + i} className={`photo-preview-item ${f.error ? 'photo-error' : ''}`}>
                          <img src={f.data || ''} alt={f.name} />
                          <button type="button" className="photo-remove" onClick={() => removePhotoFile(i)}>✕</button>
                          <span className="photo-name">{f.error || f.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label>参与学生</label>
                  {students.length === 0 ? (
                    <p className="hint-text">暂无学生数据，请先添加学生</p>
                  ) : (
                    <>
                      <div className="participant-actions">
                        <button type="button" className="btn btn-outline btn-sm" onClick={selectAll}>
                          全选
                        </button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={deselectAll}>
                          取消全选
                        </button>
                      </div>
                      <div className="participant-list">
                        {students.map((s) => (
                          <label key={s.id} className="participant-item">
                            <input
                              type="checkbox"
                              checked={form.participants.includes(s.id)}
                              onChange={() => toggleParticipant(s.id)}
                            />
                            <span className="participant-name">{s.name}</span>
                            <span className="participant-id">{s.studentId}</span>
                          </label>
                        ))}
                      </div>
                    </>
                  )}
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

      {/* 详情弹窗 */}
      {detailActivity && (
        <div className="modal-overlay" onClick={() => setDetailActivity(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{detailActivity.title}</h2>
              <button className="modal-close" onClick={() => setDetailActivity(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">活动类型</span>
                  <span className="type-badge" style={{ background: getTypeColor(detailActivity.type || '班级活动') + '18', color: getTypeColor(detailActivity.type || '班级活动') }}>
                    {detailActivity.type || '班级活动'}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">日期</span>
                  <span>{detailActivity.date}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">地点</span>
                  <span>{detailActivity.location || '-'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">参与人数</span>
                  <span>{detailActivity.participants ? detailActivity.participants.length : 0} 人</span>
                </div>
              </div>
              <div className="form-group" style={{ marginTop: 16 }}>
                <label>活动描述</label>
                <p className="detail-desc">{detailActivity.description || '暂无描述'}</p>
              </div>
              {detailActivity.photos && detailActivity.photos.length > 0 && (
                <div className="form-group">
                  <label>活动照片（{detailActivity.photos.length} 张）</label>
                  <div className="detail-photo-grid">
                    {detailActivity.photos.map((f, i) => (
                      <div key={i} className="detail-photo-item" onClick={() => setPhotoPreview({ photos: detailActivity.photos, index: i })}>
                        <img src={f.data} alt={f.name} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {detailActivity.participants && detailActivity.participants.length > 0 && (
                <div className="form-group">
                  <label>参与学生名单</label>
                  <div className="participant-tags">
                    {detailActivity.participants.map((pid) => (
                      <span key={pid} className="tag tag-blue">{getStudentName(pid)}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setDetailActivity(null)}>关闭</button>
            </div>
          </div>
        </div>
      )}

      {/* 照片预览灯箱 */}
      {photoPreview && (
        <div className="lightbox-overlay" onClick={() => setPhotoPreview(null)}>
          <button className="lightbox-close" onClick={() => setPhotoPreview(null)}>✕</button>
          <button className="lightbox-nav lightbox-prev" onClick={(e) => { e.stopPropagation(); prevPhoto() }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <img src={photoPreview.photos[photoPreview.index].data} alt={photoPreview.photos[photoPreview.index].name} />
            <div className="lightbox-info">
              <span className="lightbox-name">{photoPreview.photos[photoPreview.index].name}</span>
              <span className="lightbox-counter">{photoPreview.index + 1} / {photoPreview.photos.length}</span>
            </div>
          </div>
          <button className="lightbox-nav lightbox-next" onClick={(e) => { e.stopPropagation(); nextPhoto() }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
      )}

      {/* 删除确认弹窗 */}
      {deleteConfirm && (
        <DeleteConfirmModal
          batch={false}
          itemName={deleteConfirm.title}
          itemType="活动"
          itemDetail={deleteConfirm.date}
          onCancel={() => setDeleteConfirm(null)}
          onConfirm={handleDelete}
        />
      )}

      {/* 一键清空确认 */}
      {batchClear && (
        <DeleteConfirmModal
          batch={true}
          itemType="活动"
          count={activities.length}
          onCancel={() => setBatchClear(false)}
          onConfirm={handleBatchClear}
        />
      )}
    </div>
  )
}
