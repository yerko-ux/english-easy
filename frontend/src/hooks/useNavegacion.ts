import { useCallback, useEffect, useState } from "react";

/**
 * Indice circular para recorrer una lista con ◀ ▶.
 * (Antes esta logica estaba repetida en cada nivel; ahora se reutiliza.)
 */
export function useNavegacion(total: number) {
  const [indice, setIndice] = useState(0);

  useEffect(() => setIndice(0), [total]);

  const ir = useCallback(
    (nuevo: number) => {
      if (total > 0) setIndice(((nuevo % total) + total) % total);
    },
    [total],
  );

  return {
    indice,
    ir,
    siguiente: () => ir(indice + 1),
    anterior: () => ir(indice - 1),
  };
}
