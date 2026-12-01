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

    void deleteById(Long id);

    List<DibuixVersio> findVersionsByDibuixId(Long dibuixId);

    List<Figura> findFiguresByVersion(Long dibuixId, Long versioId);
}
