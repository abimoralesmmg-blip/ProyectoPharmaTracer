package com.pharmatrace.backend.repository;

import com.pharmatrace.backend.model.LoteProduccion;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LoteRepository extends JpaRepository<LoteProduccion, UUID> {
}