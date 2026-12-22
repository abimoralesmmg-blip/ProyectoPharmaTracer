import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Image as ImageIcon,
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle2,
  ScanLine,
  XCircle,
  FileImage,
  Video,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';

// palabras clave para identificar defectos
const DEFECTOS_CLAVE = ['vacio', 'roto', 'aplastada', 'alterado', 'ilegible', 'pastilla_rota', 'defecto'];

function esDefecto(clase = '') {
  const c = clase.toLowerCase();
  return DEFECTOS_CLAVE.some((palabra) => c.includes(palabra));
}

export default function InspeccionIAView() {
  const { session, validarPasswordActual } = useAuth();
  const { lotes, registrarInspeccion } = useData();

  // estados principales de la inspeccion
  const [codigoLote, setCodigoLote] = useState(lotes[0]?.codigo || '');
  const [imagenSeleccionada, setImagenSeleccionada] = useState(null);
  const [imagenArchivo, setImagenArchivo] = useState(null);
  const [detecciones, setDetecciones] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [estadisticas, setEstadisticas] = useState({ tiempo: 0, objetos: 0 });
  const [error, setError] = useState('');
  const [registrado, setRegistrado] = useState(false);
  const [dictamenFinal, setDictamenFinal] = useState(null);

  // estados del modal de autorizacion
  const [mostrarModalAuth, setMostrarModalAuth] = useState(false);
  const [claveSupervisor, setClaveSupervisor] = useState('');
  const [justificacion, setJustificacion] = useState('');
  const [errorModal, setErrorModal] = useState('');

  // referencias de camara y archivos
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // sincronizar lote seleccionado si cambia la lista
  useEffect(() => {
    if (lotes.length === 0) {
      setCodigoLote('');
      return;
    }
    const existe = lotes.some((l) => l.codigo === codigoLote);
    if (!existe) setCodigoLote(lotes[0].codigo);
  }, [lotes, codigoLote]);

  // apagar camara al salir de la vista
  useEffect(() => {
    return () => detenerCamara();
  }, []);

  const loteActual = lotes.find((l) => l.codigo === codigoLote) || null;

  // encendido de camara
  const iniciarCamara = async () => {
    setError('');
    setRegistrado(false);
    setDictamenFinal(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (videoRef.current) videoRef.current.srcObject = stream;
      setIsCameraActive(true);
      setImagenSeleccionada(null);
      setImagenArchivo(null);
      setDetecciones([]);
      setEstadisticas({ tiempo: 0, objetos: 0 });
    } catch {
      setError('No se pudo acceder a la cámara. Revisa los permisos del navegador.');
    }
  };

  // apagado de camara
  const detenerCamara = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((track) => track.stop());
    }
    setIsCameraActive(false);
  };

  // captura de foto desde video
  const capturarFoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;
    ctx.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);

    canvasRef.current.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], 'captura_linea.jpg', { type: 'image/jpeg' });
        setImagenArchivo(file);
        setImagenSeleccionada(URL.createObjectURL(file));
        setDetecciones([]);
        setEstadisticas({ tiempo: 0, objetos: 0 });
        setRegistrado(false);
        setDictamenFinal(null);
        detenerCamara();
      },
      'image/jpeg',
      0.9
    );
  };

  // carga de imagen desde archivo
  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    detenerCamara();
    setImagenArchivo(file);
    setImagenSeleccionada(URL.createObjectURL(file));
    setDetecciones([]);
    setEstadisticas({ tiempo: 0, objetos: 0 });
    setRegistrado(false);
    setDictamenFinal(null);
    setError('');
  };

  // envio de imagen al servidor python (puerto 5000)
  const procesarImagenIA = async () => {
    if (!imagenArchivo) return;

    setIsScanning(true);
    setError('');
    setDetecciones([]);
    setRegistrado(false);
    setDictamenFinal(null);

    const inicio = performance.now();

    try {
      const formData = new FormData();
      formData.append('imagen', imagenArchivo);

      const respuesta = await fetch('http://localhost:5000/api/analizar', {
        method: 'POST',
        body: formData,
      });

      if (!respuesta.ok) throw new Error('Servicio no disponible');

      const datos = await respuesta.json();
      const fin = performance.now();
      const lista = datos.detecciones || [];
      const defectos = lista.filter((d) => esDefecto(d.clase)).length;

      setDetecciones(lista);
      setEstadisticas({ tiempo: Math.round(fin - inicio), objetos: defectos });

      if (defectos > 0) {
        setMostrarModalAuth(true);
      }
    } catch {
      setError('No hay conexión con el servidor Python (puerto 5000). Inicia main_edge_node.py.');
    } finally {
      setIsScanning(false);
    }
  };

  const dictamen =
    dictamenFinal ||
    (estadisticas.objetos > 0
      ? 'Rechazado'
      : imagenSeleccionada && detecciones.length > 0
      ? 'Aprobado'
      : 'Pendiente');

  // registro normal cuando no hay defectos
  const handleRegistrarNormal = () => {
    if (dictamen === 'Pendiente' || isScanning || registrado || !loteActual) return;
    if (estadisticas.objetos > 0) {
      setMostrarModalAuth(true);
      return;
    }
    registrarInspeccion({
      loteCodigo: loteActual.codigo,
      medicamento: loteActual.medicamento,
      dictamen: 'Aprobado',
      defectos: 0,
      operador: session.nombre,
      hallazgos: detecciones.map((d) => d.clase),
    });
    setRegistrado(true);
  };

  // validacion de contraseña del usuario y registro en auditoria
  const handleDecisionAutorizacion = (decision) => {
    setErrorModal('');
    if (!validarPasswordActual(claveSupervisor)) {
      setErrorModal('Contraseña incorrecta. Ingresa la contraseña de tu cuenta.');
      return;
    }
    if (decision === 'Aprobado' && !justificacion.trim()) {
      setErrorModal('Para aprobar un lote con defecto detectado debes escribir una justificación.');
      return;
    }

    if (loteActual) {
      registrarInspeccion({
        loteCodigo: loteActual.codigo,
        medicamento: loteActual.medicamento,
        dictamen: decision,
        defectos: estadisticas.objetos,
        operador: session.nombre,
        hallazgos: detecciones.map((d) => d.clase),
        autorizacionExtra: {
          supervisor: session.nombre,
          justificacion: justificacion.trim() || 'Confirmación de rechazo por defecto visual',
        },
      });
      setRegistrado(true);
    }

    setDictamenFinal(decision);
    setMostrarModalAuth(false);
    setClaveSupervisor('');
    setJustificacion('');
  };

  return (
    <div className="relative">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* visor de imagen y camara */}
        <div className="xl:col-span-8 flex flex-col">
          <div className="bg-white p-2 rounded-2xl shadow-soft border border-gray-100 flex justify-between items-center mb-4">
            <div className="flex gap-2 ml-2">
              <span className="bg-pharma-100 text-pharma-800 px-3 py-1 rounded-lg text-[10px] font-bold tracking-widest uppercase flex items-center gap-1.5">
                <div
                  className={`w-1.5 h-1.5 rounded-full ${
                    isScanning ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                  }`}
                ></div>
                {isScanning ? 'Analizando...' : 'YOLOv8 Edge Activo'}
              </span>
              <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-lg text-[10px] font-mono font-medium">
                {estadisticas.tiempo} ms
              </span>
              <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-lg text-[10px] font-mono font-medium">
                {estadisticas.objetos} defectos
              </span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={isCameraActive ? detenerCamara : iniciarCamara}
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
                  isCameraActive
                    ? 'bg-red-100 text-red-700 hover:bg-red-200'
                    : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                }`}
              >
                {isCameraActive ? <XCircle className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                {isCameraActive ? 'Apagar Cámara' : 'Usar Cámara'}
              </button>

              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={fileInputRef}
                onChange={handleImageUpload}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="bg-pharma-800 text-white px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 hover:bg-pharma-900 transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" /> Subir Archivo
              </button>
            </div>
          </div>

          <div className="relative flex-1 bg-slate-900 rounded-2xl overflow-hidden min-h-[500px] shadow-soft border-4 border-white flex items-center justify-center">
            {error && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-600 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 z-50">
                <XCircle className="w-4 h-4" /> {error}
              </div>
            )}

            <video
              ref={videoRef}
              autoPlay
              playsInline
              className={`w-full h-full object-cover transform scale-x-[-1] ${
                isCameraActive ? 'block' : 'hidden'
              }`}
            ></video>
            <canvas ref={canvasRef} className="hidden"></canvas>

            {isCameraActive && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
                <button
                  type="button"
                  onClick={capturarFoto}
                  className="bg-white text-pharma-800 px-6 py-3 rounded-full text-sm font-bold flex items-center gap-2 hover:scale-105 transition-transform shadow-2xl"
                >
                  <Camera className="w-5 h-5" /> Capturar Muestra
                </button>
              </div>
            )}

            {!isCameraActive && !imagenSeleccionada && (
              <div className="text-center text-slate-500 flex flex-col items-center">
                <FileImage className="w-16 h-16 mb-4 opacity-50" />
                <p className="font-serif text-lg">Área de Inspección</p>
                <p className="text-xs">Activa la cámara o sube una imagen del blíster para analizar.</p>
              </div>
            )}

            {!isCameraActive && imagenSeleccionada && (
              <>
                <img
                  src={imagenSeleccionada}
                  alt="Muestra de inspección"
                  className="max-w-full max-h-full object-contain"
                />

                {detecciones.map((det, idx) => {
                  const caja = det.caja || det.box || det.bbox || {};
                  const x1 = caja.x1 || 0;
                  const y1 = caja.y1 || 0;
                  const x2 = caja.x2 || 0;
                  const y2 = caja.y2 || 0;
                  const defectuoso = esDefecto(det.clase);

                  return (
                    <div
                      key={idx}
                      className={`absolute border-2 rounded-lg ${
                        defectuoso
                          ? 'border-red-500 bg-red-500/20 text-red-500'
                          : 'border-emerald-500 bg-emerald-500/20 text-emerald-950'
                      }`}
                      style={{
                        left: `${x1 * 100}%`,
                        top: `${y1 * 100}%`,
                        width: `${(x2 - x1) * 100}%`,
                        height: `${(y2 - y1) * 100}%`,
                      }}
                    >
                      <span
                        className={`absolute -top-6 left-[-2px] text-white text-[10px] font-bold px-2 py-1 rounded-t-md rounded-br-md ${
                          defectuoso ? 'bg-red-500' : 'bg-emerald-500'
                        }`}
                      >
                        {det.clase}
                      </span>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>

        {/* panel lateral de lote, dictamen y detecciones */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          <div className="bg-white p-6 rounded-2xl shadow-soft border border-gray-100">
            <h3 className="text-xs font-bold text-pharma-800 uppercase tracking-widest mb-4 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4" /> Parámetros
            </h3>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">
              Lote Vinculado
            </label>
            <select
              value={codigoLote}
              onChange={(e) => setCodigoLote(e.target.value)}
              disabled={lotes.length === 0}
              className="w-full bg-surface border border-gray-200 rounded-xl py-2.5 px-3 text-sm text-slate-700 focus:outline-none focus:border-pharma-800"
            >
              {lotes.length === 0 ? (
                <option value="">No hay lotes registrados</option>
              ) : (
                lotes.map((l) => (
                  <option key={l.codigo} value={l.codigo}>
                    {l.codigo} - {l.medicamento}
                  </option>
                ))
              )}
            </select>
          </div>

          <div
            className={`p-6 rounded-2xl shadow-soft border relative overflow-hidden ${
              dictamen === 'Rechazado'
                ? 'bg-gradient-to-br from-red-50 to-rose-50 border-red-100'
                : dictamen === 'Aprobado'
                ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-100'
                : 'bg-slate-50 border-gray-100'
            }`}
          >
            {dictamen === 'Rechazado' && (
              <AlertTriangle className="absolute -right-4 -bottom-4 w-32 h-32 text-red-500/10" />
            )}
            {dictamen === 'Aprobado' && (
              <CheckCircle2 className="absolute -right-4 -bottom-4 w-32 h-32 text-emerald-500/10" />
            )}

            <p
              className={`text-[10px] font-bold uppercase tracking-widest mb-2 ${
                dictamen === 'Rechazado'
                  ? 'text-red-500'
                  : dictamen === 'Aprobado'
                  ? 'text-emerald-600'
                  : 'text-slate-400'
              }`}
            >
              Dictamen de Calidad
            </p>
            <h3
              className={`text-4xl font-serif mb-3 tracking-tight ${
                dictamen === 'Rechazado'
                  ? 'text-red-700'
                  : dictamen === 'Aprobado'
                  ? 'text-emerald-700'
                  : 'text-slate-700'
              }`}
            >
              {dictamen}
            </h3>

            {dictamen !== 'Pendiente' && (
              <div
                className={`bg-white/60 rounded-xl p-3 border ${
                  dictamen === 'Rechazado' ? 'border-red-200/50' : 'border-emerald-200/50'
                }`}
              >
                <p
                  className={`text-xs font-medium ${
                    dictamen === 'Rechazado' ? 'text-red-800' : 'text-emerald-800'
                  }`}
                >
                  {estadisticas.objetos} defecto(s) detectados
                  {loteActual ? ` — ${loteActual.codigo} (${loteActual.medicamento})` : ''}
                </p>
              </div>
            )}
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-soft border border-gray-100 flex-1">
            <h3 className="text-xs font-bold text-pharma-800 uppercase tracking-widest mb-4 flex items-center gap-2">
              <ScanLine className="w-4 h-4" /> Detecciones en vivo
            </h3>

            {detecciones.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs font-medium border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                Sin análisis ejecutado aún.
              </div>
            ) : (
              <ul className="space-y-3">
                {detecciones.map((det, i) => {
                  const defectuoso = esDefecto(det.clase);
                  return (
                    <li
                      key={i}
                      className="flex justify-between items-center text-xs p-2.5 rounded-xl bg-surface border border-gray-100"
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-2 h-2 rounded-full ${
                            defectuoso ? 'bg-red-500' : 'bg-emerald-500'
                          }`}
                        ></div>
                        <span className="font-semibold text-slate-700">{det.clase}</span>
                      </div>
                      <span className="font-mono text-slate-500 bg-white px-2 py-1 rounded border border-gray-100">
                        {Math.round((det.confianza || 0.95) * 100)}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {imagenSeleccionada && !isScanning && (
            <button
              type="button"
              onClick={procesarImagenIA}
              className="w-full bg-pharma-800 text-white py-3.5 rounded-xl text-sm font-semibold hover:bg-pharma-900 transition-all"
            >
              Ejecutar Análisis IA
            </button>
          )}

          <button
            type="button"
            disabled={dictamen === 'Pendiente' || isScanning || registrado || !loteActual}
            onClick={handleRegistrarNormal}
            className={`w-full py-3.5 rounded-xl text-sm font-semibold transition-all ${
              dictamen !== 'Pendiente' && !isScanning && !registrado && loteActual
                ? 'bg-slate-800 text-white hover:bg-slate-700 shadow-md'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            {registrado
              ? 'Inspección Guardada en Base de Datos'
              : !loteActual
              ? 'Cree un lote antes de registrar'
              : 'Registrar Inspección'}
          </button>
        </div>
      </div>

      {/* modal de autorizacion por defecto detectado */}
      {mostrarModalAuth && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-red-100 space-y-4">
            <div className="flex items-center gap-3 text-red-700">
              <div className="p-2.5 bg-red-100 rounded-xl">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-serif font-bold">Autorización Requerida</h3>
                <p className="text-xs text-slate-500">Confirma con tu contraseña para registrar en auditoría</p>
              </div>
            </div>

            <div className="bg-red-50/70 border border-red-200 rounded-xl p-3 text-xs space-y-1 text-slate-700">
              <p>
                <strong>Inspector:</strong> {session.nombre} ({session.rol})
              </p>
              <p>
                <strong>Lote:</strong> {loteActual ? `${loteActual.codigo} - ${loteActual.medicamento}` : 'Sin lote'}
              </p>
              <p>
                <strong>Defecto(s):</strong>{' '}
                {detecciones
                  .filter((d) => esDefecto(d.clase))
                  .map((d) => d.clase)
                  .join(', ')}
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
                  value={claveSupervisor}
                  onChange={(e) => setClaveSupervisor(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Justificación (obligatoria si apruebas con defecto)
                </label>
                <textarea
                  rows="2"
                  value={justificacion}
                  onChange={(e) => setJustificacion(e.target.value)}
                  placeholder="Motivo de la decisión..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleDecisionAutorizacion('Rechazado')}
                className="bg-red-600 text-white py-2.5 rounded-xl text-xs font-semibold hover:bg-red-700 transition-colors"
              >
                Confirmar Rechazo
              </button>
              <button
                type="button"
                onClick={() => handleDecisionAutorizacion('Aprobado')}
                className="bg-emerald-700 text-white py-2.5 rounded-xl text-xs font-semibold hover:bg-emerald-800 transition-colors"
              >
                Aprobar con Excepción
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}