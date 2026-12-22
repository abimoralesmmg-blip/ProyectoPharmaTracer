import cv2
import time
import requests
import json
from ultralytics import YOLO

# --- CONFIGURACIÓN DE CONEXIÓN CLOUD ---
BACKEND_API_URL = "https://api.pharmatrace.com/api/v1/telemetry/inspeccion"
LOTE_ACTIVO = "L 48226 E"  # Lote que se está analizando en la banda

# 1. Cargar el modelo ONNX optimizado
model = YOLO("weights/best.onnx", task="detect")

# 2. Inicializar video de la banda transportadora
cap = cv2.VideoCapture(0) # 0 para webcam o ruta de video de prueba

if not cap.isOpened():
    print("Error al abrir la fuente de video de la banda.")
    exit()

print(f" Nodo Edge Activo - Inspeccionando lote: {LOTE_ACTIVO}")

secuencia_unidad = 0

while cap.isOpened():
    ret, frame = cap.read()
    if not ret:
        break

    start_time = time.time()
    results = model(frame, imgsz=640, conf=0.5, verbose=False)
    inference_time = (time.time() - start_time) * 1000

    defectos_en_fotograma = []
    veredicto_frame = "BUENO"

    for r in results:
        for box in r.boxes:
            cls_id = int(box.cls[0])
            conf = float(box.conf[0])
            class_name = model.names[cls_id]
            x1, y1, x2, y2 = map(int, box.xyxy[0])

            # Taxonomía de errores en planta
            clases_error = ['blister_vacio', 'pastilla_rota', 'caja_aplastada', 'sello_alterado', 'lote_legible']
            es_error = class_name in clases_error

            if es_error:
                veredicto_frame = "CON_ERROR"
                defectos_en_fotograma.append({
                    "tipoAnomalia": class_name,
                    "confianza": round(conf, 3),
                    "x": x1, "y": y1
                })

            color = (0, 0, 255) if es_error else (0, 255, 0)
            cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
            cv2.putText(frame, f"{class_name} {conf:.2f}", (x1, y1 - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

    # Si detectó unidades en el fotograma, enviamos telemetría automáticamente al Cloud
    if len(r.boxes) > 0:
        secuencia_unidad += 1
        
        # Estructura del Payload JSON (Tarea IA-07)
        payload = {
            "codigoLoteUnico": LOTE_ACTIVO,
            "unidadSecuencia": secuencia_unidad,
            "timestampUtc": int(time.time() * 1000),
            "veredictoIa": veredicto_frame,
            "defectos": defectos_en_fotograma,
            "latenciaInferenciaMs": round(inference_time, 2)
        }
        
        headers = {
            "Content-Type": "application/json",
            "X-Interval-Token": "TKN-HASH-VPN-15S"
        }

        # Envío asíncrono o controlado al backend para no congelar el video
        try:
            requests.post(BACKEND_API_URL, data=json.dumps(payload), headers=headers, timeout=0.5)
        except:
            pass # Evita que un corte de red detenga la inspección física en la banda

    cv2.imshow("PharmaTrace AI - Control de Calidad Edge (V1)", frame)

    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()