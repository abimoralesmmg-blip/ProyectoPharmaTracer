package com.pharmatrace.backend.model;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "lote_produccion")
public class LoteProduccion {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id_lote", updatable = false, nullable = false)
    private UUID idLote;

    @Column(name = "codigo_lote_unico", length = 50, nullable = false, unique = true)
    private String codigoLoteUnico;

    @Column(name = "id_producto", nullable = false)
    private UUID idProducto;

    @Column(name = "id_usuario_creador", nullable = false)
    private UUID idUsuarioCreador;

    @Column(name = "fecha_expedicion_auto", nullable = false)
    private LocalDate fechaExpedicionAuto;

    @Column(name = "fecha_caducidad_real", nullable = false)
    private LocalDate fechaCaducidadReal;

    @Column(name = "cantidad_blisters_lote", nullable = false)
    private Integer cantidadBlistersLote;

    @Column(name = "pastillas_por_blister", nullable = false)
    private Integer pastillasPorBlister;

    @Column(name = "estado_calidad_lote", length = 30)
    private String estadoCalidadLote;

    @Column(name = "estado_semaforo_fefo", length = 20)
    private String estadoSemaforoFefo;

}