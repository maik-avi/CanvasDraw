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
import com.example.geomtria.models.DibuixVersio;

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
    @Transactional
    public void save(Dibuix dibuix) {

        String figuresJson = jsonMapper.writeValueAsString(dibuix.getFigures());

        if (dibuix.getId() != null) {
            guardarVersionInicialSiFalta(dibuix.getId());
        }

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

        guardarVersion(dibuix, figuresJson);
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
                WHERE username_propietari = ? AND eliminat = FALSE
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
    public void deleteById(Long id, String username) {
        jdbcTemplate.update(
                """
                UPDATE dibuix
                SET eliminat = TRUE
                WHERE id = ?
                  AND eliminat = FALSE
                  AND (
                      username_propietari = ?
                      OR EXISTS (
                          SELECT 1
                          FROM dibuix_permis p
                          WHERE p.dibuix_id = dibuix.id
                            AND p.username = ?
                            AND p.permis = 'ESCRIPTURA'
                      )
                  )
                """,
                id,
                username,
                username
        );
    }

    @Override
    public void restaurarDibuixById(Long id) {
        jdbcTemplate.update(
                "UPDATE dibuix SET eliminat = FALSE WHERE id = ?",
                id
        );
    }

    @Override
    public List<Dibuix> findAllPapeleraByUsernamePropietari(String username) {
        return  jdbcTemplate.query(
                "SELECT * FROM dibuix  WHERE eliminat = TRUE AND username_propietari = ? ORDER BY data_modificacio DESC, id DESC",
                this::mapDibuix,
                username
        );
    }

    @Override
    public void finalDeleteById(Long id, String username) {
        jdbcTemplate.update(
                """
                    DELETE FROM dibuix
                    WHERE id = ?
                        AND username_propietari = ?
                        AND eliminat = TRUE
                    """,
                    id,
                    username
        );
    }

    @Override
    public Dibuix findDibuixPapelera(Long id, String username) {
        try {
            return jdbcTemplate.queryForObject(
                    "SELECT * FROM dibuix WHERE id = ? AND eliminat = TRUE",
                    this::mapDibuix,
                    id
            );
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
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

    private void guardarVersion(Dibuix dibuix, String figuresJson) {
        jdbcTemplate.update(
                """
                INSERT INTO dibuix_versio (dibuix_id, data_versio, figures)
                VALUES (?, ?, ?)""",
                dibuix.getId(),
                Timestamp.valueOf(dibuix.getDataModificacio()),
                figuresJson
        );
    }

    private void guardarVersionInicialSiFalta(Long dibuixId) {
        jdbcTemplate.update(
                """
                    INSERT INTO dibuix_versio (dibuix_id, data_versio, figures)
                    SELECT d.id, d.data_modificacio, d.figures
                    FROM dibuix d
                    WHERE d.id = ?
                        AND NOT EXISTS (
                            SELECT 1
                            FROM dibuix_versio v
                            WHERE v.dibuix_id = d.id)""", dibuixId);
    }

    @Override
    public List<DibuixVersio> findVersionsByDibuixId(Long dibuixId) {
        return jdbcTemplate.query(
                """
                        SELECT id, data_versio
                        FROM dibuix_versio
                        WHERE dibuix_id = ?
                        ORDER BY id DESC
                        """, (rs, rowNum) -> new DibuixVersio(
                                rs.getLong("id"),
                        rs.getTimestamp("data_versio").toLocalDateTime()
                ),
                dibuixId
        );
    }

    @Override
    public List<Figura> findFiguresByVersion(Long dibuixId, Long versioId) {
        try {
            return jdbcTemplate.queryForObject(
                    """
                        SELECT figures
                        FROM dibuix_versio
                        WHERE dibuix_id = ? AND id = ?
                        """, (rs, rowNum) -> jsonMapper.readValue(
                            rs.getString("figures"),
                            new TypeReference<List<Figura>>() {}
                    ),
                    dibuixId,
                    versioId
            );
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    @Override
    public List<Dibuix> findCompartits(String username) {
        return jdbcTemplate.query(
                """
                    SELECT d.*
                    FROM dibuix d
                    INNER JOIN dibuix_permis p ON p.dibuix_id = d.id
                    WHERE p.username = ?
                    ORDER BY d.data_modificacio DESC, d.id DESC
                    """,
                    this::mapDibuix,
                    username
        );
    }
}
