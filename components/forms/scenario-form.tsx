'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { scenarioSchema, type ScenarioInput } from '@/lib/validation/schemas'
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
import { Loader2, Info } from 'lucide-react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface ScenarioFormProps {
  defaultValues?: Partial<ScenarioInput>
  onSubmit: (data: ScenarioInput) => void | Promise<void>
  onCancel?: () => void
  isSubmitting?: boolean
}

const scenarioPresets: Record<
  'base' | 'best' | 'worst',
  Partial<ScenarioInput['assumptions']>
> = {
  base: {
    revenueGrowthRate: 10,
    churnRate: 5,
    cacRatio: 25,
    employeeGrowthRate: 15,
    taxRate: 25,
    inflationRate: 3,
    nrr: 100,
  },
  best: {
    revenueGrowthRate: 30,
    churnRate: 2,
    cacRatio: 15,
    employeeGrowthRate: 20,
    taxRate: 25,
    inflationRate: 2,
    nrr: 120,
  },
  worst: {
    revenueGrowthRate: 5,
    churnRate: 10,
    cacRatio: 40,
    employeeGrowthRate: 5,
    taxRate: 30,
    inflationRate: 5,
    nrr: 85,
  },
}

export function ScenarioForm({
  defaultValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: ScenarioFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<ScenarioInput>({
    resolver: zodResolver(scenarioSchema),
    defaultValues: {
      type: 'base',
      assumptions: scenarioPresets.base,
      ...defaultValues,
    },
  })

  const scenarioType = watch('type')

  const handleTypeChange = (value: 'base' | 'best' | 'worst' | 'custom') => {
    setValue('type', value)

    // Apply preset assumptions for non-custom types
    if (value !== 'custom') {
      const preset = scenarioPresets[value]
      Object.entries(preset).forEach(([key, val]) => {
        setValue(`assumptions.${key as keyof ScenarioInput['assumptions']}`, val)
      })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Scenario Name */}
      <div className="space-y-2">
        <Label htmlFor="name">
          Scenario Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="name"
          placeholder="e.g., Base Case"
          {...register('name')}
          aria-invalid={errors.name ? 'true' : 'false'}
        />
        {errors.name && (
          <p className="text-sm text-red-500">{errors.name.message}</p>
        )}
      </div>

      {/* Scenario Type */}
      <div className="space-y-2">
        <Label htmlFor="type">
          Scenario Type <span className="text-red-500">*</span>
        </Label>
        <Select
          defaultValue={defaultValues?.type || 'base'}
          onValueChange={handleTypeChange}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select scenario type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="base">Base Case</SelectItem>
            <SelectItem value="best">Best Case</SelectItem>
            <SelectItem value="worst">Worst Case</SelectItem>
            <SelectItem value="custom">Custom</SelectItem>
          </SelectContent>
        </Select>
        {errors.type && (
          <p className="text-sm text-red-500">{errors.type.message}</p>
        )}
        <p className="text-sm text-gray-500">
          {scenarioType === 'custom'
            ? 'Set your own assumptions'
            : 'Pre-configured assumptions will be applied'}
        </p>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          placeholder="Describe the assumptions for this scenario..."
          rows={3}
          {...register('description')}
        />
        {errors.description && (
          <p className="text-sm text-red-500">{errors.description.message}</p>
        )}
      </div>

      {/* Assumptions Sections */}
      <Accordion type="multiple" className="w-full">
        {/* Revenue Assumptions */}
        <AccordionItem value="revenue">
          <AccordionTrigger>Revenue Assumptions</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="revenueGrowthRate">Revenue Growth Rate (%)</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4 text-gray-400" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Annual revenue growth percentage</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Input
                id="revenueGrowthRate"
                type="number"
                step="0.1"
                placeholder="10"
                {...register('assumptions.revenueGrowthRate')}
              />
              {errors.assumptions?.revenueGrowthRate && (
                <p className="text-sm text-red-500">
                  {errors.assumptions.revenueGrowthRate.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="churnRate">Churn Rate (%)</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4 text-gray-400" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Annual customer/revenue churn percentage</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Input
                id="churnRate"
                type="number"
                step="0.1"
                placeholder="5"
                {...register('assumptions.churnRate')}
              />
              {errors.assumptions?.churnRate && (
                <p className="text-sm text-red-500">
                  {errors.assumptions.churnRate.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="averageRevenuePerUser">Avg Revenue Per User</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4 text-gray-400" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Average revenue per user (ARPU)</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Input
                id="averageRevenuePerUser"
                type="number"
                step="0.01"
                placeholder="50"
                {...register('assumptions.averageRevenuePerUser')}
              />
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Cost Assumptions */}
        <AccordionItem value="costs">
          <AccordionTrigger>Cost Assumptions</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="cacRatio">CAC Ratio (%)</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4 text-gray-400" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Customer Acquisition Cost as % of revenue</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Input
                id="cacRatio"
                type="number"
                step="0.1"
                placeholder="25"
                {...register('assumptions.cacRatio')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hostingCostPerUser">Hosting Cost Per User</Label>
              <Input
                id="hostingCostPerUser"
                type="number"
                step="0.01"
                placeholder="5"
                {...register('assumptions.hostingCostPerUser')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="employeeGrowthRate">Employee Growth Rate (%)</Label>
              <Input
                id="employeeGrowthRate"
                type="number"
                step="0.1"
                placeholder="15"
                {...register('assumptions.employeeGrowthRate')}
              />
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Financial Assumptions */}
        <AccordionItem value="financial">
          <AccordionTrigger>Financial Assumptions</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="interestRate">Interest Rate (%)</Label>
              <Input
                id="interestRate"
                type="number"
                step="0.1"
                placeholder="5"
                {...register('assumptions.interestRate')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="taxRate">Tax Rate (%)</Label>
              <Input
                id="taxRate"
                type="number"
                step="0.1"
                placeholder="25"
                {...register('assumptions.taxRate')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="inflationRate">Inflation Rate (%)</Label>
              <Input
                id="inflationRate"
                type="number"
                step="0.1"
                placeholder="3"
                {...register('assumptions.inflationRate')}
              />
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* SaaS Metrics */}
        <AccordionItem value="saas">
          <AccordionTrigger>SaaS Metrics</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="nrr">Net Revenue Retention (%)</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4 text-gray-400" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>NRR - should be &gt; 100% for healthy SaaS</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Input
                id="nrr"
                type="number"
                step="1"
                placeholder="100"
                {...register('assumptions.nrr')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="ltv">Lifetime Value (LTV)</Label>
              <Input
                id="ltv"
                type="number"
                step="100"
                placeholder="5000"
                {...register('assumptions.ltv')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cac">Customer Acquisition Cost (CAC)</Label>
              <Input
                id="cac"
                type="number"
                step="10"
                placeholder="1500"
                {...register('assumptions.cac')}
              />
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Form Actions */}
      <div className="flex gap-3 justify-end">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {defaultValues ? 'Update Scenario' : 'Add Scenario'}
        </Button>
      </div>
    </form>
  )
}
