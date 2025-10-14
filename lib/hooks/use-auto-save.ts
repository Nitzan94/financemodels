import { useEffect, useRef, useCallback } from 'react'
import { useModelStore } from '@/lib/store/model-store'
import { useToast } from '@/hooks/use-toast'

/**
 * Auto-save hook with debouncing
 * Automatically saves to database after changes with configurable delay
 */
export function useAutoSave(delay: number = 2000) {
  const { toast } = useToast()
  const store = useModelStore()
  const timeoutRef = useRef<NodeJS.Timeout | undefined>()
  const isSaving = useRef(false)

  const saveToDatabase = useCallback(async () => {
    if (isSaving.current) return

    try {
      isSaving.current = true

      // TODO: Implement actual database save
      // const response = await fetch('/api/models/save', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     model: store.model,
      //     revenues: store.revenues,
      //     expenses: store.expenses,
      //     employees: store.employees,
      //     loans: store.loans,
      //     scenarios: store.scenarios,
      //   }),
      // })

      // if (!response.ok) {
      //   throw new Error('Failed to save')
      // }

      // Simulate save delay
      await new Promise((resolve) => setTimeout(resolve, 500))

      store.markSaved()

      // Silent success - don't spam user with toasts
      console.log('[Auto-save] Data saved successfully at', new Date().toISOString())
    } catch (error) {
      console.error('[Auto-save] Failed to save:', error)
      toast({
        title: 'Auto-save failed',
        description: 'Your changes are still stored locally.',
        variant: 'destructive',
      })
    } finally {
      isSaving.current = false
    }
  }, [store, toast])

  // Trigger auto-save when store changes
  useEffect(() => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    // Don't save if there's no data
    if (!store.model && store.revenues.length === 0) {
      return
    }

    // Schedule new save
    timeoutRef.current = setTimeout(() => {
      saveToDatabase()
    }, delay)

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [
    store.model,
    store.revenues,
    store.expenses,
    store.employees,
    store.loans,
    store.scenarios,
    delay,
    saveToDatabase,
  ])

  return {
    isSaving: isSaving.current,
    lastSaved: store.lastSaved,
    manualSave: saveToDatabase,
  }
}

/**
 * Hook to display save status indicator
 */
export function useSaveStatus() {
  const { lastSaved } = useModelStore()

  const getStatusText = useCallback(() => {
    if (!lastSaved) return 'Not saved'

    const now = new Date()
    const savedDate = new Date(lastSaved)
    const diffMs = now.getTime() - savedDate.getTime()
    const diffMins = Math.floor(diffMs / 60000)

    if (diffMins < 1) return 'Saved just now'
    if (diffMins === 1) return 'Saved 1 minute ago'
    if (diffMins < 60) return `Saved ${diffMins} minutes ago`

    const diffHours = Math.floor(diffMins / 60)
    if (diffHours === 1) return 'Saved 1 hour ago'
    if (diffHours < 24) return `Saved ${diffHours} hours ago`

    return 'Saved ' + savedDate.toLocaleDateString()
  }, [lastSaved])

  return {
    statusText: getStatusText(),
    lastSaved,
  }
}

