package com.example.geomtria.models;

import java.time.LocalDateTime;

public class DibuixVersio {

    private final Long id;
    private final LocalDateTime dataVersio;

    public DibuixVersio(Long id, LocalDateTime dataVersio) {
        this.id = id;
        this.dataVersio = dataVersio;
    }

    public Long getId() {
        return id;
    }

    public LocalDateTime getDataVersio() {
        return dataVersio;
    }
}
