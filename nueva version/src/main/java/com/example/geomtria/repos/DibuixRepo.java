package com.example.geomtria.repos;


import com.example.geomtria.models.Dibuix;
import org.springframework.stereotype.Repository;
import java.util.*;
import com.example.geomtria.models.DibuixVersio;
import com.example.geomtria.models.Figura;

@Repository
public interface DibuixRepo {

    void save(Dibuix dibuix);

    Dibuix findById(Long id);

    List<Dibuix> findByUsernamePropietari(String username);

    List<Dibuix> findAll();

    void deleteById(Long id, String username);

    List<DibuixVersio> findVersionsByDibuixId(Long dibuixId);

    List<Figura> findFiguresByVersion(Long dibuixId, Long versioId);

    List<Dibuix> findAllPapeleraByUsernamePropietari(String username);

    void restaurarDibuixById(Long id);

    void finalDeleteById(Long id, String username);

    Dibuix findDibuixPapelera(Long id, String username);

    List<Dibuix> findCompartits(String username);
}
