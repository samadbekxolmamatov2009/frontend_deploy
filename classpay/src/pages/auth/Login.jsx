import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'
import { useLocale } from '../../context/LocaleContext'
import { signInSchema } from '../../lib/validators'

export default function Login() {
  const { signIn } = useAuth()
  const { t } = useLocale()
  const navigate = useNavigate()
  const location = useLocation()
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(signInSchema) })

  const onSubmit = async (values) => {
    setSubmitting(true)
    try {
      await signIn(values)
      navigate(location.state?.from ?? '/app', { replace: true })
    } catch (err) {
      toast.error(err.message || t('common.somethingWentWrong'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title={t('auth.welcomeBack')} subtitle={t('auth.signInSubtitle')}>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input label={t('auth.email')} type="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
        <Input label={t('auth.password')} type="password" placeholder="••••••••" error={errors.password?.message} {...register('password')} />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-medium text-accent-600 hover:text-accent-700">
            {t('auth.forgotPassword')}
          </Link>
        </div>
        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {t('auth.login')}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-gray-500">
        {t('auth.noAccount')}{' '}
        <Link to="/signup" className="font-medium text-accent-600 hover:text-accent-700">
          {t('auth.signup')}
        </Link>
      </p>
    </AuthLayout>
  )
}
