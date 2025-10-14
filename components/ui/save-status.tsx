'use client'

import { useAutoSave, useSaveStatus } from '@/lib/hooks/use-auto-save'

/**
 * Save status indicator component
 */
export function SaveStatus() {
  const { statusText } = useSaveStatus()
  const { isSaving } = useAutoSave()

  return (
    <div className="flex items-center gap-2 text-sm text-gray-500">
      <div
        className={`h-2 w-2 rounded-full ${
          isSaving ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'
        }`}
      />
      <span>{isSaving ? 'Saving...' : statusText}</span>
    </div>
  )
}
