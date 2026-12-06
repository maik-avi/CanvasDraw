package com.example.geomtria.controllers;

import com.example.geomtria.services.DibuixService;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class CompartitsController {

    @Autowired
    DibuixService dibuixService;

    @GetMapping("/compartits")
    public String compartits(HttpSession session, Model model) {
        String username = (String) session.getAttribute("username");

        if (username == null) {
            return "redirect:/login";
        }

        model.addAttribute("dibuixos", dibuixService.llistarCompartitsAmbMi(username));

        return "compartits";
    }
}
