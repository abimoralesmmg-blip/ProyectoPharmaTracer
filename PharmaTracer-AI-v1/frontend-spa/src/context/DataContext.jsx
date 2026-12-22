// src/context/DataContext.jsx
import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { cifrarParaEmpresa, descifrarParaEmpresa } from '../utils/tenantCrypto';

const DataContext = createContext(null);

function keyVault(tenantId, tabla) {
  return `pharmatrace_v2_vault_${tenantId}_${tabla}`;
}

function fechaLocalISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function leerTablaCifrada(tenantId, tabla) {
  if (!tenantId) return [];
  const raw = localStorage.getItem(keyVault(tenantId, tabla));
  const data = descifrarParaEmpresa(raw, tenantId);
  if (!Array.isArray(data)) return [];
  // Doble verificación de pertenencia a la empresa
  return data.filter((item) => !item.tenantId || item.tenantId === tenantId);
}

function cargarBoveda(tenantId) {
  if (!tenantId) {
    return { tenantId: null, lotes: [], inspecciones: [], auditoria: [] };
  }
  return {
    tenantId,
    lotes: leerTablaCifrada(tenantId, 'lotes'),
    inspecciones: leerTablaCifrada(tenantId, 'inspecciones'),
    auditoria: leerTablaCifrada(tenantId, 'auditoria'),
  };
}

function generarCodigoUnico(lotes) {
  const usados = new Set(lotes.map((l) => l.codigo));
  for (let i = 0; i < 100; i += 1) {
    const xxx = Math.floor(100 + Math.random() * 900);
    const codigo = `L ${xxx}26 E`;
    if (!usados.has(codigo)) return codigo;
  }
  return `L ${Date.now().toString().slice(-3)}26 E`;
}

export function DataProvider({ children }) {
  const { session } = useAuth();
  const tenantId = session?.tenantId || null;

  const [store, setStore] = useState(() => cargarBoveda(tenantId));

  // Al cambiar de empresa o cerrar sesión, carga únicamente la bóveda correspondiente
  useEffect(() => {
    setStore(cargarBoveda(tenantId));
  }, [tenantId]);

  // Guarda cifrado únicamente cuando el estado en memoria coincide con la empresa activa
  useEffect(() => {
    if (!tenantId || store.tenantId !== tenantId) return;
    localStorage.setItem(keyVault(tenantId, 'lotes'), cifrarParaEmpresa(store.lotes, tenantId));
    localStorage.setItem(
      keyVault(tenantId, 'inspecciones'),
      cifrarParaEmpresa(store.inspecciones, tenantId)
    );
    localStorage.setItem(
      keyVault(tenantId, 'auditoria'),
      cifrarParaEmpresa(store.auditoria, tenantId)
    );
  }, [tenantId, store]);

  const lotes = store.tenantId === tenantId ? store.lotes : [];
  const inspecciones = store.tenantId === tenantId ? store.inspecciones : [];
  const auditoria = store.tenantId === tenantId ? store.auditoria : [];

  const crearLote = ({ medicamento, caducidad, blisteres, pastillas, creadoPor }) => {
    if (!tenantId) return { ok: false, error: 'No hay una sesión activa.' };

    const med = String(medicamento || '').trim();
    const cantBlisteres = Number(blisteres);
    const cantPastillas = Number(pastillas);

    if (!med) return { ok: false, error: 'Ingresa el nombre del medicamento.' };
    if (!caducidad) return { ok: false, error: 'Selecciona la fecha de caducidad.' };
    if (!Number.isFinite(cantBlisteres) || cantBlisteres <= 0) {
      return { ok: false, error: 'La cantidad de blísteres debe ser mayor a 0.' };
    }
    if (!Number.isFinite(cantPastillas) || cantPastillas <= 0) {
      return { ok: false, error: 'Las pastillas por blíster deben ser mayor a 0.' };
    }

    const nuevo = {
      id: Date.now(),
      tenantId,
      id_empresa: session.id_empresa,
      empresa: session.empresa,
      codigo: generarCodigoUnico(lotes),
      medicamento: med,
      caducidad,
      blisteres: cantBlisteres,
      pastillas: cantPastillas,
      fechaExpedicion: new Date().toLocaleString('es-EC', {
        dateStyle: 'short',
        timeStyle: 'short',
      }),
      creadoPor: creadoPor || session.nombre || 'Operador',
    };

    setStore((prev) =>
      prev.tenantId === tenantId ? { ...prev, lotes: [nuevo, ...prev.lotes] } : prev
    );
    return { ok: true, lote: nuevo };
  };

  const eliminarLote = (codigo, { operador = 'Operador', motivo = 'Eliminación de lote' } = {}) => {
    if (!tenantId) return;

    setStore((prev) => {
      if (prev.tenantId !== tenantId) return prev;
      const loteBorrado = prev.lotes.find((l) => l.codigo === codigo);
      if (!loteBorrado) return prev;

      const eventoAuditoria = {
        id: Date.now(),
        tenantId,
        id_empresa: session.id_empresa,
        empresa: session.empresa,
        tipo: 'ELIMINACION_LOTE',
        fecha: new Date().toISOString(),
        loteCodigo: codigo,
        medicamento: loteBorrado.medicamento || 'Desconocido',
        operador,
        decisionFinal: 'Eliminado',
        justificacion: motivo,
      };

      return {
        ...prev,
        lotes: prev.lotes.filter((l) => l.codigo !== codigo),
        auditoria: [eventoAuditoria, ...prev.auditoria],
      };
    });
  };

  const registrarInspeccion = ({
    loteCodigo,
    medicamento,
    dictamen,
    defectos,
    operador,
    hallazgos = [],
    autorizacionExtra = null,
  }) => {
    if (!tenantId) return null;

    const fecha = new Date().toISOString();
    const nueva = {
      id: Date.now(),
      tenantId,
      id_empresa: session.id_empresa,
      empresa: session.empresa,
      fecha,
      fechaISO: fechaLocalISO(),
      loteCodigo,
      medicamento,
      dictamen,
      defectos: Number(defectos) || 0,
      operador: operador || session.nombre || 'Operador',
      autorizacionExtra,
    };

    setStore((prev) => {
      if (prev.tenantId !== tenantId) return prev;
      const nuevasInspecciones = [nueva, ...prev.inspecciones];
      let nuevaAuditoria = prev.auditoria;

      if (Number(defectos) > 0 || autorizacionExtra) {
        const eventoAuditoria = {
          id: Date.now() + 1,
          tenantId,
          id_empresa: session.id_empresa,
          empresa: session.empresa,
          tipo: 'CONTROL_CALIDAD',
          fecha,
          loteCodigo,
          medicamento,
          operador: operador || session.nombre || 'Operador',
          hallazgos,
          decisionFinal: dictamen,
          supervisor: autorizacionExtra?.supervisor || operador || 'Operador',
          justificacion: autorizacionExtra?.justificacion || 'Rechazo por defecto detectado',
        };
        nuevaAuditoria = [eventoAuditoria, ...prev.auditoria];
      }

      return {
        ...prev,
        inspecciones: nuevasInspecciones,
        auditoria: nuevaAuditoria,
      };
    });

    return nueva;
  };

  const estadisticas = useMemo(() => {
    const hoy = fechaLocalISO();
    const totalLotes = lotes.length;
    const totalInspecciones = inspecciones.length;
    const aprobadas = inspecciones.filter((i) => i.dictamen === 'Aprobado').length;
    const rechazadas = inspecciones.filter((i) => i.dictamen === 'Rechazado').length;
    const inspeccionesHoy = inspecciones.filter((i) => i.fechaISO === hoy).length;
    const defectosTotales = inspecciones.reduce((acc, i) => acc + (Number(i.defectos) || 0), 0);

    const codigosInspeccionados = new Set(inspecciones.map((i) => i.loteCodigo));
    const lotesSinInspeccion = lotes.filter((l) => !codigosInspeccionados.has(l.codigo)).length;

    const tasaAprobacion =
      totalInspecciones === 0 ? null : Number(((aprobadas / totalInspecciones) * 100).toFixed(1));

    const nombresDias = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];
    const porDia = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const f = new Date();
      f.setDate(f.getDate() - offset);
      const iso = fechaLocalISO(f);
      const delDia = inspecciones.filter((i) => i.fechaISO === iso);
      porDia.push({
        fechaISO: iso,
        etiqueta: `${nombresDias[f.getDay()]} ${f.getDate()}`,
        total: delDia.length,
        aprobadas: delDia.filter((i) => i.dictamen === 'Aprobado').length,
        rechazadas: delDia.filter((i) => i.dictamen === 'Rechazado').length,
      });
    }

    return {
      totalLotes,
      totalInspecciones,
      aprobadas,
      rechazadas,
      inspeccionesHoy,
      defectosTotales,
      lotesSinInspeccion,
      tasaAprobacion,
      porDia,
    };
  }, [lotes, inspecciones]);

  return (
    <DataContext.Provider
      value={{
        lotes,
        inspecciones,
        auditoria,
        estadisticas,
        crearLote,
        eliminarLote,
        registrarInspeccion,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  return useContext(DataContext);
}