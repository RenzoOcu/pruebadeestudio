import { useState, useEffect } from 'react'
import {
  BarChart3,
  CheckCircle,
  Clock,
  Plus,
  Star,
  X,
  BookOpen,
  AlertCircle,
  TrendingUp,
  Pencil,
  Save,
  ListTodo,
  Filter,
  Heart,
  Menu
} from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { supabase } from '../lib/supabase'

const COLORS = ['#FF69B4', '#FFC0CB', '#e5e7eb']

export default function Dashboard() {
  const [tasks, setTasks] = useState([])
  const [piropos, setPiropos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [showPiropoModal, setShowPiropoModal] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [currentView, setCurrentView] = useState('dashboard')
  const [filterStatus, setFilterStatus] = useState('all')
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const [formData, setFormData] = useState({
    titulo: '',
    curso: '',
    apuntes: '',
    importancia: 3,
    fecha_entrega: ''
  })

  const [piropoForm, setPiropoForm] = useState({
    mensaje: '',
    autor: ''
  })

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3, count: null },
    { id: 'tareas', label: 'Tareas', icon: ListTodo, count: tasks.length },
    { id: 'piropos', label: 'Piropos', icon: Heart, count: piropos.length },
  ]

  useEffect(() => {
    fetchAllData()
  }, [])

  const fetchAllData = async () => {
    try {
      setError(null)
      const [tasksRes, piroposRes] = await Promise.all([
        supabase.from('academic_tasks').select('*').order('created_at', { ascending: false }),
        supabase.from('piropos').select('*').order('created_at', { ascending: false })
      ])
      if (tasksRes.error) throw tasksRes.error
      if (piroposRes.error) throw piroposRes.error
      setTasks(tasksRes.data || [])
      setPiropos(piroposRes.data || [])
    } catch (err) {
      console.error('Error fetching data:', err)
      setError('Error al cargar datos: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({ titulo: '', curso: '', apuntes: '', importancia: 3, fecha_entrega: '' })
    setEditingTask(null)
  }

  const openModal = (task = null) => {
    if (task) {
      setEditingTask(task)
      setFormData({
        titulo: task.titulo,
        curso: task.curso,
        apuntes: task.apuntes || '',
        importancia: task.importancia,
        fecha_entrega: task.fecha_entrega ? task.fecha_entrega.slice(0, 16) : ''
      })
    } else {
      resetForm()
    }
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    resetForm()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    try {
      if (editingTask) {
        const { data, error: updateError } = await supabase
          .from('academic_tasks')
          .update({
            titulo: formData.titulo,
            curso: formData.curso,
            apuntes: formData.apuntes,
            importancia: formData.importancia,
            fecha_entrega: formData.fecha_entrega || null
          })
          .eq('id', editingTask.id)
          .select()
        if (updateError) throw updateError
        setTasks(tasks.map(task => task.id === editingTask.id ? data[0] : task))
      } else {
        const { data, error: insertError } = await supabase
          .from('academic_tasks')
          .insert([{
            titulo: formData.titulo,
            curso: formData.curso,
            apuntes: formData.apuntes,
            importancia: formData.importancia,
            fecha_entrega: formData.fecha_entrega || null,
            completada: false
          }])
          .select()
        if (insertError) throw insertError
        setTasks([data[0], ...tasks])
      }
      closeModal()
    } catch (err) {
      console.error('Error saving task:', err)
      setError('Error al guardar: ' + err.message)
    }
  }

  const toggleTask = async (id, currentStatus) => {
    try {
      setError(null)
      const { error: updateError } = await supabase
        .from('academic_tasks')
        .update({ completada: !currentStatus })
        .eq('id', id)
      if (updateError) throw updateError
      setTasks(tasks.map(task => task.id === id ? { ...task, completada: !currentStatus } : task))
    } catch (err) {
      console.error('Error toggling task:', err)
      setError('Error al actualizar: ' + err.message)
    }
  }

  const deleteTask = async (id) => {
    if (!confirm('¿Estás seguro de eliminar esta tarea?')) return
    try {
      setError(null)
      const { error: deleteError } = await supabase.from('academic_tasks').delete().eq('id', id)
      if (deleteError) throw deleteError
      setTasks(tasks.filter(task => task.id !== id))
    } catch (err) {
      console.error('Error deleting task:', err)
      setError('Error al eliminar: ' + err.message)
    }
  }

  const handlePiropoSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    try {
      const { data, error: insertError } = await supabase
        .from('piropos')
        .insert([{ mensaje: piropoForm.mensaje, autor: piropoForm.autor || 'Anónimo' }])
        .select()
      if (insertError) throw insertError
      setPiropos([data[0], ...piropos])
      setPiropoForm({ mensaje: '', autor: '' })
      setShowPiropoModal(false)
    } catch (err) {
      console.error('Error saving piropo:', err)
      setError('Error al guardar piropo: ' + err.message)
    }
  }

  const toggleFavorite = async (id, currentStatus) => {
    try {
      setError(null)
      const { error: updateError } = await supabase
        .from('piropos')
        .update({ favorito: !currentStatus })
        .eq('id', id)
      if (updateError) throw updateError
      setPiropos(piropos.map(p => p.id === id ? { ...p, favorito: !currentStatus } : p))
    } catch (err) {
      console.error('Error toggling favorite:', err)
      setError('Error al actualizar: ' + err.message)
    }
  }

  const deletePiropo = async (id) => {
    if (!confirm('¿Eliminar este piropo?')) return
    try {
      setError(null)
      const { error: deleteError } = await supabase.from('piropos').delete().eq('id', id)
      if (deleteError) throw deleteError
      setPiropos(piropos.filter(p => p.id !== id))
    } catch (err) {
      console.error('Error deleting piropo:', err)
      setError('Error al eliminar: ' + err.message)
    }
  }

  const filteredTasks = tasks.filter(task => {
    if (filterStatus === 'pending') return !task.completada
    if (filterStatus === 'completed') return task.completada
    return true
  })

  const filteredPiropos = showFavoritesOnly ? piropos.filter(p => p.favorito) : piropos
  const uniqueCourses = [...new Set(tasks.map(t => t.curso))]
  const totalTasks = tasks.length
  const completedTasks = tasks.filter(t => t.completada).length
  const pendingTasks = totalTasks - completedTasks
  const progressPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
  const favoritosCount = piropos.filter(p => p.favorito).length

  const pieData = [
    { name: 'Completadas', value: completedTasks },
    { name: 'Pendientes', value: pendingTasks },
  ]

  const getPerformanceMessage = () => {
    if (progressPercentage >= 80) return { text: '¡Vas por excelente camino! Tu organización es impecable.', color: 'text-green-600' }
    if (progressPercentage >= 50) return { text: 'Vas bien, sigue así para liberar tu semana.', color: 'text-yellow-600' }
    return { text: 'Tienes varios retos pendientes, ¡tú puedes con esto!', color: 'text-red-500' }
  }

  const performance = getPerformanceMessage()

  const getImportanceStars = (level) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star key={i} className={'w-4 h-4 ' + (i < level ? 'fill-[#FF69B4] text-[#FF69B4]' : 'text-gray-300')} />
    ))
  }

  const formatDate = (dateString) => {
    if (!dateString) return null
    const date = new Date(dateString)
    return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  const TaskCard = ({ task, showFullDetails = false }) => (
    <div className={'border rounded-xl p-4 shadow-sm hover:shadow-md transition-all ' +
      (task.importancia === 5 ? 'border-[#FF69B4] border-2' : 'border-black') +
      (task.completada ? ' bg-gray-50 opacity-70' : ' bg-white')}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="px-3 py-1 bg-[#FFC0CB] text-black text-xs font-medium rounded-full">{task.curso}</span>
            <div className="flex items-center">{getImportanceStars(task.importancia)}</div>
            {task.completada && <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">Completada</span>}
          </div>
          <h4 className={'font-semibold ' + (task.completada ? 'line-through text-gray-500' : '')}>{task.titulo}</h4>
          {task.apuntes && <p className={'text-sm text-gray-600 mt-1 ' + (showFullDetails ? '' : 'line-clamp-2')}>{task.apuntes}</p>}
          {task.fecha_entrega && (
            <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Entrega: {formatDate(task.fecha_entrega)}
            </p>
          )}
          {showFullDetails && <p className="text-xs text-gray-400 mt-1">Creada: {formatDate(task.created_at)}</p>}
        </div>
        <div className="flex items-center gap-2 ml-4">
          <button onClick={() => toggleTask(task.id, task.completada)}
            className={'p-2 rounded-lg transition-colors ' + (task.completada ? 'bg-green-100 text-green-600' : 'bg-gray-100 hover:bg-[#FFC0CB]')}
            title={task.completada ? 'Marcar como pendiente' : 'Marcar como completada'}>
            <CheckCircle className="w-5 h-5" />
          </button>
          <button onClick={() => openModal(task)}
            className="p-2 rounded-lg bg-gray-100 hover:bg-blue-100 hover:text-blue-600 transition-colors" title="Editar tarea">
            <Pencil className="w-5 h-5" />
          </button>
          <button onClick={() => deleteTask(task.id)}
            className="p-2 rounded-lg bg-gray-100 hover:bg-red-100 hover:text-red-600 transition-colors" title="Eliminar tarea">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  )

  const PiropoCard = ({ piropo }) => (
    <div className={'border rounded-xl p-5 shadow-sm hover:shadow-md transition-all ' +
      (piropo.favorito ? 'border-[#FF69B4] border-2 bg-pink-50' : 'border-black bg-white')}>
      <div className="flex items-start gap-4">
        <button onClick={() => toggleFavorite(piropo.id, piropo.favorito)}
          className={'mt-1 transition-colors ' + (piropo.favorito ? 'text-[#FF69B4]' : 'text-gray-300 hover:text-[#FFC0CB]')}>
          <Heart className={'w-6 h-6 ' + (piropo.favorito ? 'fill-[#FF69B4]' : '')} />
        </button>
        <div className="flex-1">
          <p className="text-gray-800 italic leading-relaxed">"{piropo.mensaje}"</p>
          <div className="flex items-center justify-between mt-3">
            <span className="text-sm text-gray-500">— {piropo.autor}</span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">{formatDate(piropo.created_at)}</span>
              <button onClick={() => deletePiropo(piropo.id)}
                className="p-1 rounded hover:bg-red-100 hover:text-red-600 transition-colors" title="Eliminar">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const SidebarContent = () => (
    <div>
      <div className="mb-10">
        <h1 className="text-xl font-bold tracking-tight">SistemaApunte</h1>
        <p className="text-sm text-gray-500">Hecho por Renzo Ocupa</p>
      </div>
      <nav className="space-y-2">
        {navItems.map((item) => (
          <button key={item.id}
            onClick={() => { setCurrentView(item.id); setMobileMenuOpen(false) }}
            className={'w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ' +
              (currentView === item.id ? 'bg-[#FFC0CB] text-black font-medium' : 'hover:bg-gray-100')}>
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
            {item.count !== null && (
              <span className="ml-auto bg-[#FF69B4] text-white text-xs px-2 py-0.5 rounded-full">{item.count}</span>
            )}
          </button>
        ))}
      </nav>
      <div className="mt-8 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <p className="text-xs text-gray-500 mb-2">Resumen rápido</p>
        <p className="text-2xl font-bold">{totalTasks}</p>
        <p className="text-xs text-gray-500">tareas en total</p>
        <div className="mt-3">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Progreso</span>
            <span>{progressPercentage}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div className="bg-[#FF69B4] h-2 rounded-full transition-all" style={{ width: progressPercentage + '%' }}></div>
          </div>
        </div>
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF69B4] mx-auto mb-4"></div>
          <p className="text-gray-500">Cargando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Mobile Header */}
      <header className="md:hidden sticky top-0 z-40 bg-white border-b border-black px-4 py-3 flex items-center justify-between">
        <button onClick={() => setMobileMenuOpen(true)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <Menu className="w-6 h-6" />
        </button>
        <h1 className="font-bold">SistemaApunte</h1>
        <button onClick={() => currentView === 'piropos' ? setShowPiropoModal(true) : openModal()}
          className="p-2 bg-[#FF69B4] text-white rounded-lg hover:bg-[#FFC0CB] hover:text-black transition-all">
          <Plus className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 bg-white p-6 shadow-xl overflow-y-auto">
            <button onClick={() => setMobileMenuOpen(false)} className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-lg">
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="w-64 border-r border-black min-h-screen p-6 hidden md:block">
          <SidebarContent />
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-6 lg:p-10 overflow-y-auto pb-24 md:pb-10">
          {/* Error Banner */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <p className="text-red-700 text-sm flex-1">{error}</p>
              <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Header */}
          <div className="flex items-center justify-between mb-6 md:mb-8">
            <div>
              <h2 className="text-xl md:text-2xl font-bold">
                {currentView === 'dashboard' && 'Mi Dashboard'}
                {currentView === 'tareas' && 'Tareas'}
                {currentView === 'piropos' && 'Piropos de Amor'}
              </h2>
              <p className="text-gray-500 text-sm">
                {currentView === 'dashboard' && 'Gestiona tus tareas'}
                {currentView === 'tareas' && filteredTasks.length + ' tareas'}
                {currentView === 'piropos' && piropos.length + ' piropos'}
              </p>
            </div>
            <button onClick={() => currentView === 'piropos' ? setShowPiropoModal(true) : openModal()}
              className="hidden md:flex items-center gap-2 px-5 py-2.5 bg-[#FF69B4] text-white rounded-lg hover:bg-[#FFC0CB] hover:text-black transition-all font-medium shadow-sm">
              <Plus className="w-5 h-5" />
              <span>{currentView === 'piropos' ? 'Nuevo Piropo' : 'Nueva Tarea'}</span>
            </button>
          </div>

          {/* DASHBOARD VIEW */}
          {currentView === 'dashboard' && (
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <div className="border border-black rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-[#FFC0CB] rounded-lg"><BookOpen className="w-5 h-5" /></div>
                    <span className="text-sm text-gray-600">Tareas Totales</span>
                  </div>
                  <p className="text-3xl font-bold">{totalTasks}</p>
                </div>
                <div className="border border-black rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-[#FFC0CB] rounded-lg"><Clock className="w-5 h-5" /></div>
                    <span className="text-sm text-gray-600">Tareas Pendientes</span>
                  </div>
                  <p className="text-3xl font-bold">{pendingTasks}</p>
                </div>
                <div className="border border-black rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-[#FFC0CB] rounded-lg"><TrendingUp className="w-5 h-5" /></div>
                    <span className="text-sm text-gray-600">% de Progreso</span>
                  </div>
                  <p className="text-3xl font-bold">{progressPercentage}%</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                <div className="border border-black rounded-xl p-6 shadow-sm">
                  <h3 className="font-semibold mb-4">Progreso Visual</h3>
                  {totalTasks === 0 ? (
                    <div className="h-64 flex items-center justify-center text-gray-400"><p className="text-sm">Sin datos para mostrar</p></div>
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={5} dataKey="value">
                            {pieData.map((entry, index) => (<Cell key={'cell-' + index} fill={COLORS[index]} />))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                  <div className="flex justify-center gap-6 mt-4">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#FF69B4]"></div><span className="text-sm">Completadas ({completedTasks})</span></div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#FFC0CB]"></div><span className="text-sm">Pendientes ({pendingTasks})</span></div>
                  </div>
                </div>

                <div className="lg:col-span-2 border border-black rounded-xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold">Tareas Recientes</h3>
                    <button onClick={() => setCurrentView('tareas')} className="text-sm text-[#FF69B4] hover:underline">Ver todas →</button>
                  </div>
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                    {tasks.length === 0 ? (
                      <div className="text-center py-10 text-gray-500">
                        <AlertCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>No hay tareas aún. ¡Agrega tu primera tarea!</p>
                      </div>
                    ) : (
                      tasks.slice(0, 5).map((task) => (<TaskCard key={task.id} task={task} />))
                    )}
                  </div>
                </div>
              </div>

              {piropos.length > 0 && (
                <div className="mb-8 border border-black rounded-xl p-6 shadow-sm bg-gradient-to-r from-pink-50 to-white">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold flex items-center gap-2">
                      <Heart className="w-5 h-5 text-[#FF69B4] fill-[#FF69B4]" /> Último piropo
                    </h3>
                    <button onClick={() => setCurrentView('piropos')} className="text-sm text-[#FF69B4] hover:underline">Ver todos →</button>
                  </div>
                  <p className="text-gray-800 italic">"{piropos[0].mensaje}"</p>
                  <p className="text-sm text-gray-500 mt-2">— {piropos[0].autor}</p>
                </div>
              )}

              <footer className="border border-black rounded-xl p-4 shadow-sm bg-gradient-to-r from-[#FFC0CB]/20 to-white">
                <div className="flex items-center gap-3">
                  <div className={'p-2 rounded-full ' + (progressPercentage >= 80 ? 'bg-green-100' : progressPercentage >= 50 ? 'bg-yellow-100' : 'bg-red-100')}>
                    <TrendingUp className={'w-4 h-4 ' + (progressPercentage >= 80 ? 'text-green-600' : progressPercentage >= 50 ? 'text-yellow-600' : 'text-red-500')} />
                  </div>
                  <p className={'text-xs font-medium ' + performance.color}>{performance.text}</p>
                </div>
              </footer>
            </div>
          )}

          {/* TASKS VIEW */}
          {currentView === 'tareas' && (
            <div>
              <div className="mb-6 flex flex-wrap gap-3">
                <div className="flex items-center gap-2 text-sm text-gray-600"><Filter className="w-4 h-4" /><span>Filtrar:</span></div>
                <button onClick={() => setFilterStatus('all')}
                  className={'px-4 py-2 rounded-lg text-sm font-medium transition-colors ' + (filterStatus === 'all' ? 'bg-[#FF69B4] text-white' : 'bg-gray-100 hover:bg-gray-200')}>
                  Todas ({tasks.length})
                </button>
                <button onClick={() => setFilterStatus('pending')}
                  className={'px-4 py-2 rounded-lg text-sm font-medium transition-colors ' + (filterStatus === 'pending' ? 'bg-[#FF69B4] text-white' : 'bg-gray-100 hover:bg-gray-200')}>
                  Pendientes ({pendingTasks})
                </button>
                <button onClick={() => setFilterStatus('completed')}
                  className={'px-4 py-2 rounded-lg text-sm font-medium transition-colors ' + (filterStatus === 'completed' ? 'bg-[#FF69B4] text-white' : 'bg-gray-100 hover:bg-gray-200')}>
                  Completadas ({completedTasks})
                </button>
              </div>

              {uniqueCourses.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-600 mb-3">Por Curso</h4>
                  <div className="flex flex-wrap gap-2">
                    {uniqueCourses.map(course => {
                      const courseTasks = tasks.filter(t => t.curso === course)
                      const courseCompleted = courseTasks.filter(t => t.completada).length
                      return <span key={course} className="px-3 py-1.5 bg-[#FFC0CB] rounded-full text-sm">{course}: {courseCompleted}/{courseTasks.length}</span>
                    })}
                  </div>
                </div>
              )}

              <div className="border border-black rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">Lista Completa de Tareas</h3>
                  <span className="text-sm text-gray-500">{filteredTasks.length} tareas</span>
                </div>
                <div className="space-y-3">
                  {filteredTasks.length === 0 ? (
                    <div className="text-center py-10 text-gray-500">
                      <AlertCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>{filterStatus === 'pending' ? 'No hay tareas pendientes.' : filterStatus === 'completed' ? 'No hay tareas completadas.' : 'No hay tareas. ¡Agrega tu primera tarea!'}</p>
                    </div>
                  ) : (
                    filteredTasks.map((task) => (<TaskCard key={task.id} task={task} showFullDetails={true} />))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PIROPOS VIEW */}
          {currentView === 'piropos' && (
            <div>
              <div className="mb-6 flex flex-wrap gap-3">
                <button onClick={() => setShowFavoritesOnly(false)}
                  className={'px-4 py-2 rounded-lg text-sm font-medium transition-colors ' + (!showFavoritesOnly ? 'bg-[#FF69B4] text-white' : 'bg-gray-100 hover:bg-gray-200')}>
                  Todos ({piropos.length})
                </button>
                <button onClick={() => setShowFavoritesOnly(true)}
                  className={'px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ' + (showFavoritesOnly ? 'bg-[#FF69B4] text-white' : 'bg-gray-100 hover:bg-gray-200')}>
                  <Heart className="w-4 h-4" /> Favoritos ({favoritosCount})
                </button>
              </div>

              <div className="mb-6 border border-black rounded-xl p-5 shadow-sm bg-gradient-to-r from-pink-50 to-white">
                <h4 className="font-medium mb-3">Escribe un piropo</h4>
                <form onSubmit={handlePiropoSubmit} className="space-y-3">
                  <textarea value={piropoForm.mensaje}
                    onChange={(e) => setPiropoForm({ ...piropoForm, mensaje: e.target.value })}
                    placeholder="Escribe tu piropo o nota de amor aquí..." required maxLength={500}
                    className="w-full px-4 py-3 border border-black rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF69B4] resize-none" rows={3} />
                  <div className="flex gap-3">
                    <input type="text" value={piropoForm.autor}
                      onChange={(e) => setPiropoForm({ ...piropoForm, autor: e.target.value })}
                      placeholder="Tu nombre (opcional)" maxLength={100}
                      className="flex-1 px-4 py-2.5 border border-black rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF69B4]" />
                    <button type="submit"
                      className="px-6 py-2.5 bg-[#FF69B4] text-white rounded-lg font-medium hover:bg-[#FFC0CB] hover:text-black transition-all flex items-center gap-2">
                      <Heart className="w-4 h-4" /> Guardar
                    </button>
                  </div>
                </form>
              </div>

              <div className="border border-black rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Heart className="w-5 h-5 text-[#FF69B4] fill-[#FF69B4]" />
                    {showFavoritesOnly ? 'Piropos Favoritos' : 'Todos los Piropos'}
                  </h3>
                  <span className="text-sm text-gray-500">{filteredPiropos.length} piropos</span>
                </div>
                <div className="space-y-4">
                  {filteredPiropos.length === 0 ? (
                    <div className="text-center py-10 text-gray-500">
                      <Heart className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>{showFavoritesOnly ? 'No hay piropos favoritos aún.' : 'No hay piropos guardados. ¡Escribe el primero!'}</p>
                    </div>
                  ) : (
                    filteredPiropos.map((piropo) => (<PiropoCard key={piropo.id} piropo={piropo} />))
                  )}
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-black px-2 py-2 flex justify-around items-center z-30">
          {navItems.map((item) => (
            <button key={item.id} onClick={() => setCurrentView(item.id)}
              className={'flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors ' +
                (currentView === item.id ? 'bg-[#FFC0CB] text-black' : 'text-gray-500 hover:bg-gray-100')}>
              <item.icon className="w-5 h-5" />
              <span className="text-xs">{item.label.split(' ')[0]}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Modal Nueva Tarea */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md border border-black shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-black sticky top-0 bg-white">
              <h3 className="text-lg font-semibold">{editingTask ? 'Editar Tarea' : 'Nueva Tarea'}</h3>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Título de la tarea *</label>
                <input type="text" required value={formData.titulo}
                  onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                  className="w-full px-4 py-2.5 border border-black rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF69B4]"
                  placeholder="Ej: Ensayo de Historia" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Curso/Materia *</label>
                <input type="text" required value={formData.curso}
                  onChange={(e) => setFormData({ ...formData, curso: e.target.value })}
                  className="w-full px-4 py-2.5 border border-black rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF69B4]"
                  placeholder="Ej: Matemáticas" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Apuntes/Descripción</label>
                <textarea value={formData.apuntes}
                  onChange={(e) => setFormData({ ...formData, apuntes: e.target.value })}
                  className="w-full px-4 py-2.5 border border-black rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF69B4] resize-none"
                  rows={3} placeholder="Notas adicionales..." />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Importancia (1-5)</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((level) => (
                    <button key={level} type="button"
                      onClick={() => setFormData({ ...formData, importancia: level })}
                      className={'flex-1 py-2 rounded-lg border transition-all ' +
                        (formData.importancia === level ? 'bg-[#FF69B4] text-white border-[#FF69B4]' : 'border-black hover:bg-[#FFC0CB]')}>
                      {level}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Fecha de entrega</label>
                <input type="datetime-local" value={formData.fecha_entrega}
                  onChange={(e) => setFormData({ ...formData, fecha_entrega: e.target.value })}
                  className="w-full px-4 py-2.5 border border-black rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF69B4]" />
              </div>
              <button type="submit"
                className="w-full py-3 bg-[#FF69B4] text-white rounded-lg font-medium hover:bg-[#FFC0CB] hover:text-black transition-all shadow-sm flex items-center justify-center gap-2">
                {editingTask ? (<span className="flex items-center gap-2"><Save className="w-5 h-5" /> Guardar Cambios</span>) : (<span className="flex items-center gap-2"><Plus className="w-5 h-5" /> Crear Tarea</span>)}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
