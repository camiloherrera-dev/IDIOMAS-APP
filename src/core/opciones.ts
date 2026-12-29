/**
 * Opciones de las tres funciones de hábito: primer sello, «Tu semana» y recordatorio diario.
 * Es el único archivo que hay que tocar para cambiar su diseño, sus horas o sus textos.
 * Lo usan la app y la función del servidor (`api/reminders.ts`), así que aquí no se importa nada.
 */
export const OPCIONES = {
  primerSello: {
    /** false: no sale el primer sello (los ya ganados siguen en el perfil) */
    activo: true,
    /**
     * 'idioma': estampilla redonda con el nombre del idioma (se guarda en la vitrina).
     * 'madera': el sello de Madera, el mismo del rango inicial.
     */
    diseno: 'idioma' as 'idioma' | 'madera',
  },

  semana: {
    /** false: no se abre sola ni aparece en Ajustes; desde el perfil se puede seguir viendo */
    activo: true,
    /** desde qué hora del domingo se abre aunque no se haya estudiado (0 a 23) */
    horaDomingo: 15,
    /** cuántos días después del domingo se sigue mostrando si no se vio: 2 = lunes y martes */
    diasDespues: 2,
    /** la comparación con la semana anterior solo sale si hay al menos estos minutos más */
    minutosMasParaComparar: 5,
  },

  recordatorio: {
    /** false: desaparece de Ajustes y el servidor deja de enviar */
    activo: true,
    /** hora propuesta al activarlo y horas que se pueden elegir (hora local de la persona) */
    horaPropuesta: 20,
    primeraHora: 5,
    ultimaHora: 23,
    /**
     * Cuándo NO avisar ese día:
     * 'estudio': si ya hizo algo que cuenta para la racha (una lección nueva, el repaso completo o la meta).
     * 'meta': solo si ya cumplió la meta del día (avisa aunque haya hecho una lección).
     */
    noAvisarSi: 'estudio' as 'estudio' | 'meta',
    /** si no estudia en estos días, los avisos se pausan hasta que vuelva */
    pausaTrasDias: 14,
    /** si el servidor se atrasa, hasta cuántas horas después todavía se envía */
    margenHoras: 3,
    titulo: 'Seki',
    /** cambian cada día; {dias} es la racha y {lecciones} la meta diaria */
    conRacha: [
      'Llevas {dias} días seguidos. Con una lección, hoy también cuenta.',
      'Tu racha va en {dias} días. ¿Le sumamos uno?',
      'Día {siguiente}: una lección corta y queda sellado.',
    ],
    sinRacha: [
      '¿Cinco minutos de idioma?',
      'Tu próxima lección te espera. Es corta.',
      'Lo que aprendes deja huella. ¿Hacemos una?',
    ],
    /** se agrega al final si la persona eligió cuántas lecciones hacer al día ('' para quitarlo) */
    meta: ' Tu meta de hoy: {lecciones} lecciones.',
  },
};
