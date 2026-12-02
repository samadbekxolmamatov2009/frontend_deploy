import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'
import { useLocale } from '../../context/LocaleContext'
import { signUpSchema } from '../../lib/validators'

export default function Signup() {
  const { signUp } = useAuth()
  const { t } = useLocale()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(signUpSchema) })

  const onSubmit = async (values) => {
    setSubmitting(true)
    try {
      const { session } = await signUp({ email: values.email, password: values.password, fullName: values.fullName })
      if (session) {
        navigate('/onboarding', { replace: true })
      } else {
        toast.success('Check your email to confirm your account, then log in.')
        navigate('/login', { replace: true })
      }
    } catch (err) {
      toast.error(err.message || t('common.somethingWentWrong'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title={t('auth.createAccount')} subtitle={t('auth.signUpSubtitle')}>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input label="Full name" placeholder="Jane Doe" error={errors.fullName?.message} {...register('fullName')} />
        <Input label={t('auth.email')} type="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
        <Input label={t('auth.password')} type="password" placeholder="••••••••" error={errors.password?.message} {...register('password')} />
        <Input
          label="Confirm password"
          type="password"
          placeholder="••••••••"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {t('auth.signup')}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-gray-500">
        {t('auth.haveAccount')}{' '}
        <Link to="/login" className="font-medium text-accent-600 hover:text-accent-700">
          {t('auth.login')}
        </Link>
      </p>
    </AuthLayout>
  )
}
