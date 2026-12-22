// src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  normalizarTenantId,
  hashPassword,
  cifrarParaEmpresa,
  descifrarParaEmpresa,
} from '../utils/tenantCrypto';

const AuthContext = createContext(null);

const KEY_USUARIOS = 'pharmatrace_v2_usuarios';
const KEY_SESION = 'pharmatrace_v2_sesion';
const SYSTEM_VAULT_KEY = 'system_auth_registry';

function crearUsuarioInicial({ id_usuario, id_empresa, empresa, rol, nombre, password }) {
  const tenantId = normalizarTenantId(empresa);
  return {
    id_usuario,
    id_empresa,
    tenantId,
    empresa,
    rol,
    nombre,
    passwordHash: hashPassword(password, tenantId),
  };
}

// 4 cuentas base separadas por farmacéutica / entidad
const USUARIOS_INICIALES = {
  'calidad@bayer.com': crearUsuarioInicial({
    id_usuario: 101,
    id_empresa: 1,
    empresa: 'Bayer',
    rol: 'CONTROL_CALIDAD',
    nombre: 'Operador IA Bayer',
    password: '123',
  }),
  'bodega@bayer.com': crearUsuarioInicial({
    id_usuario: 102,
    id_empresa: 1,
    empresa: 'Bayer',
    rol: 'BODEGA',
    nombre: 'Jefe Bodega Bayer',
    password: '123',
  }),
  'lotes@pfizer.com': crearUsuarioInicial({
    id_usuario: 201,
    id_empresa: 2,
    empresa: 'Pfizer',
    rol: 'SISTEMA_LOTES',
    nombre: 'Ing. Lotes Pfizer',
    password: '123',
  }),
  'auditor@fda.com': crearUsuarioInicial({
    id_usuario: 301,
    id_empresa: 3,
    empresa: 'FDA',
    rol: 'AUDITOR',
    nombre: 'Auditor Forense FDA',
    password: '123',
  }),
};

function generarToken() {
  return 'TKN-' + Math.random().toString(36).substring(2, 8).toUpperCase();
}

function leerUsuarios() {
  try {
    const raw = localStorage.getItem(KEY_USUARIOS);
    if (!raw) return USUARIOS_INICIALES;
    const dec = descifrarParaEmpresa(raw, SYSTEM_VAULT_KEY);
    if (!dec || typeof dec !== 'object') return USUARIOS_INICIALES;
    return { ...USUARIOS_INICIALES, ...dec };
  } catch {
    return USUARIOS_INICIALES;
  }
}

function leerSesion() {
  try {
    const raw = localStorage.getItem(KEY_SESION);
    if (!raw) return null;
    return descifrarParaEmpresa(raw, SYSTEM_VAULT_KEY);
  } catch {
    return null;
  }
}

function obtenerIdEmpresa(usuarios, tenantId) {
  const lista = Object.values(usuarios);
  const existente = lista.find((u) => u.tenantId === tenantId);
  if (existente) return existente.id_empresa;
  const maxId = lista.reduce((acc, u) => Math.max(acc, Number(u.id_empresa) || 0), 0);
  return maxId + 1;
}

export function AuthProvider({ children }) {
  const [usuarios, setUsuarios] = useState(leerUsuarios);
  const [session, setSession] = useState(leerSesion);

  useEffect(() => {
    localStorage.setItem(KEY_USUARIOS, cifrarParaEmpresa(usuarios, SYSTEM_VAULT_KEY));
  }, [usuarios]);

  useEffect(() => {
    if (session) {
      localStorage.setItem(KEY_SESION, cifrarParaEmpresa(session, SYSTEM_VAULT_KEY));
    } else {
      localStorage.removeItem(KEY_SESION);
    }
  }, [session]);

  // Rotación de token cada 15 segundos
  useEffect(() => {
    if (!session) return;
    const timer = setInterval(() => {
      setSession((actual) => (actual ? { ...actual, intervalToken: generarToken() } : null));
    }, 15000);
    return () => clearInterval(timer);
  }, [session?.id_usuario]);

  const login = (email, password) => {
    const correo = email.trim().toLowerCase();
    const user = usuarios[correo];
    if (!user) return false;

    const hashIngresado = hashPassword(password, user.tenantId);
    if (user.passwordHash !== hashIngresado) return false;

    setSession({
      ...user,
      email: correo,
      intervalToken: generarToken(),
    });
    return true;
  };

  // Registro de nuevo empleado: hereda el mismo tenantId e id_empresa si la farmacia ya existe
  const register = (email, password, nombre, empresa, rol) => {
    const correo = email.trim().toLowerCase();
    if (usuarios[correo]) return false;

    const nombreEmpresa = empresa.trim() || 'Laboratorio';
    const tenantId = normalizarTenantId(nombreEmpresa);
    const id_empresa = obtenerIdEmpresa(usuarios, tenantId);

    const existenteEmpresa = Object.values(usuarios).find((u) => u.tenantId === tenantId);

    const nuevo = {
      id_usuario: Math.floor(Math.random() * 9000) + 1000,
      id_empresa,
      tenantId,
      empresa: existenteEmpresa ? existenteEmpresa.empresa : nombreEmpresa,
      rol,
      nombre: nombre.trim() || 'Operador',
      passwordHash: hashPassword(password, tenantId),
    };

    setUsuarios((prev) => ({ ...prev, [correo]: nuevo }));
    setSession({ ...nuevo, email: correo, intervalToken: generarToken() });
    return true;
  };

  const validarPasswordActual = (passwordIngresada) => {
    if (!session) return false;
    return session.passwordHash === hashPassword(passwordIngresada, session.tenantId);
  };

  const recuperarPassword = (email) => {
    const correo = email.trim().toLowerCase();
    if (!usuarios[correo]) {
      return { ok: false, mensaje: 'No encontramos una cuenta registrada con ese correo corporativo.' };
    }
    return {
      ok: true,
      mensaje: `Se han enviado las instrucciones para restaurar tu contraseña a ${correo}. Revisa tu bandeja de entrada.`,
    };
  };

  const logout = () => setSession(null);

  return (
    <AuthContext.Provider
      value={{ session, login, logout, register, recuperarPassword, validarPasswordActual }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}