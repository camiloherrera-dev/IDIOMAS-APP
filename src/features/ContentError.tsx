import { ArrowsClockwise, WarningOctagon } from '@phosphor-icons/react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { isChunkError, loadLatest } from '@/core/refresh';

export function ContentError({ message }: { message: string }) {
  const [offline, setOffline] = useState(false);
  // falta un trozo de la app: casi siempre es una versión vieja guardada en el dispositivo, no un error del curso
  if (isChunkError(message)) {
    return (
      <div className="pt-safe">
        <EmptyState
          icon={<ArrowsClockwise size={28} weight="bold" />}
          title={offline ? 'Sin conexión' : 'Hay una versión nueva de Seki'}
          body={
            offline
              ? 'Necesitas internet para bajar esta parte del curso. Tu progreso está guardado.'
              : 'Actualiza para seguir. Tu progreso está guardado.'
          }
          action={
            <Button variant="secondary" onClick={() => void loadLatest().then((ok) => setOffline(!ok))}>
              {offline ? 'Reintentar' : 'Actualizar'}
            </Button>
          }
        />
      </div>
    );
  }
  return (
    <div className="pt-safe">
      <EmptyState
        icon={<WarningOctagon size={28} weight="fill" />}
        title="No se pudo cargar el curso"
        body={`El contenido de este idioma tiene un error. ${message.slice(0, 160)}`}
        action={
          <Button variant="secondary" onClick={() => location.reload()}>
            Reintentar
          </Button>
        }
      />
    </div>
  );
}
