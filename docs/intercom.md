# Intercomunicador de garita

Un guardia selecciona a un residente con cuenta, membresía y unidad activas de su comunidad. La pestaña que contesta obtiene el lado residente de la sala. El residente puede abrir **Crear invitación** durante la llamada. El formulario existente aplica las reglas de la comunidad y requiere que el residente confirme los datos. Garita valida la invitación y registra el acceso mediante el flujo habitual.

```mermaid
sequenceDiagram
    participant G as Garita
    participant V as Ventry y Postgres
    participant R as Residente
    participant L as LiveKit
    G->>V: Crear llamada
    V-->>R: Push con enlace autenticado
    R->>V: Contestar o rechazar
    Note over V: Bloqueo de fila y auditoría de transición
    G->>V: Solicitar token de garita
    R->>V: Solicitar token de residente
    G->>L: Sala de audio
    R->>L: Misma sala
    L->>V: Webhooks firmados de presencia y cierre
    R->>V: Colgar
    V->>L: Cerrar sala
```

## Configurar el piloto

Revisa la migración `20261212204022_livekit_intercom.sql` y prográmala manualmente en un entorno autorizado después de las migraciones de push. La migración reutiliza el rol limitado `ventry_push_worker` y le concede ejecución de tres operaciones de intercom. Usa un proyecto LiveKit Cloud dedicado y sin egress ni agentes automáticos. Configura el webhook HTTPS `/api/intercom/webhook` con el mismo par de claves que usa Ventry. Los webhooks de presencia alimentan la duración y el cierre, así que verifica su entrega antes de probar el piloto. [Webhooks de LiveKit](https://docs.livekit.io/intro/basics/rooms-participants-tracks/webhooks-events/)

| Variable | Uso |
| --- | --- |
| `LIVEKIT_URL` | Origen `wss://<proyecto>.livekit.cloud`, sin ruta. El navegador recibe este origen al obtener su token. |
| `LIVEKIT_API_KEY` | Identificador de la clave que firma tokens y webhooks. |
| `LIVEKIT_API_SECRET` | Secreto de firma y administración de sala, leído solo en el servidor. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Configuración push existente. |
| `PUSH_DATABASE_URL`, `PUSH_DATABASE_CA` | Conexión del worker PostgreSQL y CA si se necesita. |
| `PUSH_WORKER_SECRET` | Autenticación del worker programado. |

Mantén `POST /api/push/worker` cada 15–30 segundos con el secreto existente. Ventry intenta el push al crear la llamada y reutiliza el worker para reintentos. El plazo para contestar es de 30 segundos, medido por Postgres. La consulta de una llamada vencida marca **perdida** en ese momento. El worker cubre los casos donde ambas pestañas se cierran.

Cada token de entrada de Ventry dura 60 segundos y limita la publicación al micrófono. Los dos lados se incorporan con el micrófono silenciado y pueden habilitarlo al entrar. Hay 45 segundos para conectar ambos participantes. Tras una salida detectada por LiveKit se conceden hasta 20 segundos para reconectar, dentro del máximo de 30 minutos de llamada. Se registra la duración desde que LiveKit confirma ambos lados hasta el final o la desconexión definitiva. Esa duración incluye las interrupciones recuperadas. LiveKit puede renovar internamente sus credenciales para reconectar. En Cloud se solicita revocación al cerrar y el worker vuelve a cerrar la sala tras la ventana de renovación. En instalaciones autogestionadas la revocación de tokens renovados queda sujeta a LiveKit. [Ciclo de vida de los tokens](https://docs.livekit.io/frontends/reference/tokens-grants/#token-lifecycle)

## Privacidad y retención

Ventry conserva durante 90 días los identificadores de comunidad, unidad, residente y participantes, los tiempos, el motivo y duración de cierre y los recibos de webhooks necesarios para deduplicar. El worker elimina los datos relacionados al vencer la retención. El historial se limita a las dos cuentas vinculadas mientras mantengan sus permisos. La sala y los identificadores técnicos se generan aparte, y el texto de bloqueo tiene un título genérico y un enlace autenticado. Los tokens se entregan con `no-store` y se mantienen en memoria en la app. LiveKit transporta el audio y puede conservar sus propios diagnósticos según la configuración del proyecto. El piloto no habilita grabación, egress, transcripción ni cifrado de extremo a extremo.

## Verificación

- Ejecuta `npm run verify`. En una base descartable preparada con las migraciones, ejecuta `psql "$LOCAL_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/intercom.sql`. Las pruebas SQL revierten sus datos.
- Desde dos dispositivos con HTTPS, usa un guardia y un residente reales de la misma comunidad. Activa push en el dispositivo del residente, llama y abre el aviso. Contesta, activa ambos micrófonos y confirma audio bidireccional, mute y salida de audio cuando el navegador la exponga.
- Abre el mismo enlace en dos pestañas del residente e intenta contestar en ambas. Una sola debe entrar. Repite con un vecino de otra unidad y una cuenta de otra comunidad.
- Rechaza, cancela, deja vencer y cuelga llamadas distintas. Consulta `intercom_calls` e `intercom_call_audit`. Cierra ambas pestañas durante el timbrado y comprueba que el worker registra `missed` y encola el aviso. Confirma que la bitácora de accesos sigue igual hasta crear y usar una invitación con el procedimiento normal.
- Corta temporalmente la red de un dispositivo durante la llamada. Verifica la indicación de reconexión, la recuperación con LiveKit o con **Reconectar audio**, y después repite con un corte prolongado. Verifica la entrega de los eventos firmados y la duración resultante.

## Límites móviles

Web Push abre una pantalla de Ventry. El piloto web carece de integración con CallKit o ConnectionService y el aviso puede retrasarse o silenciarse según el sistema. En iOS el push requiere la app añadida a la pantalla de inicio y permiso de avisos. Con los avisos desactivados, el residente puede abrir el intercomunicador para consultar llamadas activas. El navegador puede pedir un toque para reproducir audio. El selector de salida aparece donde el navegador y el hardware lo exponen. En otros equipos, el altavoz y el Bluetooth se controlan desde el sistema. Mantén Ventry en primer plano durante la llamada para evitar que el sistema suspenda el audio o la red. [Web Push en iOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
