package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.CajaGeneral;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CajaGeneralRepository extends JpaRepository<CajaGeneral, Integer> {

}
