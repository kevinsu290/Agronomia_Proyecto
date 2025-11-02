CREATE DATABASE IF NOT EXISTS modulo_creacion DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE modulo_creacion;

CREATE TABLE IF NOT EXISTS usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre_completo VARCHAR(120) NOT NULL,
  profesion VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  telefono VARCHAR(30) NOT NULL,
  dpi VARCHAR(30) NOT NULL UNIQUE,
  rol ENUM('TECNICO','VALUADOR','ADMIN') NOT NULL,
  password_hash VARCHAR(255) NULL,
  estado ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS solicitudes (
  id CHAR(36) PRIMARY KEY,
  nombre_completo VARCHAR(120) NOT NULL,
  profesion VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  telefono VARCHAR(30) NOT NULL,
  dpi VARCHAR(30) NOT NULL,
  rol_solicitado ENUM('TECNICO','VALUADOR','ADMIN') NOT NULL,
  estado ENUM('PENDIENTE','APROBADA','RECHAZADA') NOT NULL DEFAULT 'PENDIENTE',
  motivo_rechazo TEXT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_email_rol (email, rol_solicitado)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS documentos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  solicitud_id CHAR(36) NOT NULL,
  tipo ENUM('DPI','DIPLOMA_VALUADOR','CV') NOT NULL,
  filename VARCHAR(255) NOT NULL,
  mime VARCHAR(120) NOT NULL,
  size_bytes INT UNSIGNED NOT NULL,
  ruta VARCHAR(255) NOT NULL,
  subido_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_docs_solicitud FOREIGN KEY (solicitud_id) REFERENCES solicitudes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO usuarios (nombre_completo, profesion, email, telefono, dpi, rol, password_hash)
VALUES ('Admin del Sistema', 'Administrador', 'admin@ejemplo.com', '5555-5555', '0000000000001', 'ADMIN', NULL)
ON DUPLICATE KEY UPDATE email=email;

-- backend/db/018_legal_documentos.sql
-- Tabla para Módulo Legal (CERTIFICACION / ESCRITURA)
CREATE TABLE IF NOT EXISTS legal_documentos (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id     INT NOT NULL,
  tipo           ENUM('CERTIFICACION','ESCRITURA') NOT NULL,

  -- Campos CERTIFICACION
  fecha_cert     DATE NULL,
  propietario    VARCHAR(150) NULL,

  -- Campos ESCRITURA
  numero_escritura VARCHAR(60) NULL,
  abogado          VARCHAR(150) NULL,
  poseedor         VARCHAR(150) NULL,

  -- Común
  area_m2        DECIMAL(12,2) NULL,
  direccion      VARCHAR(250) NULL,
  colindancias   TEXT NULL,

  -- Lados para calcular con Herón si no hay área
  lado_a_m       DECIMAL(12,2) NULL,
  lado_b_m       DECIMAL(12,2) NULL,
  lado_c_m       DECIMAL(12,2) NULL,

  -- Archivo digital (PDF/imagen)
  filename       VARCHAR(255) NULL,
  mime           VARCHAR(120) NULL,
  size_bytes     INT NULL,
  ruta           VARCHAR(300) NULL,

  creado_en      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_legal_user (usuario_id),
  CONSTRAINT fk_legal_user FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
