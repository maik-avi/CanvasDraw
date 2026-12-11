package com.example.geomtria.repos;

import com.example.geomtria.models.User;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class UserRepoImpl implements UserRepo {

    private final JdbcTemplate jdbcTemplate;

    public UserRepoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void save(User user) {
        jdbcTemplate.update(
                "INSERT INTO usuari (name, username, password) VALUES (?, ?, ?)",
                user.getName(),
                user.getUsername(),
                user.getPassword()
        );
    }

    @Override
    public User findByUsername(String username) {
        try {
            return jdbcTemplate.queryForObject(
                    "SELECT name, username, password FROM usuari WHERE username = ?",
                    (rs, rowNum) -> new User(
                            rs.getString("name"),
                            rs.getString("username"),
                            rs.getString("password")
                    ),
                    username
            );
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    @Override
    public List<User> findAll() {
        return jdbcTemplate.query(
                "SELECT name, username, password FROM usuari ORDER BY username",
                (rs, rowNum) -> new User(
                        rs.getString("name"),
                        rs.getString("username"),
                        rs.getString("password")
                )
        );
    }
}