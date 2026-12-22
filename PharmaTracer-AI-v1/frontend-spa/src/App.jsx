// src/App.jsx
import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import LoginView from './views/LoginView';
import InspeccionIAView from './views/InspeccionIAView';
import LotesView from './views/LotesView';
import PanelPrincipalView from './views/PanelPrincipalView';
import { LayoutGrid, Eye, Package, LogOut, Warehouse, FileCheck2, Lock } from 'lucide-react';

function getMenuPorRol(rol) {
  const menu = [{ id: 'Panel Principal', icon: LayoutGrid }];
  if (rol === 'SISTEMA_LOTES') menu.push({ id: 'Gestión de Lotes', icon: Package });
  if (rol === 'CONTROL_CALIDAD') menu.push({ id: 'Inspección Visual IA', icon: Eye });
  if (rol === 'BODEGA') menu.push({ id: 'Bodega FEFO', icon: Warehouse });
  if (rol === 'AUDITOR') menu.push({ id: 'Auditoría', icon: FileCheck2 });
  return menu;
}

function getVistaInicialPorRol(rol) {
  if (rol === 'SISTEMA_LOTES') return 'Gestión de Lotes';
  if (rol === 'CONTROL_CALIDAD') return 'Inspección Visual IA';
  if (rol === 'BODEGA') return 'Bodega FEFO';
  if (rol === 'AUDITOR') return 'Auditoría';
  return 'Panel Principal';
}

// Vista integrada de Bodega FEFO aislada por farmacéutica
function BodegaFefoView() {
  const { session } = useAuth();
  const { lotes, inspecciones } = useData();

  const ordenadosFEFO = [...lotes].sort((a, b) =>
    String(a.caducidad || '').localeCompare(String(b.caducidad || ''))
  );

  const estadoDeLote = (codigo) => {
    const ultima = inspecciones.find((i) => i.loteCodigo === codigo);
    return ultima ? ultima.dictamen : 'Pendiente';
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-base font-bold text-[#194034]">
            Inventario FEFO — {session.empresa}
          </h3>
          <p className="text-xs text-slate-400">
            Lotes exclusivos de {session.empresa} ordenados por fecha de caducidad más próxima
          </p>
        </div>
        <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg">
          {ordenadosFEFO.length} lote(s)
        </span>
      </div>

      {ordenadosFEFO.length === 0 ? (
        <div className="text-center py-10 text-slate-400 text-xs border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
          No existen lotes registrados en la bodega de {session.empresa}.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-gray-400 uppercase tracking-widest border-b border-gray-100">
                <th className="pb-3 font-medium">Código</th>
                <th className="pb-3 font-medium">Medicamento</th>
                <th className="pb-3 font-medium">Caducidad (FEFO)</th>
                <th className="pb-3 font-medium">Stock</th>
                <th className="pb-3 font-medium">Estado Calidad</th>
              </tr>
            </thead>
            <tbody>
              {ordenadosFEFO.map((lote) => {
                const estado = estadoDeLote(lote.codigo);
                return (
                  <tr key={lote.codigo} className="border-b border-gray-50">
                    <td className="py-3 font-mono font-bold text-[#194034]">{lote.codigo}</td>
                    <td className="py-3 text-slate-700 font-medium">{lote.medicamento}</td>
                    <td className="py-3 font-mono text-slate-600">{lote.caducidad}</td>
                    <td className="py-3 text-slate-500">
                      {lote.blisteres} blís. × {lote.pastillas} past.
                    </td>
                    <td className="py-3">
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                          estado === 'Aprobado'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : estado === 'Rechazado'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-slate-50 text-slate-500 border-gray-200'
                        }`}
                      >
                        {estado}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Vista integrada de Auditoría aislada por farmacéutica / entidad
function AuditoriaView() {
  const { session } = useAuth();
  const { auditoria } = useData();

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-base font-bold text-[#194034]">
            Registro de Auditoría — {session.empresa}
          </h3>
          <p className="text-xs text-slate-400">
            Eventos críticos y autorizaciones con contraseña exclusivos de {session.empresa}
          </p>
        </div>
        <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg">
          {auditoria.length} evento(s)
        </span>
      </div>

      {auditoria.length === 0 ? (
        <div className="text-center py-10 text-slate-400 text-xs border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
          Todavía no existen eventos de auditoría registrados para {session.empresa}.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-gray-400 uppercase tracking-widest border-b border-gray-100">
                <th className="pb-3 font-medium">Fecha</th>
                <th className="pb-3 font-medium">Tipo</th>
                <th className="pb-3 font-medium">Lote</th>
                <th className="pb-3 font-medium">Operador</th>
                <th className="pb-3 font-medium">Decisión</th>
                <th className="pb-3 font-medium">Justificación</th>
              </tr>
            </thead>
            <tbody>
              {auditoria.map((ev) => (
                <tr key={ev.id} className="border-b border-gray-50">
                  <td className="py-3 font-mono text-gray-400">
                    {new Date(ev.fecha).toLocaleString('es-EC', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </td>
                  <td className="py-3 font-mono font-semibold text-slate-600">{ev.tipo}</td>
                  <td className="py-3 font-mono font-bold text-[#194034]">{ev.loteCodigo}</td>
                  <td className="py-3 text-slate-700">{ev.operador}</td>
                  <td className="py-3 font-semibold text-slate-700">{ev.decisionFinal}</td>
                  <td className="py-3 text-slate-500">{ev.justificacion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Dashboard() {
  const { session, logout } = useAuth();
  const menuItems = getMenuPorRol(session.rol);
  const [activeTab, setActiveTab] = useState(() => getVistaInicialPorRol(session.rol));

  useEffect(() => {
    setActiveTab(getVistaInicialPorRol(session.rol));
  }, [session.id_usuario, session.rol, session.tenantId]);

  const puedeVerLotes = session.rol === 'SISTEMA_LOTES';
  const puedeVerCalidad = session.rol === 'CONTROL_CALIDAD';
  const puedeVerBodega = session.rol === 'BODEGA';
  const puedeVerAuditoria = session.rol === 'AUDITOR';

  return (
    <div className="flex h-screen bg-surface font-sans text-slate-800">
      <aside className="w-64 bg-pharma-800 text-white flex flex-col justify-between shrink-0 shadow-2xl">
        <div>
          <div className="p-8 pb-6">
            <h1 className="text-3xl font-serif tracking-tight text-white">PharmaTraceAI</h1>
            <div className="flex items-center gap-2 mt-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></div>
              <p className="text-[9px] text-emerald-200/80 tracking-[0.25em] uppercase font-semibold">
                Empresa: {session.empresa}
              </p>
            </div>
          </div>

          <nav className="mt-4 px-4 space-y-1.5">
            {menuItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm rounded-xl transition-all ${
                    isActive
                      ? 'bg-white text-pharma-800 font-semibold shadow-soft'
                      : 'text-gray-300 hover:bg-white/10 hover:text-white font-medium'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.id}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6 mx-4 mb-4 rounded-2xl bg-white/5 border border-white/10">
          <p className="text-sm font-semibold text-white mb-0.5 truncate">{session.nombre}</p>
          <p className="text-[10px] text-emerald-300 font-mono mb-4 tracking-wider">{session.rol}</p>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors w-full"
          >
            <LogOut className="w-4 h-4" /> Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-12 bg-[#f8f9fa]">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex justify-between items-end mb-10 border-b border-gray-200 pb-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-[9px] font-bold uppercase tracking-widest rounded-md border border-emerald-200/50 inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" /> BÓVEDA CIFRADA: {session.empresa}
                </span>
                <span className="text-[10px] font-mono text-slate-400 bg-white px-2 py-1 rounded-md border border-gray-200">
                  TKN: {session.intervalToken}
                </span>
              </div>
              <h2 className="text-4xl font-serif text-pharma-800 tracking-tight">{activeTab}</h2>
            </div>
          </div>

          {activeTab === 'Panel Principal' && <PanelPrincipalView />}
          {activeTab === 'Gestión de Lotes' && puedeVerLotes && <LotesView />}
          {activeTab === 'Inspección Visual IA' && puedeVerCalidad && <InspeccionIAView />}
          {activeTab === 'Bodega FEFO' && puedeVerBodega && <BodegaFefoView />}
          {activeTab === 'Auditoría' && puedeVerAuditoria && <AuditoriaView />}
        </div>
      </main>
    </div>
  );
}

function AuthConsumer() {
  const { session } = useAuth();
  return session ? <Dashboard /> : <LoginView />;
}

export default function AppContainer() {
  return (
    <AuthProvider>
      <DataProvider>
        <AuthConsumer />
      </DataProvider>
    </AuthProvider>
  );
}