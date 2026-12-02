import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { PageHeader } from '../components/ui/PageHeader'
import { Card, CardBody, CardHeader, CardTitle } from '../components/ui/Card'
import { Input, Textarea } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Button } from '../components/ui/Button'
import { useOrg } from '../context/OrgContext'
import { useAuth } from '../context/AuthContext'
import { useLocale } from '../context/LocaleContext'
import { useAsync } from '../hooks/useAsync'
import { settingsOrgSchema, profileSchema } from '../lib/validators'
import { updateOrganization, updateProfile, getProfile } from '../services/organizations'
import { CURRENCIES, PLAN_FEATURES } from '../lib/constants'

export default function Settings() {
  const { organization, refresh } = useOrg()
  const { user } = useAuth()
  const { setLocale } = useLocale()

  const { data: profile } = useAsync(() => getProfile(user.id), [user.id])

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your learning center, profile, and preferences." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <OrgForm organization={organization} onSaved={async (values) => { await refresh(); setLocale(values.language) }} />
        <ProfileForm profile={profile} userId={user.id} />
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Current plan</CardTitle>
        </CardHeader>
        <CardBody>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold capitalize text-gray-900">{organization.plan} plan</p>
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-gray-500">
                {PLAN_FEATURES[organization.plan].map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
            <Link to="/app/pricing">
              <Button variant="secondary">View plans</Button>
            </Link>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}

function OrgForm({ organization, onSaved }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(settingsOrgSchema) })

  useEffect(() => {
    reset({
      name: organization.name,
      phone: organization.phone ?? '',
      currency: organization.currency,
      language: organization.language,
      monthlyTuitionDefault: organization.monthly_tuition_default,
      reminderTemplate: organization.reminder_template,
    })
  }, [organization, reset])

  const onSubmit = async (values) => {
    try {
      await updateOrganization(organization.id, {
        name: values.name,
        phone: values.phone || null,
        currency: values.currency,
        language: values.language,
        monthly_tuition_default: values.monthlyTuitionDefault,
        reminder_template: values.reminderTemplate,
      })
      toast.success('Workspace updated')
      await onSaved(values)
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Learning center</CardTitle>
      </CardHeader>
      <CardBody>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Input label="Name" error={errors.name?.message} {...register('name')} />
          <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Currency" error={errors.currency?.message} {...register('currency')}>
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </Select>
            <Select label="Language" error={errors.language?.message} {...register('language')}>
              <option value="uz">O'zbekcha</option>
              <option value="en">English</option>
            </Select>
          </div>
          <Input
            label="Default monthly tuition"
            type="number"
            step="0.01"
            error={errors.monthlyTuitionDefault?.message}
            {...register('monthlyTuitionDefault')}
          />
          <Textarea label="Reminder template (use {amount} as placeholder)" rows={4} error={errors.reminderTemplate?.message} {...register('reminderTemplate')} />
          <Button type="submit" loading={isSubmitting} className="self-start">
            Save changes
          </Button>
        </form>
      </CardBody>
    </Card>
  )
}

function ProfileForm({ profile, userId }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(profileSchema) })

  useEffect(() => {
    if (profile) reset({ fullName: profile.full_name ?? '', phone: profile.phone ?? '' })
  }, [profile, reset])

  const onSubmit = async (values) => {
    try {
      await updateProfile(userId, { full_name: values.fullName, phone: values.phone || null })
      toast.success('Profile updated')
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your profile</CardTitle>
      </CardHeader>
      <CardBody>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Input label="Full name" error={errors.fullName?.message} {...register('fullName')} />
          <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
          <Button type="submit" loading={isSubmitting} className="self-start">
            Save changes
          </Button>
        </form>
      </CardBody>
    </Card>
  )
}
