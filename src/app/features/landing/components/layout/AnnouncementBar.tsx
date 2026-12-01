import { useEffect, useState } from 'react';
import axiosInstance from '@/app/config/axiosConfig';
import { API_ENDPOINTS } from '@/app/api/endpoints';

const ANNOUNCEMENT_DEFAULT = 'Envíos a todo Ecuador · Empaque de regalo incluido';
/** Rotación automática entre promociones (ms). */
const ROTATE_MS = 4500;

/**
 * El setting `announcement_bar` guarda un JSON array de textos. Se acepta el
 * formato antiguo (un solo string plano) para no romper lo ya guardado.
 */
function parseAnnouncements(raw: unknown): string[] {
  if (typeof raw !== 'string' || raw.trim() === '') return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((t): t is string => typeof t === 'string' && t.trim() !== '');
    }
  } catch {
    /* valor plano (formato antiguo) */
  }
  return [raw];
}

/**
 * Barra superior burgundy con texto butter. Los textos se administran desde
 * el admin (Ajustes → Barra superior) y rotan solos cada 4,5 s con un fundido
 * corto; se pausan al pasar el mouse. Con prefers-reduced-motion no hay
 * desplazamiento, solo cambio de texto.
 */
export default function AnnouncementBar() {
  const [items, setItems] = useState<string[]>([ANNOUNCEMENT_DEFAULT]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    axiosInstance
      .get(`${API_ENDPOINTS.SETTINGS}/announcement_bar`)
      .then(({ data }) => {
        const list = parseAnnouncements(data?.data?.value ?? data?.value);
        if (list.length > 0) {
          setItems(list);
          setIndex(0);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (items.length < 2 || paused) return;
    const id = window.setInterval(
      () => setIndex((i) => (i + 1) % items.length),
      ROTATE_MS,
    );
    return () => window.clearInterval(id);
  }, [items.length, paused]);

  const current = items[index % items.length] ?? items[0];

  return (
    <div
      className="h-8 overflow-hidden bg-accent text-center text-butter"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <p
        key={index}
        className="announce-slide m-0 truncate px-3 font-body text-[10px] font-medium uppercase leading-8 tracking-[0.08em] sm:px-4 sm:text-[11px] sm:tracking-[0.2em]"
      >
        {current}
      </p>
    </div>
  );
}
