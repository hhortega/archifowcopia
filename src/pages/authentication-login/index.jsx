import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

import Icon from '../../components/AppIcon';

const AuthenticationLogin = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading } = useAuth();

  // Redirect if already authenticated
  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate('/project-management-dashboard', { replace: true });
    }
  }, [isAuthenticated, loading, navigate]);

  const handleSelectDemoUser = (email) => {
    // This will be passed down to pre-fill the form via a ref or state lift
    // For simplicity, we use a custom event
    const event = new CustomEvent('demo-user-selected', { detail: { email } });
    window.dispatchEvent(event);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-8 w-8 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-sm text-muted-foreground">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 relative bg-primary overflow-hidden flex-col justify-between p-12">
        {/* Geometric background pattern */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Large diagonal lines */}
          <div className="absolute top-0 right-0 w-96 h-96 border-r-2 border-b-2 border-white/10 rotate-12 translate-x-24 -translate-y-12" />
          <div className="absolute top-0 right-0 w-80 h-80 border-r-2 border-b-2 border-white/8 rotate-12 translate-x-16 -translate-y-6" />
          {/* Grid pattern */}
          <div
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage: 'linear-gradient(rgba(255,255,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.3) 1px, transparent 1px)',
              backgroundSize: '48px 48px'
            }}
          />
          {/* Accent shapes */}
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/20 rounded-full -translate-x-32 translate-y-32" />
          <div className="absolute top-1/3 right-1/4 w-32 h-32 bg-white/5 rounded-full" />
          <div className="absolute top-1/4 left-1/3 w-16 h-16 border-2 border-white/15 rotate-45" />
          <div className="absolute bottom-1/3 right-1/3 w-24 h-24 border-2 border-accent/30 rotate-12" />
        </div>

        {/* Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-4">
            <img
              src="/assets/images/LOGO_SOE_ARQUITECTURA_2026.jpg-1779820830706.jpeg"
              alt="SOE Arquitectura logo"
              className="h-14 w-auto object-contain rounded-md shadow-sm"
            />
            <div className="border-l border-white/25 pl-4">
              <h1 className="text-xl font-heading font-bold text-white tracking-tight leading-tight">ArchiFlow</h1>
              <p className="text-xs text-white/60 font-caption mt-0.5">Gestión de Proyectos</p>
            </div>
          </div>
        </div>

        {/* Center content */}
        <div className="relative z-10 space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 border border-white/20 rounded-full">
              <div className="w-1.5 h-1.5 bg-accent rounded-full" />
              <span className="text-xs text-white/80 font-caption font-medium">Plataforma profesional</span>
            </div>
            <h2 className="text-4xl xl:text-5xl font-heading font-bold text-white leading-tight">
              Gestiona tus proyectos<br />
              <span className="text-accent">con precisión</span>
            </h2>
            <p className="text-base text-white/70 font-body leading-relaxed max-w-md">
              Control total sobre cada etapa de tus proyectos arquitectónicos e ingenieriles. Desde el anteproyecto hasta la entrega final.
            </p>
          </div>

          {/* Feature highlights */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: 'LayoutDashboard', label: 'Dashboard en tiempo real' },
              { icon: 'FileText', label: 'Gestión documental' },
              { icon: 'TrendingUp', label: 'Control de avance' },
              { icon: 'Users', label: 'Equipo colaborativo' },
            ]?.map((feature) => (
              <div key={feature?.label} className="flex items-center gap-2.5 px-3 py-2.5 bg-white/8 border border-white/10 rounded-lg">
                <Icon name={feature?.icon} size={14} className="text-accent flex-shrink-0" />
                <span className="text-xs text-white/80 font-caption">{feature?.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10">
          <p className="text-xs text-white/40 font-caption">
            © 2026 InfoPortal. Todos los derechos reservados.
          </p>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 lg:px-12 xl:px-16">
        {/* Mobile logo */}
        <div className="lg:hidden mb-8 flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <Icon name="Building2" size={22} className="text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-heading font-bold text-foreground">ArchiFlow</h1>
            <p className="text-xs text-muted-foreground font-caption">Gestión de Proyectos</p>
          </div>
        </div>

        <div className="w-full max-w-md">
          {/* Header */}
          <div className="mb-8">
            <h2 className="text-2xl font-heading font-bold text-foreground">Bienvenido de vuelta</h2>
            <p className="mt-1.5 text-sm text-muted-foreground font-body">
              Ingresa tus credenciales para acceder al sistema
            </p>
          </div>

          {/* Login Form */}
          <LoginFormWithDemoFill />

        </div>

        {/* Footer */}
        <p className="mt-8 text-xs text-muted-foreground font-caption text-center">
          ArchiFlow v2.0 · Plataforma de Gestión Arquitectónica
        </p>
      </div>
    </div>
  );
};

// Wrapper that handles demo user selection
const LoginFormWithDemoFill = () => {
  const [prefillEmail, setPrefillEmail] = React.useState('');

  React.useEffect(() => {
    const handler = (e) => {
      setPrefillEmail(e?.detail?.email || '');
    };
    window.addEventListener('demo-user-selected', handler);
    return () => window.removeEventListener('demo-user-selected', handler);
  }, []);

  return <LoginFormControlled prefillEmail={prefillEmail} />;
};

// Controlled login form that accepts prefill
const LoginFormControlled = ({ prefillEmail }) => {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (prefillEmail) {
      setEmail(prefillEmail);
      setPassword('archiflow2026');
      setError('');
    }
  }, [prefillEmail]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!email || !password) {
      setError('Por favor ingresa tu correo y contraseña.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { error: signInError } = await signIn(email, password);
      if (signInError) {
        if (signInError?.message?.includes('Invalid login credentials')) {
          setError('Correo o contraseña incorrectos. Verifica tus datos.');
        } else if (signInError?.message?.includes('Email not confirmed')) {
          setError('Cuenta no verificada. Contacta al administrador.');
        } else if (signInError?.message?.includes('Network')) {
          setError('Error de conexión. Verifica tu internet e intenta de nuevo.');
        } else {
          setError(signInError?.message || 'Error al iniciar sesión. Intenta de nuevo.');
        }
      } else {
        navigate('/project-management-dashboard', { replace: true });
      }
    } catch (err) {
      setError('Error inesperado. Por favor intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {error && (
        <div className="flex items-start gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
          <Icon name="AlertCircle" size={16} className="text-error mt-0.5 flex-shrink-0" />
          <p className="text-sm text-error leading-snug">{error}</p>
        </div>
      )}
      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-sm font-medium text-foreground">
          Correo electrónico
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Icon name="Mail" size={16} className="text-muted-foreground" />
          </div>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e?.target?.value)}
            placeholder="usuario@archiflow.mx"
            disabled={loading}
            className="w-full pl-10 pr-4 py-2.5 bg-background border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-250 disabled:opacity-60 disabled:cursor-not-allowed"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-sm font-medium text-foreground">
          Contraseña
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Icon name="Lock" size={16} className="text-muted-foreground" />
          </div>
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e?.target?.value)}
            placeholder="••••••••"
            disabled={loading}
            className="w-full pl-10 pr-11 py-2.5 bg-background border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-250 disabled:opacity-60 disabled:cursor-not-allowed"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            disabled={loading}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground transition-colors duration-250 disabled:opacity-60"
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            <Icon name={showPassword ? 'EyeOff' : 'Eye'} size={16} />
          </button>
        </div>
      </div>
      {/*
      <div className="flex justify-end">
        <button
          type="button"
          className="text-sm text-primary hover:text-primary/80 font-medium transition-colors duration-250"
        >
          ¿Olvidaste tu contraseña?
        </button>
      </div>
      */}
      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-all duration-250 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {loading ? (
          <>
            <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span>Iniciando sesión...</span>
          </>
        ) : (
          <>
            <Icon name="LogIn" size={16} />
            <span>Iniciar Sesión</span>
          </>
        )}
      </button>
    </form>
  );
};

export default AuthenticationLogin;
