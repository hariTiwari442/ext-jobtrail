import { useState, useEffect, useRef } from 'react'
import {
  DndContext, PointerSensor, useSensor, useSensors,
  DragOverlay, closestCenter,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { supabase, STATUS_META, STATUS_OPTIONS } from '../../lib/supabase.js'
import JobDetailModal from './JobDetailModal.jsx'

export default function KanbanBoard({ jobs, onRefresh }) {
  const [selectedJob, setSelectedJob]   = useState(null)
  const [activeJob,   setActiveJob]     = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  async function moveJob(jobId, newStatus) {
    await supabase.from('jobs').update({ status: newStatus, updated_at: new Date().toISOString() }).eq('id', jobId)
    onRefresh()
  }

  function handleDragStart({ active }) {
    const job = jobs.find(j => j.id === active.id)
    setActiveJob(job || null)
  }

  async function handleDragEnd({ active, over }) {
    setActiveJob(null)
    if (!over) return
    const job       = jobs.find(j => j.id === active.id)
    const newStatus = over.id  // droppable id = status string
    if (job && newStatus !== job.status) {
      await moveJob(job.id, newStatus)
    }
  }

  const columns = STATUS_OPTIONS.map(status => ({
    status, meta: STATUS_META[status],
    jobs: jobs.filter(j => j.status === status),
  }))

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 overflow-x-auto pb-4 h-full">
          {columns.map(({ status, meta, colJobs: _unused, ...col }) => {
            const colJobs = jobs.filter(j => j.status === status)
            return (
              <DroppableColumn key={status} status={status} meta={meta} colJobs={colJobs} activeJob={activeJob}>
                {colJobs.map(job => (
                  <DraggableCard
                    key={job.id}
                    job={job}
                    currentStatus={status}
                    onClick={() => setSelectedJob(job)}
                    onMove={moveJob}
                    isDragging={activeJob?.id === job.id}
                  />
                ))}
              </DroppableColumn>
            )
          })}
        </div>

        <DragOverlay>
          {activeJob && (
            <div className="bg-gray-900 border border-indigo-500/60 rounded-xl p-3 shadow-2xl shadow-indigo-900/40 w-64 rotate-1 opacity-95">
              <p className="text-sm font-semibold text-gray-200 line-clamp-2 mb-1">{activeJob.title}</p>
              <p className="text-xs text-gray-500">{activeJob.company}</p>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {selectedJob && (
        <JobDetailModal
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onUpdated={() => { setSelectedJob(null); onRefresh() }}
          onDeleted={() => { setSelectedJob(null); onRefresh() }}
        />
      )}
    </>
  )
}

// ── Droppable column ───────────────────────────────────────────────────────────
function DroppableColumn({ status, meta, colJobs, activeJob, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: status })

  return (
    <div className="flex-shrink-0 w-64">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
          <span className="text-sm font-semibold text-gray-300">{meta.label}</span>
        </div>
        <span className="text-xs bg-gray-800 text-gray-500 px-2 py-0.5 rounded-full font-medium">{colJobs.length}</span>
      </div>
      <div
        ref={setNodeRef}
        className="space-y-2 min-h-[200px] rounded-xl transition-colors duration-150 p-1"
        style={isOver && activeJob?.status !== status
          ? { background: 'rgba(99,102,241,0.07)', outline: '2px dashed rgba(99,102,241,0.35)' }
          : {}
        }
      >
        {children}
        {colJobs.length === 0 && (
          <div className="border-2 border-dashed border-gray-800 rounded-xl h-20 flex items-center justify-center">
            <span className="text-xs text-gray-700">Drop here</span>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Draggable card ─────────────────────────────────────────────────────────────
function DraggableCard({ job, currentStatus, onClick, onMove, isDragging }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: job.id })
  const [showMove, setShowMove] = useState(false)
  const dropdownRef = useRef(null)
  const nextStatuses = STATUS_OPTIONS.filter(s => s !== currentStatus)

  // Close dropdown on outside click
  useEffect(() => {
    if (!showMove) return
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowMove(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showMove])

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.35 : 1,
    transition: isDragging ? 'none' : 'opacity 0.15s',
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-gray-900 border border-gray-700/50 rounded-xl p-3 hover:border-indigo-700/50 transition-colors cursor-grab active:cursor-grabbing"
    >
      {/* Drag handle area + click to open */}
      <div
        {...listeners}
        {...attributes}
        onClick={onClick}
        className="touch-none"
      >
        <p className="text-sm font-semibold text-gray-200 line-clamp-2 mb-1">{job.title}</p>
        <p className="text-xs text-gray-500">{job.company}</p>
        {job.location     && <p className="text-xs text-gray-600 mt-0.5">📍 {job.location}</p>}
        {job.salary_range && <p className="text-xs text-gray-600">💰 {job.salary_range}</p>}
      </div>

      {/* Move button */}
      <div className="mt-2 pt-2 border-t border-gray-800 relative" ref={dropdownRef}>
        <button
          onClick={e => { e.stopPropagation(); setShowMove(p => !p) }}
          className="text-xs text-gray-700 hover:text-indigo-400 transition-colors"
        >Move →</button>

        {showMove && (
          <div className="absolute left-0 bottom-6 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-10 py-1 min-w-[140px]">
            {nextStatuses.map(s => (
              <button key={s}
                onClick={e => { e.stopPropagation(); onMove(job.id, s); setShowMove(false) }}
                className="w-full text-left px-3 py-1.5 text-xs text-gray-400 hover:bg-indigo-900 hover:text-indigo-300 transition-colors"
              >→ {STATUS_META[s].label}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
