import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth, homeFor } from '../context/AuthContext';
import { errMsg } from '../api/axios';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async ({ email, password }) => {
    setError('');
    try {
      const user = await login(email, password);
      navigate(homeFor(user.role), { replace: true });
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const demo = [
    ['Customer', 'customer@sahulat.pk', 'Customer@123'],
    ['Provider', 'provider@sahulat.pk', 'Provider@123'],
    ['Admin', 'admin@sahulat.pk', 'Admin@12345'],
  ];

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-white px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-2xl font-extrabold text-white">S</div>
          <h1 className="text-2xl font-bold">Welcome to Sahulat</h1>
          <p className="text-sm text-slate-500">One app for everyday services</p>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
          {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" {...register('email', { required: 'Email is required' })} />
            {errors.email && <p className="err">{errors.email.message}</p>}
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input" type="password" {...register('password', { required: 'Password is required' })} />
            {errors.password && <p className="err">{errors.password.message}</p>}
          </div>
          <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
          <p className="text-center text-sm text-slate-500">New here? <Link className="font-semibold text-brand-700" to="/register">Create an account</Link></p>
        </form>
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-3 text-xs text-slate-500">
          <p className="mb-2 font-semibold">Demo accounts (created on first server start)</p>
          <div className="flex gap-2">
            {demo.map(([label, email, pw]) => (
              <button key={label} type="button" className="btn-outline flex-1 !py-1 text-xs" onClick={() => { setValue('email', email); setValue('password', pw); }}>{label}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
