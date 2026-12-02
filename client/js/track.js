// datos de prueba hasta que tengamos el endpoint en el back
const MOCK_PACKAGES = [
  {
    trackingNumber: '1Z999AA10123456784',
    pickupCode: 'MDE-7K4P',
    receivedAt: '2026-11-28T10:15:00',
  },
  {
    trackingNumber: 'SEUR123456',
    pickupCode: 'MDE-2X9Q',
    receivedAt: '2026-12-01T16:40:00',
  },
];

const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'short',
  timeStyle: 'short',
});

async function findPackage(trackingNumber) {
  const foundPackage = MOCK_PACKAGES.find(
    mockPackage => mockPackage.trackingNumber === trackingNumber,
  );
  return foundPackage ?? null;
}

function showResult(foundPackage) {
  const resultFound = document.getElementById('result-found');
  const resultNotFound = document.getElementById('result-not-found');

  resultFound.hidden = !foundPackage;
  resultNotFound.hidden = Boolean(foundPackage);

  if (foundPackage) {
    document.getElementById('received-at').textContent = dateFormatter.format(
      new Date(foundPackage.receivedAt),
    );
    document.getElementById('pickup-code').textContent =
      foundPackage.pickupCode;
  }
}

document
  .getElementById('track-form')
  .addEventListener('submit', async event => {
    event.preventDefault();

    const trackingNumber = event.target.trackingNumber.value.trim();
    const foundPackage = await findPackage(trackingNumber);
    showResult(foundPackage);
  });
