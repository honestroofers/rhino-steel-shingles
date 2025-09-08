// app/package-overview/[token]/[packageId]/components/PrintStyles.tsx
export function PrintStyles() {
  return (
    <style dangerouslySetInnerHTML={{ __html: `
      @media print {
        * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
        }
        
        body {
          margin: 0;
          padding: 0;
          font-size: 11pt;
          line-height: 1.5;
          color: #000;
          background: white;
        }
        
        body * {
          visibility: hidden;
        }
        
        #print-content, #print-content * {
          visibility: visible;
        }
        
        #print-content {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          padding: 0;
          background: white;
        }
        
        @page {
          size: letter;
          margin: 0.75in;
        }
        
        @page:first {
          margin-top: 0.5in;
        }
        
        .no-print {
          display: none !important;
        }
        
        .print-only {
          display: block !important;
        }
        
        .print-avoid-break {
          page-break-inside: avoid;
          break-inside: avoid;
        }
        
        .print-break-before {
          page-break-before: always;
          break-before: always;
        }
        
        .print-section {
          page-break-inside: avoid;
          break-inside: avoid;
          margin-bottom: 20px;
        }
        
        img {
          max-width: 100%;
          height: auto;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        
        .product-card-print {
          page-break-inside: avoid;
          break-inside: avoid;
          border: 1px solid #ddd;
          padding: 12px;
          margin-bottom: 12px;
        }
        
        h1, h2, h3, h4 {
          page-break-after: avoid;
          break-after: avoid;
          margin-top: 0;
        }
        
        p {
          orphans: 3;
          widows: 3;
        }
        
        .warranty-section {
          page-break-inside: avoid;
          break-inside: avoid;
          margin-bottom: 20px;
        }
        
        .price-breakdown-print {
          background-color: #f5f5f5 !important;
          padding: 15px;
          border-radius: 8px;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        
        .features-list {
          page-break-inside: avoid;
          break-inside: avoid;
        }
        
        .specs-grid {
          page-break-inside: avoid;
          break-inside: avoid;
        }
        
        .products-print-grid {
          display: block !important;
        }
        
        .products-print-grid > div {
          margin-bottom: 15px;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        
        .print-title {
          font-size: 24pt;
          font-weight: bold;
          margin-bottom: 10px;
        }
        
        .print-subtitle {
          font-size: 18pt;
          color: #333;
          margin-bottom: 20px;
        }
        
        .print-section-title {
          font-size: 14pt;
          font-weight: bold;
          margin-bottom: 10px;
          margin-top: 20px;
        }
        
        .print-border {
          border: 1px solid #ddd;
          padding: 15px;
          margin-bottom: 20px;
          border-radius: 4px;
        }
        
        .print-footer {
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #ddd;
          font-size: 10pt;
          color: #666;
        }
      }
      
      @media screen {
        .print-only {
          display: none !important;
        }
      }
    `}} />
  );
}