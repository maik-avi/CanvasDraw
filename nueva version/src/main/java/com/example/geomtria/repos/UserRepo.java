package com.example.geomtria.repos;

import com.example.geomtria.models.User;
import org.springframework.stereotype.Repository;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Repository
public interface UserRepo {

    public void save(User user);

    User findByUsername(String username);

    List<User> findAll();
}
