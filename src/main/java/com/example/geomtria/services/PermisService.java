package com.example.geomtria.services;


import com.example.geomtria.models.User;
import com.example.geomtria.repos.PermisRepo;
import com.example.geomtria.repos.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class PermisService {

    @Autowired
    PermisRepo permisRepo;

    @Autowired
    UserRepo userRepo;


}
