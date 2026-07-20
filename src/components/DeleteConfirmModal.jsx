import { useState } from 'react'
import './DeleteConfirmModal.css'

const DEFAULT_PASSWORD = 'admin0902'

/**
 * 删除确认弹窗 - 需输入密码确认
 * @param {boolean} batch - 是否批量删除（一键清空）
 * @param {string} itemName - 项目名称
 * @param {string} itemType - 类型标签（学生/活动/荣誉）
 * @param {string} itemDetail - 额外描述
 * @param {number} count - 批量删除时的数量
 * @param {function} onCancel
 * @param {function} onConfirm - 密码验证通过后调用
 */
export default function DeleteConfirmModal({ batch, itemName, itemType, itemDetail, count, onCancel, onConfirm }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleConfirm = () => {
    if (password.trim() === DEFAULT_PASSWORD) {
      setError('')
      onConfirm()
    } else {
      setError('密码错误，请重试')
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleConfirm()
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal modal-delete" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{batch ? '🗑️ 一键清空' : '⚠️ 确认删除'}</h2>
          <button className="modal-close" onClick={onCancel}>✕</button>
        </div>
        <div className="modal-body">
          <div className="delete-warning">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            {batch ? (
              <>
                <p className="confirm-text">
                  确定要<strong>清空所有{itemType}</strong>吗？
                </p>
                {count > 0 && <p className="confirm-sub">共 <strong>{count}</strong> 条记录将被永久删除。</p>}
              </>
            ) : (
              <p className="confirm-text">
                确定要删除{itemType} <strong>{itemName}</strong>{itemDetail && <span>（{itemDetail}）</span>} 吗？
              </p>
            )}
            <p className="confirm-sub">此操作无法撤销，请谨慎操作。</p>
          </div>

          <div className="password-section">
            <label className="password-label">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              请输入管理密码以确认删除
            </label>
            <input
              type="password"
              className={`password-input ${error ? 'password-error' : ''}`}
              placeholder="输入删除密码"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError('') }}
              onKeyDown={handleKeyDown}
              autoFocus
            />
            {error && <p className="password-error-text">{error}</p>}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onCancel}>取消</button>
          <button
            className={`btn ${batch ? 'btn-danger-batch' : 'btn-danger'}`}
            onClick={handleConfirm}
            disabled={!password}
          >
            🔒 {batch ? '确认清空' : '确认删除'}
          </button>
        </div>
      </div>
    </div>
  )
}

