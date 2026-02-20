import { useReducer, useState, useMemo, useEffect } from 'react'

// ─── Constants ─────────────────────────────────────────────────────────────
const STATUSES = [
  { id: 'in_stock', label: 'In Stock', color: 'emerald', icon: '🟢' },
  { id: 'low_stock', label: 'Low Stock', color: 'amber', icon: '🟡' },
  { id: 'ordered', label: 'Ordered', color: 'blue', icon: '🔵' },
  { id: 'discontinued', label: 'Discontinued', color: 'red', icon: '🔴' },
]
const UNITS = ['pcs', 'kg', 'liters']
const DEFAULT_CATEGORIES = ['Electronics', 'Furniture', 'Office Supplies', 'Food & Beverage', 'Other']
const CATEGORY_COLORS = ['blue', 'violet', 'teal', 'orange', 'slate', 'pink', 'cyan', 'lime']

const ROLES = {
  admin: { label: 'Admin', canAdd: true, canEdit: true, canDelete: true, canChangeRoles: true, canManageCategories: true },
  manager: { label: 'Manager', canAdd: true, canEdit: true, canDelete: false, canChangeRoles: false, canManageCategories: false },
  viewer: { label: 'Viewer', canAdd: false, canEdit: false, canDelete: false, canChangeRoles: false, canManageCategories: false },
}

const MOCK_USERS = [
  { id: 'alice', username: 'alice', password: 'admin123', name: 'Alice', role: 'admin', avatar: 'A' },
  { id: 'bob', username: 'bob', password: 'manager123', name: 'Bob', role: 'manager', avatar: 'B' },
  { id: 'charlie', username: 'charlie', password: 'viewer123', name: 'Charlie', role: 'viewer', avatar: 'C' },
  { id: 'diana', username: 'diana', password: 'manager123', name: 'Diana', role: 'manager', avatar: 'D' },
  { id: 'eve', username: 'eve', password: 'viewer123', name: 'Eve', role: 'viewer', avatar: 'E' },
]

const SEED_ITEMS = [
  { id: '1', name: 'Laptop', sku: 'ELEC-001', category: 'Electronics', quantity: 25, unit: 'pcs', pricePerUnit: 999, supplier: 'TechSupply Co', description: 'High-performance laptop', imageUrl: '', status: 'in_stock' },
  { id: '2', name: 'Office Chair', sku: 'FURN-002', category: 'Furniture', quantity: 8, unit: 'pcs', pricePerUnit: 250, supplier: 'OfficeWorld', description: 'Ergonomic office chair', imageUrl: '', status: 'low_stock' },
  { id: '3', name: 'Printer Paper', sku: 'OFF-003', category: 'Office Supplies', quantity: 200, unit: 'pcs', pricePerUnit: 12, supplier: 'PaperPlus', description: 'A4 ream', imageUrl: '', status: 'in_stock' },
  { id: '4', name: 'Standing Desk', sku: 'FURN-004', category: 'Furniture', quantity: 0, unit: 'pcs', pricePerUnit: 650, supplier: 'OfficeWorld', description: 'Adjustable standing desk', imageUrl: '', status: 'discontinued' },
  { id: '5', name: 'Webcam', sku: 'ELEC-005', category: 'Electronics', quantity: 15, unit: 'pcs', pricePerUnit: 89, supplier: 'TechSupply Co', description: 'HD webcam', imageUrl: '', status: 'in_stock' },
  { id: '6', name: 'Whiteboard', sku: 'OFF-006', category: 'Office Supplies', quantity: 5, unit: 'pcs', pricePerUnit: 120, supplier: 'OfficeWorld', description: 'Wall-mounted whiteboard', imageUrl: '', status: 'low_stock' },
  { id: '7', name: 'Coffee Beans', sku: 'FB-007', category: 'Food & Beverage', quantity: 50, unit: 'kg', pricePerUnit: 30, supplier: 'BeverageDirect', description: 'Premium roast', imageUrl: '', status: 'in_stock' },
  { id: '8', name: 'Monitor', sku: 'ELEC-008', category: 'Electronics', quantity: 12, unit: 'pcs', pricePerUnit: 450, supplier: 'TechSupply Co', description: '27" display', imageUrl: '', status: 'in_stock' },
  { id: '9', name: 'Keyboard', sku: 'ELEC-009', category: 'Electronics', quantity: 3, unit: 'pcs', pricePerUnit: 75, supplier: 'TechSupply Co', description: 'Mechanical keyboard', imageUrl: '', status: 'ordered' },
  { id: '10', name: 'Notepad Pack', sku: 'OFF-010', category: 'Office Supplies', quantity: 100, unit: 'pcs', pricePerUnit: 8, supplier: 'PaperPlus', description: 'Pack of 10 notepads', imageUrl: '', status: 'in_stock' },
]

// ─── Reducers ──────────────────────────────────────────────────────────────
function itemsReducer(state, action) {
  switch (action.type) {
    case 'ADD':
      return [...state, { ...action.payload, id: String(Date.now()) }]
    case 'UPDATE':
      return state.map((i) => (i.id === action.payload.id ? { ...i, ...action.payload } : i))
    case 'REMOVE':
      return state.filter((i) => i.id !== action.payload)
    case 'BULK_REMOVE':
      return state.filter((i) => !action.payload.includes(i.id))
    case 'BULK_STATUS':
      return state.map((i) => (action.payload.ids.includes(i.id) ? { ...i, status: action.payload.status } : i))
    default:
      return state
  }
}

function activityReducer(state, action) {
  return [{ ...action.payload, id: String(Date.now()), at: new Date().toISOString() }, ...state].slice(0, 50)
}

// ─── Helpers ──────────────────────────────────────────────────────────────
function nextStatusId(current) {
  const idx = STATUSES.findIndex((s) => s.id === current)
  return STATUSES[(idx + 1) % STATUSES.length].id
}

function suggestStatus(quantity) {
  if (quantity < 10) return 'low_stock'
  return 'in_stock'
}

function getStatusStyle(statusId, dark = true) {
  const s = STATUSES.find((x) => x.id === statusId) || STATUSES[0]
  const darkMap = { emerald: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40', amber: 'bg-amber-500/20 text-amber-400 border-amber-500/40', blue: 'bg-blue-500/20 text-blue-400 border-blue-500/40', red: 'bg-red-500/20 text-red-400 border-red-500/40' }
  const lightMap = { emerald: 'bg-emerald-100 text-emerald-800 border-emerald-300', amber: 'bg-amber-100 text-amber-800 border-amber-300', blue: 'bg-blue-100 text-blue-800 border-blue-300', red: 'bg-red-100 text-red-800 border-red-300' }
  const map = dark ? darkMap : lightMap
  return map[s.color] || map.emerald
}

function getCategoryColor(category, categoriesOrder, dark = true) {
  const idx = categoriesOrder.indexOf(category) % CATEGORY_COLORS.length
  const c = CATEGORY_COLORS[idx] || 'slate'
  const darkMap = { blue: 'bg-blue-500/20 text-blue-400', violet: 'bg-violet-500/20 text-violet-400', teal: 'bg-teal-500/20 text-teal-400', orange: 'bg-orange-500/20 text-orange-400', slate: 'bg-slate-500/20 text-slate-400', pink: 'bg-pink-500/20 text-pink-400', cyan: 'bg-cyan-500/20 text-cyan-400', lime: 'bg-lime-500/20 text-lime-400' }
  const lightMap = { blue: 'bg-blue-100 text-blue-800', violet: 'bg-violet-100 text-violet-800', teal: 'bg-teal-100 text-teal-800', orange: 'bg-orange-100 text-orange-800', slate: 'bg-slate-200 text-slate-700', pink: 'bg-pink-100 text-pink-800', cyan: 'bg-cyan-100 text-cyan-800', lime: 'bg-lime-100 text-lime-800' }
  const map = dark ? darkMap : lightMap
  return map[c] || map.slate
}

function exportCSV(items, columns) {
  const header = columns.join(',')
  const rows = items.map((i) => columns.map((c) => (i[c] != null ? `"${String(i[c]).replace(/"/g, '""')}"` : '')).join(','))
  return [header, ...rows].join('\r\n')
}

function downloadCSV(content, filename = 'inventory-export.csv') {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

function getRoleStyle(role, dark = true) {
  const darkMap = {
    admin: { avatar: 'bg-red-500', badge: 'bg-red-500/20 text-red-400 border-red-500/40' },
    manager: { avatar: 'bg-blue-500', badge: 'bg-blue-500/20 text-blue-400 border-blue-500/40' },
    viewer: { avatar: 'bg-slate-500', badge: 'bg-slate-500/20 text-slate-400 border-slate-500/40' },
  }
  const lightMap = {
    admin: { avatar: 'bg-red-500 text-white', badge: 'bg-red-100 text-red-800 border-red-300' },
    manager: { avatar: 'bg-blue-500 text-white', badge: 'bg-blue-100 text-blue-800 border-blue-300' },
    viewer: { avatar: 'bg-slate-600 text-white', badge: 'bg-slate-200 text-slate-800 border-slate-400' },
  }
  const map = dark ? darkMap : lightMap
  return map[role] || map.viewer
}

// ─── Login Page ────────────────────────────────────────────────────────────
function LoginPage({ users, onLogin, dark }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const user = users.find((u) => u.username === username.trim() && u.password === password)
    if (user) {
      onLogin(user)
    } else {
      setError('Invalid username or password')
    }
  }

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 ${dark ? 'bg-slate-900 text-slate-100' : 'bg-slate-100 text-slate-900'}`}>
      <div className={`w-full max-w-md rounded-xl border p-6 shadow-xl ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200 text-slate-900'}`}>
        <h1 className="text-xl font-semibold mb-6 text-center">Inventory MS — Sign in</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              className={`w-full rounded-lg px-3 py-2 border ${dark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
              placeholder="Enter username"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className={`w-full rounded-lg px-3 py-2 border ${dark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
              placeholder="Enter password"
            />
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button type="submit" className="w-full py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 font-medium">
            Login
          </button>
        </form>
          <div className={`mt-6 pt-4 border-t ${dark ? 'border-slate-600' : 'border-slate-300'}`}>
          <p className={`text-sm font-medium mb-2 ${dark ? 'opacity-80' : 'text-slate-600'}`}>Demo accounts</p>
          <div className="text-xs space-y-1 overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left">
                  <th className="py-1 pr-2">Username</th>
                  <th className="py-1 pr-2">Password</th>
                  <th className="py-1">Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-0.5 pr-2">{u.username}</td>
                    <td className="py-0.5 pr-2">{u.password}</td>
                    <td className="py-0.5">{ROLES[u.role].label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main App ──────────────────────────────────────────────────────────────
export default function App() {
  const [items, dispatchItems] = useReducer(itemsReducer, SEED_ITEMS)
  const [activity, dispatchActivity] = useReducer(activityReducer, [])
  const [categories, setCategories] = useState([...DEFAULT_CATEGORIES])
  const [loggedInUser, setLoggedInUser] = useState(null)
  const currentUser = loggedInUser
  const [dark, setDark] = useState(false)
  const [page, setPage] = useState('dashboard')
  const [modal, setModal] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [toasts, setToasts] = useState([])
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [priceRange, setPriceRange] = useState([0, 2000])
  const [sortBy, setSortBy] = useState({ field: 'name', dir: 'asc' })
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [alertOpen, setAlertOpen] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')

  const role = ROLES[currentUser?.role] || ROLES.viewer
  const isViewer = currentUser?.role === 'viewer'
  const isManager = currentUser?.role === 'manager'

  // Redirect Viewer/Manager from restricted sections
  useEffect(() => {
    if (!currentUser) return
    if (isViewer && (page === 'activity' || page === 'settings')) {
      setPage('dashboard')
      const id = Date.now()
      setToasts((t) => [...t, { id, type: 'warning', message: "You don't have permission to access this section" }])
      const timer = setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000)
      return () => clearTimeout(timer)
    }
    if (isManager && page === 'settings') {
      setPage('dashboard')
      const id = Date.now()
      setToasts((t) => [...t, { id, type: 'warning', message: "You don't have permission to access this section" }])
      const timer = setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000)
      return () => clearTimeout(timer)
    }
  }, [currentUser?.role, page, isViewer, isManager])
  const canAdd = role.canAdd
  const canEdit = role.canEdit
  const canDelete = role.canDelete
  const canManageCategories = role.canManageCategories

  function addToast({ type, message }) {
    const id = Date.now()
    setToasts((t) => [...t, { id, type, message }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000)
  }

  function logActivity(actionDesc) {
    dispatchActivity({ type: 'LOG', payload: { user: currentUser.name, avatar: currentUser.avatar, action: actionDesc } })
  }

  const lowStockItems = useMemo(() => items.filter((i) => i.quantity < 10), [items])
  const lowStockCount = lowStockItems.length
  const orderedCount = useMemo(() => items.filter((i) => i.status === 'ordered').length, [items])
  const totalValue = useMemo(() => items.reduce((acc, i) => acc + i.quantity * i.pricePerUnit, 0), [items])

  const filteredItems = useMemo(() => {
    let list = [...items]
    const q = search.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          (i.sku && i.sku.toLowerCase().includes(q)) ||
          (i.category && i.category.toLowerCase().includes(q)) ||
          (i.supplier && i.supplier.toLowerCase().includes(q))
      )
    }
    if (filterStatus) list = list.filter((i) => i.status === filterStatus)
    if (filterCategory) list = list.filter((i) => i.category === filterCategory)
    list = list.filter((i) => i.pricePerUnit >= priceRange[0] && i.pricePerUnit <= priceRange[1])
    const { field, dir } = sortBy
    list.sort((a, b) => {
      let va = a[field]
      let vb = b[field]
      if (typeof va === 'string') va = va.toLowerCase()
      if (typeof vb === 'string') vb = vb.toLowerCase()
      if (va < vb) return dir === 'asc' ? -1 : 1
      if (va > vb) return dir === 'asc' ? 1 : -1
      return 0
    })
    return list
  }, [items, search, filterStatus, filterCategory, priceRange, sortBy])

  const categoryCounts = useMemo(() => {
    const m = {}
    items.forEach((i) => { m[i.category] = (m[i.category] || 0) + 1 })
    return m
  }, [items])
  const maxCount = Math.max(1, ...Object.values(categoryCounts))

  const toggleSelect = (id) => setSelectedIds((s) => (s.has(id) ? new Set([...s].filter((x) => x !== id)) : new Set([...s, id])))
  const selectAll = () => (selectedIds.size === filteredItems.length ? setSelectedIds(new Set()) : setSelectedIds(new Set(filteredItems.map((i) => i.id))))
  const clearSelection = () => setSelectedIds(new Set())

  function openAdd() {
    if (!canAdd) {
      addToast({ type: 'error', message: 'Permission denied' })
      return
    }
    setModal({ type: 'add', item: null })
  }

  function openEdit(item) {
    if (!canEdit) {
      addToast({ type: 'error', message: 'Permission denied' })
      return
    }
    setModal({ type: 'edit', item: { ...item } })
  }

  function openView(item) {
    setModal({ type: 'view', item: { ...item } })
  }

  function handleSave(formData) {
    const qty = Number(formData.quantity)
    const suggested = suggestStatus(qty)
    const status = formData.status || (qty < 10 ? suggested : 'in_stock')
    const payload = { ...formData, quantity: qty, status }
    if (modal.type === 'add') {
      dispatchItems({ type: 'ADD', payload })
      logActivity(`${currentUser.name} added ${formData.name}`)
      addToast({ type: 'success', message: 'Item added' })
    } else {
      dispatchItems({ type: 'UPDATE', payload: { ...payload, id: modal.item.id } })
      logActivity(`${currentUser.name} edited ${formData.name}`)
      addToast({ type: 'success', message: 'Item updated' })
    }
    setModal(null)
  }

  function handleDelete(id) {
    if (!canDelete) {
      addToast({ type: 'error', message: 'Permission denied' })
      return
    }
    const item = items.find((i) => i.id === id)
    dispatchItems({ type: 'REMOVE', payload: id })
    logActivity(`${currentUser.name} deleted ${item?.name || id}`)
    addToast({ type: 'success', message: 'Item deleted' })
    setDeleteTarget(null)
    setSelectedIds((s) => { const n = new Set(s); n.delete(id); return n })
  }

  function handleBulkDelete() {
    if (!canDelete) {
      addToast({ type: 'error', message: 'Permission denied' })
      return
    }
    const ids = [...selectedIds]
    dispatchItems({ type: 'BULK_REMOVE', payload: ids })
    logActivity(`${currentUser.name} bulk deleted ${ids.length} item(s)`)
    addToast({ type: 'success', message: `${ids.length} item(s) deleted` })
    setSelectedIds(new Set())
  }

  function handleBulkStatus(statusId) {
    dispatchItems({ type: 'BULK_STATUS', payload: { ids: [...selectedIds], status: statusId } })
    logActivity(`${currentUser.name} bulk updated status for ${selectedIds.size} item(s)`)
    addToast({ type: 'success', message: 'Status updated' })
    setSelectedIds(new Set())
  }

  function handleExportCSV() {
    const toExport = filteredItems.filter((i) => selectedIds.has(i.id))
    const list = toExport.length ? toExport : filteredItems
    const cols = ['name', 'sku', 'category', 'quantity', 'unit', 'pricePerUnit', 'supplier', 'status']
    downloadCSV(exportCSV(list, cols))
    addToast({ type: 'success', message: 'CSV exported' })
  }

  function cycleStatus(item) {
    if (!canEdit) {
      addToast({ type: 'error', message: 'Permission denied' })
      return
    }
    const next = nextStatusId(item.status)
    dispatchItems({ type: 'UPDATE', payload: { ...item, status: next } })
    logActivity(`${currentUser.name} changed ${item.name} status to ${next}`)
    addToast({ type: 'success', message: 'Status updated' })
  }

  function markAsOrdered(id) {
    if (!canEdit) {
      addToast({ type: 'error', message: 'Permission denied' })
      return
    }
    const item = items.find((i) => i.id === id)
    if (item) {
      dispatchItems({ type: 'UPDATE', payload: { ...item, status: 'ordered' } })
      logActivity(`${currentUser.name} marked ${item.name} as Ordered`)
      addToast({ type: 'success', message: 'Marked as Ordered' })
    }
    setAlertOpen(false)
  }

  function addCategory() {
    if (!canManageCategories) {
      addToast({ type: 'error', message: 'Permission denied' })
      return
    }
    const name = newCategoryName.trim()
    if (!name || categories.includes(name)) {
      addToast({ type: 'warning', message: 'Invalid or duplicate category' })
      return
    }
    setCategories((c) => [...c, name])
    setNewCategoryName('')
    addToast({ type: 'success', message: 'Category added' })
  }

  // Ensure dark class on html for Tailwind
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', dark)
  }

  if (!currentUser) {
    return <LoginPage users={MOCK_USERS} onLogin={setLoggedInUser} dark={dark} />
  }

  const roleStyle = getRoleStyle(currentUser.role, dark)
  const sidebarNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'inventory', label: 'Inventory', icon: '📦' },
    ...(!isViewer ? [{ id: 'activity', label: 'Activity Log', icon: '📋' }] : []),
    ...(!isViewer && !isManager ? [{ id: 'settings', label: 'Settings', icon: '⚙️' }] : []),
  ]

  return (
    <div className={`min-h-screen transition-colors ${dark ? 'dark bg-slate-900 text-slate-100' : 'bg-slate-100 text-slate-900'}`}>
      {/* Toasts */}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 animate-fade-in">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-lg px-4 py-2 shadow-lg border ${
              t.type === 'success' ? 'bg-emerald-900/90 text-emerald-100 border-emerald-500/50' : t.type === 'error' ? 'bg-red-900/90 text-red-100 border-red-500/50' : 'bg-amber-900/90 text-amber-100 border-amber-500/50'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>

      {/* Navbar */}
      <header className={`sticky top-0 z-50 border-b ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <div className="flex items-center justify-between h-14 px-4">
          <button type="button" className="p-2 rounded-lg md:hidden hover:bg-slate-700" onClick={() => setSidebarOpen((o) => !o)} aria-label="Menu">
            <span className="text-xl">☰</span>
          </button>
          <h1 className="text-lg font-semibold truncate">Inventory MS</h1>
          <div className="flex items-center gap-2">
            {/* Low stock alert */}
            <div className="relative">
              <button
                type="button"
                className={`p-2 rounded-lg relative ${dark ? 'hover:bg-slate-700' : 'hover:bg-slate-200'}`}
                onClick={() => setAlertOpen((o) => !o)}
                aria-label="Low stock alerts"
              >
                🔔
                {lowStockCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-red-500 text-[10px] font-bold flex items-center justify-center text-white">
                    {lowStockCount > 9 ? '9+' : lowStockCount}
                  </span>
                )}
              </button>
              {alertOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setAlertOpen(false)} aria-hidden="true" />
                  <div className={`absolute right-0 mt-1 w-72 rounded-lg border shadow-xl z-50 py-2 animate-slide-up ${dark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-200'}`}>
                    <div className={`px-3 py-1 text-sm font-medium ${dark ? 'opacity-80' : 'text-slate-600'}`}>Low stock ({lowStockCount})</div>
                    {lowStockItems.length === 0 ? (
                      <div className={`px-3 py-4 text-sm ${dark ? 'opacity-70' : 'text-slate-600'}`}>No low stock items</div>
                    ) : (
                      lowStockItems.slice(0, 8).map((i) => (
                        <div key={i.id} className={`flex items-center justify-between px-3 py-2 ${dark ? 'hover:bg-slate-700/50' : 'hover:bg-slate-100'}`}>
                          <span className="text-sm truncate flex-1">{i.name}</span>
                          <span className={`text-xs mr-2 ${dark ? 'opacity-70' : 'text-slate-600'}`}>qty: {i.quantity}</span>
                          <button type="button" className={`text-xs px-2 py-1 rounded ${dark ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30' : 'bg-blue-100 text-blue-800 hover:bg-blue-200'}`} onClick={() => markAsOrdered(i.id)}>Mark Ordered</button>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
            <button type="button" className={`p-2 rounded-lg ${dark ? 'hover:bg-slate-700' : 'hover:bg-slate-200'}`} onClick={() => setDark((d) => !d)} aria-label="Toggle theme">
              {dark ? '☀️' : '🌙'}
            </button>
            <div className="flex items-center gap-2">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${roleStyle.avatar}`}>{currentUser.avatar}</span>
              <span className="hidden sm:inline text-sm">{currentUser.name}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded border ${roleStyle.badge}`}>{role.label}</span>
              <button type="button" className="ml-1 px-3 py-1.5 rounded-lg text-sm border border-slate-500 hover:bg-slate-700/50" onClick={() => setLoggedInUser(null)}>Logout</button>
            </div>
          </div>
        </div>
      </header>

      {isViewer && (
        <div className={`text-center py-2 text-sm font-medium ${dark ? 'bg-slate-700/50 text-slate-300' : 'bg-slate-200 text-slate-700'}`}>
          View Only Mode
        </div>
      )}

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`fixed md:static inset-y-0 left-0 z-40 w-56 border-r transform transition-transform duration-200 ease-out md:translate-x-0 ${
            dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
          } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <nav className="p-3 space-y-1 pt-4">
            {sidebarNavItems.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                  page === p.id ? (dark ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-900') : dark ? 'hover:bg-slate-700/70' : 'hover:bg-slate-100'
                }`}
                onClick={() => { setPage(p.id); setSidebarOpen(false); }}
              >
                <span className="text-lg">{p.icon}</span>
                <span>{p.label}</span>
              </button>
            ))}
          </nav>
          <div className="md:hidden fixed inset-0 bg-black/50 z-30" style={{ display: sidebarOpen ? 'block' : 'none' }} onClick={() => setSidebarOpen(false)} aria-hidden="true" />
        </aside>

        <main className="flex-1 p-4 md:p-6 min-h-[calc(100vh-3.5rem)]">
          {page === 'dashboard' && (
            <div className="space-y-6 animate-fade-in">
              <h2 className="text-xl font-semibold">Dashboard</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className={`rounded-xl p-4 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <div className={`text-sm ${dark ? 'opacity-80' : 'text-slate-600'}`}>Total items</div>
                  <div className="text-2xl font-bold mt-1">{items.length}</div>
                </div>
                <div className={`rounded-xl p-4 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <div className={`text-sm ${dark ? 'opacity-80' : 'text-slate-600'}`}>Total value</div>
                  <div className="text-2xl font-bold mt-1">{isViewer ? '—' : `$${totalValue.toLocaleString()}`}</div>
                </div>
                <div className={`rounded-xl p-4 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <div className={`text-sm ${dark ? 'opacity-80' : 'text-slate-600'}`}>Low stock</div>
                  <div className={`text-2xl font-bold mt-1 ${dark ? 'text-amber-400' : 'text-amber-700'}`}>{lowStockCount}</div>
                </div>
                <div className={`rounded-xl p-4 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <div className={`text-sm ${dark ? 'opacity-80' : 'text-slate-600'}`}>Ordered</div>
                  <div className={`text-2xl font-bold mt-1 ${dark ? 'text-blue-400' : 'text-blue-700'}`}>{orderedCount}</div>
                </div>
              </div>
              <div className={`rounded-xl p-4 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <h3 className="font-medium mb-4">Items per category</h3>
                <div className="flex flex-col gap-3">
                  {categories.filter((cat) => categoryCounts[cat] != null).map((cat) => (
                    <div key={cat} className="flex items-center gap-3">
                      <span className="w-32 text-sm truncate">{cat}</span>
                      <div className={`flex-1 h-6 rounded-full overflow-hidden ${dark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                        <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${(categoryCounts[cat] / maxCount) * 100}%` }} />
                      </div>
                      <span className="text-sm w-8 text-right">{categoryCounts[cat] || 0}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {page === 'inventory' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-xl font-semibold">Inventory</h2>
                {canAdd && (
                  <button type="button" className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors" onClick={openAdd}>
                    + Add item
                  </button>
                )}
              </div>

              {/* Search & filters */}
              <div className={`rounded-xl p-4 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <input
                  type="text"
                  placeholder="Search name, SKU, category, supplier..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`w-full md:max-w-sm rounded-lg px-3 py-2 border mb-3 ${dark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                />
                <div className="flex flex-wrap gap-2 items-center">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className={`rounded-lg px-3 py-1.5 border text-sm ${dark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                  >
                    <option value="">All statuses</option>
                    {STATUSES.map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className={`rounded-lg px-3 py-1.5 border text-sm ${dark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                  >
                    <option value="">All categories</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <span className={`text-sm ${dark ? 'opacity-80' : 'text-slate-600'}`}>Price: ${priceRange[0]} – ${priceRange[1]}</span>
                  <input
                    type="range"
                    min="0"
                    max="2000"
                    value={priceRange[0]}
                    onChange={(e) => setPriceRange([Number(e.target.value), Math.max(Number(e.target.value), priceRange[1])])}
                    className="w-20"
                  />
                  <input
                    type="range"
                    min="0"
                    max="2000"
                    value={priceRange[1]}
                    onChange={(e) => setPriceRange([Math.min(Number(e.target.value), priceRange[0]), Number(e.target.value)])}
                    className="w-20"
                  />
                  <select
                    value={`${sortBy.field}-${sortBy.dir}`}
                    onChange={(e) => {
                      const [field, dir] = e.target.value.split('-')
                      setSortBy({ field, dir })
                    }}
                    className={`rounded-lg px-3 py-1.5 border text-sm ${dark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                  >
                    <option value="name-asc">Name A–Z</option>
                    <option value="name-desc">Name Z–A</option>
                    <option value="quantity-asc">Qty low–high</option>
                    <option value="quantity-desc">Qty high–low</option>
                    <option value="pricePerUnit-asc">Price low–high</option>
                    <option value="pricePerUnit-desc">Price high–low</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <p className={`text-sm ${dark ? 'opacity-70' : 'text-slate-600'}`}>{filteredItems.length} result(s)</p>
                  {canEdit && filteredItems.length > 0 && (
                    <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                      <input type="checkbox" checked={selectedIds.size === filteredItems.length} onChange={selectAll} className="rounded" />
                      Select all
                    </label>
                  )}
                </div>
              </div>

              {/* Bulk toolbar */}
              {selectedIds.size > 0 && (
                <div className={`flex flex-wrap items-center gap-2 rounded-xl p-3 border ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <span className={`text-sm ${dark ? '' : 'text-slate-700'}`}>{selectedIds.size} selected</span>
                  {canDelete && (
                    <button type="button" className="px-3 py-1.5 rounded-lg bg-red-600/80 text-white hover:bg-red-600 text-sm" onClick={handleBulkDelete}>Bulk delete</button>
                  )}
                  <select
                    className={`rounded-lg px-2 py-1.5 border text-sm ${dark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                    onChange={(e) => { const v = e.target.value; if (v) { handleBulkStatus(v); e.target.value = ''; } }}
                  >
                    <option value="">Bulk status...</option>
                    {STATUSES.map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                  <button type="button" className="px-3 py-1.5 rounded-lg bg-slate-600 text-white hover:bg-slate-500 text-sm" onClick={handleExportCSV}>Export CSV</button>
                  <button type="button" className={`px-3 py-1.5 rounded-lg border text-sm ${dark ? 'border-slate-500' : 'border-slate-400 text-slate-800 hover:bg-slate-100'}`} onClick={clearSelection}>Clear</button>
                </div>
              )}

              {/* Card grid */}
              {filteredItems.length === 0 ? (
                <div className={`rounded-xl border p-12 text-center ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <div className="text-6xl mb-4">📭</div>
                  <p className={dark ? 'opacity-80' : 'text-slate-600'}>{'No items match your search or filters.'}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredItems.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-xl border overflow-hidden transition-all hover:shadow-lg ${dark ? 'bg-slate-800 border-slate-700 hover:border-slate-600' : 'bg-white border-slate-200 hover:border-slate-300'} ${selectedIds.has(item.id) ? 'ring-2 ring-indigo-500' : ''}`}
                    >
                      <div className="p-4">
                        <div className="flex items-start gap-2">
                          {canEdit && (
                            <input
                              type="checkbox"
                              checked={selectedIds.has(item.id)}
                              onChange={() => toggleSelect(item.id)}
                              className="mt-1 rounded"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            {item.imageUrl ? (
                              <img src={item.imageUrl} alt="" className="w-full h-32 object-cover rounded-lg mb-2" />
                            ) : (
                              <div className={`w-full h-32 rounded-lg flex items-center justify-center text-4xl mb-2 ${dark ? 'bg-slate-700' : 'bg-slate-200'}`}>📦</div>
                            )}
                            <h3 className="font-medium truncate">{item.name}</h3>
                            <p className={`text-xs ${dark ? 'opacity-70' : 'text-slate-600'}`}>{item.sku}</p>
                            <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded border ${getStatusStyle(item.status, dark)}`}>
                              {STATUSES.find((s) => s.id === item.status)?.icon} {STATUSES.find((s) => s.id === item.status)?.label}
                            </span>
                            <span className={`inline-block ml-1 text-xs px-2 py-0.5 rounded ${getCategoryColor(item.category, categories, dark)}`}>{item.category}</span>
                            <p className="text-sm mt-2">Qty: {item.quantity} {item.unit}{isViewer ? '' : ` · $${item.pricePerUnit}/unit`}{isViewer ? ' · —' : ''}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-3">
                          <button type="button" className={`text-sm px-2 py-1 rounded ${dark ? 'bg-slate-600/50 hover:bg-slate-600' : 'bg-slate-200 text-slate-800 hover:bg-slate-300'}`} onClick={() => openView(item)}>View</button>
                          {canEdit && <button type="button" className={`text-sm px-2 py-1 rounded ${dark ? 'bg-slate-600/50 hover:bg-slate-600' : 'bg-slate-200 text-slate-800 hover:bg-slate-300'}`} onClick={() => openEdit(item)}>Edit</button>}
                          {canEdit && <button type="button" className={`text-sm px-2 py-1 rounded ${dark ? 'bg-slate-600/50 hover:bg-slate-600' : 'bg-slate-200 text-slate-800 hover:bg-slate-300'}`} onClick={() => cycleStatus(item)}>Cycle status</button>}
                          {canDelete && <button type="button" className={`text-sm px-2 py-1 rounded ${dark ? 'bg-red-600/30 hover:bg-red-600/50 text-red-400' : 'bg-red-100 text-red-800 hover:bg-red-200'}`} onClick={() => setDeleteTarget(item)}>Delete</button>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {page === 'activity' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-xl font-semibold">Activity Log</h2>
              <div className={`rounded-xl border overflow-hidden ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                {activity.length === 0 ? (
                  <div className="p-12 text-center">
                    <div className="text-5xl mb-3">📋</div>
                    <p className={dark ? 'opacity-70' : 'text-slate-600'}>{'No activity yet.'}</p>
                  </div>
                ) : (
                  <ul className={dark ? 'divide-y divide-slate-700' : 'divide-y divide-slate-200'}>
                    {activity.slice(0, 10).map((a) => (
                      <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                        <span className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-sm text-white">{a.avatar}</span>
                        <span className="flex-1 text-sm">{a.action}</span>
                        <span className={`text-xs ${dark ? 'opacity-60' : 'text-slate-500'}`}>{new Date(a.at).toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {page === 'settings' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-xl font-semibold">Category management</h2>
              <div className={`rounded-xl border p-4 ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                {canManageCategories ? (
                  <>
                    <div className="flex gap-2 mb-4">
                      <input
                        type="text"
                        placeholder="New category name"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addCategory()}
                        className={`flex-1 rounded-lg px-3 py-2 border ${dark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                      />
                      <button type="button" className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700" onClick={addCategory}>Add</button>
                    </div>
                    <p className={`text-sm mb-2 ${dark ? 'opacity-70' : 'text-slate-600'}`}>Categories (colored tags):</p>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((cat) => (
                        <span key={cat} className={`px-3 py-1 rounded-full text-sm ${getCategoryColor(cat, categories, dark)}`}>{cat}</span>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className={dark ? 'opacity-80' : 'text-slate-600'}>You don’t have permission to manage categories.</p>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Item modal (add/edit/view) */}
      {modal && (modal.type === 'view' || modal.type === 'add' || modal.type === 'edit') && (
        <ItemModal
          type={modal.type}
          item={modal.item}
          categories={categories}
          statuses={STATUSES}
          units={UNITS}
          dark={dark}
          onClose={() => setModal(null)}
          onSave={handleSave}
          canEdit={canEdit}
          canAdd={canAdd}
          hidePrice={isViewer}
          addToast={addToast}
        />
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
          <div className={`rounded-xl border p-6 max-w-sm w-full ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200 text-slate-900'}`}>
            <p className="font-medium">Delete &quot;{deleteTarget.name}&quot;?</p>
            <p className={`text-sm mt-1 ${dark ? 'opacity-70' : 'text-slate-600'}`}>This cannot be undone.</p>
            <div className="flex gap-2 mt-4">
              <button type="button" className="flex-1 py-2 rounded-lg border border-slate-500" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="flex-1 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700" onClick={() => handleDelete(deleteTarget.id)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Item form / view modal ─────────────────────────────────────────────────
function ItemModal({ type, item, categories, statuses, units, dark, onClose, onSave, canEdit, canAdd, hidePrice, addToast }) {
  const isView = type === 'view'
  const isAdd = type === 'add'
  const [form, setForm] = useState(
    item
      ? { ...item }
      : {
          name: '',
          sku: '',
          category: categories[0] || '',
          quantity: 10,
          unit: 'pcs',
          pricePerUnit: 0,
          supplier: '',
          description: '',
          imageUrl: '',
          status: 'in_stock',
        }
  )

  const required = ['name', 'sku', 'category', 'supplier']
  const validate = () => {
    for (const f of required) {
      if (!String(form[f] || '').trim()) {
        addToast({ type: 'warning', message: `Please fill in ${f}` })
        return false
      }
    }
    const qty = Number(form.quantity)
    const price = Number(form.pricePerUnit)
    if (isNaN(qty) || qty < 0) {
      addToast({ type: 'warning', message: 'Please enter a valid quantity (≥ 0)' })
      return false
    }
    if (isNaN(price) || price < 0) {
      addToast({ type: 'warning', message: 'Please enter a valid price per unit (≥ 0)' })
      return false
    }
    return true
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (isView) return
    if (!validate()) return
    const qty = Number(form.quantity)
    const suggested = qty < 10 ? 'low_stock' : form.status || 'in_stock'
    onSave({ ...form, quantity: qty, status: form.status || suggested })
  }

  const readOnly = isView || (!isAdd && !canEdit) || (isAdd && !canAdd)
  const suggestLowStock = form.quantity < 10 && form.status === 'in_stock'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in" onClick={onClose}>
      <div
        className={`rounded-xl border max-h-[90vh] overflow-y-auto w-full max-w-lg ${dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200 text-slate-900'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <h3 className="text-lg font-semibold">{isAdd ? 'Add item' : isView ? 'Item details' : 'Edit item'}</h3>
          {suggestLowStock && !isView && (
            <p className={`text-sm ${dark ? 'text-amber-400' : 'text-amber-700'}`}>Quantity &lt; 10 — consider setting status to Low Stock.</p>
          )}
          {['name', 'sku', 'category', 'quantity', 'unit', 'pricePerUnit', 'supplier', 'description', 'imageUrl'].map((field) => (
            <div key={field}>
              <label className="block text-sm font-medium mb-1 capitalize">{field.replace(/([A-Z])/g, ' $1').trim()}</label>
              {field === 'category' && (
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  disabled={readOnly}
                  className={`w-full rounded-lg px-3 py-2 border ${dark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              )}
              {field === 'unit' && (
                <select
                  value={form.unit}
                  onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                  disabled={readOnly}
                  className={`w-full rounded-lg px-3 py-2 border ${dark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                >
                  {units.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              )}
              {field === 'status' && (
                <select
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  disabled={readOnly}
                  className={`w-full rounded-lg px-3 py-2 border ${dark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                >
                  {statuses.map((s) => (
                    <option key={s.id} value={s.id}>{s.icon} {s.label}</option>
                  ))}
                </select>
              )}
              {!['category', 'unit', 'status'].includes(field) && (
                field === 'pricePerUnit' && hidePrice ? (
                  <span className={`py-2 ${dark ? 'text-slate-400' : 'text-slate-600'}`}>—</span>
                ) : (
                  <input
                    type={field === 'quantity' || field === 'pricePerUnit' ? 'number' : 'text'}
                    min={field === 'quantity' || field === 'pricePerUnit' ? 0 : undefined}
                    value={form[field] ?? ''}
                    onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
                    readOnly={readOnly}
                    className={`w-full rounded-lg px-3 py-2 border ${dark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                  />
                )
              )}
            </div>
          ))}
          <div className="flex gap-2 pt-2">
            <button type="button" className="flex-1 py-2 rounded-lg border border-slate-500" onClick={onClose}>Cancel</button>
            {!isView && <button type="submit" className="flex-1 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700">{isAdd ? 'Add' : 'Save'}</button>}
          </div>
        </form>
      </div>
    </div>
  )
}
