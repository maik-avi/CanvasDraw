CREATE DATABASE IF NOT EXISTS demodb
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE demodb;

-- USUARIOS
CREATE TABLE IF NOT EXISTS usuari (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(100) NOT NULL,
    password VARCHAR(255) NOT NULL,

    PRIMARY KEY (id),
    CONSTRAINT uq_usuari_username UNIQUE (username)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


-- DIBUJOS
CREATE TABLE IF NOT EXISTS dibuix (
    id BIGINT NOT NULL AUTO_INCREMENT,
    nom VARCHAR(255) NOT NULL,
    username_propietari VARCHAR(100) NOT NULL,
    data_creacio DATETIME(6) NOT NULL,
    data_modificacio DATETIME(6) NOT NULL,
    amplada INT NOT NULL,
    alcada INT NOT NULL,
    mostrar BOOLEAN NOT NULL DEFAULT FALSE,
    eliminat BOOLEAN NOT NULL DEFAULT FALSE,
    figures JSON NOT NULL,

    PRIMARY KEY (id),

    CONSTRAINT fk_dibuix_propietari
        FOREIGN KEY (username_propietari)
        REFERENCES usuari(username)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


-- HISTORIAL DE VERSIONES
CREATE TABLE IF NOT EXISTS dibuix_versio (
    id BIGINT NOT NULL AUTO_INCREMENT,
    dibuix_id BIGINT NOT NULL,
    data_versio DATETIME(6) NOT NULL,
    figures JSON NOT NULL,

    PRIMARY KEY (id),

    CONSTRAINT fk_versio_dibuix
        FOREIGN KEY (dibuix_id)
        REFERENCES dibuix(id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


-- PERMISOS INDIVIDUALES
CREATE TABLE IF NOT EXISTS dibuix_permis (
    dibuix_id BIGINT NOT NULL,
    username VARCHAR(100) NOT NULL,
    permis ENUM('LECTURA', 'ESCRIPTURA') NOT NULL,

    PRIMARY KEY (dibuix_id, username),

    CONSTRAINT fk_permis_dibuix
        FOREIGN KEY (dibuix_id)
        REFERENCES dibuix(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_permis_usuari
        FOREIGN KEY (username)
        REFERENCES usuari(username)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


-- USUARIOS DE PRUEBA
-- Si ya existen, se conservan sus datos.
INSERT INTO usuari (name, username, password)
VALUES
    ('Miguel', 'miguel', '12345'),
    ('Usuario de lectura', 'lectura', '12345'),
    ('Usuario de escritura', 'editor', '12345')
ON DUPLICATE KEY UPDATE username = usuari.username;