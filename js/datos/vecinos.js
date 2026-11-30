// Dos personas con historia en cada ciudad: algo les pasa, algo piden y algo cambia si cumples.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  // ciudad | nombre | apellido | género | edad | título | historia | objeto | cantidad | desenlace
  const filas = `
Aldenmar|Odila|Cerrajero|mujer|58|Cerrajera de la corte|Hizo la cerradura del testamento del rey y asegura que alguien la abrió antes de tiempo.|lingote_hierro|2|Con una cerradura nueva, Odila se atreve a contar a quién vio salir aquella noche.
Aldenmar|Tobías|Heraldo|hombre|34|Heraldo sin pregón|Perdió la voz anunciando una coronación que se canceló.|hierba|6|Tobías vuelve a pregonar, y el primer nombre que grita es el tuyo.
Velmir|Brianda|Torrefría|mujer|46|Señora sin renta|Vende los tapices de su casa uno a uno para que nadie lo note.|seda|4|Brianda remienda el último tapiz y decide no venderlo.
Velmir|Gaspar|Lanzarrota|hombre|63|Caballero retirado|Aún pule la armadura de un torneo que perdió hace cuarenta años.|carbon|5|Gaspar luce la armadura una última vez en la plaza, y esta vez le aplauden.
Kordal|Petra|Hornera|mujer|51|Panadera del puente|Da pan fiado a medio Kordal y las cuentas no le salen.|madera|8|El horno de Petra no se apaga en todo el invierno; el barrio lo recordará.
Kordal|Nico|Barquillas|hombre|19|Mozo de las caravanas|Sueña con llevar su propia caravana y no tiene ni una mula.|piel|5|Nico cose sus primeras alforjas y sale al camino.
Vorgath|Brunna|Fuellehondo|mujer|140|Maestra de fuelles|Su horno grande suena distinto desde que se abrió una grieta.|carbon|8|El horno de Brunna vuelve a cantar en su tono.
Vorgath|Orin|Rocaparda|hombre|97|Cantero del archivo|Copia en piedra los nombres de los Ancestros antes de que se borren.|hierro|6|Orin graba, junto al último nombre, una línea que habla de ti.
Durghal|Kazra|Vetanegra|mujer|88|Capataz de la galería|Oye golpes al otro lado de un muro que no tiene otro lado.|lingote_hierro|3|Kazra apuntala el muro. Los golpes paran. Por ahora.
Durghal|Gunnar|Candil|hombre|112|Farolero de las minas|Se quedó ciego a medias y sigue encendiendo cada lámpara de memoria.|raiz|3|Gunnar distingue por primera vez en años el color de la llama.
Thrakmor|Sigga|Aguafría|mujer|76|Templadora|Busca la receta de temple de su abuela, perdida en la riada.|colmillo|5|Sigga templa una hoja como las de antes y llora sin disimulo.
Thrakmor|Borri|Tresdedos|hombre|131|Herrero jubilado|Quiere forjar una última pieza para un nieto que no conoce.|lingote_hierro|2|La pieza viaja en una caravana con tu nombre en el envoltorio.
Sylvanna|Ilmaris|Rocío|mujer|210|Tejedora de nombres|Borda en una sola tela a todos los que han pasado por la ciudad.|seda|6|Entre los hilos aparece un hueco con la forma de tu nombre, ya lleno.
Sylvanna|Faenor|Vientoquedo|hombre|188|Guardián sin linde|Perdió el tramo de bosque que juró proteger.|madera_noble|3|Faenor planta de nuevo la linde, estaca por estaca.
Aelwen|Wisa|Huertalba|mujer|164|Druida de los huertos|Un hongo gris avanza por los frutales sagrados.|flor_luna|2|El huerto de Wisa brota fuera de estación.
Aelwen|Lorien|Musgo|hombre|92|Sanador de aves|Cura pájaros que llegan heridos desde Norvask y no entiende por qué huyen.|hierba|8|Un halcón curado vuelve cada tarde a posarse en tu hombro si pasas.
Ulweth|Naeva|Tintaverde|mujer|240|Archivera|Una mano borra páginas del archivo y siempre las mismas fechas.|pluma|4|Naeva reescribe de memoria el año borrado y te deja leerlo primero.
Ulweth|Elion|Vela|hombre|76|Tutor de niños raros|Enseña en secreto a niños que encienden velas sin tocarlas.|cola|6|Una de las alumnas de Elion aprende a apagarlas, que era lo difícil.
Qazhar|Zubaida|Siete Balanzas|mujer|61|Contrastadora de pesas|Alguien lima las pesas del zoco y la acusan a ella.|hierro|5|Zubaida demuestra el fraude delante de todo el zoco.
Qazhar|Hamid|Pozoamargo|hombre|44|Aguador|Su pozo sabe a metal desde la última tormenta.|raiz|4|El agua de Hamid vuelve a ser dulce y no te cobra nunca más.
Zafhar|Yasmin|Azafrán|mujer|29|Especiera|Heredó un almacén lleno de deudas y de sacos sin etiqueta.|carne|5|Yasmin cataloga el último saco: había una fortuna en pimienta.
Zafhar|Faris|Velasola|hombre|55|Capitán varado|Le embargaron el barco por una carga que nunca vio.|madera|10|Faris cala la quilla de una barca nueva con tu nombre en la popa.
Shadur|Samira|Escuchadunas|mujer|68|Rastreadora|Dice que la ciudad hundida llama de noche y nadie quiere oírlo.|hueso|6|Samira dibuja la entrada que la arena enseñó una sola mañana.
Shadur|Idris|Sombralarga|hombre|23|Aprendiz de zahorí|No ha encontrado agua en su vida y mañana le examinan.|cola|5|Idris acierta con la vara. Dice que fue suerte; su maestra dice que no.
Varkhan|Dravka|Muralla|mujer|39|Ingeniera de asedios|Diseña puertas para un emperador que prefiere arietes.|lingote_hierro|3|La puerta de Dravka resiste la prueba delante del trono.
Varkhan|Korvan|Sinbandera|hombre|57|Veterano mendigo|Combatió en las Nueve Banderas y nadie le reconoce la paga.|pocion|2|Korvan vuelve a caminar derecho hasta la ventanilla y cobra.
Drakmor|Gorra|Rancho|mujer|48|Cocinera del cuartel|Tiene que dar de comer a trescientos con raciones para cien.|carne|10|Esa noche el cuartel de Drakmor brinda por ti sin saber tu cara.
Drakmor|Mordan|Aceroviejo|hombre|71|Armero ciego|Reconoce cada arma del arsenal por el sonido, y una suena mal.|carbon|6|Mordan encuentra la hoja falsa antes de que mate a su dueño.
Vharak|Vesna|Aradora|mujer|33|Labradora del campo viejo|Cada surco saca huesos y quiere enterrarlos como es debido.|hueso|8|Vesna levanta un túmulo. Esa cosecha sale entera.
Vharak|Ghazo|Cuentamuertos|hombre|66|Cronista del campo|Anota nombres de caídos que los reinos prefieren olvidar.|pluma|5|Ghazo añade la última página y la lee en voz alta en la plaza.
Veylmar|Mara|Cienvelas|mujer|42|Dueña del faro|El faro se apaga y alguien cobra por los naufragios.|madera|8|La luz de Mara delata a los raqueros.
Veylmar|Bekko|Lengualarga|hombre|27|Traficante de mapas|Vendió un mapa falso y ahora necesita dibujar uno verdadero.|pluma|4|El mapa bueno de Bekko lleva una cala marcada solo para ti.
Bramara|Rena|Alambique|mujer|53|Destiladora|Su ron sale amargo desde que murió su socia.|hierba|8|Rena embotella una añada con el nombre de su socia y el tuyo.
Bramara|Tavo|Pataferro|hombre|61|Carpintero de ribera|Le quedan dos barcos por calafatear antes del temporal.|madera|12|Los dos barcos vuelven enteros.
Veylkar|Keva|Ojolargo|mujer|24|Vigía|Vio una flota que nadie más vio y la toman por loca.|gema|1|Con un cristal pulido en el catalejo, Keva enseña las velas a todos.
Veylkar|Morro|Sal Gruesa|hombre|70|Salinero|Su salina se inunda cada marea desde el último temporal.|madera|6|El dique de Morro aguanta la marea grande.
Caldris|Ingva|Campanera|mujer|45|Campanera de la frontera|La campana de alarma tiene una fisura y el invierno llega.|lingote_hierro|3|La campana de Ingva avisa a tiempo esa misma semana.
Caldris|Eirik|Rastro|hombre|32|Rastreador|Sigue unas huellas que cada noche pesan más.|colmillo|6|Eirik identifica a la bestia y la frontera se prepara.
Isenvar|Sveina|Arpón|mujer|37|Arponera|Perdió su arpón en el lomo de algo más grande que su flota.|hierro|8|Sveina forja otro arpón y jura que el próximo lo recupera ella.
Isenvar|Olaf|Grasafina|hombre|59|Velero|Sin aceite para las lámparas, el puerto se queda a oscuras.|pescado|10|Las lámparas de Olaf alumbran la vuelta de la flota.
Ulvargard|Liv|Pasonevado|mujer|28|Guía del paso|Se le heló el último grupo que guió y no ha vuelto a subir.|piel|6|Liv vuelve a subir al paso, con abrigo para todos.
Ulvargard|Gunn|Aullido|hombre|50|Criador de perros|Su camada enferma antes de la temporada de trineos.|carne|8|Los perros de Gunn tiran del primer trineo del año.
Mirell|Silvana|Contable|mujer|49|Contable del consejo|Las cuentas de la neutralidad no cuadran y falta un cofre.|pluma|5|Silvana encuentra el cofre en un asiento mal copiado hace veinte años.
Mirell|Amadeo|Esclusa|hombre|67|Guardián de las esclusas|La compuerta mayor chirría y nadie quiere pagar el arreglo.|lingote_hierro|2|Amadeo abre la esclusa sin un quejido y la ciudad ni se entera.
Llymar|Nerea|Bajíos|mujer|31|Práctica de puerto|Los bancos de arena se han movido y su carta ya no sirve.|madera|6|Nerea sonda el canal nuevo y le pone tu nombre a una boya.
Llymar|Ilio|Anzuelo|hombre|74|Pescador viejo|Persigue desde niño un pez que nadie más ha visto.|pescado|8|Ilio lo saca, lo mira un rato largo y lo devuelve al agua.
Senvik|Melisa|Muela|mujer|40|Molinera|La rueda del molino está podrida y la cosecha espera.|madera_noble|2|El molino de Melisa muele toda la noche.
Senvik|Remo|Graneros|hombre|56|Guardián del granero|Las ratas vuelven y él juró que Senvik no pasaría hambre otra vez.|cola|10|El granero de Remo amanece limpio y lleno.
Kharos|Khera|Tambor|mujer|44|Chamana|Su tambor se rajó en mitad de un rito y teme lo que significa.|piel|4|El tambor de Khera suena y la tribu respira.
Kharos|Urak|Potrero|hombre|36|Domador|Una yegua no deja que nadie se acerque y está a punto de parir.|hierba|10|El potro nace de pie y Urak le pone un nombre que te suena.
Veykhar|Tharra|Huesoblanco|mujer|63|Guardiana de túmulos|Alguien excava de noche entre los jinetes.|hueso|6|Tharra devuelve cada hueso a su sitio y las pezuñas dejan de oírse.
Veykhar|Vakan|Correo|hombre|22|Mensajero a caballo|Perdió una carta de la Gran Jefa y no se atreve a volver.|carne|5|Con provisiones, Vakan rehace la ruta y la encuentra.
Tharuk|Rakha|Vado Hondo|mujer|35|Contadora de manadas|Este año faltan mil cabezas y nadie sabe dónde están.|raiz|3|Rakha sigue el rastro y la manada llega con una luna de retraso.
Tharuk|Teku|Pielclara|hombre|48|Curtidor|Su curtido se pudre y la feria es en una semana.|colmillo|4|Las pieles de Teku se venden antes del mediodía.`;
  D.conHistoria = filas.trim().split('\n').map((l, i) => {
    const [ciudad, nombre, apellido, genero, edad, titulo, historia, objeto, n, final] = l.split('|');
    return { id: `h${i}`, ciudad, nombre, apellido, genero, edad: Number(edad), titulo, historia, objeto, n: Number(n), final };
  });
})();
