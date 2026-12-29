import { APP_HOST, APP_NAME } from '@/core/brand';
import { LEGAL } from '@/core/legal';

/** un párrafo, o una lista de puntos */
export type Block = string | string[];
export interface LegalSection {
  title: string;
  body: Block[];
}
export interface LegalDoc {
  id: 'terminos' | 'privacidad' | 'reembolsos';
  title: string;
  /** lo esencial, en una frase */
  summary: string;
  sections: LegalSection[];
}

type Holder = typeof LEGAL;

const OWNER_BLANKS = {
  name: '[nombre del responsable]',
  taxId: '[NIT]',
  address: '[dirección y ciudad]',
  phone: '[teléfono]',
  email: '[correo]',
};

export function legalDocs(holder: Holder = LEGAL): LegalDoc[] {
  const h = {
    name: holder.name ?? OWNER_BLANKS.name,
    address: holder.address ?? OWNER_BLANKS.address,
    phone: holder.phone ?? OWNER_BLANKS.phone,
    email: holder.email ?? OWNER_BLANKS.email,
  };
  const contact: Block = [
    `Responsable: ${h.name}${holder.taxId ? `, NIT ${holder.taxId}` : ''}`,
    `Dirección: ${h.address}, Colombia`,
    `Teléfono: ${h.phone}`,
    `Correo: ${h.email}`,
  ];

  return [
    {
      id: 'terminos',
      title: 'Términos de uso',
      summary: `Las reglas para usar ${APP_NAME}: qué incluye, qué puedes hacer y qué pasa si algo falla.`,
      sections: [
        {
          title: '1. Quién ofrece la app',
          body: [
            `${APP_NAME} es una aplicación para estudiar idiomas, disponible en ${APP_HOST}. La ofrece:`,
            contact,
            'Al crear una cuenta o comprar la versión completa aceptas estos términos. Si no estás de acuerdo, no la uses.',
          ],
        },
        {
          title: '2. Quién puede usarla',
          body: [
            'Puedes crear una cuenta y comprar si eres mayor de edad. Si eres menor de 18 años, tu madre, tu padre o quien te represente legalmente debe leer estos términos, autorizar el uso de tus datos y hacer la compra.',
          ],
        },
        {
          title: '3. Tu cuenta',
          body: [
            'La cuenta es opcional: sirve para guardar tu progreso en la nube y usarlo en varios dispositivos. Sin cuenta, el progreso se queda en tu dispositivo y se pierde si borras los datos del navegador.',
            'Usa un correo tuyo y cuida tu contraseña. Si crees que alguien entró a tu cuenta, cambia la contraseña y escríbenos.',
          ],
        },
        {
          title: '4. Versión gratis y versión completa',
          body: [
            'La versión gratis abre el primer nivel de cada idioma y puede tener un tope de lecciones nuevas al día.',
            'La versión completa abre los demás niveles publicados, los simulacros, el ascenso de rango, la escritura a mano, las tarjetas de escuchar y escribir, y el prompt del tutor con IA. Es un pago único, no una suscripción: no se renueva ni se cobra de nuevo.',
            'El precio total, en pesos colombianos y con impuestos incluidos, se muestra antes de pagar. Lo que compras es lo que está descrito en ese momento; los cursos marcados «en preparación» pueden cambiar.',
            'El acceso queda unido a tu cuenta y es personal. Los códigos de acceso se usan una sola vez y no se pueden revender.',
            `El acceso dura mientras ${APP_NAME} esté en funcionamiento. Si algún día se cierra, lo avisaremos al menos 60 días antes para que puedas descargar tu progreso.`,
          ],
        },
        {
          title: '5. Arrepentirte de la compra',
          body: ['Tienes derecho a que te devolvamos el dinero. Los plazos y los pasos están en la Política de reembolsos.'],
        },
        {
          title: '6. Qué esperar del contenido',
          body: [
            'Las lecciones, las traducciones y las preguntas se hicieron con ayuda de inteligencia artificial y se revisaron con programas y con IA. Todavía no las ha revisado un hablante nativo de cada idioma, así que puede haber errores. Si encuentras uno, escríbenos.',
            'Las voces son sintéticas.',
            `${APP_NAME} no garantiza que apruebes un examen ni que alcances un nivel: eso depende de tu práctica. Los simulacros son preparación propia, no exámenes oficiales, y la app no está afiliada a los organizadores del HSK, el Goethe-Zertifikat, el IELTS, el Celpe-Bras, el DELF ni de ningún otro examen.`,
            'El tutor con IA es un texto que copias y pegas en un servicio de otra empresa. Ese servicio tiene sus propios términos y no lo controlamos.',
          ],
        },
        {
          title: '7. Lo que no está permitido',
          body: [
            [
              'Copiar, revender o publicar los cursos, los audios o las ilustraciones.',
              'Compartir tu cuenta o saltarte los límites de la versión gratis.',
              'Descargar el contenido de forma masiva o automática.',
              'Intentar entrar a cuentas ajenas, dañar el servicio o sobrecargarlo.',
            ],
            'Si pasa algo de esto podemos suspender la cuenta. Antes te avisaremos y podrás responder, salvo que haya que actuar de inmediato para proteger a otras personas o al servicio.',
          ],
        },
        {
          title: '8. Derechos sobre el contenido',
          body: [
            `El curso, los ejercicios, las ilustraciones, la mascota y la marca ${APP_NAME} son de ${h.name}. Te damos permiso para usarlos en la app, para tu estudio personal. Las voces, tipografías y herramientas de otras personas tienen sus propias licencias: están en Créditos y licencias.`,
            'Lo que tú escribes en la app (palabras propias, trucos, notas) es tuyo.',
          ],
        },
        {
          title: '9. Disponibilidad y responsabilidad',
          body: [
            'Trabajamos para que la app funcione siempre, pero puede fallar o estar en mantenimiento. Exporta de vez en cuando una copia de tu progreso desde Ajustes.',
            'Si la versión completa no funciona como se describe, tienes derecho a la garantía legal: que la arreglemos y, si no se puede, que te devolvamos el dinero.',
            'Nada de estos términos limita los derechos que la ley te da como consumidor.',
          ],
        },
        {
          title: '10. Peticiones, quejas y reclamos',
          body: [
            `Escribe a ${h.email}. Te respondemos con un número de radicado, la fecha y la hora, y con una solución en máximo 15 días hábiles.`,
            'Si la respuesta no te sirve, puedes acudir a la Superintendencia de Industria y Comercio (www.sic.gov.co), que protege a los consumidores en Colombia.',
          ],
        },
        {
          title: '11. Cambios y ley aplicable',
          body: [
            'Si cambiamos algo importante, la app te lo mostrará y te pedirá aceptarlo de nuevo. Los cambios no afectan lo que ya compraste.',
            'Estos términos se rigen por la ley colombiana.',
          ],
        },
      ],
    },
    {
      id: 'privacidad',
      title: 'Privacidad y tratamiento de datos',
      summary: 'Qué datos guardamos, para qué, quién los procesa y cómo verlos, corregirlos o borrarlos.',
      sections: [
        {
          title: '1. Quién responde por tus datos',
          body: [
            'El responsable del tratamiento, que también atiende las consultas y los reclamos, es:',
            contact,
            'Esta política sigue la Ley 1581 de 2012 y el Decreto 1074 de 2015 de Colombia.',
          ],
        },
        {
          title: '2. Si usas la app sin cuenta',
          body: [
            'Tu nombre, tu progreso y tus palabras se guardan solo en tu dispositivo. No los recibimos.',
            'Como en cualquier página web, los servidores que entregan la app y los audios reciben tu dirección IP y el tipo de navegador para poder responder.',
          ],
        },
        {
          title: '3. Si creas una cuenta',
          body: [
            'Guardamos:',
            [
              'Tu nombre, tu correo y tu contraseña cifrada, que nadie puede leer. Si entras con Google, recibimos de Google tu nombre, tu correo y tu foto, no tu contraseña.',
              'Tu progreso: lecciones, tarjetas, repasos, metas, sellos, palabras propias, notas y ajustes.',
              'Los datos de cada sesión: dirección IP, navegador y fecha.',
              'Si tienes la versión completa: el código usado y la fecha.',
              'La fecha y la versión de los documentos legales que aceptaste.',
            ],
            'No pedimos datos sensibles, como salud, religión u orientación política. No los escribas en las notas.',
          ],
        },
        {
          title: '4. Lo que no hacemos',
          body: [
            [
              'No vendemos tus datos ni los usamos para publicidad.',
              'No usamos rastreadores de publicidad ni de analítica.',
              'No recibimos tu voz: cuando te grabas en un ejercicio, la grabación se queda en tu dispositivo y se borra al salir.',
              'No recibimos los datos de tu tarjeta si pagas con una pasarela: los maneja ella.',
            ],
          ],
        },
        {
          title: '5. Para qué los usamos',
          body: [
            [
              'Abrir tu cuenta, guardar tu progreso y sincronizarlo entre tus dispositivos.',
              'Darte acceso a la versión completa y atender compras y reembolsos.',
              'Enviarte el enlace para recuperar la contraseña y responder lo que nos escribas.',
              'Proteger el servicio: por ejemplo, contar intentos por dirección IP o por correo para frenar abusos.',
              'Cumplir obligaciones legales y contables.',
            ],
            'Si algún día queremos usarlos para otra cosa, te pediremos permiso antes.',
          ],
        },
        {
          title: '6. Quién más los procesa',
          body: [
            'Usamos servicios de otras empresas, que tratan los datos solo para prestarnos el servicio:',
            [
              'Vercel: publica la app y sus funciones.',
              'Neon: guarda la base de datos de las cuentas.',
              'Cloudflare: entrega los audios.',
              'jsDelivr: entrega los trazos de los caracteres chinos.',
              'Google: el inicio de sesión con Google, si lo usas, y el envío de correos.',
            ],
            'Sus servidores pueden estar fuera de Colombia, por ejemplo en Estados Unidos. Al autorizar esta política aceptas ese envío.',
            'Si un texto no tiene audio grabado, lo lee la voz de tu navegador; algunos navegadores envían ese texto a su fabricante para convertirlo en voz. Si copias tu contexto de estudio en un tutor con IA, lo que pegas queda en manos de ese servicio.',
          ],
        },
        {
          title: '7. Cuánto tiempo',
          body: [
            'Mientras tengas la cuenta. Al borrarla se eliminan de inmediato tu perfil, tus sesiones y tu progreso en la nube; las copias de seguridad de los proveedores pueden tardar unos días más en desaparecer.',
            'Las sesiones vencen tras 60 días sin uso. Los comprobantes de compra se conservan el tiempo que exigen las normas contables.',
          ],
        },
        {
          title: '8. Tus derechos',
          body: [
            [
              'Saber qué datos tenemos y para qué los usamos, gratis.',
              'Actualizarlos y corregirlos.',
              'Pedir prueba de la autorización que diste.',
              'Retirar la autorización o pedir que borremos tus datos, si no hay una obligación legal de conservarlos.',
              'Quejarte ante la Superintendencia de Industria y Comercio.',
            ],
          ],
        },
        {
          title: '9. Cómo ejercerlos',
          body: [
            'Desde la app: en Ajustes puedes exportar tu progreso, y en Tu cuenta puedes borrar la cuenta y su copia en la nube, sin pedirle permiso a nadie.',
            `Por correo, a ${h.email}: escribe desde el correo de tu cuenta, di qué necesitas y, si es un reclamo, cuenta qué pasó.`,
            [
              'Consultas: respondemos en máximo 10 días hábiles. Si hace falta más tiempo te lo diremos, con 5 días hábiles más como límite.',
              'Reclamos: respondemos en máximo 15 días hábiles, con 8 más como límite si te explicamos la demora. Si falta información, te la pediremos en los primeros 5 días; si en dos meses no la recibimos, entenderemos que desististe.',
            ],
            'Para acudir a la Superintendencia primero debes haber hecho la consulta o el reclamo con nosotros.',
          ],
        },
        {
          title: '10. Menores de edad',
          body: [
            'Si tienes menos de 18 años, la autorización la da tu madre, tu padre o quien te represente, después de escuchar tu opinión. Solo tratamos esos datos para que puedas estudiar. Si crees que hay una cuenta de un menor sin autorización, escríbenos y la borramos.',
          ],
        },
        {
          title: '11. Seguridad',
          body: [
            'La conexión va cifrada, las contraseñas se guardan de forma que no se pueden leer y cada cuenta solo puede ver lo suyo. Ningún sistema es infalible: si hay un incidente que ponga en riesgo tus datos, te avisaremos a ti y a la Superintendencia.',
          ],
        },
        {
          title: '12. Vigencia y cambios',
          body: [
            'La base de datos se mantiene mientras la app exista. Si cambia el responsable o la finalidad, la app te lo mostrará y te pedirá una autorización nueva antes de aplicarlo.',
          ],
        },
      ],
    },
    {
      id: 'reembolsos',
      title: 'Política de reembolsos',
      summary: 'Tienes 5 días hábiles para arrepentirte y te devolvemos todo el dinero.',
      sections: [
        {
          title: '1. Si te arrepientes',
          body: [
            'Tienes 5 días hábiles desde el día de la compra para pedir que te devolvamos el dinero. No tienes que dar explicaciones y no importa si ya usaste la versión completa.',
            'Te devolvemos el valor total, sin descuentos.',
          ],
        },
        {
          title: '2. Si algo no funciona',
          body: [
            'Si la versión completa no funciona como se describe, escríbenos aunque hayan pasado los 5 días. Primero intentamos arreglarlo; si no se puede, te devolvemos el dinero.',
            'Si te cobramos dos veces o un valor equivocado, devolvemos la diferencia en cuanto lo confirmemos.',
          ],
        },
        {
          title: '3. Cómo pedirlo',
          body: [
            `Escribe a ${h.email} desde el correo de tu cuenta, con la fecha de la compra, el comprobante y el medio por el que quieres recibir el dinero.`,
            'Te respondemos con un número de radicado, la fecha y la hora.',
          ],
        },
        {
          title: '4. Cuándo llega el dinero',
          body: [
            'En máximo 15 días calendario desde que lo pides y nos das los datos completos para la devolución. Va al mismo medio de pago o a otro que prefieras.',
            'Al devolver el dinero, la cuenta vuelve a la versión gratis. Conservas tu progreso.',
          ],
        },
        {
          title: '5. Reversión del pago',
          body: [
            'Si pagaste con tarjeta u otro medio electrónico y hubo fraude, no pediste la compra, no recibiste el acceso o lo que recibiste no corresponde, también puedes pedir la reversión del pago. Avísanos a nosotros y a tu banco en los 5 días hábiles siguientes a cuando te enteraste.',
          ],
        },
        {
          title: '6. Si no estás de acuerdo',
          body: ['Puedes acudir a la Superintendencia de Industria y Comercio: www.sic.gov.co.'],
        },
      ],
    },
  ];
}

export const DOC_LINKS = [
  { to: '/legal/terminos', label: 'Términos de uso' },
  { to: '/legal/privacidad', label: 'Privacidad y tratamiento de datos' },
  { to: '/legal/reembolsos', label: 'Política de reembolsos' },
] as const;
