import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { ShieldAlert, CheckCircle2, PackageCheck, Clock } from 'lucide-react';

export default function PanelPrincipalView() {
  const { session } = useAuth();
  const { inspecciones, estadisticas: est } = useData();

  const kpis = [
    {
      titulo: 'Tasa de Aprobación',
      valor: est.tasaAprobacion === null ? '—' : `${est.tasaAprobacion}%`,
      detalle: `${est.aprobadas} de ${est.totalInspecciones} inspecciones`,
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-100/50',
    },
    {
      titulo: 'Lotes Registrados',
      valor: String(est.totalLotes),
      detalle: 'En la base de datos',
      icon: PackageCheck,
      color: 'text-blue-600',
      bg: 'bg-blue-100/50',
    },
    {
      titulo: 'Lotes Sin Inspección',
      valor: String(est.lotesSinInspeccion),
      detalle: 'Pendientes de control',
      icon: Clock,
      color: 'text-purple-600',
      bg: 'bg-purple-100/50',
    },
    {
      titulo: 'Inspecciones Hoy',
      valor: String(est.inspeccionesHoy),
      detalle: `${est.totalInspecciones} en total`,
      icon: ShieldAlert,
      color: 'text-amber-600',
      bg: 'bg-amber-100/50',
    },
  ];

  const maximo = Math.max(1, ...est.porDia.map((d) => d.total));
  const recientes = inspecciones.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#122a22] to-[#194034] rounded-2xl p-8 text-white shadow-soft">
        <h2 className="text-3xl font-serif mb-2">Bienvenido, {session.nombre}</h2>
        <p className="text-emerald-100/80 text-sm max-w-xl leading-relaxed">
          Módulo operativo de <span className="font-semibold text-white">{session.rol.replace('_', ' ')}</span> en{' '}
          <span className="font-semibold text-white">{session.empresa}</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.titulo} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-soft">
            <div className="flex justify-between items-start mb-4">
              <div className={`p-2.5 rounded-xl ${kpi.bg}`}>
                <kpi.icon className={`w-5 h-5 ${kpi.color}`} />
              </div>
              <span className="text-[10px] font-medium px-2 py-1 rounded-full bg-slate-50 text-slate-500">
                {kpi.detalle}
              </span>
            </div>
            <h4 className="text-2xl font-serif text-slate-800 mb-1">{kpi.valor}</h4>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{kpi.titulo}</p>
          </div>
        ))}
      </div>

      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-base font-bold text-[#194034]">Inspecciones de los últimos 7 días</h3>
            <p className="text-xs text-slate-400">
              {est.aprobadas} aprobada(s) · {est.rechazadas} rechazada(s) · {est.defectosTotales} defecto(s) detectados
            </p>
          </div>
          <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-3 py-1.5 rounded-lg">
            {est.totalInspecciones} registro(s)
          </span>
        </div>

        <div className="flex items-end gap-3 h-40 mt-4 pt-4 border-b border-gray-100">
          {est.porDia.map((d, i) => {
            const alturaTotal = d.total > 0 ? Math.max(12, Math.round((d.total / maximo) * 85)) : 0;
            const pctRechazadas = d.total > 0 ? (d.rechazadas / d.total) * 100 : 0;
            const pctAprobadas = d.total > 0 ? (d.aprobadas / d.total) * 100 : 0;

            return (
              <div key={i} className="flex-1 h-full flex flex-col justify-end items-center">
                <span className="text-[10px] font-mono text-slate-500 mb-1">{d.total}</span>
                {d.total > 0 && (
                  <div className="w-full flex flex-col justify-end overflow-hidden rounded-t-md" style={{ height: `${alturaTotal}%` }}>
                    {d.rechazadas > 0 && (
                      <div className="w-full bg-red-400/85" style={{ height: `${pctRechazadas}%` }}></div>
                    )}
                    {d.aprobadas > 0 && (
                      <div className="w-full bg-emerald-500/85" style={{ height: `${pctAprobadas}%` }}></div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex justify-between mt-3 text-[10px] text-slate-400 font-mono uppercase">
          {est.porDia.map((d, i) => (
            <span key={i} className="flex-1 text-center">
              {d.etiqueta}
            </span>
          ))}
        </div>
        <div className="flex gap-4 mt-4 text-[10px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-sm bg-emerald-500"></span> Aprobadas
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-sm bg-red-400"></span> Rechazadas
          </span>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft">
        <h3 className="text-base font-bold text-[#194034] mb-4">Últimas inspecciones</h3>
        {recientes.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-xs border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
            Todavía no se ha registrado ninguna inspección.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="text-gray-400 uppercase tracking-widest border-b border-gray-100">
                  <th className="pb-3 font-medium">Fecha</th>
                  <th className="pb-3 font-medium">Lote</th>
                  <th className="pb-3 font-medium">Medicamento</th>
                  <th className="pb-3 font-medium">Dictamen</th>
                  <th className="pb-3 font-medium">Defectos</th>
                  <th className="pb-3 font-medium">Operador</th>
                </tr>
              </thead>
              <tbody>
                {recientes.map((i) => (
                  <tr key={i.id} className="border-b border-gray-50">
                    <td className="py-3 text-gray-400 font-mono">
                      {new Date(i.fecha).toLocaleString('es-EC', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="py-3 font-mono font-bold text-[#194034]">{i.loteCodigo}</td>
                    <td className="py-3 text-gray-700">{i.medicamento}</td>
                    <td className="py-3">
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                          i.dictamen === 'Aprobado'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {i.dictamen}
                      </span>
                    </td>
                    <td className="py-3 text-gray-500">{i.defectos}</td>
                    <td className="py-3 text-gray-500">{i.operador || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}