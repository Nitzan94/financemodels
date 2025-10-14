'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { loanSchema, type LoanInput } from '@/lib/validation/schemas'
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
import { format, differenceInMonths } from 'date-fns'
import { CalendarIcon, Loader2 } from 'lucide-react'
import { useMemo } from 'react'
import { calculateLoanPayment } from '@/lib/financial/formulas'
import { toNumber } from '@/lib/financial/decimal-utils'

interface LoanFormProps {
  defaultValues?: Partial<LoanInput>
  onSubmit: (data: LoanInput) => void | Promise<void>
  onCancel?: () => void
  isSubmitting?: boolean
}

export function LoanForm({
  defaultValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: LoanFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<LoanInput>({
    resolver: zodResolver(loanSchema),
    defaultValues: {
      paymentFrequency: 'monthly',
      originationDate: new Date(),
      ...defaultValues,
    },
  })

  const principal = watch('principal')
  const interestRate = watch('interestRate')
  const originationDate = watch('originationDate')
  const maturityDate = watch('maturityDate')
  const paymentFrequency = watch('paymentFrequency')

  // Calculate loan metrics
  const loanMetrics = useMemo(() => {
    if (!principal || !interestRate || !originationDate || !maturityDate) {
      return null
    }

    const months = differenceInMonths(maturityDate, originationDate)
    if (months < 3) return null

    const years = months / 12
    const periodsPerYear = paymentFrequency === 'monthly' ? 12 : 4
    const periodRate = Number(interestRate) / 100 / periodsPerYear

    try {
      const payment = calculateLoanPayment(principal, periodRate, years * periodsPerYear)
      const totalPayments = toNumber(payment) * years * periodsPerYear
      const totalInterest = totalPayments - Number(principal)

      return {
        months,
        years: years.toFixed(1),
        payment: toNumber(payment),
        totalPayments,
        totalInterest,
        effectiveRate: ((totalInterest / Number(principal)) * 100).toFixed(2),
      }
    } catch {
      return null
    }
  }, [principal, interestRate, originationDate, maturityDate, paymentFrequency])

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Loan Name */}
      <div className="space-y-2">
        <Label htmlFor="name">
          Loan Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="name"
          placeholder="e.g., Equipment Loan"
          {...register('name')}
          aria-invalid={errors.name ? 'true' : 'false'}
        />
        {errors.name && (
          <p className="text-sm text-red-500">{errors.name.message}</p>
        )}
      </div>

      {/* Lender */}
      <div className="space-y-2">
        <Label htmlFor="lender">
          Lender <span className="text-red-500">*</span>
        </Label>
        <Input
          id="lender"
          placeholder="e.g., Bank of America"
          {...register('lender')}
          aria-invalid={errors.lender ? 'true' : 'false'}
        />
        {errors.lender && (
          <p className="text-sm text-red-500">{errors.lender.message}</p>
        )}
      </div>

      {/* Principal Amount */}
      <div className="space-y-2">
        <Label htmlFor="principal">
          Principal Amount <span className="text-red-500">*</span>
        </Label>
        <Input
          id="principal"
          type="number"
          step="1000"
          placeholder="100000"
          {...register('principal')}
          aria-invalid={errors.principal ? 'true' : 'false'}
        />
        {errors.principal && (
          <p className="text-sm text-red-500">{errors.principal.message}</p>
        )}
        <p className="text-sm text-gray-500">Total loan amount</p>
      </div>

      {/* Interest Rate */}
      <div className="space-y-2">
        <Label htmlFor="interestRate">
          Annual Interest Rate (%) <span className="text-red-500">*</span>
        </Label>
        <Input
          id="interestRate"
          type="number"
          step="0.01"
          placeholder="5.5"
          {...register('interestRate')}
          aria-invalid={errors.interestRate ? 'true' : 'false'}
        />
        {errors.interestRate && (
          <p className="text-sm text-red-500">{errors.interestRate.message}</p>
        )}
        <p className="text-sm text-gray-500">
          APR (Annual Percentage Rate) as a percentage
        </p>
      </div>

      {/* Payment Frequency */}
      <div className="space-y-2">
        <Label htmlFor="paymentFrequency">
          Payment Frequency <span className="text-red-500">*</span>
        </Label>
        <Select
          defaultValue={defaultValues?.paymentFrequency || 'monthly'}
          onValueChange={(value) =>
            setValue('paymentFrequency', value as 'monthly' | 'quarterly')
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select payment frequency" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="monthly">Monthly</SelectItem>
            <SelectItem value="quarterly">Quarterly</SelectItem>
          </SelectContent>
        </Select>
        {errors.paymentFrequency && (
          <p className="text-sm text-red-500">{errors.paymentFrequency.message}</p>
        )}
      </div>

      {/* Origination Date */}
      <div className="space-y-2">
        <Label>
          Origination Date <span className="text-red-500">*</span>
        </Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="w-full justify-start text-left font-normal"
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {originationDate ? (
                format(originationDate, 'PPP')
              ) : (
                <span>Pick a date</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={originationDate}
              onSelect={(date) => date && setValue('originationDate', date)}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        {errors.originationDate && (
          <p className="text-sm text-red-500">{errors.originationDate.message}</p>
        )}
        <p className="text-sm text-gray-500">When the loan was issued</p>
      </div>

      {/* Maturity Date */}
      <div className="space-y-2">
        <Label>
          Maturity Date <span className="text-red-500">*</span>
        </Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="w-full justify-start text-left font-normal"
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {maturityDate ? (
                format(maturityDate, 'PPP')
              ) : (
                <span>Pick a date</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={maturityDate}
              onSelect={(date) => date && setValue('maturityDate', date)}
              disabled={(date) => date < originationDate}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        {errors.maturityDate && (
          <p className="text-sm text-red-500">{errors.maturityDate.message}</p>
        )}
        <p className="text-sm text-gray-500">When the loan will be fully paid</p>
      </div>

      {/* Loan Metrics Display */}
      {loanMetrics && (
        <div className="p-4 bg-green-50 rounded-lg space-y-3">
          <div className="text-sm font-medium text-green-900">Loan Summary</div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-gray-600">Loan Term</div>
              <div className="font-semibold text-green-900">
                {loanMetrics.years} years ({loanMetrics.months} months)
              </div>
            </div>
            <div>
              <div className="text-gray-600">
                {paymentFrequency === 'monthly' ? 'Monthly' : 'Quarterly'} Payment
              </div>
              <div className="font-semibold text-green-900">
                ${loanMetrics.payment.toLocaleString('en-US', { maximumFractionDigits: 2 })}
              </div>
            </div>
            <div>
              <div className="text-gray-600">Total Interest</div>
              <div className="font-semibold text-green-900">
                ${loanMetrics.totalInterest.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </div>
            </div>
            <div>
              <div className="text-gray-600">Total Cost</div>
              <div className="font-semibold text-green-900">
                ${loanMetrics.totalPayments.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </div>
            </div>
          </div>
          <div className="text-xs text-green-700 pt-2 border-t border-green-200">
            Effective rate: {loanMetrics.effectiveRate}% over the life of the loan
          </div>
        </div>
      )}

      {/* Notes */}
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          placeholder="Additional notes about this loan..."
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
          {defaultValues ? 'Update Loan' : 'Add Loan'}
        </Button>
      </div>
    </form>
  )
}
