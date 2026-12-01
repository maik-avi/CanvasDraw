package com.example.geomtria.controllers;

import com.example.geomtria.models.Dibuix;
import com.example.geomtria.services.DibuixService;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
public class RecuperarVersioController {

    @Autowired
    DibuixService dibuixService;

    @PostMapping("/dibuixos/{id}/recuperarVersio")
    public String recuperarVersio(@PathVariable("id") Long id, @RequestParam(name = "versio", required = false) Long versioId,
                                  HttpSession session) {

        String username = (String) session.getAttribute("username");

        if (username == null) {
            return "redirect:/login";
        }

        dibuixService.recuperarDibuix(id, versioId, username);

        return "redirect:/dibuixos/" + id + "/veureDibuix";
    }
}
