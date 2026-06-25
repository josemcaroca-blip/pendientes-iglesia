PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS "Area" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "nombre" TEXT NOT NULL,
  "descripcion" TEXT,
  "color" TEXT,
  "orden" INTEGER NOT NULL DEFAULT 0,
  "ambito" TEXT NOT NULL DEFAULT 'IGLESIA',
  "activo" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Unidad" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "nombre" TEXT NOT NULL,
  "tipo" TEXT NOT NULL DEFAULT 'BARRIO',
  "activo" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Responsable" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "nombre" TEXT NOT NULL,
  "llamamiento" TEXT,
  "telefono" TEXT,
  "email" TEXT,
  "areaId" TEXT,
  "unidadId" TEXT,
  "global" BOOLEAN NOT NULL DEFAULT false,
  "activo" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Responsable_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Responsable_unidadId_fkey" FOREIGN KEY ("unidadId") REFERENCES "Unidad" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "Pendiente" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "titulo" TEXT NOT NULL,
  "descripcion" TEXT,
  "areaId" TEXT NOT NULL,
  "unidadId" TEXT,
  "responsableId" TEXT,
  "estado" TEXT NOT NULL DEFAULT 'PENDIENTE',
  "prioridad" TEXT NOT NULL DEFAULT 'MEDIA',
  "fechaVencimiento" DATETIME,
  "proximaRevision" DATETIME,
  "recordatorio" BOOLEAN NOT NULL DEFAULT false,
  "completadoEn" DATETIME,
  "origenInformeId" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Pendiente_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Pendiente_unidadId_fkey" FOREIGN KEY ("unidadId") REFERENCES "Unidad" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Pendiente_responsableId_fkey" FOREIGN KEY ("responsableId") REFERENCES "Responsable" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Pendiente_origenInformeId_fkey" FOREIGN KEY ("origenInformeId") REFERENCES "InformeReunion" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "InformeReunion" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "titulo" TEXT,
  "texto" TEXT NOT NULL,
  "archivoUrl" TEXT,
  "archivoTipo" TEXT,
  "fechaReunion" DATETIME NOT NULL,
  "areaId" TEXT NOT NULL,
  "unidadId" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InformeReunion_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "InformeReunion_unidadId_fkey" FOREIGN KEY ("unidadId") REFERENCES "Unidad" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "Seguimiento" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "pendienteId" TEXT NOT NULL,
  "nota" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Seguimiento_pendienteId_fkey" FOREIGN KEY ("pendienteId") REFERENCES "Pendiente" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "Evento" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "titulo" TEXT NOT NULL,
  "descripcion" TEXT,
  "areaId" TEXT,
  "unidadId" TEXT,
  "pendienteId" TEXT,
  "inicio" DATETIME NOT NULL,
  "fin" DATETIME,
  "todoElDia" BOOLEAN NOT NULL DEFAULT false,
  "recurrencia" TEXT NOT NULL DEFAULT 'NINGUNA',
  "diaSemana" INTEGER,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Evento_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Evento_unidadId_fkey" FOREIGN KEY ("unidadId") REFERENCES "Unidad" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Evento_pendienteId_fkey" FOREIGN KEY ("pendienteId") REFERENCES "Pendiente" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Pendiente_areaId_idx" ON "Pendiente" ("areaId");
CREATE INDEX IF NOT EXISTS "Pendiente_unidadId_idx" ON "Pendiente" ("unidadId");
CREATE INDEX IF NOT EXISTS "Pendiente_responsableId_idx" ON "Pendiente" ("responsableId");
CREATE INDEX IF NOT EXISTS "Pendiente_origenInformeId_idx" ON "Pendiente" ("origenInformeId");
CREATE INDEX IF NOT EXISTS "Responsable_areaId_idx" ON "Responsable" ("areaId");
CREATE INDEX IF NOT EXISTS "Evento_inicio_idx" ON "Evento" ("inicio");
CREATE INDEX IF NOT EXISTS "InformeReunion_areaId_idx" ON "InformeReunion" ("areaId");
CREATE INDEX IF NOT EXISTS "InformeReunion_unidadId_idx" ON "InformeReunion" ("unidadId");
