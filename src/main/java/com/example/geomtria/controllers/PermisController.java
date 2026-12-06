package com.example.geomtria.controllers;


import com.example.geomtria.services.PermisService;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.Map;

@Controller
public class PermisController {

    @Autowired
    PermisService permisService;


    @PostMapping("/permisos/{id}/guardarPermis")
    public String guardarPermis(@PathVariable("id") Long id, @RequestParam Map<String, String> parametres, HttpSession session) {

        String username = (String) session.getAttribute("username");

        if (username == null) {
            return "redirect:/login";
        }

        for (Map.Entry<String, String> entrada : parametres.entrySet()) {
            String nomCamp = entrada.getKey();
            String permis = entrada.getValue();

            if (!nomCamp.startsWith("permis_")) {
                continue;
            }

            String destinatari = nomCamp.substring("permis_".length());

            if ("CAP".equals(permis)) {
                permisService.retirarPermis(id, username,destinatari);
            } else {
                permisService.compartir(id, username, destinatari, permis);
            }
        }

        return "redirect:/dibuixos/" + id + "/veureDibuix";
    }
}
