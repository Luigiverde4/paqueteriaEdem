// Datos de demo: dos empleados de recepción y 12 paquetes en distintos estados.

import { prisma } from '../src/lib/prisma.js';
import { hashPassword } from '../src/utils/password.js';

// Tiempo
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const SEED_TIME = Date.now();
const daysAgo = days => new Date(SEED_TIME - days * MS_PER_DAY);

////////////////////////// DATOS

// Staff. Hay dos para enseñar que cada evento queda a nombre de quien lo hizo;
// los eventos de los paquetes de demo van a nombre del primero.
const DEMO_STAFF = [
  {
    name: 'Recepción Marina de Empresas',
    email: 'recepcion@edem.es',
    password: 'recepcion2026',
  },
  {
    name: 'Recepción Turno de Tarde',
    email: 'tarde@edem.es',
    password: 'tarde2026',
  },
];

// Paquetes
const DEMO_PACKAGES = [
  // En almacén, recientes
  {
    code: 'MDE-7K4P',
    status: 'IN_STORAGE',
    recipientName: 'Laura Martínez',
    recipientCompany: 'Lanzadera',
    carrier: 'UPS',
    trackingNumber: '1Z999AA10123456784',
    description: 'Caja mediana',
    location: 'Estantería A-2',
    receivedDaysAgo: 2,
    events: [
      { type: 'RECEIVED', daysAgo: 2, details: { location: 'Estantería A-2' } },
    ],
  },
  {
    code: 'MDE-2X9Q',
    status: 'IN_STORAGE',
    recipientName: 'Carlos Pérez',
    recipientCompany: 'EDEM',
    carrier: 'SEUR',
    trackingNumber: 'SEUR123456',
    description: 'Sobre acolchado',
    location: 'Estantería B-1',
    receivedDaysAgo: 1,
    events: [
      { type: 'RECEIVED', daysAgo: 1, details: { location: 'Estantería B-1' } },
    ],
  },
  {
    code: 'MDE-9H3T',
    status: 'IN_STORAGE',
    recipientName: 'Marta Gómez',
    recipientCompany: 'Angels',
    carrier: 'Amazon',
    trackingNumber: null,
    description: 'Paquete grande',
    location: 'Almacén',
    receivedDaysAgo: 0.25,
    isLabelPending: true,
    events: [
      { type: 'RECEIVED', daysAgo: 0.25, details: { location: 'Mostrador' } },
      {
        type: 'LOCATION_CHANGED',
        daysAgo: 0.2,
        details: { from: 'Mostrador', to: 'Almacén' },
      },
    ],
  },

  {
    code: 'MDE-T5KR',
    status: 'IN_STORAGE',
    recipientName: 'Javier Ortega',
    recipientCompany: 'EDEM',
    carrier: 'FedEx',
    trackingNumber: '771234567890',
    description: 'Sobre',
    location: 'Mostrador',
    receivedDaysAgo: 0.1,
    isLabelPending: true,
    events: [
      { type: 'RECEIVED', daysAgo: 0.1, details: { location: 'Mostrador' } },
    ],
  },
  {
    code: 'MDE-Q7HM',
    status: 'IN_STORAGE',
    recipientName: 'Sofía Ramírez',
    recipientCompany: 'Angels',
    carrier: 'Correos',
    trackingNumber: 'PK4AB12345678946001X',
    description: 'Paquete mediano',
    location: 'Estantería B-3',
    receivedDaysAgo: 3,
    events: [
      { type: 'RECEIVED', daysAgo: 3, details: { location: 'Estantería B-3' } },
    ],
  },

  // En almacén, envío de varios bultos: comparten número de seguimiento y la
  // consulta pública tiene que devolver los dos
  {
    code: 'MDE-B6YS',
    status: 'IN_STORAGE',
    recipientName: 'Elena Navarro',
    recipientCompany: 'Lanzadera',
    carrier: 'Nacex',
    trackingNumber: 'NX0045127893',
    description: 'Caja 1 de 2',
    location: 'Estantería C-2',
    receivedDaysAgo: 1.5,
    events: [
      {
        type: 'RECEIVED',
        daysAgo: 1.5,
        details: { location: 'Estantería C-2' },
      },
    ],
  },
  {
    code: 'MDE-B6YT',
    status: 'IN_STORAGE',
    recipientName: 'Elena Navarro',
    recipientCompany: 'Lanzadera',
    carrier: 'Nacex',
    trackingNumber: 'NX0045127893',
    description: 'Caja 2 de 2',
    location: 'Estantería C-2',
    receivedDaysAgo: 1.5,
    events: [
      {
        type: 'RECEIVED',
        daysAgo: 1.5,
        details: { location: 'Estantería C-2' },
      },
    ],
  },

  // En almacén, olvidados (más de 7 días)
  {
    code: 'MDE-4MWR',
    status: 'IN_STORAGE',
    recipientName: 'Javier Ruiz',
    recipientCompany: 'Lanzadera',
    carrier: 'Correos',
    trackingNumber: null,
    description: 'Caja pequeña',
    location: 'Estantería C-3',
    receivedDaysAgo: 12,
    events: [
      {
        type: 'RECEIVED',
        daysAgo: 12,
        details: { location: 'Estantería C-3' },
      },
      { type: 'NOTIFIED', daysAgo: 5, details: { channel: 'email' } },
    ],
  },
  {
    code: 'MDE-6KJN',
    status: 'IN_STORAGE',
    recipientName: 'Ana Torres',
    recipientCompany: null,
    carrier: 'DHL',
    trackingNumber: null,
    description: null,
    location: 'Estantería A-1',
    receivedDaysAgo: 9,
    events: [
      { type: 'RECEIVED', daysAgo: 9, details: { location: 'Estantería A-1' } },
    ],
  },

  // Entregados
  {
    code: 'MDE-3FZA',
    status: 'DELIVERED',
    recipientName: 'Lucía Fernández',
    recipientCompany: 'EDEM',
    carrier: 'GLS',
    trackingNumber: 'GLS7788990011',
    description: 'Caja mediana',
    location: 'Estantería B-2',
    receivedDaysAgo: 6,
    deliveredDaysAgo: 4,
    pickedUpByName: 'Lucía Fernández',
    events: [
      { type: 'RECEIVED', daysAgo: 6, details: { location: 'Estantería B-2' } },
      {
        type: 'DELIVERED',
        daysAgo: 4,
        details: { pickedUpByName: 'Lucía Fernández' },
      },
    ],
  },
  {
    code: 'MDE-8PDX',
    status: 'DELIVERED',
    recipientName: 'Pablo Sánchez',
    recipientCompany: 'Angels',
    carrier: 'MRW',
    trackingNumber: null,
    description: 'Sobre',
    location: 'Mostrador',
    receivedDaysAgo: 3,
    deliveredDaysAgo: 2,
    pickedUpByName: 'Elena Navarro',
    events: [
      { type: 'RECEIVED', daysAgo: 3, details: { location: 'Mostrador' } },
      {
        type: 'DELIVERED',
        daysAgo: 2,
        details: { pickedUpByName: 'Elena Navarro' },
      },
    ],
  },

  // Devuelto
  {
    code: 'MDE-5VEC',
    status: 'RETURNED',
    recipientName: 'Sergio López',
    recipientCompany: null,
    carrier: 'Correos Express',
    trackingNumber: 'CEX5566778899',
    description: 'Caja pequeña',
    location: 'Estantería C-1',
    receivedDaysAgo: 20,
    events: [
      {
        type: 'RECEIVED',
        daysAgo: 20,
        details: { location: 'Estantería C-1' },
      },
      { type: 'NOTIFIED', daysAgo: 12, details: { channel: 'email' } },
      {
        type: 'RETURNED',
        daysAgo: 5,
        details: { reason: 'No se recogió en el plazo' },
      },
    ],
  },
];

////////////////////////// Funciones

//  si el empleado ya existe no se toca, así repetir el seed no cambia nada.
async function seedOneStaff({ name, email, password }) {
  return prisma.staff.upsert({
    where: { email },
    update: {},
    create: { name, email, passwordHash: await hashPassword(password) },
  });
}

async function seedStaff() {
  const staffMembers = [];
  for (const demoStaff of DEMO_STAFF) {
    staffMembers.push(await seedOneStaff(demoStaff));
  }
  return staffMembers;
}

// Datos de paquetes con eventos
function toPackageCreateData(demoPackage, staffId) {
  const {
    receivedDaysAgo,
    deliveredDaysAgo,
    isLabelPending,
    events,
    ...packageFields
  } = demoPackage;
  const receivedAt = daysAgo(receivedDaysAgo);
  return {
    ...packageFields,
    receivedAt,
    // en recepción la etiqueta se imprime nada más recibirlo; algunos se dejan
    // pendientes para que la pantalla de etiquetas por imprimir tenga contenido
    labelPrintedAt: isLabelPending ? null : receivedAt,
    deliveredAt:
      deliveredDaysAgo === undefined ? null : daysAgo(deliveredDaysAgo),
    events: {
      create: events.map(({ daysAgo: eventDaysAgo, ...event }) => ({
        ...event,
        createdAt: daysAgo(eventDaysAgo),
        staffId,
      })),
    },
  };
}

// Paquetes
async function seedPackages(staffId) {
  for (const demoPackage of DEMO_PACKAGES) {
    await prisma.package.upsert({
      where: { code: demoPackage.code },
      update: {},
      create: toPackageCreateData(demoPackage, staffId),
    });
  }
}

try {
  const staffMembers = await seedStaff();
  await seedPackages(staffMembers[0].id);
  const staffEmails = staffMembers.map(staff => staff.email).join(', ');
  console.log(
    `Seed completado: empleados ${staffEmails} y ${DEMO_PACKAGES.length} paquetes de demo.`,
  );
} catch (error) {
  console.error('Error al ejecutar el seed:', error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
