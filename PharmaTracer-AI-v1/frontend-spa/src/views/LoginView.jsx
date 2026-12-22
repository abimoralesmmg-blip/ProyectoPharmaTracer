import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Lock, Mail, Server, User, Building2, Briefcase, KeyRound, ArrowLeft } from 'lucide-react';

export default function LoginView() {
  const { login, register, recuperarPassword } = useAuth();
  const [modo, setModo] = useState('login');
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  // estado del formulario principal
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    nombre: '',
    empresa: '',
    rol: 'CONTROL_CALIDAD',
  });

  // estado del formulario de recuperacion
  const [recEmail, setRecEmail] = useState('');

  const limpiarMensajes = () => {
    setError('');
    setExito('');
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    limpiarMensajes();
  };

  // envio de login o registro
  const handleSubmit = (e) => {
    e.preventDefault();
    limpiarMensajes();

    if (modo === 'registro') {
      const ok = register(
        formData.email,
        formData.password,
        formData.nombre,
        formData.empresa,
        formData.rol
      );
      if (!ok) setError('Este correo ya está registrado en la base de datos.');
      return;
    }

    const ok = login(formData.email, formData.password);
    if (!ok) setError('Credenciales incorrectas o acceso denegado.');
  };

  // envio de recuperacion por correo
  const handleRecuperar = (e) => {
    e.preventDefault();
    limpiarMensajes();
    const res = recuperarPassword(recEmail);
    if (!res.ok) {
      setError(res.mensaje);
    } else {
      setExito(res.mensaje);
      setRecEmail('');
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-white font-sans overflow-hidden">
      {/* panel izquierdo informativo */}
      <div className="hidden lg:flex w-5/12 bg-[#122a22] relative flex-col justify-between p-12 overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#194034]/60 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-serif text-white tracking-tight">PharmaTraceAI</h1>
          </div>

          <h2 className="text-4xl font-serif text-white leading-[1.15] mb-6">
            Inteligencia Artificial <br />
            <span className="text-emerald-400 italic">para el control de calidad farmacéutico.</span>
          </h2>
          <p className="text-emerald-100/70 leading-relaxed max-w-md text-sm">
            Gestión de órdenes de producción por lote e inspección visual de empaques en planta.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-4 bg-white/5 border border-white/10 p-4 rounded-2xl w-max">
          <Server className="w-5 h-5 text-emerald-400 animate-pulse" />
          <div>
            <p className="text-[10px] text-emerald-200/50 uppercase tracking-widest font-bold mb-0.5">Estado del Túnel</p>
            <p className="text-xs text-white font-mono">VPN 10.8.0.x Conectada</p>
          </div>
        </div>
      </div>

      {/* panel derecho de formularios */}
      <div className="w-full lg:w-7/12 flex items-center justify-center p-8 sm:p-12">
        <div className="w-full max-w-md">
          {error && (
            <div className="mb-5 p-4 bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl">
              {error}
            </div>
          )}
          {exito && (
            <div className="mb-5 p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>{exito}</span>
            </div>
          )}

          {/* vista de recuperacion de contraseña */}
          {modo === 'recuperar' ? (
            <div>
              <button
                type="button"
                onClick={() => {
                  setModo('login');
                  limpiarMensajes();
                }}
                className="flex items-center gap-1.5 text-xs font-semibold text-[#194034] hover:underline mb-6"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Volver a iniciar sesión
              </button>

              <h2 className="text-3xl font-serif text-[#194034] mb-2">Recuperar contraseña</h2>
              <p className="text-sm text-gray-500 mb-6">
                Ingresa tu correo corporativo y te enviaremos un enlace para restablecer tu acceso.
              </p>

              <form onSubmit={handleRecuperar} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-2">
                    Correo Corporativo
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      required
                      value={recEmail}
                      onChange={(e) => {
                        setRecEmail(e.target.value);
                        limpiarMensajes();
                      }}
                      placeholder="correo@empresa.com"
                      className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-[#194034]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-[#194034] to-[#235949] text-white py-3.5 rounded-xl text-sm font-semibold hover:shadow-lg transition-all"
                >
                  Enviar instrucciones al correo
                </button>
              </form>
            </div>
          ) : (
            /* vista de login y registro */
            <>
              <div className="mb-8">
                <h2 className="text-3xl font-serif text-[#194034] mb-2">
                  {modo === 'registro' ? 'Crear cuenta operativa' : 'Acceso a la plataforma'}
                </h2>
                <p className="text-sm text-gray-500">
                  {modo === 'registro'
                    ? 'Registre sus credenciales para acceder a su módulo.'
                    : 'Ingrese su correo corporativo para acceder a su entorno de trabajo.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {modo === 'registro' && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-2">
                          Nombre Completo
                        </label>
                        <div className="relative">
                          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <input
                            type="text"
                            name="nombre"
                            value={formData.nombre}
                            onChange={handleChange}
                            required
                            className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-[#194034]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-2">
                          Empresa
                        </label>
                        <div className="relative">
                          <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <input
                            type="text"
                            name="empresa"
                            value={formData.empresa}
                            onChange={handleChange}
                            required
                            className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-[#194034]"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-2">
                        Rol Operativo
                      </label>
                      <div className="relative">
                        <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <select
                          name="rol"
                          value={formData.rol}
                          onChange={handleChange}
                          required
                          className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-[#194034]"
                        >
                          <option value="CONTROL_CALIDAD">Control de Calidad (IA)</option>
                          <option value="SISTEMA_LOTES">Sistema de Lotes</option>
                          <option value="BODEGA">Bodega (FEFO)</option>
                          <option value="AUDITOR">Auditoría</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-2">
                    Correo Corporativo
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      placeholder="ejemplo@laboratorio.com"
                      className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-[#194034]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">
                      Contraseña de Red
                    </label>
                    {modo === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setModo('recuperar');
                          limpiarMensajes();
                        }}
                        className="text-[11px] text-[#194034] hover:underline font-medium"
                      >
                        ¿Olvidó su clave?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-[#194034]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-[#194034] to-[#235949] text-white py-3.5 rounded-xl text-sm font-semibold hover:shadow-lg transition-all mt-2"
                >
                  {modo === 'registro' ? 'Crear Cuenta y Conectar' : 'Ingresar al Dashboard'}
                </button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-sm text-gray-500">
                  {modo === 'registro' ? '¿Ya tienes cuenta operativa?' : '¿Nuevo en la planta?'}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setModo(modo === 'registro' ? 'login' : 'registro');
                      limpiarMensajes();
                    }}
                    className="text-[#194034] font-semibold hover:underline"
                  >
                    {modo === 'registro' ? 'Inicia sesión aquí' : 'Regístrate aquí'}
                  </button>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}