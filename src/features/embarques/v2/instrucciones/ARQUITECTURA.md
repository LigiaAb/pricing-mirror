# Embarques v2 · Instrucciones del cliente: vista del operador (maqueta)

**Estado: solo maquetado** (issue #336). Es la vista interna de la carta de instrucciones. Sin API ni guardado:
datos de ejemplo y botones de acción deshabilitados.

- Muestra las áreas de `areasDe("operador")` (`v2/shared/lib/instrucciones/areas.ts`): las del cliente más
  Gastos, Rutas y Seguimiento.
- Un campo que el operador no edita sale deshabilitado con «Solo consulta» (`editaCampo(campo, "operador")`).
- Botones de acción: **Link cliente** y **Crear coordinación** (deshabilitados).
- La asignación de guías no va aquí: pasa al tracking (#334).

Lo que comparte con la vista del cliente va en `v2/shared/`. Esta carpeta no importa de
`v2/public/instrucciones/`.

Referencia del módulo actual (solo lectura): `components/cts-detalle/`.

## Archivos

| Qué                                                                                                      | Dónde                                         |
| -------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `VistaInstruccionesOperador`: `VistaInstrucciones` de `shared` con «Link cliente» y «Crear coordinación» | `components/vista-instrucciones-operador.tsx` |

Import: `@/features/embarques/v2/instrucciones/components/vista-instrucciones-operador`.
