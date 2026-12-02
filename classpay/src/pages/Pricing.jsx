import { Check } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '../components/ui/PageHeader'
import { Card, CardBody } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { useOrg } from '../context/OrgContext'
import { updateOrganization } from '../services/organizations'
import { PLAN_FEATURES } from '../lib/constants'
import { cn } from '../lib/cn'

const plans = [
  { id: 'free', name: 'Free', price: '0', description: 'Get started with the basics.' },
  { id: 'starter', name: 'Starter', price: '19', description: 'For growing learning centers.', highlighted: true },
  { id: 'pro', name: 'Pro', price: '39', description: 'Advanced tools for established centers.' },
]

export default function Pricing() {
  const { organization, refresh } = useOrg()

  const handleSelect = async (planId) => {
    try {
      // No payment gateway in this MVP — this records the chosen plan so
      // limits and features apply immediately. Swap in Stripe or a local
      // provider here when ready to charge.
      await updateOrganization(organization.id, { plan: planId })
      toast.success(`Switched to the ${planId} plan`)
      await refresh()
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div>
      <PageHeader title="Pricing" subtitle="Choose the plan that fits your learning center. Upgrade or downgrade anytime." />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = organization.plan === plan.id
          return (
            <Card
              key={plan.id}
              className={cn('relative flex flex-col', plan.highlighted && 'border-accent-300 ring-2 ring-accent-100')}
            >
              {plan.highlighted && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent-500 px-3 py-1 text-xs font-medium text-white">
                  Most popular
                </span>
              )}
              <CardBody className="flex flex-1 flex-col">
                <h3 className="text-base font-semibold text-gray-900">{plan.name}</h3>
                <p className="mt-1 text-sm text-gray-500">{plan.description}</p>
                <p className="mt-4 text-3xl font-semibold text-gray-900">
                  ${plan.price}
                  <span className="text-sm font-normal text-gray-400">/mo</span>
                </p>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {PLAN_FEATURES[plan.id].map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-gray-600">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-6 w-full"
                  variant={isCurrent ? 'secondary' : plan.highlighted ? 'primary' : 'secondary'}
                  disabled={isCurrent}
                  onClick={() => handleSelect(plan.id)}
                >
                  {isCurrent ? 'Current plan' : `Switch to ${plan.name}`}
                </Button>
              </CardBody>
            </Card>
          )
        })}
      </div>
      <p className="mt-6 text-center text-xs text-gray-400">
        This is a demo plan switcher — no payment is collected yet. A real payment provider can be wired in later.
      </p>
    </div>
  )
}
