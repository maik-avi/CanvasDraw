package com.example.geomtria.controllers;

import com.example.geomtria.models.Dibuix;
import com.example.geomtria.services.DibuixService;
import com.example.geomtria.services.PermisService;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.server.ResponseStatusException;

@Controller
public class VeureDibuixController {

    private final DibuixService dibuixService;

    @Autowired
    PermisService permisService;

    public VeureDibuixController(DibuixService dibuixService) {
        this.dibuixService = dibuixService;
    }

    @GetMapping("/dibuixos/{id}/veureDibuix")
    public String veureDibuix(
            @PathVariable("id") Long id,
            @RequestParam(name = "versio", required = false) Long versioId,
            HttpSession session,
            Model model) {

        String username = (String) session.getAttribute("username");

        if (username == null) {
            return "redirect:/login";
        }

        Dibuix dibuix = dibuixService.cercarPerId(id);

        if (dibuix == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }

        boolean propietari = username.equals(dibuix.getUsernamePropietari());

        if (!permisService.potVeure(dibuix, username)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }

        model.addAttribute(
                "versions", dibuixService.llistarVersions(id)
        );

        if (versioId != null) {
            dibuix.setFigures(
                    dibuixService.carregarFiguresVersio(id, versioId)
            );
        }

        model.addAttribute("dibuix", dibuix);
        model.addAttribute("nomUsuari", dibuix.getUsernamePropietari());
        model.addAttribute("versioSeleccionada", versioId);
        model.addAttribute("propietari", propietari);

        if (propietari) {
            model.addAttribute(
                    "llistaUsuaris",
                    permisService.usuarisDisponibles(id, username)
            );

            model.addAttribute(
                    "permisosActuals",
                    permisService.permisosActuals(id, username)
            );
        }
        model.addAttribute(
                "potEditar",
                permisService.potEditar(dibuix, username)
        );

        return "veureDibuix";
    }
}