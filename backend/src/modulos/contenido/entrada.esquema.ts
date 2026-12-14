import { z } from "zod";

// Validacion de una respuesta (la usan practica y competencias).
// Forma: { respuesta?: "lo escrito", transcripciones?: ["lo que oyo el microfono", ...] }
export const esquemaRespuesta = z.object({
  respuesta: z.string().max(300).optional(),
  transcripciones: z.array(z.string().max(300)).max(10).optional(),
});
