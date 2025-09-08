import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Quote, PackageWithRelations, Product } from '../types';

interface PDFGeneratorProps {
  quote: Quote;
  packageData?: PackageWithRelations | null;
  selectedProducts?: Product[];
  totalSquares: number;
}

export async function generateQuotePDF({
  quote,
  packageData,
  selectedProducts,
  totalSquares
}: PDFGeneratorProps) {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 15;
  let yPosition = margin;

  // Helper function to add text with word wrap
  const addText = (text: string, x: number, y: number, maxWidth: number, fontSize: number = 11) => {
    pdf.setFontSize(fontSize);
    const lines = pdf.splitTextToSize(text, maxWidth);
    pdf.text(lines, x, y);
    return y + (lines.length * fontSize * 0.4); // Return new Y position
  };

  // Helper function to check if we need a new page
  const checkNewPage = (requiredHeight: number) => {
    if (yPosition + requiredHeight > pageHeight - margin) {
      pdf.addPage();
      yPosition = margin;
      addPageNumber();
      return true;
    }
    return false;
  };

  // Add page numbers
  let pageNumber = 1;
  const addPageNumber = () => {
    pdf.setFontSize(9);
    pdf.setTextColor(128, 128, 128);
    pdf.text(`Page ${pageNumber}`, pageWidth - margin - 15, pageHeight - 10);
    pdf.setTextColor(0, 0, 0);
    pageNumber++;
  };

  // Draw section header with background
  const drawSectionHeader = (title: string) => {
    checkNewPage(15);
    pdf.setFillColor(245, 247, 250);
    pdf.rect(margin, yPosition - 5, pageWidth - (margin * 2), 12, 'F');
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text(title, margin + 2, yPosition + 2);
    yPosition += 12;
  };

  // ==== HEADER ====
  pdf.setFontSize(24);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Honest Roofers', margin, yPosition);
  yPosition += 8;
  
  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'normal');
  pdf.text('Professional Roofing Solutions', margin, yPosition);
  yPosition += 6;
  pdf.text('(248) 717-0192 • www.honestroofers.com', margin, yPosition);
  yPosition += 12;

  // Date and Quote ID
  pdf.setFontSize(10);
  const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  pdf.text(`Date: ${today}`, margin, yPosition);
  pdf.text(`Quote ID: ${quote.token.toUpperCase()}`, pageWidth - margin - 40, yPosition);
  yPosition += 8;

  // Add a line
  pdf.setDrawColor(200, 200, 200);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 10;

  // ==== CUSTOMER INFORMATION ====
  drawSectionHeader('Customer Information');
  
  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`${quote.first_name} ${quote.last_name}`, margin, yPosition);
  yPosition += 5;
  pdf.text(`${quote.street}`, margin, yPosition);
  yPosition += 5;
  pdf.text(`${quote.city}, ${quote.state} ${quote.zip}`, margin, yPosition);
  yPosition += 5;
  pdf.text(`Phone: ${quote.phone}`, margin, yPosition);
  yPosition += 5;
  pdf.text(`Email: ${quote.email}`, margin, yPosition);
  yPosition += 12;

  // ==== PROPERTY DETAILS ====
  drawSectionHeader('Property Details');
  
  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'normal');
  
  const propertyDetails = [
    { label: 'Roof Type:', value: quote.roof_type },
    { label: 'Project Urgency:', value: quote.urgency },
    { label: 'Current Issues:', value: quote.current_issues || 'None reported' }
  ];

  propertyDetails.forEach(detail => {
    pdf.setFont('helvetica', 'bold');
    pdf.text(detail.label, margin, yPosition);
    pdf.setFont('helvetica', 'normal');
    pdf.text(detail.value, margin + 35, yPosition);
    yPosition += 6;
  });
  yPosition += 6;

  // ==== ROOF MEASUREMENTS ====
  drawSectionHeader('Roof Measurements');
  
  if (quote.measurements) {
    const measurements = quote.measurements as any;
    
    // Main measurements in two columns
    const measurementItems = [
      { label: 'Total Squares:', value: `${measurements.total_square || 0} squares` },
      { label: 'Eaves:', value: `${measurements.eaves || 0} ft` },
      { label: 'Valleys:', value: `${measurements.valleys || 0} ft` },
      { label: 'Ridges:', value: `${measurements.ridges || 0} ft` },
      { label: 'Rakes:', value: `${measurements.rakes || 0} ft` },
      { label: 'Hips:', value: `${measurements.hips || 0} ft` },
      { label: 'Starter:', value: `${measurements.starter || 0} ft` },
      { label: 'Pipes:', value: `${measurements.pipes || 0}` },
      { label: 'Chimneys:', value: `${measurements.chimneys || 0}` },
      { label: 'Skylights:', value: `${measurements.skylights || 0}` }
    ];

    // Draw in two columns
    const colWidth = (pageWidth - margin * 2) / 2;
    measurementItems.forEach((item, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const x = margin + (col * colWidth);
      const y = yPosition + (row * 6);
      
      pdf.setFont('helvetica', 'normal');
      pdf.text(item.label, x, y);
      pdf.text(item.value, x + 35, y);
      
      if (index === measurementItems.length - 1) {
        yPosition = y + 8;
      }
    });
  }

  // Garage Measurements (if included)
  if (quote.include_garage && quote.garage_measurements) {
    yPosition += 6;
    pdf.setFont('helvetica', 'bold');
    pdf.text('Garage Measurements (Included):', margin, yPosition);
    yPosition += 6;
    
    const garageMeasurements = quote.garage_measurements as any;
    pdf.setFont('helvetica', 'normal');
    
    const garageItems = [
      { label: 'Garage Squares:', value: `${garageMeasurements.total_square || 0} squares` },
      { label: 'Garage Eaves:', value: `${garageMeasurements.eaves || 0} ft` },
      { label: 'Garage Valleys:', value: `${garageMeasurements.valleys || 0} ft` },
      { label: 'Garage Ridges:', value: `${garageMeasurements.ridges || 0} ft` }
    ];

    garageItems.forEach(item => {
      pdf.text(item.label, margin + 5, yPosition);
      pdf.text(item.value, margin + 40, yPosition);
      yPosition += 5;
    });
  }

  // Total Project Squares
  yPosition += 6;
  pdf.setFont('helvetica', 'bold');
  pdf.setFillColor(255, 251, 235);
  pdf.rect(margin, yPosition - 4, pageWidth - (margin * 2), 10, 'F');
  pdf.text(`Total Project Squares: ${totalSquares.toFixed(2)} squares`, margin + 2, yPosition + 2);
  yPosition += 12;

  // Garage and Skylight Status
  if (quote.include_garage !== null) {
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Garage: ${quote.include_garage ? 'Included in project' : 'Not included'}`, margin, yPosition);
    yPosition += 6;
  }
  if (quote.replace_skylights !== null) {
    pdf.text(`Skylights: ${quote.replace_skylights ? 'Will be replaced' : 'Keep existing'}`, margin, yPosition);
    yPosition += 6;
  }
  yPosition += 6;

  // ==== SELECTED PACKAGE ====
  if (packageData) {
    checkNewPage(80);
    drawSectionHeader('Selected Roofing Package');
    
    // Package name and description
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`${packageData.brand} - ${packageData.line}`, margin, yPosition);
    yPosition += 10;

    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'normal');
    if (packageData.description) {
      yPosition = addText(packageData.description, margin, yPosition, pageWidth - (margin * 2));
      yPosition += 8;
    }

    // Package specifications in a box
    pdf.setFillColor(248, 249, 250);
    const specBoxHeight = 40;
    pdf.rect(margin, yPosition, pageWidth - (margin * 2), specBoxHeight, 'F');
    
    const specStartY = yPosition + 6;
    pdf.setFont('helvetica', 'bold');
    pdf.text('Key Specifications:', margin + 5, specStartY);
    
    pdf.setFont('helvetica', 'normal');
    const specs = [
      `Warranty: ${packageData.warranty}`,
      `Wind Rating: ${packageData.wind_rating || 'Not specified'}`,
      `Hail Rating: ${packageData.hail_rating || 'Not specified'}`,
      `Algae Protection: ${packageData.algae_protection || 'Not specified'}`,
      `Est. Lifespan: ${packageData.est_lifespan || 'Not specified'}`
    ];
    
    specs.forEach((spec, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const x = margin + 5 + (col * 90);
      const y = specStartY + 8 + (row * 6);
      pdf.text(spec, x, y);
    });
    
    yPosition += specBoxHeight + 8;

    // Package features
    if (packageData.features && packageData.features.length > 0) {
      checkNewPage(40);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Package Features:', margin, yPosition);
      yPosition += 6;
      
      pdf.setFont('helvetica', 'normal');
      packageData.features.forEach((feature: string) => {
        checkNewPage(8);
        pdf.text(`• ${feature}`, margin + 5, yPosition);
        yPosition += 5;
      });
      yPosition += 6;
    }
  }

  // ==== WHAT'S INCLUDED ====
  checkNewPage(50);
  drawSectionHeader("What's Included");
  
  const includedItems = [
    'Complete roof tear-off and disposal',
    'Installation of new roofing system',
    'Inspection and replacement of damaged decking (up to 1 sheet included)',
    'Installation of drip edge and flashing',
    'Installation of ice and water shield in vulnerable areas',
    'Installation of synthetic underlayment',
    'Installation of ridge vents for proper attic ventilation',
    'Complete cleanup with magnetic nail sweep',
    'Haul away and disposal of all debris',
    'Workmanship warranty',
    'Manufacturer material warranty'
  ];

  if (quote.replace_skylights) {
    includedItems.push('Skylight replacement');
  }

  pdf.setFont('helvetica', 'normal');
  includedItems.forEach(item => {
    checkNewPage(8);
    pdf.text(`✓ ${item}`, margin + 5, yPosition);
    yPosition += 5;
  });
  yPosition += 8;

  // ==== PRODUCTS INCLUDED ====
  if (packageData && packageData.products && packageData.products.length > 0) {
    checkNewPage(50);
    drawSectionHeader('Products & Materials');
    
    packageData.products.forEach((product: any) => {
      checkNewPage(30);
      
      // Product name and category
      pdf.setFont('helvetica', 'bold');
      pdf.text(product.name, margin, yPosition);
      yPosition += 5;
      
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      
      // Product details
      const details = [];
      if (product.category) details.push(`Category: ${product.category}`);
      if (product.brand) details.push(`Brand: ${product.brand}`);
      if (product.sku) details.push(`SKU: ${product.sku}`);
      
      details.forEach(detail => {
        pdf.text(detail, margin + 5, yPosition);
        yPosition += 4;
      });
      
      // Check for color selection
      if (quote.color_selections && selectedProducts) {
        const selectedVariant = selectedProducts.find(p => 
          p.parent_product_id === product.id || 
          (quote.color_selections && quote.color_selections[product.id] === p.id)
        );
        
        if (selectedVariant && selectedVariant.color_name) {
          pdf.setFont('helvetica', 'bold');
          pdf.text(`Selected Color: ${selectedVariant.color_name}`, margin + 5, yPosition);
          yPosition += 4;
        }
      }
      
      // Product description
      if (product.description) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9);
        yPosition = addText(product.description, margin + 5, yPosition + 2, pageWidth - (margin * 2) - 10, 9);
      }
      
      yPosition += 6;
      pdf.setFontSize(11);
    });
  }

  // ==== SERVICES INCLUDED ====
  if (packageData && packageData.services && packageData.services.length > 0) {
    checkNewPage(50);
    drawSectionHeader('Services Included');
    
    pdf.setFont('helvetica', 'normal');
    packageData.services.forEach((service: any) => {
      checkNewPage(12);
      
      pdf.setFont('helvetica', 'bold');
      pdf.text(service.service_name, margin, yPosition);
      yPosition += 5;
      
      if (service.description) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(10);
        yPosition = addText(service.description, margin + 5, yPosition, pageWidth - (margin * 2) - 10, 10);
        yPosition += 4;
      }
      
      pdf.setFontSize(11);
    });
    yPosition += 6;
  }

  // ==== WARRANTY INFORMATION ====
  checkNewPage(80);
  drawSectionHeader('Warranty Information');
  
  // Material Warranty
  if (packageData) {
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Material Warranty: ${packageData.warranty}`, margin, yPosition);
    yPosition += 6;
    
    if (packageData.material_warranty_summary) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      yPosition = addText(packageData.material_warranty_summary, margin, yPosition, pageWidth - (margin * 2), 10);
      yPosition += 8;
    }
    
    // Workmanship Warranty
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.text(`Workmanship Warranty: ${packageData.workmanship_warranty_years || '10 Years'}`, margin, yPosition);
    yPosition += 6;
    
    if (packageData.workmanship_warranty_summary) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      yPosition = addText(packageData.workmanship_warranty_summary, margin, yPosition, pageWidth - (margin * 2), 10);
      yPosition += 8;
    }
    
    pdf.setFontSize(11);
  }

  // ==== PROJECT INVESTMENT ====
  checkNewPage(100);
  drawSectionHeader('Project Investment Summary');
  
  if (packageData) {
    // Calculate all costs
    const materialCost = Math.round(packageData.price * 0.5);
    const laborCost = Math.round(packageData.price * 0.35);
    const dumpsterCost = 695;
    const permitCost = 350;
    const skylightCost = quote.replace_skylights ? 1200 : 0;
    const baseTotal = packageData.price;
    const finalTotal = baseTotal + skylightCost;
    
    // Create pricing table
    pdf.setFillColor(248, 249, 250);
    const tableStartY = yPosition;
    const tableHeight = skylightCost > 0 ? 85 : 75;
    pdf.rect(margin, tableStartY, pageWidth - (margin * 2), tableHeight, 'F');
    
    yPosition = tableStartY + 8;
    pdf.setFont('helvetica', 'normal');
    
    // Cost breakdown
    const costItems = [
      { label: 'Material Cost:', value: `$${materialCost.toLocaleString()}` },
      { label: 'Labor Cost:', value: `$${laborCost.toLocaleString()}` },
      { label: 'Dumpster Rental:', value: `$${dumpsterCost.toLocaleString()}` },
      { label: 'Building Permit:', value: `$${permitCost.toLocaleString()}` }
    ];
    
    costItems.forEach(item => {
      pdf.text(item.label, margin + 5, yPosition);
      pdf.text(item.value, pageWidth - margin - 40, yPosition);
      yPosition += 7;
    });
    
    // Subtotal
    pdf.setDrawColor(200, 200, 200);
    pdf.line(margin + 5, yPosition, pageWidth - margin - 5, yPosition);
    yPosition += 6;
    
    pdf.setFont('helvetica', 'bold');
    pdf.text('Package Total:', margin + 5, yPosition);
    pdf.text(`$${baseTotal.toLocaleString()}`, pageWidth - margin - 40, yPosition);
    yPosition += 7;
    
    // Additional costs
    if (skylightCost > 0) {
      pdf.setFont('helvetica', 'normal');
      pdf.text('Skylight Replacement:', margin + 5, yPosition);
      pdf.text(`$${skylightCost.toLocaleString()}`, pageWidth - margin - 40, yPosition);
      yPosition += 7;
      
      pdf.line(margin + 5, yPosition, pageWidth - margin - 5, yPosition);
      yPosition += 6;
    }
    
    // Final total
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.text('Total Investment:', margin + 5, yPosition);
    pdf.text(`$${finalTotal.toLocaleString()}`, pageWidth - margin - 40, yPosition);
    
    yPosition = tableStartY + tableHeight + 10;
  }

  // ==== NEXT STEPS ====
  checkNewPage(60);
  drawSectionHeader('Next Steps');
  
  const nextSteps = [
    '1. Review this quote and ensure all details are correct',
    '2. Contact us with any questions or concerns',
    '3. Schedule your pre-installation inspection',
    '4. Sign the contract and submit your deposit',
    '5. We\'ll schedule your installation date'
  ];
  
  pdf.setFont('helvetica', 'normal');
  nextSteps.forEach(step => {
    checkNewPage(8);
    pdf.text(step, margin, yPosition);
    yPosition += 6;
  });

  // ==== TERMS & CONDITIONS ====
  checkNewPage(80);
  yPosition += 10;
  drawSectionHeader('Terms & Conditions');
  
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  
  const terms = [
    '• This quote is valid for 30 days from the date above.',
    '• Prices are based on the measurements provided and may be subject to change based on final inspection.',
    '• Additional decking replacement beyond 1 sheet will be charged at $75 per sheet.',
    '• Payment terms: 50% deposit upon contract signing, 50% upon completion.',
    '• All work is guaranteed under our workmanship warranty.',
    '• Permit costs may vary by municipality.',
    '• Weather conditions may affect scheduling.',
    '• Property owner is responsible for removing or protecting valuable items near the work area.'
  ];
  
  terms.forEach(term => {
    checkNewPage(6);
    yPosition = addText(term, margin, yPosition, pageWidth - (margin * 2), 9);
    yPosition += 3;
  });

  // ==== FOOTER ON LAST PAGE ====
  yPosition = pageHeight - 30;
  pdf.setDrawColor(200, 200, 200);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 8;
  
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0, 0, 0);
  pdf.text('Honest Roofers', pageWidth / 2, yPosition, { align: 'center' });
  yPosition += 5;
  
  pdf.setFont('helvetica', 'normal');
  pdf.text('(248) 717-0192 • info@honestroofers.com • www.honestroofers.com', pageWidth / 2, yPosition, { align: 'center' });
  
  // Add final page number
  addPageNumber();

  // Save the PDF
  const fileName = `Honest_Roofers_Quote_${quote.last_name}_${quote.token.toUpperCase()}_${new Date().toISOString().split('T')[0]}.pdf`;
  pdf.save(fileName);
}