# **MIROFISH | Primera simulación de Ventry**



Sociedad virtual inicializada

18 agentes

Simulación exploratoria



Voy a asumir el papel de MIROFISH y tratar a Ventry como un producto que todavía debe demostrar su valor, no como una aplicación que necesariamente tendrá éxito.

**Objetivo de esta primera simulación:** descubrir si las tres propuestas principales de Ventry —invitaciones QR, transparencia de gastos y reportes de incidencias— resuelven problemas suficientemente importantes para que residentes, juntas y personal de vigilancia cambien sus hábitos.

La sociedad estará situada en una residencia ficticia de Caracas. Los perfiles, conversaciones, puntuaciones y comportamientos que siguen son **resultados simulados**, no entrevistas ni estadísticas reales del mercado venezolano.

## **1. Ficha de la residencia simulada**

# **Residencias Los Robles**

Caracas, Venezuela · Escenario ficticio

# **120**

Apartamentos

# **85%**

Ocupación estimada del escenario

# **2**

Garitas / puestos de vigilancia

# **1**

Junta de condominio

**Situación inicial**

- Los vecinos utilizan principalmente WhatsApp para comunicarse.
- Las visitas se anotan manualmente en una bitácora.
- Los gastos se publican mediante mensajes y fotografías de recibos.
- Las fallas se reportan por WhatsApp o directamente al conserje.
- Existen desacuerdos frecuentes sobre la gestión del condominio.
- La junta quiere modernizar los procesos, pero teme añadir trabajo y gastos.

**Hipótesis inicial:** el principal competidor de Ventry no es otra aplicación. Es la costumbre de resolverlo todo por WhatsApp, llamadas, cuadernos y conversaciones presenciales.

## **2. Construcción de los 18 agentes**

Esta es la población que utilizaremos como base para futuras simulaciones. Cada agente tiene intereses propios, y no todos tienen incentivos para apoyar a Ventry.

### **Los agentes**

**A. Residentes y propietarios**

| Agente                | Perfil y personalidad                                                | Tecnología, necesidades y motivaciones                                                       | Frustraciones, relaciones y postura inicial                                                                                                  |
| --------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **01. Roberto, 64**   | Propietario tradicional. Lleva 25 años en el edificio.               | Tecnología baja-media. Quiere tranquilidad, seguridad y procedimientos conocidos.            | No confía en que una aplicación resuelva problemas. Tiene buena relación con el vigilante antiguo. Apertura: 3/10.                           |
| **02. Valentina, 29** | Propietaria joven. Profesional independiente.                        | Tecnología alta. Quiere comodidad, rapidez y control desde su teléfono.                      | Le molesta tener que llamar a vigilancia para autorizar visitas. Es amiga de varios vecinos jóvenes. Apertura: 9/10.                         |
| **03. Andrés, 32**    | Inquilino. Trabaja muchas horas fuera de casa.                       | Tecnología alta. Necesita invitar visitas y reportar problemas sin depender del propietario. | Le preocupa que la junta limite sus permisos por no ser propietario. Apertura: 8/10.                                                         |
| **04. Carolina, 45**  | Propietaria que alquila su apartamento y vive en otra ciudad.        | Tecnología media-alta. Desea supervisar su inmueble y conocer los gastos.                    | Siente que paga condominio sin saber exactamente qué sucede. Se comunica con la administración. Apertura: 8/10.                              |
| **05. Patricia, 51**  | Presidenta de la junta. Organizada y orientada a resultados.         | Tecnología media. Quiere reducir conflictos y mejorar la gestión.                            | No quiere asumir más responsabilidades operativas ni tener que responder por cada notificación. Apertura: 7/10.                              |
| **06. Eduardo, 58**   | Tesorero. Metódico, reservado y cuidadoso con el dinero.             | Tecnología media. Quiere registros, comprobantes y control financiero.                       | Teme que publicar información sin contexto genere discusiones. Tiene diferencias ocasionales con Patricia sobre prioridades. Apertura: 6/10. |
| **07. Mariana, 42**   | Administradora profesional de varios edificios. Práctica y exigente. | Tecnología alta. Necesita ahorrar tiempo y evitar duplicar procesos.                         | No quiere llenar la información dos veces en diferentes plataformas. Le preocupa la carga administrativa. Apertura: 8/10.                    |
| **10. Teresa, 73**    | Persona mayor. Independiente y acostumbrada a pedir ayuda a vecinos. | Tecnología baja. Necesita instrucciones sencillas y apoyo humano.                            | Teme equivocarse al usar el QR o quedarse sin poder autorizar visitas. Apertura: 3/10.                                                       |
| **11. Daniela, 35**   | Residente que recibe muchas visitas. Sociable y familiar.            | Tecnología alta. Quiere autorizar visitas rápidamente.                                       | Se molesta con los registros manuales y las llamadas repetidas. Apertura: 9/10.                                                              |
| **12. Mauricio, 39**  | Residente desconfiado. Cuida mucho su privacidad.                    | Tecnología media-alta. Quiere saber qué datos se guardan y quién puede verlos.               | No quiere compartir información personal ni permitir que terceros rastreen sus visitas. Apertura: 4/10.                                      |
| **13. Héctor, 55**    | Residente conflictivo. Cuestiona las decisiones de la junta.         | Tecnología media. Quiere tener evidencia para reclamar y exigir respuestas.                  | Desconfía de cualquier herramienta administrada por la junta. Suele discutir con Patricia. Apertura: 5/10.                                   |
| **14. Lucía, 34**     | Residente participativa. Busca mejorar la convivencia.               | Tecnología alta. Quiere comunicar problemas y colaborar con soluciones.                      | Le frustra que los vecinos reclamen mucho, pero participen poco. Apertura: 9/10.                                                             |
| **17. José, 61**      | Propietario escéptico. Sensible a los costos.                        | Tecnología baja-media. Quiere que el condominio mantenga los servicios básicos.              | Considera que pagar por una aplicación es innecesario mientras existan problemas de agua o ascensores. Apertura: 2/10.                       |
| **18. Nicolás, 31**   | Residente ocupado. Trabaja, estudia y viaja frecuentemente.          | Tecnología alta. Quiere resolver todo en pocos segundos.                                     | No quiere instalar otra aplicación ni leer mensajes interminables. Apertura: 7/10.                                                           |

**B. Personal operativo y proveedores**

| Agente              | Perfil y personalidad                                                            | Tecnología, necesidades y motivaciones                                                      | Frustraciones, relaciones y postura inicial                                                                                                           |
| ------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **08. Ramón, 57**   | Vigilante experimentado. Lleva 18 años trabajando en residencias.                | Tecnología baja-media. Quiere controlar entradas y evitar errores.                          | Piensa que la aplicación puede complicar su trabajo y responsabilizarlo por fallas del sistema. Tiene confianza con Roberto. Apertura: 3/10.          |
| **09. Luis, 24**    | Vigilante joven. Entusiasta y acostumbrado a herramientas digitales.             | Tecnología alta. Quiere procesos rápidos y menos registros manuales.                        | No quiere depender de un teléfono viejo ni de una conexión inestable. Se lleva bien con Daniela. Apertura: 9/10.                                      |
| **15. Carlos, 46**  | Personal de mantenimiento. Técnico y resolutivo.                                 | Tecnología media. Necesita recibir información clara de las fallas y organizar prioridades. | Los reportes incompletos y repetidos le hacen perder tiempo. No quiere que los vecinos lo presionen directamente por cada incidencia. Apertura: 7/10. |
| **16. Beatriz, 40** | Proveedora de servicios de mantenimiento. Comercial y orientada a oportunidades. | Tecnología alta. Quiere conseguir clientes y recibir solicitudes organizadas.               | No quiere competir únicamente por precio ni recibir solicitudes sin especificaciones. Apertura: 8/10.                                                 |

**Relaciones importantes entre agentes**

- Patricia y Eduardo buscan mejorar la administración, pero discrepan sobre cuánto mostrar de las cuentas.
- Ramón y Roberto confían en los procedimientos tradicionales.
- Luis y Daniela representan el grupo que probablemente impulse el uso de invitaciones QR.
- Héctor puede convertirse en un opositor importante si percibe que Ventry protege a la junta.
- Mauricio puede cuestionar la privacidad y hacer que otros vecinos se sumen a sus preocupaciones.
- Mariana puede ser una aliada estratégica porque gestiona varios edificios.
- Teresa y José representan una prueba importante: el producto debe funcionar sin exigir que todos sean usuarios digitales entusiastas.

## **3. Ronda 1 — Reacción individual**

Cada agente recibe una presentación de Ventry sin conocer las opiniones de los demás.

| Agente    | Qué le atrae                                 | Qué cuestiona                                 | Funcionalidad que más utilizaría      | Disposición inicial |
| --------- | -------------------------------------------- | --------------------------------------------- | ------------------------------------- | ------------------- |
| Roberto   | Mejor control de las visitas.                | ¿Y si el sistema no funciona?                 | QR, con alternativa manual.           | 4/10                |
| Valentina | Autorizar invitados sin llamadas.            | No quiere una interfaz complicada.            | Invitaciones QR.                      | 9/10                |
| Andrés    | Poder gestionar sus propias visitas.         | Quién autoriza al inquilino.                  | Invitaciones QR.                      | 8/10                |
| Carolina  | Ver gastos desde otra ciudad.                | Calidad y veracidad de los datos.             | Gastos administrativos.               | 8/10                |
| Patricia  | Reducir llamadas y organizar reclamos.       | Quién administrará el sistema.                | Incidencias y comunicados.            | 8/10                |
| Eduardo   | Publicar comprobantes y organizar gastos.    | Cómo se evita información incorrecta.         | Gastos administrativos.               | 7/10                |
| Mariana   | Centralizar procesos.                        | No quiere duplicar tareas.                    | Incidencias y administración.         | 8/10                |
| Ramón     | Tener visitas identificadas.                 | El QR puede fallar o retrasar el acceso.      | Control de visitas, si es sencillo.   | 4/10                |
| Luis      | Verificar códigos rápidamente.               | Equipos y conexión disponibles.               | Invitaciones QR.                      | 9/10                |
| Teresa    | Que sus visitas puedan entrar sin problemas. | No sabe si podrá manejar la aplicación.       | Invitaciones con ayuda de familiares. | 4/10                |
| Daniela   | Invitar amigos sin llamar a vigilancia.      | Que sus invitados no sepan utilizar el QR.    | Invitaciones QR.                      | 10/10               |
| Mauricio  | Tener registros de acceso.                   | Privacidad y almacenamiento de datos.         | Ninguna hasta conocer las políticas.  | 3/10                |
| Héctor    | Tener evidencia de las fallas denunciadas.   | Que la junta pueda ocultar o cerrar reclamos. | Incidencias.                          | 6/10                |
| Lucía     | Participar en mejoras del edificio.          | Que los reportes nunca sean atendidos.        | Incidencias.                          | 9/10                |
| Carlos    | Recibir reportes claros y organizados.       | Que los vecinos envíen información inútil.    | Incidencias.                          | 8/10                |
| Beatriz   | Acceder a solicitudes de mantenimiento.      | Cómo se asignan proveedores y trabajos.       | Incidencias y solicitudes.            | 8/10                |
| José      | Saber cuánto dinero se gasta.                | Que se convierta en otro gasto mensual.       | Gastos administrativos.               | 2/10                |
| Nicolás   | Ahorrar tiempo.                              | Descargar otra aplicación.                    | QR y reportes rápidos.                | 8/10                |

Las puntuaciones son valoraciones narrativas simuladas, no resultados de una encuesta.

### **Primer descubrimiento**

La reacción inicial sugiere que Ventry no tiene una sola propuesta de valor para todos:

- Para el residente, significa comodidad y capacidad de seguimiento.
- Para la junta, significa organización y reducción de conflictos.
- Para el vigilante, significa un procedimiento nuevo que debe aprender.
- Para el administrador, significa una posible herramienta de productividad.
- Para el propietario ausente, significa supervisión y transparencia.

Esto importa porque **quien utiliza el producto no necesariamente es quien decide pagarlo**, y quien decide implementarlo no necesariamente es quien lo utiliza diariamente.

## **4. Ronda 2 — Interacción social**

Se organiza una reunión vecinal para presentar Ventry. Los agentes empiezan a influir unos en otros.

### **Conversación simulada**

**Patricia (presidenta):**\
«La idea es que tengamos un sistema donde podamos gestionar las visitas, publicar los gastos y recibir los reportes de los vecinos sin tener todo regado por WhatsApp».

**Roberto (propietario tradicional):**\
«Pero yo llevo 25 años entrando y saliendo de aquí. ¿Ahora tengo que aprender una aplicación para que mi nieto venga a visitarme?».

**Valentina (propietaria joven):**\
«No tienes que usarla necesariamente tú. Yo puedo invitar a alguien desde mi teléfono y el vigilante verifica el código».

**Ramón (vigilante):**\
«¿Y si llega alguien sin teléfono? ¿O si no hay internet? ¿Me quedo parado esperando que la aplicación funcione?».

**Luis (vigilante joven):**\
«Podemos tener un registro alternativo. Pero si funciona bien, nos quitamos muchas llamadas y anotaciones».

**Daniela (residente que recibe visitas):**\
«A mí me resuelve muchísimo. Cada vez que viene alguien tengo que llamar, esperar y explicar quién es».

**Mauricio (residente desconfiado):**\
«¿Y quién tiene acceso a los datos? ¿La junta puede revisar todas mis visitas? No quiero que cualquiera sepa quién entra a mi apartamento».

**Héctor (residente conflictivo):**\
«A mí me interesa más que publiquen las cuentas. Porque aquí llevamos meses preguntando por algunos gastos y nadie explica nada».

**Eduardo (tesorero):**\
«Publicar los gastos está bien, pero también hay que explicar qué se pagó, cuándo se pagó y a qué corresponde. No podemos convertir cada factura en una discusión».

**Carolina (propietaria ausente):**\
«Precisamente eso quiero. Yo no vivo aquí y necesito saber qué está pasando con mi apartamento y mi dinero».

**José (propietario escéptico):**\
«Todo eso suena bonito, pero ¿cuánto cuesta? Porque primero hay que arreglar el ascensor».

**Mariana (administradora):**\
«Para mí funciona si la información entra una sola vez. Si tengo que seguir haciendo lo mismo en Excel, WhatsApp y ahora Ventry, no me sirve».

**Carlos (mantenimiento):**\
«Y los reportes tienen que venir completos. No me sirve que alguien escriba “se dañó algo” sin decirme dónde está ni qué pasó».

**Lucía (residente participativa):**\
«Podríamos colocar una foto y seleccionar el área afectada. Así se entiende mejor».

### **Cambios de opinión después del debate**

| Agente   | Opinión inicial | Opinión posterior | Motivo                                                         |
| -------- | --------------- | ----------------- | -------------------------------------------------------------- |
| Roberto  | 4               | 5                 | Entiende que puede existir una alternativa manual.             |
| Ramón    | 4               | 5                 | Acepta evaluar el sistema con capacitación y respaldo.         |
| Teresa   | 4               | 5                 | Se tranquiliza al saber que sus familiares pueden ayudarla.    |
| Mauricio | 3               | 4                 | Sigue desconfiando, pero reconoce el posible beneficio.        |
| José     | 2               | 3                 | Sigue cuestionando el costo, aunque ve utilidad en los gastos. |
| Héctor   | 6               | 7                 | Encuentra una posible herramienta para exigir seguimiento.     |
| Eduardo  | 7               | 8                 | Ve la posibilidad de documentar mejor los movimientos.         |
| Mariana  | 8               | 9                 | Apoya la herramienta si reemplaza procesos existentes.         |

Cambios de opinión simulados exclusivamente para este escenario.

**Resultado de la interacción:** el principal obstáculo no es necesariamente que los residentes rechacen la tecnología. Es que cada grupo necesita garantías distintas antes de adoptarla.

## **5. Ronda 3 — Adopción en el mundo real**

La junta decide implementar Ventry en Residencias Los Robles durante un piloto de cuatro semanas.

Para este escenario se supone que la aplicación ya permite crear invitaciones QR, publicar gastos y reportar incidencias. No se presupone que exista integración con sistemas externos.

### **Semana 1 — Presentación y registro**

Patricia presenta Ventry en el grupo de WhatsApp y explica que se realizará una prueba voluntaria.

**Lo que sucede:**

- Valentina, Daniela y Lucía se registran rápidamente.
- Andrés pregunta si los inquilinos tienen los mismos permisos que los propietarios.
- Carolina solicita acceso para supervisar su apartamento a distancia.
- Teresa necesita que su hija la ayude a registrarse.
- Mauricio pregunta por las políticas de privacidad.
- José cuestiona quién va a pagar el servicio.
- Ramón continúa utilizando su bitácora habitual.

Primer obstáculo

La junta anuncia la aplicación, pero no explica adecuadamente los permisos, la privacidad, el costo ni el procedimiento alternativo.

**Hallazgo:** anunciar el producto no equivale a conseguir adopción. Hace falta una estrategia de incorporación por tipo de usuario.

### **Semana 2 — Primeras invitaciones QR**

Daniela genera invitaciones para tres amigos. Valentina utiliza el sistema para recibir una visita familiar.

En la garita, Luis verifica los códigos, pero Ramón prefiere confirmar por teléfono.

Un sábado sucede el primer incidente: un visitante presenta un QR desde una captura de pantalla que no puede validarse correctamente porque el teléfono del vigilante pierde conexión.

**Reacciones:**

- Daniela se molesta porque su invitado tiene que esperar.
- Luis reporta el inconveniente.
- Ramón afirma que la bitácora manual sigue siendo más segura.
- Patricia pide investigar el problema.
- Valentina propone que exista una validación alternativa.

**Hallazgo crítico:** el sistema no puede convertirse en un punto único de falla para el acceso a una residencia.

Recomendaciones de producto derivadas del escenario:

- Modo de verificación con conectividad limitada, cuando sea técnicamente viable.
- Consulta de invitaciones previamente autorizadas.
- Procedimiento manual alternativo.
- Registro de entradas y salidas.
- Identificación clara de códigos vencidos, duplicados o inválidos.

### **Semana 3 — Primeros reportes y publicación de gastos**

Lucía reporta una filtración de agua acompañada de fotografías.

Carlos recibe la información y determina que necesita revisar la tubería antes de asignar una reparación.

Héctor reporta otra falla y exige que la junta publique el presupuesto de reparación.

Al mismo tiempo, Eduardo publica un resumen de gastos administrativos.

**Acontecimiento inesperado:** un vecino cuestiona un pago de mantenimiento porque no reconoce el concepto de la factura.

Se genera una discusión en el grupo de WhatsApp.

Eduardo responde que el pago está documentado, pero no había explicado suficientemente su finalidad.

Carolina agradece que ahora puede revisar la información sin estar físicamente en la residencia.

José continúa diciendo que la prioridad debe ser reducir los gastos.

**Hallazgo:** publicar gastos no garantiza transparencia. La información debe ser comprensible, verificable y estar acompañada de contexto.

Para Ventry, publicar simplemente una imagen de una factura podría no ser suficiente.

Una propuesta más completa sería organizar cada gasto con:

- Categoría y descripción.
- Fecha de registro y pago.
- Monto y moneda.
- Proveedor.
- Comprobante adjunto.
- Estado del pago.
- Explicación o comentario de la administración.

La publicación de esta información tendría que respetar los permisos y la privacidad correspondientes.

### **Semana 4 — Primer balance**

La junta revisa el funcionamiento del piloto.

**Resultados simulados del escenario:**

# **72/120**

**Residentes registrados**

60% de los apartamentos, asumiendo un usuario principal por unidad

# **86**

**Invitaciones generadas**

Durante el piloto

# **19**

**Incidencias reportadas**

Con distintos niveles de resolución

# **4**

**Publicaciones de gastos**

Durante el piloto

Estos números son datos inventados para hacer funcionar el escenario, no indicadores de adopción de mercado.

**Conclusión de la ronda:** Ventry demuestra utilidad inicial, pero todavía depende de que la junta responda, que vigilancia lo utilice y que la información sea confiable. El registro de usuarios por sí solo no demuestra que se haya creado un hábito.

## **6. Ronda 4 — Evolución y pruebas de estrés**

Introducimos cinco situaciones que podrían poner a prueba el producto.

| Situación                                    | Reacción de la sociedad                                                            | Riesgo identificado                                       | Respuesta recomendada                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Ramón se niega a utilizar Ventry.            | Luis sigue usándolo, pero el procedimiento queda dividido.                         | Registros inconsistentes y resistencia operativa.         | Capacitación, participación del personal y protocolo común.                  |
| La junta no quiere reconocer una filtración. | Héctor y Lucía exigen seguimiento y evidencia.                                     | Pérdida de confianza y acusaciones de censura.            | Estados visibles de los reportes, historial de cambios y cierre justificado. |
| Se publica un gasto polémico.                | Eduardo intenta explicar el movimiento; José y Héctor cuestionan su justificación. | Conflicto vecinal y percepción de falta de transparencia. | Comprobantes, categorías, explicaciones y trazabilidad.                      |
| Un QR no funciona cuando llega un visitante. | Daniela protesta y Ramón regresa al procedimiento manual.                          | Pérdida de confianza en la función central de acceso.     | Alternativa manual inmediata y mecanismos de contingencia.                   |
| Otra residencia quiere utilizar Ventry.      | Mariana recomienda probarlo porque ve potencial para gestionar varios edificios.   | Crecimiento antes de consolidar operaciones.              | Estandarizar implementación, soporte y configuración por residencia.         |

### **Escenario adicional: la junta quiere Ventry gratis**

José consigue apoyo de varios propietarios para exigir que la aplicación no genere otro gasto de condominio.

Patricia reconoce que una tarifa podría ser difícil de justificar si los residentes no perciben beneficios inmediatos.

Mariana, sin embargo, plantea otra perspectiva:

«Si me ahorra horas de trabajo, me reduce llamadas y me organiza los reportes de mantenimiento, tiene un valor económico. Pero necesito saber cuánto cuesta y qué reemplaza».

**Descubrimiento:** el comprador potencial no necesariamente es el residente. Puede ser la junta, la administración o incluso una empresa que gestiona múltiples residencias.

Esto abre tres posibles modelos comerciales:

1. Suscripción mensual pagada por el condominio.
2. Planes por cantidad de apartamentos o funcionalidades.
3. Suscripción para administradores con múltiples residencias.

La simulación no demuestra cuál será rentable. Esa decisión requiere probar disposición real de pago.

## **7. Evaluación comparativa de las funcionalidades**

Ahora evaluamos las tres propuestas en nueve dimensiones.

Escala de 1 a 10:

- **Valor:** beneficio percibido.
- **Facilidad:** sencillez de uso.
- **Frecuencia:** potencial de utilización.
- **Confianza:** facilidad para generar credibilidad.
- **Fricción:** dificultad de implementación; 10 significa mucha fricción.
- **Resistencia:** oposición esperada; 10 significa mucha resistencia.
- **Problema:** importancia del problema que resuelve.
- **Recomendación:** disposición a recomendar la función.
- **Riesgo:** exposición a problemas operativos; 10 significa riesgo elevado.

Puntuaciones hipotéticas de MIROFISH, no mediciones de usuarios reales.

| Variable                   | Invitaciones QR | Gastos | Incidencias |
| -------------------------- | --------------- | ------ | ----------- |
| Valor percibido            | 9               | 8      | 8           |
| Facilidad de uso           | 8               | 7      | 8           |
| Frecuencia potencial       | 8               | 4      | 6           |
| Confianza inicial          | 7               | 5      | 6           |
| Fricción de implementación | 6               | 7      | 6           |
| Resistencia al cambio      | 5               | 6      | 5           |
| Importancia del problema   | 9               | 8      | 8           |
| Disposición a recomendar   | 9               | 7      | 8           |
| Riesgo operativo           | 9               | 7      | 7           |

Valor percibido por funcionalidad

Estimación simulada sobre 10 puntos.

0/102,5/105/107,5/1010/10Invitaciones QRGastosIncidencias

### **Interpretación**

**1. Invitaciones QR: la mejor puerta de entrada**

Es fácil explicar su utilidad: autorizar una visita sin tener que llamar a vigilancia.

Tiene un beneficio visible, un caso de uso concreto y una frecuencia de utilización potencialmente elevada.

Su debilidad es que requiere coordinación con vigilancia y debe funcionar en situaciones de conectividad limitada.

**2. Gastos administrativos: la función que puede construir confianza**

Puede convertirse en una razón poderosa para que los propietarios adopten Ventry, especialmente quienes viven fuera del edificio.

Sin embargo, también es la funcionalidad que puede generar más controversia si la información es incompleta o incorrecta.

**3. Reportes de incidencias: la función con potencial de generar hábito**

Resuelve un problema recurrente: la información se pierde entre mensajes, llamadas y conversaciones.

Pero existe una condición importante: Ventry no debe limitarse a recibir reclamos. Debe ayudar a que se resuelvan.

Un sistema donde se acumulan reportes sin respuesta puede empeorar la percepción que los vecinos tienen de la junta.

## **8. Mapa de adopción de los actores**

**Promotores probables**

Valentina

Daniela

Lucía

Luis

Mariana

Carolina

**Adopción condicionada**

Patricia

Eduardo

Andrés

Carlos

Beatriz

Nicolás

Héctor

**Resistencia inicial**

Roberto

Ramón

Teresa

Mauricio

José

Clasificación narrativa, no una segmentación estadística del mercado.

Un punto interesante: Héctor, a pesar de ser conflictivo, no es necesariamente enemigo del producto. Puede transformarse en un promotor de Ventry si considera que le permite exigir respuestas y dejar evidencia de las fallas.

Por el contrario, Patricia puede empezar como una promotora y convertirse en una detractora si la aplicación le genera más trabajo del que le ahorra.

**La adopción no depende únicamente de la personalidad. Depende de si Ventry cumple los intereses de cada actor.**

## **9. Oportunidades ocultas identificadas**

Durante la simulación aparecieron necesidades que podrían ampliar el potencial de Ventry.

| Oportunidad                      | Necesidad identificada                                                              | Posible solución                                                      |
| -------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Gestión de permisos              | Propietarios, inquilinos y familiares no tienen necesariamente los mismos derechos. | Sistema de roles y permisos por apartamento.                          |
| Historial de incidencias         | Los vecinos quieren saber si sus reclamos fueron atendidos.                         | Seguimiento con estados, responsables, fechas y evidencias.           |
| Registro de proveedores          | La junta necesita organizar a quienes prestan servicios.                            | Directorio de proveedores y solicitudes de cotización.                |
| Comunicación segmentada          | No todos los comunicados deben llegar a todos los residentes.                       | Notificaciones por apartamento, torre o categoría.                    |
| Historial de visitas             | Algunos propietarios quieren saber qué accesos se autorizaron.                      | Registro de invitaciones y validaciones, con controles de privacidad. |
| Gestión de múltiples residencias | Los administradores necesitan gestionar diferentes edificios.                       | Panel administrativo multi-residencia.                                |
| Gestión de áreas comunes         | Reservar salones, parrilleras o espacios compartidos puede generar conflictos.      | Reservas y calendario de áreas comunes.                               |

Una oportunidad especialmente interesante es el **panel para administradores de múltiples residencias**.

Mariana representa un cliente potencial distinto al condominio individual. Una administradora que gestiona diez residencias podría convertirse en un canal de distribución para Ventry.

Esto merece validación independiente antes de desarrollar esa funcionalidad.

## **10. Riesgos críticos**

Estos son los siete escenarios que más podrían perjudicar al proyecto:

1. **La junta no actualiza la información.** Los residentes dejan de confiar en los gastos y reportes.
2. **Vigilancia no utiliza el sistema.** Las invitaciones digitales no sustituyen realmente el proceso manual.
3. **El QR falla.** Un problema de acceso puede destruir rápidamente la confianza.
4. **La aplicación se convierte en otro WhatsApp.** Los usuarios duplican sus gestiones en dos plataformas.
5. **La junta utiliza la plataforma para controlar la información.** Los residentes sienten que no pueden cuestionar o documentar problemas.
6. **El producto es demasiado complejo.** Los residentes mayores y el personal operativo quedan excluidos.
7. **El precio no se justifica.** Los propietarios consideran que sus recursos deberían destinarse a mantenimiento y servicios esenciales.

El riesgo más importante no es tecnológico: es operativo.

Una aplicación puede funcionar perfectamente y fracasar porque nadie dentro de la residencia se responsabiliza de mantenerla actualizada.

## **11. Priorización del MVP**

Mi recomendación es no competir por tener más funcionalidades. Ventry debería competir por resolver tres procesos cotidianos de manera confiable.

## **Prioridad 1 — Imprescindible**

Construir primero

**Invitaciones QR**

- Generación de invitaciones.
- Fecha y hora de validez.
- Número de invitados o usos autorizados.
- Identificación del apartamento anfitrión.
- Verificación sencilla en vigilancia.
- Alternativa manual cuando falle la tecnología.
- Registro de accesos autorizados.

**Gestión de incidencias**

- Reporte con fotografía.
- Categoría y ubicación.
- Estado del reporte.
- Respuesta de la junta.
- Historial de seguimiento.
- Notificación de cambios de estado.
  ## **Prioridad 2 — Necesaria para generar confianza**
  Construir después o en versión básica

  **Transparencia administrativa**
- Publicación de gastos.
- Comprobantes.
- Categorías.
- Fecha y descripción.
- Acceso a información histórica.
  ## **Prioridad 3 — No necesaria todavía**
  Posponer
- Chat interno complejo.
- Inteligencia artificial para gestionar reclamos.
- Marketplace de proveedores.
- Analítica avanzada.
- Automatización financiera compleja.
- Reservas de espacios comunes.
- Sistemas avanzados de votación.

La principal pregunta de producto es: ¿Ventry quiere ser un sistema de control de acceso, una herramienta administrativa o el sistema operativo de una comunidad residencial?

Mi recomendación es empezar como una herramienta que conecta acceso, comunicación y seguimiento administrativo, pero validar cada proceso antes de convertirla en una plataforma demasiado grande.

## **12. Estrategia comercial**

La simulación sugiere que no conviene vender Ventry como «una aplicación para los vecinos».

Hay que vender resultados a quien toma la decisión.

**Para la junta de condominio:**

«Ventry permite organizar las visitas, centralizar los reportes de problemas y comunicar los gastos administrativos desde una sola plataforma. La idea es reducir las gestiones dispersas y facilitar el seguimiento de las solicitudes de los vecinos».

**Para el administrador:**

«Ventry te permite gestionar diferentes residencias desde un mismo entorno, reducir tareas repetitivas y mantener organizado el historial de incidencias y comunicaciones».

**Para los propietarios:**

«Consulta los gastos, autoriza visitas y conoce el estado de los problemas de tu residencia sin depender de cientos de mensajes de WhatsApp».

### **Mi estrategia para conseguir el primer cliente**

1. Seleccionar una residencia con una junta interesada en mejorar la comunicación.
2. Identificar a una persona responsable de impulsar Ventry dentro del edificio.
3. Implementar primero invitaciones QR y capacitar a vigilancia.
4. Incorporar reportes de incidencias y seguimiento.
5. Publicar los gastos administrativos con información organizada.
6. Medir el uso real durante un piloto de 30 días.
7. Presentar los resultados a la junta y negociar la continuidad.

Evitaría empezar intentando vender a diez residencias simultáneamente. Primero buscaría una residencia que permita observar el comportamiento real de todos los actores.

## **13. Estrategia de crecimiento**

El crecimiento más prometedor podría venir de administradores y juntas que ya hayan comprobado los beneficios.

**Posible ciclo de crecimiento de Ventry**

**Primera residencia**

Implementación y resultados demostrables

**Junta satisfecha**

Recomienda Ventry a otras juntas

**Administrador interesado**

Identifica potencial de uso en otros edificios

**Varias residencias**

Referencias, menor costo comercial por cliente y expansión

Una estrategia complementaria sería crear un programa de referidos para juntas y administradores.

El beneficio podría consistir en meses de servicio, descuentos o funcionalidades adicionales por cada residencia que se incorpore.

## **14. Veredicto de MIROFISH**

# **Ventry tiene una propuesta inicial prometedora, pero todavía no validada.**

**Potencial por dimensión**

Problema que resuelve

**9/10**

Claridad de la propuesta

**8/10**

Potencial de adopción

**7/10**

Diferenciación actual

**5/10**

Facilidad de implementación

**6/10**

Potencial comercial

**7/10**

Juicio estratégico simulado de MIROFISH. No representa una probabilidad de éxito ni un estudio de mercado.

### **Los cinco descubrimientos más importantes**

**1. La invitación QR puede ser el principal gancho comercial.** Es la funcionalidad más fácil de demostrar y su beneficio es inmediato.

**2. La transparencia puede convertirse en el principal argumento para las juntas.** Pero exige información confiable y bien presentada.

**3. Las incidencias pueden generar recurrencia.** Los vecinos necesitan comprobar que sus problemas no desaparecen dentro de un grupo de WhatsApp.

**4. El administrador puede ser más importante comercialmente de lo que parece.** Un solo cliente podría facilitar el acceso a múltiples residencias.

**5. La adopción de vigilancia puede determinar el éxito del producto.** No basta con convencer a la junta y a los residentes.

### **Qué necesita validar el equipo fundador en el mundo real**

La simulación deja cinco preguntas que no podemos responder sin investigar directamente el mercado:

| Pregunta                                                      | Experimento recomendado                                |
| ------------------------------------------------------------- | ------------------------------------------------------ |
| ¿Las juntas pagarían por Ventry?                              | Presentar una propuesta comercial con precio concreto. |
| ¿Los vigilantes utilizarían los QR diariamente?               | Piloto presencial con personal de vigilancia.          |
| ¿Los residentes abandonarían WhatsApp para reportar fallas?   | Comparar el uso de ambos canales durante un piloto.    |
| ¿La transparencia es una prioridad para los propietarios?     | Entrevistas con propietarios de distintas residencias. |
| ¿Los administradores pagarían por gestionar varios edificios? | Entrevistas comerciales y demostración del panel.      |

**No podemos concluir todavía que existe disposición real de pago, tamaño de mercado suficiente o una tasa de adopción determinada.** Esas son hipótesis pendientes de validación.

## **15. Próximas misiones disponibles**

MIROFISH queda inicializado con estos 18 agentes y la residencia Los Robles como sociedad base.

Puedes utilizar los siguientes comandos directamente en la conversación:

**ENTREVISTAR**

Conversar directamente con un agente y profundizar en sus motivaciones.

ENTREVISTAR: Mauricio. Quiero conocer sus objeciones sobre privacidad.

&#x20;Copiar

**STRESS TEST**

Buscar deliberadamente cómo podría fracasar Ventry.

STRESS TEST: ¿Qué pasaría si la junta deja de pagar?

&#x20;Copiar

**VALIDAR FUNCIONALIDAD**

Evaluar una funcionalidad concreta desde la perspectiva de los 18 agentes.

VALIDAR FUNCIONALIDAD: Sistema de invitaciones QR.

&#x20;Copiar

**COMPARAR**

Contrastar dos modelos de negocio o decisiones de producto.

COMPARAR: Ventry gratuito vs. suscripción mensual.

&#x20;Copiar

**INYECTAR VARIABLE**

Introducir una situación inesperada y observar la reacción colectiva.

INYECTAR VARIABLE: Se va la electricidad durante 48 horas.

&#x20;Copiar

**ANÁLISIS COMPETITIVO**

Simular la entrada de un competidor y su impacto en Ventry.

ANÁLISIS COMPETITIVO: Un competidor ofrece QR gratis.

&#x20;Copiar

**ESTRATEGIA COMERCIAL**

Simular cómo convencer a una junta o administrador.

ESTRATEGIA COMERCIAL: Conseguir las primeras cinco residencias.

&#x20;Copiar

**REPORTE EJECUTIVO**

Consolidar resultados y decisiones de las simulaciones.

REPORTE EJECUTIVO: Estado actual de Ventry.

&#x20;Copiar

**Recomendación final de MIROFISH:** antes de desarrollar más funcionalidades, haría un STRESS TEST del modelo comercial y del proceso de implementación. Un producto que los vecinos encuentran útil pero que ninguna junta está dispuesta a pagar o mantener puede convertirse en una buena aplicación sin convertirse en un negocio sostenible.

La siguiente decisión más importante para Ventry no es qué funcionalidad añadir: es descubrir quién está dispuesto a pagar por resolver el problema y qué tendría que demostrar el producto para convencerlo.