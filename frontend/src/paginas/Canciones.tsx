import { KaraokeInterfaz } from "./KaraokeInterfaz";
import { useReproductorKaraoke } from "./useReproductorKaraoke";

export default function Canciones() {
  const control = useReproductorKaraoke();
  return <KaraokeInterfaz control={control} />;
}
