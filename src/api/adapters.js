import { DEFAULT_API_URL } from './axiosClient';

/**
 * Adaptadores del contrato "nuevo" (email, estadoMexico, disponibilidad, PATCH)
 * con compatibilidad para las formas antiguas del backend (correo, precioBase,
 * capacidad, /destinos/:id/clima, etc.).
 */

export const IMAGEN_RESPALDO =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#0f766e"/><stop offset="1" stop-color="#0ea5e9"/>
      </linearGradient></defs>
      <rect width="800" height="500" fill="url(#g)"/>
      <circle cx="650" cy="110" r="58" fill="#fde68a" opacity=".85"/>
      <path d="M0 390 L180 220 L320 350 L470 180 L800 430 L800 500 L0 500 Z" fill="#134e4a" opacity=".65"/>
      <text x="400" y="275" text-anchor="middle" font-family="Arial,sans-serif" font-size="46" fill="#fff">GeoTour México</text>
    </svg>`
  );

function primeroDefinido(objeto, ...claves) {
  for (const clave of claves) {
    if (objeto?.[clave] !== undefined && objeto?.[clave] !== null) {
      return objeto[clave];
    }
  }
  return undefined;
}

function aNumero(valor, defecto = 0) {
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : defecto;
}

function texto(valor, defecto = '') {
  return valor === undefined || valor === null || valor === '' ? defecto : String(valor);
}

/** Resuelve URLs relativas del backend (/uploads/...) contra el origen de la API. */
export function resolverUrlImagen(ruta) {
  if (!ruta) return IMAGEN_RESPALDO;
  const valor = String(ruta).trim();
  if (!valor) return IMAGEN_RESPALDO;

  if (
    /^(https?:)?\/\//i.test(valor) ||
    /^data:/i.test(valor) ||
    /^blob:/i.test(valor)
  ) {
    return valor;
  }

  const base = import.meta.env.VITE_API_URL || DEFAULT_API_URL;
  const origen = base.startsWith('/')
    ? window.location.origin
    : new URL(base).origin;

  return `${origen}${valor.startsWith('/') ? '' : '/'}${valor}`;
}

function normalizarUnaImagen(valor) {
  if (!valor) return null;
  if (typeof valor === 'object') {
    return normalizarUnaImagen(
      primeroDefinido(valor, 'url', 'imagenUrl', 'ruta', 'path', 'archivo', 'nombre')
    );
  }
  const textoImagen = String(valor).trim();
  return textoImagen || null;
}

export function normalizarImagenes(fuente = {}) {
  const crudas = primeroDefinido(fuente, 'imagenes', 'fotos', 'galeria');
  const lista = Array.isArray(crudas)
    ? crudas
    : typeof crudas === 'string'
      ? crudas.split(',').map((parte) => parte.trim())
      : [];

  const principal = primeroDefinido(fuente, 'imagenPrincipal', 'imagen', 'fotoPrincipal');
  const todas = [...(principal ? [principal] : []), ...lista]
    .map(normalizarUnaImagen)
    .filter(Boolean)
    .map(resolverUrlImagen);

  return Array.from(new Set(todas));
}

export function normalizarHorarios(fuente = {}) {
  const crudos = primeroDefinido(fuente, 'horarios', 'horariosDisponibles', 'horariosOperativos');

  if (Array.isArray(crudos)) {
    return crudos
      .map((horario) =>
        typeof horario === 'object'
          ? texto(primeroDefinido(horario, 'hora', 'horaInicio', 'value'))
          : texto(horario)
      )
      .filter(Boolean);
  }

  return texto(crudos)
    .split(',')
    .map((horario) => horario.trim())
    .filter(Boolean);
}

export function normalizarDestino(destino = {}) {
  const imagenes = normalizarImagenes(destino);
  const horarios = normalizarHorarios(destino);
  const precio = primeroDefinido(
    destino,
    'precioPorPersona',
    'precioBasePorPersona',
    'precioBase',
    'precio'
  );
  const capacidad = primeroDefinido(
    destino,
    'capacidadPorHorario',
    'capacidadPorTurno',
    'capacidad'
  );
  const duracion = aNumero(
    primeroDefinido(destino, 'duracionMinutos', 'duracion'),
    120
  );

  return {
    ...destino,
    id: destino.id,
    nombre: texto(destino.nombre, 'Destino sin nombre'),
    estadoMexico: texto(
      primeroDefinido(destino, 'estadoMexico', 'estado', 'state'),
      'Sin estado registrado'
    ),
    ciudadMunicipio: texto(primeroDefinido(destino, 'ciudadMunicipio', 'ciudad', 'municipio')),
    descripcion: texto(destino.descripcion),
    descripcionExperiencia: texto(
      primeroDefinido(
        destino,
        'descripcionExperiencia',
        'descripcionCorta',
        'descripcion'
      )
    ),
    duracionMinutos: duracion > 0 ? duracion : 120,
    categoria: texto(primeroDefinido(destino, 'categoria', 'category'), 'Sin categoría'),
    latitud: aNumero(primeroDefinido(destino, 'latitud', 'lat')),
    longitud: aNumero(primeroDefinido(destino, 'longitud', 'lng', 'lon')),
    precioPorPersona: aNumero(precio),
    precioBasePorPersona: aNumero(precio),
    capacidadPorHorario: aNumero(capacidad),
    capacidad: aNumero(capacidad),
    horarios,
    horariosDisponibles: horarios.join(','),
    imagenes: imagenes.length > 0 ? imagenes : [IMAGEN_RESPALDO],
    imagenPrincipal: imagenes[0] ?? IMAGEN_RESPALDO,
    imagenPrincipalUrl: imagenes[0] ?? IMAGEN_RESPALDO,
    calificacionPromedio: aNumero(
      primeroDefinido(destino, 'calificacionPromedio', 'promedioCalificacion', 'rating')
    ),
    activo: destino.activo !== false,
  };
}

export function normalizarUsuario(usuario = {}) {
  const email = texto(primeroDefinido(usuario, 'email', 'correo'));
  const role = texto(primeroDefinido(usuario, 'role', 'rol'), 'ROLE_USER');

  return {
    ...usuario,
    id: usuario.id,
    nombreCompleto: texto(usuario.nombreCompleto),
    nombre: texto(usuario.nombreCompleto ?? usuario.nombre),
    email,
    correo: email,
    telefono: texto(usuario.telefono),
    role,
    rol: role,
    twoFactorEnabled: Boolean(usuario.twoFactorEnabled),
  };
}

export function normalizarAuth(respuesta = {}) {
  const usuario = normalizarUsuario(respuesta.usuario ?? respuesta.user ?? {});

  return {
    ...respuesta,
    token: respuesta.token ?? null,
    tokenType: respuesta.tokenType ?? 'Bearer',
    expiresIn: respuesta.expiresIn ?? 0,
    usuario,
    user: usuario,
    requiresTwoFactor: Boolean(respuesta.requiresTwoFactor),
    challengeToken: respuesta.challengeToken ?? null,
  };
}

export function normalizarDisponibilidad(respuesta = {}, destino = {}) {
  const horarios = Array.isArray(respuesta.horarios)
    ? respuesta.horarios
    : Array.isArray(respuesta.turnos)
      ? respuesta.turnos
      : [];

  const turnos = horarios.map((horario = {}) => {
    const hora = primeroDefinido(horario, 'hora', 'horaInicio');
    const capacidad = primeroDefinido(horario, 'capacidadTotal', 'capacidad');
    const disponibles = primeroDefinido(
      horario,
      'lugaresDisponibles',
      'cupoDisponible'
    );

    return {
      ...horario,
      hora,
      horaInicio: primeroDefinido(horario, 'horaInicio', 'hora'),
      capacidad,
      capacidadTotal: capacidad,
      reservados: horario.reservados ?? 0,
      lugaresDisponibles: disponibles,
      cupoDisponible: disponibles,
      disponible: Boolean(horario.disponible),
    };
  });

  return {
    ...respuesta,
    destinoId: respuesta.destinoId ?? destino.id,
    destinoNombre: respuesta.destinoNombre ?? destino.nombre,
    capacidadPorHorario:
      respuesta.capacidadPorHorario ?? destino.capacidadPorHorario ?? 0,
    horarios: turnos,
    turnos,
    origen: 'backend',
  };
}

/** Fallback para un backend anterior sin endpoint de disponibilidad. */
export function estimarDisponibilidad(destino = {}, fecha) {
  const horarios = normalizarHorarios(destino);
  const capacidad = aNumero(
    primeroDefinido(destino, 'capacidadPorHorario', 'capacidad'),
    20
  );
  const ahora = new Date();
  const esHoy = fecha === new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  const turnos = (horarios.length > 0
    ? horarios
    : ['08:00', '10:30', '13:00', '15:30', '18:00']
  ).map((hora) => {
    const [horas, minutos] = String(hora).split(':').map(Number);
    const yaPaso = esHoy && (horas < ahora.getHours() ||
      (horas === ahora.getHours() && minutos <= ahora.getMinutes()));

    return {
      hora,
      horaInicio: hora,
      capacidad,
      capacidadTotal: capacidad,
      reservados: 0,
      lugaresDisponibles: yaPaso ? 0 : capacidad,
      cupoDisponible: yaPaso ? 0 : capacidad,
      disponible: !yaPaso && capacidad > 0,
    };
  });

  return {
    destinoId: destino.id,
    destinoNombre: destino.nombre,
    fecha,
    capacidadPorHorario: capacidad,
    horarios: turnos,
    turnos,
    origen: 'estimado',
    aviso:
      'El backend actual no expone /disponibilidad; se muestran cupos estimados con la capacidad configurada del destino.',
  };
}

export function normalizarReserva(reserva = {}) {
  const asistentes = aNumero(
    primeroDefinido(reserva, 'numeroAsistentes', 'numeroPersonas'),
    1
  );
  const total = aNumero(primeroDefinido(reserva, 'precioTotal', 'total'));
  const duracion = aNumero(reserva.duracionMinutos, 120);
  const id = reserva.id;

  return {
    ...reserva,
    id,
    codigoReserva:
      texto(reserva.codigoReserva) ||
      `GT-MX-${new Date().getFullYear()}-${String(id ?? 0).padStart(4, '0')}`,
    numeroAsistentes: asistentes,
    numeroPersonas: asistentes,
    notasEspeciales: texto(primeroDefinido(reserva, 'notasEspeciales', 'notas')),
    descripcionExperiencia: texto(reserva.descripcionExperiencia),
    duracionMinutos: duracion > 0 ? duracion : 120,
    precioTotal: total,
    total,
    montoReembolso: aNumero(
      primeroDefinido(reserva, 'montoReembolso', 'reembolso'),
      0
    ),
    estado: texto(reserva.estado, 'PENDIENTE'),
    horaInicio: reserva.horaInicio ?? null,
    destinoImagen: reserva.destinoImagen
      ? resolverUrlImagen(reserva.destinoImagen)
      : IMAGEN_RESPALDO,
  };
}

export function normalizarResena(resena = {}) {
  return {
    ...resena,
    calificacion: aNumero(resena.calificacion),
    comentario: texto(resena.comentario),
    usuarioNombre: texto(resena.usuarioNombre, 'Visitante anónimo'),
  };
}

export function normalizarClima(clima = {}, destino = {}) {
  const descripcion = texto(clima.descripcion, 'Sin descripción');
  const ciudadEstacion =
    texto(clima.ciudadEstacion) ||
    [destino.ciudadMunicipio, destino.estadoMexico].filter(Boolean).join(', ') ||
    destino.nombre ||
    'México';

  return {
    ...clima,
    descripcion,
    ciudadEstacion,
    temperatura: aNumero(clima.temperatura),
    sensacionTermica: aNumero(clima.sensacionTermica),
    humedad: aNumero(clima.humedad),
    velocidadViento: aNumero(clima.velocidadViento),
    icono: clima.icono ?? null,
    iconoVisible: iconoDelClima(clima.icono, descripcion),
  };
}

export function iconoDelClima(codigo, descripcion = '') {
  const textoClima = String(descripcion).toLowerCase();
  const codigoTexto = String(codigo ?? '').toLowerCase();

  if (/^01/.test(codigoTexto) || /despejado|soleado|clear/.test(textoClima)) {
    return /n$/.test(codigoTexto) ? '🌙' : '☀️';
  }
  if (/^02/.test(codigoTexto) || /parcial|poco nuboso|partly/.test(textoClima)) return '⛅';
  if (/^03|^04/.test(codigoTexto) || /nuboso|nublado|cloud/.test(textoClima)) return '☁️';
  if (/^09|^10/.test(codigoTexto) || /lluvia|rain|drizzle/.test(textoClima)) return '🌧️';
  if (/^11/.test(codigoTexto) || /tormenta|thunder/.test(textoClima)) return '⛈️';
  if (/^13/.test(codigoTexto) || /nieve|snow/.test(textoClima)) return '❄️';
  if (/^50/.test(codigoTexto) || /niebla|neblina|mist|fog/.test(textoClima)) return '🌫️';
  return '🌤️';
}

export function aLoginPayload(credenciales = {}) {
  const email = texto(credenciales.email ?? credenciales.correo);
  return {
    email,
    password: texto(credenciales.password),
  };
}

export function aRegistroPayload(datos = {}) {
  return {
    nombreCompleto: texto(datos.nombreCompleto),
    email: texto(datos.email ?? datos.correo),
    telefono: texto(datos.telefono),
    password: texto(datos.password),
  };
}

export function aDestinoPayload(formulario = {}) {
  const horarios = normalizarHorarios(formulario);
  const imagenes = normalizarImagenes(formulario).filter(
    (imagen) => imagen !== IMAGEN_RESPALDO
  );
  const precio = aNumero(
    primeroDefinido(formulario, 'precioPorPersona', 'precioBasePorPersona')
  );
  const capacidad = aNumero(
    primeroDefinido(formulario, 'capacidadPorHorario', 'capacidad')
  );
  const duracion = aNumero(
    primeroDefinido(formulario, 'duracionMinutos', 'duracion'),
    120
  );
  const imagenPrincipal = texto(
    primeroDefinido(formulario, 'imagenPrincipal', 'imagenPrincipalUrl'),
    imagenes[0] ?? ''
  );

  return {
    nombre: texto(formulario.nombre),
    estadoMexico: texto(formulario.estadoMexico),
    ciudadMunicipio: texto(formulario.ciudadMunicipio),
    descripcion: texto(formulario.descripcion),
    descripcionExperiencia: texto(
      formulario.descripcionExperiencia || formulario.descripcion
    ),
    duracionMinutos: duracion > 0 ? duracion : 120,
    categoria: texto(formulario.categoria),
    latitud: aNumero(formulario.latitud),
    longitud: aNumero(formulario.longitud),
    precioBasePorPersona: precio,
    capacidadPorHorario: capacidad,
    horariosDisponibles:
      typeof formulario.horariosDisponibles === 'string' &&
      formulario.horariosDisponibles.trim()
        ? formulario.horariosDisponibles
        : horarios.join(','),
    imagenes,
    imagenPrincipal,
    activo: formulario.activo !== false,
    // Alias de compatibilidad con versiones anteriores del backend.
    precioPorPersona: precio,
    capacidad,
  };
}

export function aReservaPayload(formulario = {}) {
  const asistentes = aNumero(
    primeroDefinido(formulario, 'numeroAsistentes', 'numeroPersonas'),
    1
  );

  return {
    destinoId: aNumero(formulario.destinoId),
    fechaReserva: texto(formulario.fechaReserva),
    horaInicio: texto(primeroDefinido(formulario, 'horaInicio', 'hora'), '10:00'),
    numeroAsistentes: asistentes,
    notasEspeciales: texto(primeroDefinido(formulario, 'notasEspeciales', 'notas')),
    numeroPersonas: asistentes,
  };
}

export function esErrorNoDisponible(error) {
  const status = error?.response?.status;
  return status === 404 || status === 405 || status === 501;
}
