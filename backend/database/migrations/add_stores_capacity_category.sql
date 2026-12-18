-- Migración: agregar columnas capacity y category a la tabla stores
-- Las filas existentes quedan con capacidad 0 y categoría 'C' por defecto;
-- luego puedes actualizarlas manualmente o reimportarlas.

USE bundle_system;

ALTER TABLE `stores`
  ADD COLUMN `capacity` INT NOT NULL DEFAULT 0 AFTER `city`,
  ADD COLUMN `category` ENUM('S','A','B','C','D') NOT NULL DEFAULT 'C' AFTER `capacity`;
