import { Service } from './service'

export function printLabel(service: Service, role: 'ADMIN' | 'TECHNICIAN') {
  const printWindow = window.open('', '_blank', 'width=400,height=400');
  if (!printWindow) {
    alert("Lütfen tarayıcınızın pop-up (açılır pencere) engelleyicisini bu site için kapatın.");
    return;
  }

  const date = new Date().toLocaleDateString('tr-TR');

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent(service.id)}`;

  const content = role === 'ADMIN' 
    ? `
      <div class="label">
        <div class="top-row">
          <img src="${qrUrl}" class="qr-code" />
          <div class="info">
            <div class="title">HürCELL Yönlendirme</div>
            <h1>${service.id}</h1>
          </div>
        </div>
        <h2>Servis: ${service.assignedTechnicianName || 'Belirtilmedi'}</h2>
        <p>${service.brand} ${service.model}</p>
        <p class="date">${date}</p>
      </div>
    `
    : `
      <div class="label">
        <div class="top-row">
          <img src="${qrUrl}" class="qr-code" />
          <div class="info">
            <div class="title">HürCELL Teknisyen</div>
            <h1>${service.id}</h1>
          </div>
        </div>
        <h2 class="status">${service.status.toUpperCase()}</h2>
        <p>${service.brand} ${service.model}</p>
        <p class="date">${date}</p>
      </div>
    `;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Etiket Yazdır - ${service.id}</title>
        <style>
          /* Typical thermal label printer size. Adjust width/height as needed */
          @page { margin: 0; size: 50mm 30mm; } 
          body { 
            font-family: 'Arial', sans-serif; 
            margin: 0; 
            padding: 2mm;
            text-align: center;
            background: white;
            color: black;
            width: 100%;
            height: 100%;
            box-sizing: border-box;
          }
          .label {
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            height: 100%;
          }
          .top-row {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            margin-bottom: 3px;
          }
          .qr-code {
            width: 25px;
            height: 25px;
          }
          .info {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
          }
          .title { font-size: 8px; font-weight: bold; margin-bottom: 1px; }
          h1 { font-size: 13px; margin: 0 0 2px 0; letter-spacing: 0px; font-weight: 900; }
          h2 { font-size: 11px; margin: 0 0 2px 0; border-bottom: 1px solid #000; padding-bottom: 2px; width: 100%; }
          .status { font-size: 13px; font-weight: 900; }
          p { font-size: 10px; margin: 1px 0; font-weight: 600; }
          .date { font-size: 8px; color: #333; margin-top: 2px; font-weight: normal; }
        </style>
      </head>
      <body>
        ${content}
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
              window.onafterprint = function() { window.close(); }
            }, 800); // Give time for QR image to load
          }
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
}
