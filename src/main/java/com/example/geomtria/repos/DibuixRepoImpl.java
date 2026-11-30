package com.example.geomtria.repos;

import com.example.geomtria.models.Dibuix;
import com.example.geomtria.models.Figura;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.transaction.annotation.Transactional;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.*;

@Repository
public class DibuixRepoImpl implements DibuixRepo{

    private final JdbcTemplate jdbcTemplate;
    private final JsonMapper jsonMapper;

    public DibuixRepoImpl(JdbcTemplate jdbcTemplate, JsonMapper jsonMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.jsonMapper = jsonMapper;
    }

    @Override
    public void save(Dibuix dibuix) {

        String figuresJson = jsonMapper.writeValueAsString(dibuix.getFigures());

        if (dibuix.getId() == null) {
            String sql = """
                    INSERT INTO dibuix (nom, username_propietari, data_creacio,
                     data_modificacio, amplada, alcada, mostrar, figures)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?) """;
            KeyHolder keyHolder = new GeneratedKeyHolder();

            jdbcTemplate.update(connection -> {
                PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
                ps.setString(1, dibuix.getNom());
                ps.setString(2, dibuix.getUsernamePropietari());
                ps.setTimestamp(3, Timestamp.valueOf(dibuix.getDataCreacio()));
                ps.setTimestamp(4, Timestamp.valueOf(dibuix.getDataModificacio()));
                ps.setInt(5, dibuix.getAmplada());
                ps.setInt(6, dibuix.getAlcada());
                ps.setBoolean(7, dibuix.isMostrar());
                ps.setString(8, figuresJson);

                return ps;
            }, keyHolder);

            Number id = keyHolder.getKey();

            if (id == null) {
                throw new IllegalStateException(
                        "No se ha podido obtener el ID del dibujo"
                );
            }

            dibuix.setId(id.longValue());
        }  else {
            String sql = """
                    UPDATE dibuix
                    SET nom = ?, username_propietari = ?, data_creacio = ?,
                        data_modificacio = ?, amplada = ?, alcada = ?,
                        mostrar = ?, figures = ?
                    WHERE id = ?
                    """;

            jdbcTemplate.update(
                    sql,
                    dibuix.getNom(),
                    dibuix.getUsernamePropietari(),
                    Timestamp.valueOf(dibuix.getDataCreacio()),
                    Timestamp.valueOf(dibuix.getDataModificacio()),
                    dibuix.getAmplada(),
                    dibuix.getAlcada(),
                    dibuix.isMostrar(),
                    figuresJson,
                    dibuix.getId()
            );
        }
    }

    @Override
    public Dibuix findById(Long id) {
        try {
            return jdbcTemplate.queryForObject(
                    "SELECT * FROM dibuix WHERE id = ?",
                    this::mapDibuix,
                    id
            );
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    @Override
    public List<Dibuix> findByUsernamePropietari(String username) {
        return jdbcTemplate.query(
                """
                SELECT * FROM dibuix
                WHERE username_propietari = ?
                ORDER BY data_modificacio DESC, id DESC
                """,
                this::mapDibuix,
                username
        );
    }

    @Override
    public List<Dibuix> findAll() {
        return  jdbcTemplate.query(
                "SELECT * FROM dibuix ORDER BY data_modificacio DESC, id DESC",
                this::mapDibuix
        );
    }

    @Override
    public void deleteById(Long id) {
        jdbcTemplate.update(
                "DELETE FROM dibuix WHERE id = ?",
                id
        );
    }

    private Dibuix mapDibuix(ResultSet rs, int rowNum) throws SQLException {
        Dibuix dibuix = new Dibuix(
                rs.getString("nom"),
                rs.getString("username_propietari"),
                rs.getInt("amplada"),
                rs.getInt("alcada")
        );

        dibuix.setId(rs.getLong("id"));

        dibuix.setDataCreacio(
                rs.getTimestamp("data_creacio").toLocalDateTime()
        );

        dibuix.setDataModificacio(
                rs.getTimestamp("data_modificacio").toLocalDateTime()
        );

        dibuix.setMostrar(rs.getBoolean("mostrar"));

        List<Figura> figures = jsonMapper.readValue(
                rs.getString("figures"),
                new TypeReference<List<Figura>>() {}
        );

        dibuix.setFigures(figures);

        return dibuix;
    }
}
