'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { revenueSchema, type RevenueInput } from '@/lib/validation/schemas'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { format } from 'date-fns'
import { CalendarIcon, Loader2 } from 'lucide-react'

interface RevenueFormProps {
  defaultValues?: Partial<RevenueInput>
  onSubmit: (data: RevenueInput) => void | Promise<void>
  onCancel?: () => void
  isSubmitting?: boolean
}

export function RevenueForm({
  defaultValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: RevenueFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<RevenueInput>({
    resolver: zodResolver(revenueSchema),
    defaultValues: {
      type: 'recurring',
      growthRate: 0,
      startDate: new Date(),
      ...defaultValues,
    },
  })

  const revenueType = watch('type')
  const startDate = watch('startDate')
  const endDate = watch('endDate')

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Revenue Name */}
      <div className="space-y-2">
        <Label htmlFor="name">
          Revenue Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="name"
          placeholder="e.g., SaaS Subscriptions"
          {...register('name')}
          aria-invalid={errors.name ? 'true' : 'false'}
        />
        {errors.name && (
          <p className="text-sm text-red-500">{errors.name.message}</p>
        )}
      </div>

      {/* Revenue Type */}
      <div className="space-y-2">
        <Label htmlFor="type">
          Revenue Type <span className="text-red-500">*</span>
        </Label>
        <Select
          defaultValue={defaultValues?.type || 'recurring'}
          onValueChange={(value) => setValue('type', value as 'recurring' | 'one-time')}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select revenue type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recurring">Recurring</SelectItem>
            <SelectItem value="one-time">One-Time</SelectItem>
          </SelectContent>
        </Select>
        {errors.type && (
          <p className="text-sm text-red-500">{errors.type.message}</p>
        )}
        <p className="text-sm text-gray-500">
          {revenueType === 'recurring'
            ? 'Recurring revenue grows with the growth rate you specify'
            : 'One-time revenue is recognized once in the period'}
        </p>
      </div>

      {/* Monthly Amount */}
      <div className="space-y-2">
        <Label htmlFor="monthlyAmount">
          Monthly Amount <span className="text-red-500">*</span>
        </Label>
        <Input
          id="monthlyAmount"
          type="number"
          step="0.01"
          placeholder="10000"
          {...register('monthlyAmount')}
          aria-invalid={errors.monthlyAmount ? 'true' : 'false'}
        />
        {errors.monthlyAmount && (
          <p className="text-sm text-red-500">{errors.monthlyAmount.message}</p>
        )}
        <p className="text-sm text-gray-500">
          {revenueType === 'recurring'
            ? 'Monthly recurring revenue (MRR)'
            : 'Expected monthly revenue during active period'}
        </p>
      </div>

      {/* Growth Rate */}
      {revenueType === 'recurring' && (
        <div className="space-y-2">
          <Label htmlFor="growthRate">Growth Rate (%)</Label>
          <Input
            id="growthRate"
            type="number"
            step="0.1"
            placeholder="5"
            {...register('growthRate')}
            aria-invalid={errors.growthRate ? 'true' : 'false'}
          />
          {errors.growthRate && (
            <p className="text-sm text-red-500">{errors.growthRate.message}</p>
          )}
          <p className="text-sm text-gray-500">
            Annual growth rate for this revenue stream (in addition to scenario growth)
          </p>
        </div>
      )}

      {/* Start Date */}
      <div className="space-y-2">
        <Label>
          Start Date <span className="text-red-500">*</span>
        </Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="w-full justify-start text-left font-normal"
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {startDate ? format(startDate, 'PPP') : <span>Pick a date</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={startDate}
              onSelect={(date) => date && setValue('startDate', date)}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        {errors.startDate && (
          <p className="text-sm text-red-500">{errors.startDate.message}</p>
        )}
      </div>

      {/* End Date (required for one-time) */}
      {revenueType === 'one-time' && (
        <div className="space-y-2">
          <Label>
            End Date <span className="text-red-500">*</span>
          </Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start text-left font-normal"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {endDate ? format(endDate, 'PPP') : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={endDate}
                onSelect={(date) => date && setValue('endDate', date)}
                disabled={(date) => date < startDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          {errors.endDate && (
            <p className="text-sm text-red-500">{errors.endDate.message}</p>
          )}
        </div>
      )}

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          placeholder="Additional notes about this revenue stream..."
          rows={3}
          {...register('description')}
        />
        {errors.description && (
          <p className="text-sm text-red-500">{errors.description.message}</p>
        )}
      </div>

      {/* Form Actions */}
      <div className="flex gap-3 justify-end">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {defaultValues ? 'Update Revenue' : 'Add Revenue'}
        </Button>
      </div>
    </form>
  )
}
