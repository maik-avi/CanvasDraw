package com.example.geomtria.controllers;

import com.example.geomtria.models.Dibuix;
import com.example.geomtria.services.DibuixService;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

@Controller
public class PapeleraController {

    @Autowired
    DibuixService dibuixService;

    @GetMapping("/papelera")
    public String papelera(HttpSession session, Model model) {
        if (session.getAttribute("username") == null) {
            return "redirect:/login";
        }

        String username = (String) session.getAttribute("username");
        model.addAttribute("dibuixosPapelera", dibuixService.llistaCompletaPapelera(username));
        return "papelera";
    }

    @PostMapping("/papelera/{id}/recuperarDibuix")
    public String recuperarDibuix(@PathVariable("id") Long id, HttpSession session) {
        if (session.getAttribute("username") == null) {
            return "redirect:/login";
        }

        String username = (String) session.getAttribute("username");

        dibuixService.truerePapelera(id, username);

        return "redirect:/papelera";
    }

    @PostMapping("/papelera/{id}/eliminarPermanentment")
    public String eliminarPermanentment(@PathVariable("id") Long id, HttpSession session) {
        if (session.getAttribute("username") == null) {
            return "redirect:/login";
        }

        String username = (String) session.getAttribute("username");

        dibuixService.eliminarDefinitiu(id, username);

        return "redirect:/papelera";
    }
}
