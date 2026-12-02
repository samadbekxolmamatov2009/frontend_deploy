import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Button } from '../../components/ui/Button'
import { useLocale } from '../../context/LocaleContext'
import { useOrg } from '../../context/OrgContext'
import { onboardingSchema } from '../../lib/validators'
import { createOrganization } from '../../services/organizations'
import { CURRENCIES } from '../../lib/constants'

export default function Onboarding() {
  const { t, setLocale } = useLocale()
  const { refresh } = useOrg()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(onboardingSchema),
    defaultValues: { currency: 'UZS', language: 'uz' },
  })

  const onSubmit = async (values) => {
    setSubmitting(true)
    try {
      await createOrganization(values)
      setLocale(values.language)
      await refresh()
      toast.success('Workspace created')
      navigate('/app', { replace: true })
    } catch (err) {
      toast.error(err.message || t('common.somethingWentWrong'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title={t('onboarding.title')} subtitle={t('onboarding.subtitle')}>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input label={t('onboarding.centerName')} placeholder="Bright Minds Academy" error={errors.centerName?.message} {...register('centerName')} />
        <Input label={t('onboarding.ownerName')} placeholder="Jane Doe" error={errors.ownerName?.message} {...register('ownerName')} />
        <Input label={t('onboarding.phone')} placeholder="+998 90 123 45 67" error={errors.phone?.message} {...register('phone')} />
        <div className="grid grid-cols-2 gap-3">
          <Select label={t('onboarding.currency')} error={errors.currency?.message} {...register('currency')}>
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </Select>
          <Select label={t('onboarding.language')} error={errors.language?.message} {...register('language')}>
            <option value="uz">O'zbekcha</option>
            <option value="en">English</option>
          </Select>
        </div>
        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {t('onboarding.finish')}
        </Button>
      </form>
    </AuthLayout>
  )
}
