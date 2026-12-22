import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Package, Search, Plus, Trash2, Calendar, Hash, XCircle, ShieldAlert } from 'lucide-react';

export default function LotesView() {
  const { session, validarPasswordActual } = useAuth();
  const { lotes, inspecciones, crearLote, eliminarLote } = useData();

  // estados del formulario de creacion
  const [busqueda, setBusqueda] = useState('');
  const [medicamento, setMedicamento] = useState('');
  const [caducidad, setCaducidad] = useState('');
  const [blisteres, setBlisteres] = useState('');
  const [pastillas, setPastillas] = useState('');
  const [error, setError] = useState('');

  // estados del modal de confirmacion al eliminar
  const [loteAEliminar, setLoteAEliminar] = useState(null);
  const [claveConfirmacion, setClaveConfirmacion] = useState('');
  const [motivoEliminacion, setMotivoEliminacion] = useState('');
  const [errorModal, setErrorModal] = useState('');

  // creacion de lote
  const handleCrearLote = (e) => {
    e.preventDefault();
    const res = crearLote({
      medicamento,
      caducidad,
      blisteres,
      pastillas,
      creadoPor: session.nombre,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError('');
    setMedicamento('');
    setCaducidad('');
    setBlisteres('');
    setPastillas('');
  };

  // abrir modal de eliminacion
  const abrirModalEliminar = (lote) => {
    setLoteAEliminar(lote);
    setClaveConfirmacion('');
    setMotivoEliminacion('');
    setErrorModal('');
  };

  // confirmar eliminacion con contraseña y guardar en auditoria
  const confirmarEliminacion = (e) => {
    e.preventDefault();
    setErrorModal('');

    if (!validarPasswordActual(claveConfirmacion)) {
      setErrorModal('Contraseña incorrecta. Ingresa la contraseña de tu cuenta.');
      return;
    }

    eliminarLote(loteAEliminar.codigo, {
      operador: session.nombre,
      motivo: motivoEliminacion.trim() || 'Eliminación confirmada por el operador',
    });

    setLoteAEliminar(null);
    setClaveConfirmacion('');
    setMotivoEliminacion('');
  };

  // consultar estado de la ultima inspeccion del lote
  const estadoDeLote = (codigo) => {
    const ultima = inspecciones.find((i) => i.loteCodigo === codigo);
    return ultima ? ultima.dictamen : 'Pendiente';
  };

  const estiloEstado = {
    Aprobado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Rechazado: 'bg-red-50 text-red-700 border-red-200',
    Pendiente: 'bg-slate-50 text-slate-500 border-gray-200',
  };

  // filtro de busqueda
  const lotesFiltrados = lotes.filter(
    (lote) =>
      lote.codigo.toLowerCase().includes(busqueda.toLowerCase()) ||
      lote.medicamento.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="relative">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* formulario de nuevo lote */}
        <div className="lg:col-span-4">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200/60">
            <h3 className="text-sm font-bold text-[#194034] uppercase tracking-widest mb-6 flex items-center gap-2">
              <Plus className="w-4 h-4" /> Generar Nuevo Lote
            </h3>

            <form onSubmit={handleCrearLote} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg flex items-start gap-2">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">
                  Medicamento
                </label>
                <input
                  type="text"
                  required
                  value={medicamento}
                  onChange={(e) => setMedicamento(e.target.value)}
                  placeholder="Ej. Paracetamol 500mg"
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-[#194034]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">
                  Fecha de Caducidad
                </label>
                <input
                  type="date"
                  required
                  value={caducidad}
                  onChange={(e) => setCaducidad(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-[#194034]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">
                    Blísteres
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={blisteres}
                    onChange={(e) => setBlisteres(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-[#194034]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">
                    Pastillas/Blíster
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={pastillas}
                    onChange={(e) => setPastillas(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-[#194034]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-4 bg-[#194034] text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-[#123026] transition-colors shadow-md flex items-center justify-center gap-2"
              >
                <Hash className="w-4 h-4" /> Generar Lote (L XXX26 E)
              </button>
            </form>
          </div>
        </div>

        {/* tabla de lotes */}
        <div className="lg:col-span-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200/60">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-sm font-bold text-[#194034] uppercase tracking-widest flex items-center gap-2">
                <Package className="w-4 h-4" /> Lotes Activos ({lotes.length})
              </h3>

              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar por lote o medicamento..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg py-1.5 pl-9 pr-3 text-xs focus:outline-none focus:border-[#194034]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="text-gray-400 uppercase tracking-widest border-b border-gray-100">
                    <th className="pb-3 font-medium">Código Lote</th>
                    <th className="pb-3 font-medium">Medicamento</th>
                    <th className="pb-3 font-medium">Producción</th>
                    <th className="pb-3 font-medium">Caducidad</th>
                    <th className="pb-3 font-medium">Expedición</th>
                    <th className="pb-3 font-medium text-center">Inspección</th>
                    <th className="pb-3 font-medium text-center">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {lotesFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-gray-500">
                        No hay lotes registrados aún.
                      </td>
                    </tr>
                  ) : (
                    lotesFiltrados.map((lote) => {
                      const estado = estadoDeLote(lote.codigo);
                      return (
                        <tr key={lote.codigo} className="border-b border-gray-50 hover:bg-gray-50/50">
                          <td className="py-3 font-mono font-bold text-[#194034]">{lote.codigo}</td>
                          <td className="py-3 text-gray-700 font-medium">{lote.medicamento}</td>
                          <td className="py-3 text-gray-500">
                            {lote.blisteres} blís. x {lote.pastillas} past.
                          </td>
                          <td className="py-3 text-gray-500 font-mono">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="w-3 h-3" /> {lote.caducidad}
                            </span>
                          </td>
                          <td className="py-3 text-gray-400 font-mono">{lote.fechaExpedicion}</td>
                          <td className="py-3 text-center">
                            <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${estiloEstado[estado]}`}>
                              {estado}
                            </span>
                          </td>
                          <td className="py-3 text-center">
                            <button
                              type="button"
                              onClick={() => abrirModalEliminar(lote)}
                              className="text-gray-400 hover:text-red-500 transition-colors"
                              title="Eliminar Lote"
                            >
                              <Trash2 className="w-4 h-4 mx-auto" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* modal de confirmacion para eliminar lote */}
      {loteAEliminar && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={confirmarEliminacion}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-red-100 space-y-4"
          >
            <div className="flex items-center gap-3 text-red-700">
              <div className="p-2.5 bg-red-100 rounded-xl">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-serif font-bold">Confirmar Eliminación</h3>
                <p className="text-xs text-slate-500">Esta acción quedará registrada en auditoría</p>
              </div>
            </div>

            <div className="bg-red-50/70 border border-red-200 rounded-xl p-3 text-xs space-y-1 text-slate-700">
              <p>
                <strong>Operador:</strong> {session.nombre} ({session.rol})
              </p>
              <p>
                <strong>Lote a eliminar:</strong> {loteAEliminar.codigo} — {loteAEliminar.medicamento}
              </p>
            </div>

            {errorModal && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg">
                {errorModal}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Tu Contraseña de Usuario
                </label>
                <input
                  type="password"
                  required
                  value={claveConfirmacion}
                  onChange={(e) => setClaveConfirmacion(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Motivo de eliminación
                </label>
                <textarea
                  rows="2"
                  value={motivoEliminacion}
                  onChange={(e) => setMotivoEliminacion(e.target.value)}
                  placeholder="Ej. Error de digitación en el lote..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLoteAEliminar(null)}
                className="bg-gray-100 text-slate-700 py-2.5 rounded-xl text-xs font-semibold hover:bg-gray-200 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="bg-red-600 text-white py-2.5 rounded-xl text-xs font-semibold hover:bg-red-700 transition-colors"
              >
                Eliminar Lote
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}