import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth, homeFor } from '../context/AuthContext';
import { errMsg } from '../api/axios';

export default function Register() {
  const { register: signUp } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ defaultValues: { role: 'customer' } });
  const role = watch('role');

  const onSubmit = async (values) => {
    setError('');
    try {
      const user = await signUp(values);
      navigate(user.role === 'provider' ? '/provider/profile' : homeFor(user.role), { replace: true });
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-white px-4 py-10">
      <form onSubmit={handleSubmit(onSubmit)} className="card w-full max-w-md space-y-4">
        <h1 className="text-xl font-bold">Create your Sahulat account</h1>
        {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        <div className="grid grid-cols-3 gap-2">
          {['customer', 'provider', 'admin'].map((r) => (
            <label key={r} className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-sm font-medium capitalize ${role === r ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300'}`}>
              <input type="radio" value={r} className="sr-only" {...register('role')} />{r}
            </label>
          ))}
        </div>

        <div>
          <label className="label">Full name</label>
          <input className="input" {...register('name', { required: 'Name is required', minLength: { value: 2, message: 'Too short' } })} />
          {errors.name && <p className="err">{errors.name.message}</p>}
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" {...register('email', { required: 'Email is required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' } })} />
          {errors.email && <p className="err">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label">Phone</label>
          <input className="input" placeholder="03xx-xxxxxxx" {...register('phone', { pattern: { value: /^[0-9+\- ]{7,20}$/, message: 'Invalid phone' } })} />
          {errors.phone && <p className="err">{errors.phone.message}</p>}
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" type="password" {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'At least 8 characters' } })} />
          {errors.password && <p className="err">{errors.password.message}</p>}
        </div>
        {role === 'admin' && (
          <div>
            <label className="label">Admin invite code</label>
            <input className="input" {...register('inviteCode', { required: 'Invite code is required for admins' })} />
            {errors.inviteCode && <p className="err">{errors.inviteCode.message}</p>}
          </div>
        )}
        <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Creating…' : 'Create account'}</button>
        <p className="text-center text-sm text-slate-500">Already registered? <Link className="font-semibold text-brand-700" to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}
