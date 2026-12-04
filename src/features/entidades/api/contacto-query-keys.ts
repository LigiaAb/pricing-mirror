/** Claves compartidas de las listas de contactos de entidad. */
export const contactoKeys = {
  all: ["entidad-contacto"] as const,
  lista: <T extends object>(params: T) => {
    const normalizados = Object.fromEntries(
      Object.entries(params).map(([key, value]) => {
        if (typeof value !== "string" || !/^\d+$/.test(value)) return [key, value];
        const numero = Number(value);
        return [key, Number.isSafeInteger(numero) ? numero : value];
      }),
    );
    return ["entidad-contacto", normalizados] as const;
  },
};
