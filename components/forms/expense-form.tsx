'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { expenseSchema, type ExpenseInput } from '@/lib/validation/schemas'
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
import { CalendarIcon, Loader2, Info } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface ExpenseFormProps {
  defaultValues?: Partial<ExpenseInput>
  onSubmit: (data: ExpenseInput) => void | Promise<void>
  onCancel?: () => void
  isSubmitting?: boolean
}

const categoryDescriptions = {
  cost_of_revenue: 'Direct costs to deliver your product/service (hosting, COGS, etc.)',
  sales_marketing: 'Sales and marketing expenses (ads, salaries, tools)',
  r_and_d: 'Research and development costs (engineering, product)',
  general_admin: 'General and administrative expenses (office, legal, finance)',
}

const scalingDescriptions = {
  fixed: 'Amount stays constant over time',
  revenue: 'Scales proportionally with revenue growth',
  employees: 'Scales with employee headcount',
  users: 'Scales with user/customer count',
}

export function ExpenseForm({
  defaultValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: ExpenseFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<ExpenseInput>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      frequency: 'monthly',
      scalingFactor: 'fixed',
      startDate: new Date(),
      ...defaultValues,
    },
  })

  const frequency = watch('frequency')
  const scalingFactor = watch('scalingFactor')
  const category = watch('category')
  const startDate = watch('startDate')
  const endDate = watch('endDate')

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Expense Name */}
      <div className="space-y-2">
        <Label htmlFor="name">
          Expense Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="name"
          placeholder="e.g., AWS Hosting"
          {...register('name')}
          aria-invalid={errors.name ? 'true' : 'false'}
        />
        {errors.name && (
          <p className="text-sm text-red-500">{errors.name.message}</p>
        )}
      </div>

      {/* Category */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Label htmlFor="category">
            Category <span className="text-red-500">*</span>
          </Label>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-4 w-4 text-gray-400" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p>Categories follow standard accounting classifications</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <Select
          defaultValue={defaultValues?.category}
          onValueChange={(value) =>
            setValue(
              'category',
              value as 'cost_of_revenue' | 'sales_marketing' | 'r_and_d' | 'general_admin'
            )
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cost_of_revenue">Cost of Revenue</SelectItem>
            <SelectItem value="sales_marketing">Sales & Marketing</SelectItem>
            <SelectItem value="r_and_d">R&D</SelectItem>
            <SelectItem value="general_admin">General & Admin</SelectItem>
          </SelectContent>
        </Select>
        {errors.category && (
          <p className="text-sm text-red-500">{errors.category.message}</p>
        )}
        {category && (
          <p className="text-sm text-gray-500">
            {categoryDescriptions[category]}
          </p>
        )}
      </div>

      {/* Amount */}
      <div className="space-y-2">
        <Label htmlFor="amount">
          Amount <span className="text-red-500">*</span>
        </Label>
        <Input
          id="amount"
          type="number"
          step="0.01"
          placeholder="5000"
          {...register('amount')}
          aria-invalid={errors.amount ? 'true' : 'false'}
        />
        {errors.amount && (
          <p className="text-sm text-red-500">{errors.amount.message}</p>
        )}
        <p className="text-sm text-gray-500">
          Amount per {frequency === 'one-time' ? 'occurrence' : frequency.replace('ly', '')}
        </p>
      </div>

      {/* Frequency */}
      <div className="space-y-2">
        <Label htmlFor="frequency">
          Frequency <span className="text-red-500">*</span>
        </Label>
        <Select
          defaultValue={defaultValues?.frequency || 'monthly'}
          onValueChange={(value) =>
            setValue('frequency', value as 'one-time' | 'monthly' | 'quarterly' | 'annual')
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select frequency" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="one-time">One-Time</SelectItem>
            <SelectItem value="monthly">Monthly</SelectItem>
            <SelectItem value="quarterly">Quarterly</SelectItem>
            <SelectItem value="annual">Annual</SelectItem>
          </SelectContent>
        </Select>
        {errors.frequency && (
          <p className="text-sm text-red-500">{errors.frequency.message}</p>
        )}
      </div>

      {/* Scaling Factor */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Label htmlFor="scalingFactor">Scaling Factor</Label>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-4 w-4 text-gray-400" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p>How this expense grows over time</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <Select
          defaultValue={defaultValues?.scalingFactor || 'fixed'}
          onValueChange={(value) =>
            setValue('scalingFactor', value as 'revenue' | 'employees' | 'users' | 'fixed')
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select scaling factor" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="fixed">Fixed</SelectItem>
            <SelectItem value="revenue">Scales with Revenue</SelectItem>
            <SelectItem value="employees">Scales with Employees</SelectItem>
            <SelectItem value="users">Scales with Users</SelectItem>
          </SelectContent>
        </Select>
        {errors.scalingFactor && (
          <p className="text-sm text-red-500">{errors.scalingFactor.message}</p>
        )}
        {scalingFactor && (
          <p className="text-sm text-gray-500">
            {scalingDescriptions[scalingFactor]}
          </p>
        )}
      </div>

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
      {frequency === 'one-time' && (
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
          placeholder="Additional notes about this expense..."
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
          {defaultValues ? 'Update Expense' : 'Add Expense'}
        </Button>
      </div>
    </form>
  )
}
