# Agente Personal de Pendientes

MVP local para gestionar pendientes del area Iglesia: tareas, responsables, seguimiento, calendario, areas y unidades.

## Comandos

```bash
npm install
cp .env.example .env
npm run setup
npm run dev
```

La app queda en http://localhost:3000.

## Notas de base de datos

El proyecto usa Prisma Client con SQLite local en `prisma/dev.db`.

En este entorno el motor de migraciones de Prisma devolvio `Schema engine error` sin detalle, por eso se incluye `prisma/init.sql` y el script `npm run db:init` para crear el esquema de forma deterministica. El modelo fuente sigue estando en `prisma/schema.prisma`.

## Datos semilla

`npm run seed` carga:

- Areas Iglesia: JAS, Instituto, Escuela Dominical de Estaca, Templo e Historia Familiar, Actividades, Primaria, Sumo Consejo.
- Areas Personales: Hogar, Familia, Salud, Finanzas.
- Unidades: Colina y San Martin.
- Responsable inicial: Yo.
- Eventos recurrentes: Entrevistas de Estaca los miercoles y Reunion de Presidencia los domingos.
