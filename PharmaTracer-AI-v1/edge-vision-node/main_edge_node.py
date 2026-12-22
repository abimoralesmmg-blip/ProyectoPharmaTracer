import cv2
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from ultralytics import YOLO
import time

# configuracion del servidor flask
app = Flask(__name__)
CORS(app)

# carga del modelo entrenado
print("Cargando modelo YOLOv8...")
try:
    model = YOLO("weights/best.onnx", task="detect")
    print("Modelo cargado correctamente")
except Exception as e:
    print(f"Error cargando el modelo: {e}")

# clases que cuentan como defecto
DEFECTOS_CRITICOS = [
    "blister_vacio",
    "pastilla_rota",
    "caja_aplastada",
    "sello_alterado",
    "lote_ilegible"
]

# ruta para recibir imagen y devolver detecciones
@app.route('/api/analizar', methods=['POST'])
def analizar_imagen():
    if 'imagen' not in request.files:
        return jsonify({"error": "No se envió ninguna imagen"}), 400

    file = request.files['imagen']
    npimg = np.frombuffer(file.read(), np.uint8)
    img = cv2.imdecode(npimg, cv2.IMREAD_COLOR)
    h, w = img.shape[:2]

    start_time = time.time()
    resultados = model(img, conf=0.45)
    tiempo_ms = round((time.time() - start_time) * 1000, 2)

    detecciones = []
    veredicto = "OK"

    for r in resultados:
        for box in r.boxes:
            clase_id = int(box.cls[0])
            confianza = float(box.conf[0])
            nombre_clase = model.names[clase_id]
            x1, y1, x2, y2 = box.xyxy[0].tolist()

            if nombre_clase in DEFECTOS_CRITICOS:
                estado = "ERROR"
                veredicto = "FALLA"
            else:
                estado = "OK"

            detecciones.append({
                "clase": nombre_clase,
                "confianza": round(confianza, 4),
                "estado": estado,
                "caja": {
                    "x1": x1 / w,
                    "y1": y1 / h,
                    "x2": x2 / w,
                    "y2": y2 / h
                }
            })

    respuesta = {
        "veredicto": veredicto,
        "unidades_analizadas": len(detecciones) if len(detecciones) > 0 else 1,
        "unidades_correctas": sum(1 for d in detecciones if d["estado"] == "OK"),
        "unidades_defectuosas": sum(1 for d in detecciones if d["estado"] == "ERROR"),
        "tiempo_inferencia_ms": tiempo_ms,
        "detecciones": detecciones
    }

    return jsonify(respuesta)

# arranque del servidor local
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)