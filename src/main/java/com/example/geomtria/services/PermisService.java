package com.example.geomtria.services;

import com.example.geomtria.models.Dibuix;
import com.example.geomtria.models.User;
import com.example.geomtria.repos.DibuixRepo;
import com.example.geomtria.repos.PermisRepo;
import com.example.geomtria.repos.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class PermisService {

    @Autowired
    private PermisRepo permisRepo;

    @Autowired
    private DibuixRepo dibuixRepo;

    @Autowired
    private UserRepo userRepo;

    public boolean potVeure(Dibuix dibuix, String username) {
        if (dibuix == null || username == null) {
            return false;
        }

        if (username.equals(dibuix.getUsernamePropietari())) {
            return true;
        }

        if (dibuix.isMostrar()) {
            return true;
        }

        String permis = permisRepo.findPermis(dibuix.getId(), username);

        return "LECTURA".equals(permis) || "ESCRIPTURA".equals(permis);
    }

    public boolean potEditar(Dibuix dibuix, String username) {
        if (dibuix == null || username == null) {
            return false;
        }

        if (username.equals(dibuix.getUsernamePropietari())) {
            return true;
        }

        String permis = permisRepo.findPermis(dibuix.getId(), username);

        return "ESCRIPTURA".equals(permis);
    }

    public void compartir(Long dibuixId, String propietari, String destinatari, String permis) {

        comprovarPropietari(dibuixId, propietari);

        if (!"LECTURA".equals(permis) && !"ESCRIPTURA".equals(permis)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Permis no valid");
        }

        if (destinatari == null || userRepo.findByUsername(destinatari) == null) {

            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L'usuari no existeix");
        }

        if (propietari.equals(destinatari)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El propietari ja te tots els permisos");
        }

        permisRepo.save(dibuixId, destinatari, permis);
    }

    public void retirarPermis(Long dibuixId, String propietari, String destinatari) {

        comprovarPropietari(dibuixId, propietari);

        permisRepo.delete(dibuixId, destinatari);
    }

    public List<User> usuarisDisponibles(Long dibuixId, String propietari) {

        comprovarPropietari(dibuixId, propietari);

        return userRepo.findAll().stream()
                .filter(user -> !propietari.equals(user.getUsername())).toList();
    }

    public Map<String, String> permisosActuals(Long dibuixId, String propietari) {

        Map<String, String> permisos = new HashMap<>();

        for (User user : usuarisDisponibles(dibuixId, propietari)) {
            String permis = permisRepo.findPermis(dibuixId, user.getUsername());

            permisos.put(user.getUsername(), permis == null ? "CAP" : permis);
        }

        return permisos;
    }

    public void comprovarSessio(String username) {
        if (username == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
    }

    public Dibuix obtenirDibuixOError(Long dibuixId) {
        Dibuix dibuix = dibuixRepo.findById(dibuixId);

        if (dibuix == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }

        return dibuix;
    }

    public Dibuix comprovarPropietari(Long dibuixId, String username) {

        comprovarSessio(username);

        Dibuix dibuix = obtenirDibuixOError(dibuixId);

        if (!username.equals(dibuix.getUsernamePropietari())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        return dibuix;
    }

    public Dibuix comprovarEscriptura(Long dibuixId, String username) {

        comprovarSessio(username);

        Dibuix dibuix = obtenirDibuixOError(dibuixId);

        if (!potEditar(dibuix, username)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        return dibuix;
    }

    public Dibuix comprovarLectura(Long dibuixId, String username) {

        comprovarSessio(username);

        Dibuix dibuix = obtenirDibuixOError(dibuixId);

        if (!potVeure(dibuix, username)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return dibuix;
    }
}