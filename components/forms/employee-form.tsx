'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { employeeSchema, type EmployeeInput } from '@/lib/validation/schemas'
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
import { Checkbox } from '@/components/ui/checkbox'
import { useState } from 'react'

interface EmployeeFormProps {
  defaultValues?: Partial<EmployeeInput>
  onSubmit: (data: EmployeeInput) => void | Promise<void>
  onCancel?: () => void
  isSubmitting?: boolean
}

export function EmployeeForm({
  defaultValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: EmployeeFormProps) {
  const [hasEndDate, setHasEndDate] = useState(!!defaultValues?.endDate)

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<EmployeeInput>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      benefits: 0,
      startDate: new Date(),
      ...defaultValues,
    },
  })

  const baseSalary = watch('baseSalary')
  const benefits = watch('benefits')
  const startDate = watch('startDate')
  const endDate = watch('endDate')

  const totalCompensation = (Number(baseSalary) || 0) + (Number(benefits) || 0)
  const benefitsRatio =
    baseSalary && benefits ? ((Number(benefits) / Number(baseSalary)) * 100).toFixed(1) : '0'

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Employee Name */}
      <div className="space-y-2">
        <Label htmlFor="name">
          Employee Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="name"
          placeholder="e.g., John Doe"
          {...register('name')}
          aria-invalid={errors.name ? 'true' : 'false'}
        />
        {errors.name && (
          <p className="text-sm text-red-500">{errors.name.message}</p>
        )}
      </div>

      {/* Role */}
      <div className="space-y-2">
        <Label htmlFor="role">
          Role <span className="text-red-500">*</span>
        </Label>
        <Input
          id="role"
          placeholder="e.g., Senior Software Engineer"
          {...register('role')}
          aria-invalid={errors.role ? 'true' : 'false'}
        />
        {errors.role && (
          <p className="text-sm text-red-500">{errors.role.message}</p>
        )}
      </div>

      {/* Department */}
      <div className="space-y-2">
        <Label htmlFor="department">
          Department <span className="text-red-500">*</span>
        </Label>
        <Select
          defaultValue={defaultValues?.department}
          onValueChange={(value) =>
            setValue('department', value as 'engineering' | 'sales' | 'marketing' | 'admin')
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="engineering">Engineering</SelectItem>
            <SelectItem value="sales">Sales</SelectItem>
            <SelectItem value="marketing">Marketing</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
        {errors.department && (
          <p className="text-sm text-red-500">{errors.department.message}</p>
        )}
      </div>

      {/* Base Salary */}
      <div className="space-y-2">
        <Label htmlFor="baseSalary">
          Annual Base Salary <span className="text-red-500">*</span>
        </Label>
        <Input
          id="baseSalary"
          type="number"
          step="1000"
          placeholder="120000"
          {...register('baseSalary')}
          aria-invalid={errors.baseSalary ? 'true' : 'false'}
        />
        {errors.baseSalary && (
          <p className="text-sm text-red-500">{errors.baseSalary.message}</p>
        )}
        {baseSalary && (
          <p className="text-sm text-gray-500">
            Monthly: ${(Number(baseSalary) / 12).toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </p>
        )}
      </div>

      {/* Benefits */}
      <div className="space-y-2">
        <Label htmlFor="benefits">Annual Benefits</Label>
        <Input
          id="benefits"
          type="number"
          step="1000"
          placeholder="30000"
          {...register('benefits')}
          aria-invalid={errors.benefits ? 'true' : 'false'}
        />
        {errors.benefits && (
          <p className="text-sm text-red-500">{errors.benefits.message}</p>
        )}
        <p className="text-sm text-gray-500">
          Health insurance, 401k match, equity, etc. Typical: 20-40% of salary ({benefitsRatio}%)
        </p>
      </div>

      {/* Total Compensation Summary */}
      {totalCompensation > 0 && (
        <div className="p-4 bg-blue-50 rounded-lg">
          <div className="text-sm font-medium text-blue-900">Total Annual Compensation</div>
          <div className="text-2xl font-bold text-blue-600">
            ${totalCompensation.toLocaleString('en-US')}
          </div>
          <div className="text-xs text-blue-700 mt-1">
            Employer payroll taxes (~7.65%) will be added automatically
          </div>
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

      {/* Has End Date Checkbox */}
      <div className="flex items-center space-x-2">
        <Checkbox
          id="hasEndDate"
          checked={hasEndDate}
          onCheckedChange={(checked) => {
            setHasEndDate(checked as boolean)
            if (!checked) {
              setValue('endDate', undefined)
            }
          }}
        />
        <Label htmlFor="hasEndDate" className="cursor-pointer">
          This employee has a planned end date
        </Label>
      </div>

      {/* End Date (optional) */}
      {hasEndDate && (
        <div className="space-y-2">
          <Label>End Date</Label>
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

      {/* Notes */}
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          placeholder="Additional notes about this employee..."
          rows={3}
          {...register('notes')}
        />
        {errors.notes && (
          <p className="text-sm text-red-500">{errors.notes.message}</p>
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
          {defaultValues ? 'Update Employee' : 'Add Employee'}
        </Button>
      </div>
    </form>
  )
}
