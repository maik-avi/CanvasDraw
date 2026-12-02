package com.example.geomtria.repos;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PermisRepoImpl implements PermisRepo {

    private final JdbcTemplate jdbcTemplate;

    public PermisRepoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void save(Long dibuixId, String username, String permis) {
        jdbcTemplate.update(
                """
                    INSERT INTO dibuix_permis (dibuix_id, permis)
                    VALUES (?, ?, ?)
                    ON DUPLICATE KEY UPDATE permis = ?
                    """,
                    dibuixId,
                username,
                permis,
                permis
        );
    }

    @Override
    public String findPermis(Long dibuixId, String username) {
        try {
            return jdbcTemplate.queryForObject(
                    """
                        SELECT permis
                        FROM dibuix_permis
                        WHERE dibuix_id = ? AND username = ?
                        """,
                        String.class,
                        dibuixId,
                        username
            );
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    @Override
    public void delete(Long dibuixId, String username) {
        jdbcTemplate.update(
                """
                    DELETE FROM dibuix_permis
                    WHERE dibuix_id = ? AND username = ?
                    """,
                    dibuixId,
                    username
        );
    }

}
