// Técnicas (§17): escuelas con rangos propios, maestros con nombre y libros.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;

  D.escuelas = {
    acero: ['Acero', ['Filo', 'Temple', 'Muralla', 'Estandarte', 'Leyenda']], sombra: ['Sombra', ['Susurro', 'Velo', 'Penumbra', 'Eclipse', 'Noche']],
    arco: ['Arco', ['Cuerda', 'Pulso', 'Halcón', 'Viento', 'Horizonte']], fuego: ['Fuego', ['Brasa', 'Llama', 'Forja', 'Tormenta', 'Sol']],
    luz: ['Luz', ['Vela', 'Lámpara', 'Alba', 'Aurora', 'Sol Eterno']], alma: ['Alma', ['Eco', 'Vínculo', 'Pacto', 'Corte', 'Trono']],
    puno: ['Puño', ['Nudillo', 'Palma', 'Raíz', 'Montaña', 'Silencio']],
  };
  D.usosRango = [0, 10, 30, 70, 150];
  D.maxEquipadas = 4;

  // Escuela de cada clase y de sus técnicas básicas.
  D.escuelaClase = { guerrero: 'acero', mago: 'fuego', picaro: 'sombra', clerigo: 'luz', cazador: 'arco', alquimista: 'fuego', monje: 'puno', invocador: 'alma' };
  // Lo que cambia en los rangos III y V de las técnicas que ya existían.
  D.mejoras = {
    poderoso: [{ aturde: 25 }, { area: true }], guardia: [{ turnos: 4 }, { grupo: true }],
    tormenta: [{ aturde: 25 }, { casteo: false, mana: 16 }], dardo: [{ salta: 0.5 }, { critico: 25 }],
    veneno: [{ turnos: 5 }, { rompe: 0.7 }], trapera: [{ infalible: true }, { drena: 0.3 }],
    sanar: [{ usos: 4 }, { grupo: true }], castigo: [{ aturde: 30 }, { area: true }],
    lluvia: [{ rompe: 0.8 }, { critico: 20 }], certero: [{ rompe: 0.7 }, { salta: 0.6 }],
    elixir: [{ usos: 3 }, { grupo: true }], frasco: [{ rompe: 0.75 }, { aturde: 30 }],
    serena: [{ usos: 4 }, { grupo: true }], palma: [{ rompe: 0.75 }, { salta: 0.5 }],
    llamar: [{ casteo: false }, { factor: 1.5 }], descarga: [{ drena: 0.25 }, { salta: 0.6 }],
  };

  // Técnicas que se aprenden con un maestro o en un libro.
  const t = (id, nombre, escuela, tipo, mana, mult, texto, extra = {}, mejoras = []) => ({ id, nombre, escuela, tipo, mana, mult, texto, ...extra, mejoras });
  D.tecnicasNuevas = [
    t('tajo_alba', 'Tajo del Alba', 'acero', 'golpe', 6, 1.6, 'Un tajo que parte la armadura: el enemigo queda más expuesto.', { rompe: 0.6, nivel: 3, precio: 180 }, [{ critico: 20 }, { area: true }]),
    t('muro', 'Muro de Escudos', 'acero', 'guardia', 6, 0, 'Tú y los tuyos recibís la mitad del daño.', { turnos: 2, grupo: true, nivel: 8, precio: 700, prueba: true }, [{ turnos: 3 }, { turnos: 5 }]),
    t('segador', 'Siega', 'acero', 'golpe', 9, 1.25, 'Barre a todos los que tienes delante.', { area: true, nivel: 15, precio: 2200, prueba: true }, [{ rompe: 0.75 }, { aturde: 35 }]),
    t('paso_sombra', 'Paso de Sombra', 'sombra', 'sombra', 5, 0, 'El siguiente golpe que te lancen falla sin remedio.', { esquivas: 1, nivel: 3, precio: 180 }, [{ esquivas: 2 }, { esquivas: 3 }]),
    t('tendones', 'Corte de Tendones', 'sombra', 'golpe', 6, 1.5, 'Deja al enemigo sin turno.', { aturde: 60, nivel: 9, precio: 800, prueba: true }, [{ rompe: 0.75 }, { salta: 0.6 }]),
    t('mil_hojas', 'Mil Hojas', 'sombra', 'golpe', 10, 1.35, 'Una lluvia de acero sobre todos.', { area: true, critico: 20, nivel: 16, precio: 2400, prueba: true }, [{ infalible: true }, { drena: 0.2 }]),
    t('flecha_gancho', 'Flecha Gancho', 'arco', 'golpe', 5, 1.5, 'Clava y arranca: rompe la guardia.', { rompe: 0.65, nivel: 3, precio: 180 }, [{ aturde: 25 }, { salta: 0.7 }]),
    t('ojo_halcon', 'Ojo de Halcón', 'arco', 'golpe', 8, 2.1, 'No falla y busca el punto débil.', { infalible: true, critico: 25, nivel: 10, precio: 900, prueba: true }, [{ rompe: 0.7 }, { salta: 0.5 }]),
    t('brasa_encadenada', 'Brasa Encadenada', 'fuego', 'magia', 7, 1.7, 'El fuego salta a un segundo enemigo.', { salta: 0.7, nivel: 3, precio: 200 }, [{ aturde: 20 }, { area: true }]),
    t('ascua_viva', 'Ascua Viva', 'fuego', 'magia', 9, 1.9, 'Quema por dentro y debilita la armadura.', { rompe: 0.6, nivel: 10, precio: 900, prueba: true }, [{ salta: 0.5 }, { drena: 0.25 }]),
    t('egida', 'Égida', 'luz', 'guardia', 7, 0, 'Una luz que cubre a los tuyos.', { turnos: 2, grupo: true, nivel: 3, precio: 200 }, [{ turnos: 3 }, { turnos: 5 }]),
    t('lanza_aurora', 'Lanza de la Aurora', 'luz', 'magia', 9, 2.0, 'Atraviesa a los muertos que no descansan.', { contraNoMuerto: 1.8, nivel: 10, precio: 900, prueba: true }, [{ salta: 0.5 }, { area: true }]),
    t('garra_eco', 'Garra del Eco', 'alma', 'magia', 7, 1.7, 'Un eco que devuelve parte de lo que arranca.', { drena: 0.35, nivel: 3, precio: 200 }, [{ salta: 0.5 }, { aturde: 30 }]),
    t('coro_sombras', 'Coro de Sombras', 'alma', 'magia', 11, 1.5, 'Todos oyen a la vez.', { area: true, aturde: 25, nivel: 12, precio: 1400, prueba: true }, [{ drena: 0.2 }, { rompe: 0.7 }]),
    t('puno_raiz', 'Puño de Raíz', 'puno', 'golpe', 5, 1.6, 'Un golpe que sube desde el suelo.', { aturde: 35, nivel: 3, precio: 180 }, [{ rompe: 0.7 }, { salta: 0.6 }]),
    t('aliento_montana', 'Aliento de Montaña', 'puno', 'guardia', 6, 0, 'Respiras como la roca: la mitad del daño.', { turnos: 4, nivel: 9, precio: 800, prueba: true }, [{ turnos: 5 }, { grupo: true }]),
  ];
  D.tecnicasNuevas.forEach((x) => {
    D.objetos[`libro_${x.id}`] = { clase: 'libro', nombre: `Tratado: ${x.nombre}`, rareza: 'rara', tecnica: x.id, precio: Math.round(x.precio * 1.6), soloTaller: true };
  });

  // Un maestro con nombre en las ciudades donde se enseña algo.
  const m = (ciudad, nombre, apodo, escuelas, abre, cierra, historia) => ({ ciudad, nombre, apodo, escuelas, abre, cierra, historia });
  D.maestros = [
    m('Aldenmar', 'Isaldo Piedralba', 'el Manco', ['acero'], 8, 18, 'Perdió dos dedos en la Guerra de las Nueve Banderas y desde entonces enseña a no perder más.'),
    m('Aldenmar', 'Amara Lumbrera', 'la Vigilante', ['luz'], 6, 14, 'Cuida las velas de la capilla mayor y mira a los ojos antes de enseñar.'),
    m('Kordal', 'Ro Valdemira', 'Medianoche', ['sombra'], 18, 2, 'Solo recibe cuando el mercado ya ha cerrado.'),
    m('Vorgath', 'Dagda Martillogris', 'la Abuela', ['acero', 'puno'], 7, 17, 'Ha entrenado a tres generaciones de la guardia enana.'),
    m('Ulweth', 'Thaewis Nithael', 'el Búho', ['fuego', 'alma'], 14, 22, 'Guarda la biblioteca y quema una página por cada alumno que le miente.'),
    m('Aelwen', 'Liana Hojaclara', 'la Arquera', ['arco', 'luz'], 6, 16, 'Dispara al amanecer; quien llega tarde no aprende.'),
    m('Qazhar', 'Zahir al-Qamar', 'el Paciente', ['sombra', 'fuego'], 16, 24, 'Antiguo asesino que ya no acepta contratos.'),
    m('Tharuk', 'Urara Crinveloz', 'Tres Flechas', ['arco'], 8, 19, 'Cruza el paso con cada migración.'),
    m('Isenvar', 'Sveolf Arponero', 'el Ballenero', ['puno', 'arco'], 9, 18, 'Vio salir algo del mar y desde entonces entrena sin descanso.'),
    m('Vharak', 'Hermano Ilan', 'el Callado', ['puno', 'alma'], 5, 21, 'Monje del Silencio: enseña sin una sola palabra.'),
    m('Veylmar', 'Bramara Kormar', 'Mareas', ['sombra', 'acero'], 12, 23, 'Cobra por adelantado y nunca devuelve nada.'),
    m('Senvik', 'Mel Senvale', 'la Molinera', ['luz', 'fuego'], 7, 15, 'Entre sacos de harina enseña por qué el polvo arde.'),
  ];
})();
