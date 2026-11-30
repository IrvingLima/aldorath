# Aldorath

RPG de navegador, en español, sin servidor, anuncios ni pagos. Naces en el año 847 tras la Caída, en un mundo que ya está en marcha.

## Jugar

En línea: <https://irvinglima.github.io/aldorath/>

Sin conexión: doble clic en **Jugar Aldorath.bat** (o en `index.html`). No necesita instalación ni internet.

La partida se guarda sola en el navegador. La versión en línea y la de doble clic guardan por separado: usa siempre la misma
(o pasa la partida con Exportar e Importar) y exporta una copia
de vez en cuando desde **Héroe → Partida**. Si ya tenías una partida de pruebas y quieres empezar limpio, usa **Borrar el mundo** en esa misma pantalla.

### Primer día

1. **Nacer en Aldorath:** diez pasos (sangre, cuna, crianza, vocación, oficios, nombre y edad, rostro, blasón, atributos).
2. Responde la carta que te espera.
3. En el **Gremio** cada contrato muestra el peligro, ensayado con tu estado actual.
4. Duerme cuando te falte vida o energía. La muerte es definitiva.

## El mundo

| Sistema | Contenido |
|---|---|
| Historia previa | Ocho siglos de historia, una guerra en curso, tu familia viva (o no), gente de tu quinta que compite contigo |
| Gente | Unas 200 personas con rutina horaria, metas, vínculos, memoria y trayectoria propia; ascienden, comercian, se casan, enferman y mueren |
| Trato | Conversaciones, rumores, consejos, duelos, compañeros de un día, cartas con encargos, préstamos, retos, invitaciones y llamadas de auxilio |
| Tiempo | Reloj por horas, cansancio, clima por región, horarios de apertura, calendario, cumpleaños y resumen de lo ocurrido al pasar días |
| Geografía | 3 continentes y las Islas Libres, 9 reinos, 27 ciudades, mapa, viajes y comercio |
| Aventura | Misiones de F a SS, 10 mazmorras, arena, torneos, guerra, 6 jefes de mundo, 20 historias |
| Personaje | 7 razas y mestizaje, 6 orígenes, 8 clases, 24 especializaciones, 10 oficios, equipo hasta SS |
| Sociedad | 14 dioses, 4 creencias, 20 clanes y el tuyo, pareja, hijos, casa, títulos, tierras, reinos propios y herencia |
| Memoria | Códice, 28 logros, Crónica y árbol familiar con las armas de cada casa |

## Interfaz

- Menú lateral por secciones; barra superior fija con blasón, edad, rango, vida, maná, experiencia, energía, bolsa y reloj del mundo.
- Escudos, iconos y emblema dibujados en el propio juego.
- Adaptada a ventanas estrechas, con navegación por teclado y respeto a la reducción de movimiento.
- Tipografías del sistema (usa Cinzel si está instalada; si no, Felix Titling o Palatino).

## Qué falta o está simplificado

- Sin ilustraciones de personajes (a propósito, §25) ni sonido.
- La gente conversa con frases escritas, no con diálogo libre.
- No hay tutorial guiado, solo la nota de primeros pasos.
- Los mockups de interfaz del documento (§30) no se han comparado con este diseño.
- El tramo alto (rangos A a SS, coronas y reinos) está probado por simulación, no jugado a mano; su ritmo y su economía pueden pedir ajustes.

## Decisiones provisionales (sujetas a veto)

| Tema | Valor actual |
|---|---|
| Calendario | Año de 120 días; se empieza el 1 de Primavera de 847 |
| Rangos | Piden reputación y nivel: E3, D6, C10, B17, A26, S36, SS50 |
| Nivel | Máximo 100; del 90 al 100 cuesta casi lo mismo que del 0 al 50 (§6) |
| Daño | Atributos +6 % por punto; armadura `armadura / (armadura + 30)` |
| Cansancio | Desde 70 peleas un 8 % peor; desde 90, un 20 % |
| Edad inicial | De 16 a 40; muerte por vejez según raza |
| Especializaciones | Una rama al 10, otra al 25, maestría al 40 |
| Devorador | Gran poder a cambio de cordura; a cero se pierde el personaje |
| Sin conexión | 1 día de juego por cada 2 horas fuera, máximo 14 |
| Fundar un reino | Duque, 3 tierras, 40 coronas, ejército de 80 o clan fuerte, y reconocimiento |

## Estructura y pruebas

- `js/datos/` contenido · `js/motor/` reglas (cada sistema se engancha con `ganchos.js`) · `js/ui/` pantallas · `css/` tokens y estilos
- `node pruebas/motor.js` pruebas del motor
- `node pruebas/partida.js` jugador automático sin trampas y 60.000 acciones al azar
- `node pruebas/equilibrio.js` informe por rango y clase · `node pruebas/calibrar.js` dificultad
