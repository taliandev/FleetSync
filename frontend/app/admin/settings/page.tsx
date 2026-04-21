'use client'

import { useEffect, useState } from 'react'
import Toast from '@/components/Toast'
import { useToast } from '@/hooks/useToast'
import { getSettings, updateSettings, getLastBackup, createBackup, Backup } from '@/lib/api'

interface Setting {
  id: string
  setting_key: string
  setting_value: string
  setting_type: string
  category: string
  description: string
}

export default function AdminSettingsPage() {
  const { toasts, removeToast, success, error: showError } = useToast()
  const [activeTab, setActiveTab] = useState('general')
  const [settings, setSettings] = useState<Setting[]>([])
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [lastBackup, setLastBackup] = useState<Backup | null>(null)
  const [isCreatingBackup, setIsCreatingBackup] = useState(false)

  useEffect(() => {
    loadSettings()
    loadLastBackup()
  }, [])

  const loadSettings = async () => {
    try {
      const data = await getSettings()
      setSettings(data)
      
      // Initialize form data
      const initialData: Record<string, string> = {}
      data.forEach((setting: Setting) => {
        initialData[setting.setting_key] = setting.setting_value
      })
      setFormData(initialData)
    } catch (error) {
      console.error('Failed to load settings:', error)
      showError('Không thể tải cài đặt')
    } finally {
      setLoading(false)
    }
  }

  const loadLastBackup = async () => {
    try {
      const data = await getLastBackup()
      setLastBackup(data.last_backup)
    } catch (error) {
      console.error('Failed to load last backup:', error)
    }
  }

  const handleCreateBackup = async () => {
    setIsCreatingBackup(true)
    try {
      const result = await createBackup()
      success(`Backup created successfully (${result.file_size_mb.toFixed(2)} MB)`)
      loadLastBackup()
    } catch (error: any) {
      console.error('Failed to create backup:', error)
      showError(error.response?.data?.error || 'Failed to create backup')
    } finally {
      setIsCreatingBackup(false)
    }
  }

  const handleInputChange = (key: string, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }))
  }

  const handleToggle = (key: string) => {
    const currentValue = formData[key] === 'true'
    handleInputChange(key, (!currentValue).toString())
  }

  const getSettingsByCategory = (category: string) => {
    return settings.filter(s => s.category === category)
  }

  const tabs = [
    { id: 'general', label: 'General', icon: '⚙️' },
    { id: 'notifications', label: 'Notifications', icon: '🔔' },
    { id: 'security', label: 'Security', icon: '🔒' },
    { id: 'integrations', label: 'Integrations', icon: '🔌' },
    { id: 'backup', label: 'Backup', icon: '💾' },
  ]

  const handleSave = async () => {
    try {
      await updateSettings(formData)
      success('Cài đặt đã được lưu thành công')
      loadSettings()
    } catch (error) {
      console.error('Failed to save settings:', error)
      showError('Không thể lưu cài đặt')
    }
  }

  return (
    <>
      {toasts.map((toast) => (
        <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />
      ))}

      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-black dark:text-white">System Settings</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Cấu hình và quản lý hệ thống</p>
        </div>

        {/* Tabs */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden">
          <div className="flex border-b border-gray-200 dark:border-white/10 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-4 text-sm font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                    : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
              </div>
            ) : (
              <>
                {activeTab === 'general' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold text-black dark:text-white mb-4">General Settings</h3>
                      <div className="space-y-4">
                        {getSettingsByCategory('general').map((setting) => (
                          <div key={setting.setting_key}>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              {setting.description || setting.setting_key}
                            </label>
                            {setting.setting_key === 'timezone' ? (
                              <select
                                value={formData[setting.setting_key] || ''}
                                onChange={(e) => handleInputChange(setting.setting_key, e.target.value)}
                                className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white"
                              >
                                <option value="Asia/Ho_Chi_Minh">Asia/Ho_Chi_Minh (GMT+7)</option>
                                <option value="Asia/Bangkok">Asia/Bangkok (GMT+7)</option>
                                <option value="Asia/Singapore">Asia/Singapore (GMT+8)</option>
                              </select>
                            ) : (
                              <input
                                type={setting.setting_type === 'number' ? 'number' : 'text'}
                                value={formData[setting.setting_key] || ''}
                                onChange={(e) => handleInputChange(setting.setting_key, e.target.value)}
                                className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white"
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'notifications' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-black dark:text-white mb-4">Notification Settings</h3>
                    <div className="space-y-4">
                      {getSettingsByCategory('notifications').map((setting) => (
                        <div key={setting.setting_key} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-lg">
                          <div>
                            <p className="text-sm font-medium text-black dark:text-white">{setting.description}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{setting.setting_key}</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData[setting.setting_key] === 'true'}
                              onChange={() => handleToggle(setting.setting_key)}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'security' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-black dark:text-white mb-4">Security Settings</h3>
                    <div className="space-y-4">
                      {getSettingsByCategory('security').map((setting) => (
                        <div key={setting.setting_key} className="p-4 bg-gray-50 dark:bg-white/5 rounded-lg">
                          <p className="text-sm font-medium text-black dark:text-white mb-2">{setting.description}</p>
                          {setting.setting_type === 'boolean' ? (
                            <div className="flex items-center gap-3">
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={formData[setting.setting_key] === 'true'}
                                  onChange={() => handleToggle(setting.setting_key)}
                                  className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                              </label>
                              <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                                formData[setting.setting_key] === 'true'
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                  : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                              }`}>
                                {formData[setting.setting_key] === 'true' ? 'Enabled' : 'Disabled'}
                              </span>
                            </div>
                          ) : setting.setting_key === 'session_timeout' ? (
                            <select
                              value={formData[setting.setting_key] || ''}
                              onChange={(e) => handleInputChange(setting.setting_key, e.target.value)}
                              className="w-full px-4 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white"
                            >
                              <option value="15">15 minutes</option>
                              <option value="30">30 minutes</option>
                              <option value="60">1 hour</option>
                              <option value="120">2 hours</option>
                            </select>
                          ) : (
                            <input
                              type="number"
                              value={formData[setting.setting_key] || ''}
                              onChange={(e) => handleInputChange(setting.setting_key, e.target.value)}
                              className="w-full px-4 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

            {activeTab === 'integrations' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-black dark:text-white mb-4">Integrations</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { 
                      name: 'Google Maps API', 
                      icon: '🗺️',
                      settingKey: 'google_maps_api_key',
                      checkType: 'string' // Connected if not empty
                    },
                    { 
                      name: 'SMS Gateway', 
                      icon: '📱',
                      settingKey: 'sms_gateway_enabled',
                      checkType: 'boolean' // Connected if true
                    },
                    { 
                      name: 'Email Service', 
                      icon: '📧',
                      settingKey: 'email_service_enabled',
                      checkType: 'boolean'
                    },
                    { 
                      name: 'Payment Gateway', 
                      icon: '💳',
                      settingKey: 'payment_gateway_enabled',
                      checkType: 'boolean'
                    },
                  ].map((integration, i) => {
                    const settingValue = formData[integration.settingKey] || ''
                    const isConnected = integration.checkType === 'boolean' 
                      ? settingValue === 'true'
                      : settingValue.length > 0
                    
                    return (
                      <div key={i} className="p-4 bg-gray-50 dark:bg-white/5 rounded-lg">
                        <div className="flex items-center gap-3 mb-3">
                          <span className="text-2xl">{integration.icon}</span>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-black dark:text-white">{integration.name}</p>
                            <p className={`text-xs ${
                              isConnected
                                ? 'text-green-600 dark:text-green-400' 
                                : 'text-gray-500 dark:text-gray-400'
                            }`}>
                              {isConnected ? 'Connected' : 'Not Connected'}
                            </p>
                          </div>
                        </div>
                        {integration.checkType === 'string' ? (
                          <input
                            type="text"
                            value={settingValue}
                            onChange={(e) => handleInputChange(integration.settingKey, e.target.value)}
                            placeholder="Enter API key"
                            className="w-full px-4 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 text-black dark:text-white text-sm rounded-lg"
                          />
                        ) : (
                          <label className="relative inline-flex items-center cursor-pointer w-full">
                            <input
                              type="checkbox"
                              checked={settingValue === 'true'}
                              onChange={() => handleToggle(integration.settingKey)}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                            <span className="ml-3 text-sm text-gray-700 dark:text-gray-300">
                              {settingValue === 'true' ? 'Enabled' : 'Disabled'}
                            </span>
                          </label>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

                {activeTab === 'backup' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-black dark:text-white mb-4">Backup & Restore</h3>
                    <div className="space-y-4">
                      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                        <div className="flex items-start gap-3">
                          <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-blue-900 dark:text-blue-300">Last Backup</p>
                            <p className="text-xs text-blue-700 dark:text-blue-400 mt-1">
                              {lastBackup && lastBackup.completed_at
                                ? new Date(lastBackup.completed_at).toLocaleString('vi-VN', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })
                                : 'No backup yet'}
                            </p>
                            {lastBackup && lastBackup.file_size_bytes && (
                              <p className="text-xs text-blue-600 dark:text-blue-500 mt-1">
                                Size: {(lastBackup.file_size_bytes / 1024 / 1024).toFixed(2)} MB
                                {lastBackup.duration_seconds && ` • Duration: ${lastBackup.duration_seconds.toFixed(1)}s`}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <button 
                          onClick={handleCreateBackup}
                          disabled={isCreatingBackup}
                          className="flex-1 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          {isCreatingBackup ? (
                            <span className="flex items-center justify-center gap-2">
                              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Creating Backup...
                            </span>
                          ) : (
                            'Create Backup Now'
                          )}
                        </button>
                        <button 
                          disabled
                          className="flex-1 px-4 py-3 bg-gray-200 dark:bg-white/10 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-300 dark:hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Restore functionality coming soon"
                        >
                          Restore from Backup
                        </button>
                      </div>
                      {getSettingsByCategory('backup').map((setting) => (
                        <div key={setting.setting_key} className="p-4 bg-gray-50 dark:bg-white/5 rounded-lg">
                          <p className="text-sm font-medium text-black dark:text-white mb-2">{setting.description}</p>
                          {setting.setting_type === 'boolean' ? (
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={formData[setting.setting_key] === 'true'}
                                onChange={() => handleToggle(setting.setting_key)}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                            </label>
                          ) : setting.setting_key === 'backup_frequency' ? (
                            <select
                              value={formData[setting.setting_key] || ''}
                              onChange={(e) => handleInputChange(setting.setting_key, e.target.value)}
                              className="w-full px-4 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white"
                            >
                              <option value="daily">Daily</option>
                              <option value="weekly">Weekly</option>
                              <option value="monthly">Monthly</option>
                            </select>
                          ) : (
                            <input
                              type={setting.setting_type === 'number' ? 'number' : 'text'}
                              value={formData[setting.setting_key] || ''}
                              onChange={(e) => handleInputChange(setting.setting_key, e.target.value)}
                              className="w-full px-4 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-white/10 rounded-lg text-black dark:text-white"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}</>
            )}

            {/* Save Button */}
            <div className="flex justify-end pt-6 border-t border-gray-200 dark:border-white/10 mt-6">
              <button
                onClick={handleSave}
                className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
