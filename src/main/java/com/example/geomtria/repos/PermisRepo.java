package com.example.geomtria.repos;

public interface PermisRepo {

    void save(Long dibuixId, String username, String permis);

    String findPermis(Long dibuixId, String username);

    void delete(Long dibuixId, String username);
}
