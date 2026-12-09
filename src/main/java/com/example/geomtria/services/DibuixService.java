package com.example.geomtria.services;

import com.example.geomtria.dto.DibuixPublic;
import com.example.geomtria.models.Dibuix;
import com.example.geomtria.models.DibuixVersio;
import com.example.geomtria.models.Figura;
import com.example.geomtria.models.User;
import com.example.geomtria.repos.DibuixRepo;
import com.example.geomtria.repos.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class DibuixService {

    @Autowired
    private DibuixRepo dibuixRepo;

    @Autowired
    private UserRepo userRepo;

    @Autowired
    private PermisService permisService;

    public Dibuix crearDibuix(String nom, String username, int amplada, int alcada) {

        permisService.comprovarSessio(username);

        if (amplada <= 0 || alcada <= 0) {
            throw new IllegalArgumentException("Els parametres han de ser positius");
        }

        String nomFinal = nom;

        if (nomFinal == null || nomFinal.isBlank()) {
            nomFinal = UUID.randomUUID().toString().substring(0, 8);
        }

        Dibuix dibuix = new Dibuix(
                nomFinal, username, amplada, alcada
        );

        dibuixRepo.save(dibuix);

        return dibuix;
    }

    public List<Dibuix> llistaPersonals(String username) {
        permisService.comprovarSessio(username);

        return dibuixRepo.findByUsernamePropietari(username);
    }

    public List<DibuixPublic> llistaPublica() {
        List<DibuixPublic> resultat = new ArrayList<>();

        for (Dibuix dibuix : dibuixRepo.findAll()) {
            if (!dibuix.isMostrar()) {
                continue;
            }

            String username = dibuix.getUsernamePropietari();
            User user = userRepo.findByUsername(username);

            String nomUsuari = user != null ? user.getName() : username;

            resultat.add(new DibuixPublic(dibuix, nomUsuari));
        }

        return resultat;
    }

    public Dibuix cercarPerId(Long id) {
        return dibuixRepo.findById(id);
    }

    public void desarFigures(Dibuix dibuix, List<Figura> figures, boolean mostrar) {
        dibuix.setFigures(figures);
        dibuix.setMostrar(mostrar);
        dibuix.setDataModificacio(LocalDateTime.now());

        dibuixRepo.save(dibuix);
    }

    public void eliminarDibuix(Long id, String username) {
        permisService.comprovarEscriptura(id, username);

        dibuixRepo.deleteById(id, username);
    }

    public void eliminarDefinitiu(Long id, String username) {
        comprovarDibuixPapelera(id, username);

        dibuixRepo.finalDeleteById(id, username);
    }

    public void truerePapelera(Long id, String username) {
        comprovarDibuixPapelera(id, username);

        dibuixRepo.restaurarDibuixById(id);
    }

    public List<Dibuix> llistaCompletaPapelera(String username) {
        permisService.comprovarSessio(username);

        return dibuixRepo.findAllPapeleraByUsernamePropietari(username);
    }

    public List<DibuixVersio> llistarVersions(Long dibuixId) {
        return dibuixRepo.findVersionsByDibuixId(dibuixId);
    }

    public List<Figura> carregarFiguresVersio(Long dibuixId, Long versioId) {

        List<Figura> figures = dibuixRepo.findFiguresByVersion(dibuixId, versioId);

        if (figures == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }

        return figures;
    }

    public Dibuix copiarDibuix(Long dibuixId, Long versioId, String username) {

        Dibuix original = permisService.comprovarLectura(dibuixId, username);

        List<Figura> figures;

        if (versioId == null) {
            figures = original.getFigures();
        } else {
            figures = carregarFiguresVersio(dibuixId, versioId);
        }

        String nomCopia = original.getNom();

        Dibuix copia = new Dibuix(nomCopia + " (copia)", username, original.getAmplada(), original.getAlcada());

        copia.setFigures(figures);
        copia.setMostrar(false);

        dibuixRepo.save(copia);

        return copia;
    }

    @Transactional
    public void recuperarDibuix(Long dibuixId, Long versioId, String username) {

        Dibuix dibuix = permisService.comprovarEscriptura(dibuixId, username);

        List<Figura> figures = carregarFiguresVersio(dibuixId, versioId);

        desarFigures(dibuix, figures, dibuix.isMostrar());
    }

    public List<Dibuix> llistarCompartitsAmbMi(String username) {
        permisService.comprovarSessio(username);

        return dibuixRepo.findCompartits(username);
    }

    private Dibuix comprovarDibuixPapelera(Long id, String username) {

        permisService.comprovarSessio(username);

        Dibuix dibuix = dibuixRepo.findDibuixPapelera(id, username);

        if (dibuix == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }

        if (!username.equals(dibuix.getUsernamePropietari())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        return dibuix;
    }
}