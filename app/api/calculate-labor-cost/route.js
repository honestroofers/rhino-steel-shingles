import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  try {
    const { token, packageId } = await request.json();
    
    // Check if this is the Tilcor Steel Shingles package
    const isTilcorSteel = packageId === '22' || packageId === 22;
    
    // Get quote with measurements
    const { data: quote, error: quoteError } = await supabase
      .from('quotes')
      .select('measurements, garage_measurements, include_garage, replace_skylights')
      .eq('token', token)
      .single();
      
    if (quoteError) {
      return Response.json({ error: 'Quote not found' }, { status: 404 });
    }
    
    // Extract measurements
    const measurements = quote.measurements || {};
    const garageMeasurements = quote.garage_measurements || {};
    
    // Get waste factor
    const wasteFactorPercent = parseFloat(measurements.waste_factor || 10);
    const wasteFactor = 1 + (wasteFactorPercent / 100);
    
    // Combine all measurements (roof + garage if included)
    const allMeasurements = { ...measurements };
    if (quote.include_garage && garageMeasurements) {
      for (const [key, value] of Object.entries(garageMeasurements)) {
        // Check if value exists and is not waste_factor or notes
        if (value && key !== 'waste_factor' && key !== 'notes') {
          // Parse both as floats since they're stored as strings
          const roofValue = parseFloat(allMeasurements[key]) || 0;
          const garageValue = parseFloat(value) || 0;
          allMeasurements[key] = (roofValue + garageValue).toString();
        }
      }
    }
    
    // Fetch all services to get pricing
    const { data: services, error: servicesError } = await supabase
      .from('services')
      .select('*');
      
    if (servicesError) {
      console.error('Services fetch error:', servicesError);
      return Response.json({ error: 'Failed to fetch services' }, { status: 500 });
    }
    
    // Create service lookup map
    const serviceMap = {};
    services.forEach(service => {
      serviceMap[service.service_name] = service;
    });
    
    // Calculate total roof area for pricing structure
    const area3to7 = parseFloat(allMeasurements.roof_area_3_to_7 || 0);
    const area8to9 = parseFloat(allMeasurements.roof_area_8_to_9 || 0);
    const area10plus = parseFloat(allMeasurements.roof_area_10_plus || 0);
    const totalRoofArea = area3to7 + area8to9 + area10plus;
    
    // Labor calculations array
    const laborCalculations = [];
    let totalLaborCost = 0;
    
    // 1. Roof Tear-Off/Replace - Different logic for Tilcor Steel vs Standard
    
    if (isTilcorSteel) {
      // For Tilcor Steel Shingles, use single service for all areas
      if (totalRoofArea > 0) {
        const service = serviceMap['Steel Shingle Install/Tear-Off'];
        if (service) {
          const totalSquareWithWaste = totalRoofArea * wasteFactor;
          const cost = totalSquareWithWaste * service.price_per_unit;
          
          laborCalculations.push({
            task: 'Steel Shingle Install/Tear-Off',
            service_name: service.service_name,
            description: service.description || 'Remove existing roofing and install steel shingle system',
            calculation_type: 'roof_installation',
            formula: `${totalRoofArea} squares × ${wasteFactor.toFixed(2)} waste factor × ${service.price_per_unit}/square = ${cost.toFixed(2)}`,
            squares: totalRoofArea,
            squares_with_waste: totalSquareWithWaste,
            waste_factor: wasteFactor,
            rate_per_unit: service.price_per_unit,
            unit_of_measure: service.unit_of_measure,
            total_cost: cost
          });
          
          totalLaborCost += cost;
        }
      }
    } else {
      // Standard packages use pitch-based pricing
      
      // Area 3/12 to 7/12
      if (area3to7 > 0) {
        const service = serviceMap['Roof Tear-Off/Replace (7:12 or Less)'];
        if (service) {
          const squaresWithWaste = area3to7 * wasteFactor;
          const cost = squaresWithWaste * service.price_per_unit;
          
          laborCalculations.push({
            task: 'Roof Tear-Off/Replace (3/12 to 7/12)',
            service_name: service.service_name,
            description: service.description || 'Remove existing roofing and install new system',
            calculation_type: 'roof_installation',
            pitch_range: '3/12 to 7/12',
            formula: `${area3to7} squares × ${wasteFactor.toFixed(2)} waste factor × ${service.price_per_unit}/square = ${cost.toFixed(2)}`,
            squares: area3to7,
            squares_with_waste: squaresWithWaste,
            waste_factor: wasteFactor,
            rate_per_unit: service.price_per_unit,
            unit_of_measure: service.unit_of_measure,
            total_cost: cost
          });
          
          totalLaborCost += cost;
        }
      }
      
      // Area 8/12 to 9/12
      if (area8to9 > 0) {
        const service = serviceMap['Roof Tear-Off/Replace (8:12 to 9:12)'];
        if (service) {
          const squaresWithWaste = area8to9 * wasteFactor;
          const cost = squaresWithWaste * service.price_per_unit;
          
          laborCalculations.push({
            task: 'Roof Tear-Off/Replace (8/12 to 9/12)',
            service_name: service.service_name,
            description: service.description || 'Remove existing roofing and install new system - steep slope',
            calculation_type: 'roof_installation',
            pitch_range: '8/12 to 9/12',
            formula: `${area8to9} squares × ${wasteFactor.toFixed(2)} waste factor × ${service.price_per_unit}/square = ${cost.toFixed(2)}`,
            squares: area8to9,
            squares_with_waste: squaresWithWaste,
            waste_factor: wasteFactor,
            rate_per_unit: service.price_per_unit,
            unit_of_measure: service.unit_of_measure,
            total_cost: cost
          });
          
          totalLaborCost += cost;
        }
      }
      
      // Area 10/12+
      if (area10plus > 0) {
        const service = serviceMap['Roof Tear-Off/Replace (10:12 to 12:12)'];
        if (service) {
          const squaresWithWaste = area10plus * wasteFactor;
          const cost = squaresWithWaste * service.price_per_unit;
          
          laborCalculations.push({
            task: 'Roof Tear-Off/Replace (10/12+)',
            service_name: service.service_name,
            description: service.description || 'Remove existing roofing and install new system - very steep slope',
            calculation_type: 'roof_installation',
            pitch_range: '10/12+',
            formula: `${area10plus} squares × ${wasteFactor.toFixed(2)} waste factor × ${service.price_per_unit}/square = ${cost.toFixed(2)}`,
            squares: area10plus,
            squares_with_waste: squaresWithWaste,
            waste_factor: wasteFactor,
            rate_per_unit: service.price_per_unit,
            unit_of_measure: service.unit_of_measure,
            total_cost: cost
          });
          
          totalLaborCost += cost;
        }
      }
    }
    
    // 2. Extra Layer Tear-Off
    if (allMeasurements.extra_layer === 'yes') {
      const totalSquare = parseFloat(allMeasurements.total_square || 0);
      if (totalSquare > 0) {
        const service = serviceMap['Extra Layer Tear-Off'];
        if (service) {
          const cost = totalSquare * service.price_per_unit;
          
          laborCalculations.push({
            task: 'Extra Layer Tear-Off',
            service_name: service.service_name,
            description: service.description || 'Remove additional layer of existing shingles',
            calculation_type: 'roof_installation',
            formula: `${totalSquare} squares × $${service.price_per_unit}/square = $${cost.toFixed(2)}`,
            squares: totalSquare,
            rate_per_unit: service.price_per_unit,
            unit_of_measure: service.unit_of_measure,
            total_cost: cost
          });
          
          totalLaborCost += cost;
        }
      }
    }
    
    // 3. Skylights
    const skylightCount = parseFloat(allMeasurements.skylights || 0);
    if (skylightCount > 0) {
      const serviceName = quote.replace_skylights 
        ? 'Skylight Replacement' 
        : 'Re-Flash Existing Skylight';
      
      const service = serviceMap[serviceName];
      if (service) {
        const cost = skylightCount * service.price_per_unit;
        
        laborCalculations.push({
          task: serviceName,
          service_name: service.service_name,
          description: service.description || (quote.replace_skylights ? 'Remove and replace skylights' : 'Re-flash existing skylights'),
          calculation_type: 'skylights',
          formula: `${skylightCount} skylights × $${service.price_per_unit}/skylight = $${cost.toFixed(2)}`,
          count: skylightCount,
          rate_per_unit: service.price_per_unit,
          unit_of_measure: service.unit_of_measure,
          total_cost: cost
        });
        
        totalLaborCost += cost;
      }
    }
    
    // 4. Box Vents to Eliminate
    const boxVentsToEliminate = parseFloat(allMeasurements.box_vents_to_eliminate || 0);
    if (boxVentsToEliminate > 0) {
      const service = serviceMap['Plug Box Vent Openings'];
      if (service) {
        const cost = boxVentsToEliminate * service.price_per_unit;
        
        laborCalculations.push({
          task: 'Plug Box Vent Openings',
          service_name: service.service_name,
          description: service.description || 'Remove and seal box vent openings',
          calculation_type: 'ventilation',
          formula: `${boxVentsToEliminate} vents × $${service.price_per_unit}/vent = $${cost.toFixed(2)}`,
          count: boxVentsToEliminate,
          rate_per_unit: service.price_per_unit,
          unit_of_measure: service.unit_of_measure,
          total_cost: cost
        });
        
        totalLaborCost += cost;
      }
    }
    
    // 5. Ridge Vent Installation - ONLY if new_box_vents is 0
    const newBoxVents = parseFloat(allMeasurements.new_box_vents || 0);
    const ridges = parseFloat(allMeasurements.ridges || 0);
    if (ridges > 0 && newBoxVents === 0) {
      const service = serviceMap['Hand Nail Ridge Vent'];
      if (service) {
        const cost = ridges * service.price_per_unit;
        
        laborCalculations.push({
          task: 'Hand Nail Ridge Vent',
          service_name: service.service_name,
          description: service.description || 'Install ridge vent with hand nailing',
          calculation_type: 'ventilation',
          formula: `${ridges} linear ft × $${service.price_per_unit}/ft = $${cost.toFixed(2)}`,
          linear_feet: ridges,
          rate_per_unit: service.price_per_unit,
          unit_of_measure: service.unit_of_measure,
          total_cost: cost
        });
        
        totalLaborCost += cost;
      }
    }
    
    // 6. Chimney Flashing
    const chimneys = parseFloat(allMeasurements.chimneys || 0);
    if (chimneys > 0) {
      const service = serviceMap['Chimney Flashing Replacement'];
      if (service) {
        const cost = chimneys * service.price_per_unit;
        
        laborCalculations.push({
          task: 'Chimney Flashing Replacement',
          service_name: service.service_name,
          description: service.description || 'Remove and replace chimney flashing',
          calculation_type: 'flashing',
          formula: `${chimneys} chimney(s) × $${service.price_per_unit}/chimney = $${cost.toFixed(2)}`,
          count: chimneys,
          rate_per_unit: service.price_per_unit,
          unit_of_measure: service.unit_of_measure,
          total_cost: cost
        });
        
        totalLaborCost += cost;
      }
    }
    
    // 7. Chimney Saddles
    const chimneySaddles = parseFloat(allMeasurements.chimney_saddles || 0);
    if (chimneySaddles > 0) {
      const service = serviceMap['Build Chimney Saddle'];
      if (service) {
        const cost = chimneySaddles * service.price_per_unit;
        
        laborCalculations.push({
          task: 'Build Chimney Saddle',
          service_name: service.service_name,
          description: service.description || 'Build and install chimney saddle/cricket',
          calculation_type: 'flashing',
          formula: `${chimneySaddles} saddle(s) × $${service.price_per_unit}/saddle = $${cost.toFixed(2)}`,
          count: chimneySaddles,
          rate_per_unit: service.price_per_unit,
          unit_of_measure: service.unit_of_measure,
          total_cost: cost
        });
        
        totalLaborCost += cost;
      }
    }
    
    // 8. Edge Vent
    if (allMeasurements.edge_vent === 'yes') {
      const eaves = parseFloat(allMeasurements.eaves || 0);
      if (eaves > 0) {
        const service = serviceMap['Edge Vent Installation'];
        if (service) {
          const cost = eaves * service.price_per_unit;
          
          laborCalculations.push({
            task: 'Edge Vent Installation',
            service_name: service.service_name,
            description: service.description || 'Install edge vent along eaves',
            calculation_type: 'ventilation',
            formula: `${eaves} linear ft × $${service.price_per_unit}/ft = $${cost.toFixed(2)}`,
            linear_feet: eaves,
            rate_per_unit: service.price_per_unit,
            unit_of_measure: service.unit_of_measure,
            total_cost: cost
            });
          
          totalLaborCost += cost;
        }
      }
    }
    
    // 9. Attic Baffles
    const atticBaffles = parseFloat(allMeasurements.attic_baffles || 0);
    if (atticBaffles > 0) {
      const service = serviceMap['Install Attic Baffles'];
      if (service) {
        const cost = atticBaffles * service.price_per_unit;
        
        laborCalculations.push({
          task: 'Install Attic Baffles',
          service_name: service.service_name,
          description: service.description || 'Install attic ventilation baffles',
          calculation_type: 'ventilation',
          formula: `${atticBaffles} baffles × $${service.price_per_unit}/baffle = $${cost.toFixed(2)}`,
          count: atticBaffles,
          rate_per_unit: service.price_per_unit,
          unit_of_measure: service.unit_of_measure,
          total_cost: cost
        });
        
        totalLaborCost += cost;
      }
    }
    
    // 10. Plywood Sheets
    const plywoodSheets = parseFloat(allMeasurements.plywood_sheets || 0);
    if (plywoodSheets > 0) {
      const service = serviceMap['Plywood Sheet Replacement'];
      if (service) {
        const cost = plywoodSheets * service.price_per_unit;
        
        laborCalculations.push({
          task: 'Plywood Sheet Replacement',
          service_name: service.service_name,
          description: service.description || 'Replace damaged plywood decking',
          calculation_type: 'decking',
          formula: `${plywoodSheets} sheets × $${service.price_per_unit}/sheet = $${cost.toFixed(2)}`,
          count: plywoodSheets,
          rate_per_unit: service.price_per_unit,
          unit_of_measure: service.unit_of_measure,
          total_cost: cost
        });
        
        totalLaborCost += cost;
      }
    }
    
    // 11. Fascia Boards (quantity / 8)
    const fasciaBoards = parseFloat(allMeasurements.fascia_boards || 0);
    if (fasciaBoards > 0) {
      const service = serviceMap['1x6 Fascia Board Replacement'];
      if (service) {
        const adjustedQuantity = fasciaBoards / 8;
        const cost = adjustedQuantity * service.price_per_unit;
        
        laborCalculations.push({
          task: '1x6 Fascia Board Replacement',
          service_name: service.service_name,
          description: service.description || 'Replace fascia boards',
          calculation_type: 'decking',
          formula: `${fasciaBoards} boards ÷ 8 = ${adjustedQuantity.toFixed(2)} × $${service.price_per_unit}/unit = $${cost.toFixed(2)}`,
          count: fasciaBoards,
          adjusted_quantity: adjustedQuantity,
          rate_per_unit: service.price_per_unit,
          unit_of_measure: service.unit_of_measure,
          total_cost: cost
        });
        
        totalLaborCost += cost;
      }
    }
    
    // 12. 1x6 Planks (quantity / 8)
    const planks1x6 = parseFloat(allMeasurements.planks_1x6 || 0);
    if (planks1x6 > 0) {
      const service = serviceMap['1x6 Deck Board Replacement'];
      if (service) {
        const adjustedQuantity = planks1x6 / 8;
        const cost = adjustedQuantity * service.price_per_unit;
        
        laborCalculations.push({
          task: '1x6 Deck Board Replacement',
          service_name: service.service_name,
          description: service.description || 'Replace deck boards',
          calculation_type: 'decking',
          formula: `${planks1x6} planks ÷ 8 = ${adjustedQuantity.toFixed(2)} × $${service.price_per_unit}/unit = $${cost.toFixed(2)}`,
          count: planks1x6,
          adjusted_quantity: adjustedQuantity,
          rate_per_unit: service.price_per_unit,
          unit_of_measure: service.unit_of_measure,
          total_cost: cost
        });
        
        totalLaborCost += cost;
      }
    }
    
    // ==================================================
    // PROFIT STRUCTURE (DIFFERENT FOR TILCOR STEEL)
    // ==================================================
    
    // Base profit - different for Tilcor Steel
    const baseProfit = isTilcorSteel ? 1000 : 500;
    totalLaborCost += baseProfit;
    
    // Add base profit to calculations array for transparency
    laborCalculations.push({
      task: 'Base Profit',
      service_name: 'Base Profit',
      description: isTilcorSteel ? 'Base profit margin (Steel Shingles)' : 'Base profit margin',
      calculation_type: 'profit',
      formula: `$${baseProfit} flat fee`,
      rate_per_unit: baseProfit,
      unit_of_measure: 'project',
      total_cost: baseProfit
    });
    
    // Add overage for squares over 20 (same $100/square for both)
    const squaresOver20 = Math.max(0, totalRoofArea - 20);
    if (squaresOver20 > 0) {
      const overageCharge = squaresOver20 * 100;
      totalLaborCost += overageCharge;
      
      // Add overage to calculations array
      laborCalculations.push({
        task: 'Overage Charge',
        service_name: 'Overage Charge',
        description: 'Additional charge for roofs over 20 squares',
        calculation_type: 'profit',
        formula: `${squaresOver20} squares over 20 × $100/square = $${overageCharge.toFixed(2)}`,
        squares: squaresOver20,
        rate_per_unit: 100,
        unit_of_measure: 'square',
        total_cost: overageCharge
      });
    }
    
    // ==================================================
    // PROJECT MANAGEMENT FEE (DIFFERENT FOR TILCOR STEEL)
    // ==================================================
    
    const managementService = serviceMap['Project Management Fee'];
    const managementFeeAmount = isTilcorSteel ? 3000 : 1500;
    
    const managementFeeCalculation = {
      task: 'Project Management Fee',
      service_name: managementService?.service_name || 'Project Management Fee',
      description: managementService?.description || 'Project coordination, scheduling, quality control, and customer communication',
      calculation_type: 'management',
      formula: `$${managementFeeAmount} flat fee${isTilcorSteel ? ' (Steel Shingles)' : ''}`,
      rate_per_unit: managementFeeAmount,
      unit_of_measure: 'project',
      total_cost: managementFeeAmount
    };
    
    // Return results
    return Response.json({
      success: true,
      is_tilcor_steel: isTilcorSteel,
      measurements: {
        total_roof_area: totalRoofArea,
        area_3_to_7: area3to7,
        area_8_to_9: area8to9,
        area_10_plus: area10plus,
        waste_factor: wasteFactor,
        waste_factor_percent: wasteFactorPercent,
        includes_garage: quote.include_garage,
        new_box_vents: newBoxVents,
        ridge_vent_skipped: newBoxVents > 0,
        // Pricing structure info
        pricing_structure: {
          base_profit: baseProfit,
          squares_over_20: squaresOver20,
          overage_charge: squaresOver20 > 0 ? squaresOver20 * 100 : 0,
          management_fee: managementFeeAmount,
          package_type: isTilcorSteel ? 'Tilcor Steel Shingles' : 'Standard Package'
        }
      },
      calculations: laborCalculations,
      total_labor_cost: Math.round(totalLaborCost),
      // Management fee as separate item
      management_fee: {
        ...managementFeeCalculation,
        total_cost: Math.round(managementFeeCalculation.total_cost)
      },
      breakdown: {
        roof_installation: laborCalculations.filter(c => c.calculation_type === 'roof_installation'),
        skylights: laborCalculations.filter(c => c.calculation_type === 'skylights'),
        ventilation: laborCalculations.filter(c => c.calculation_type === 'ventilation'),
        flashing: laborCalculations.filter(c => c.calculation_type === 'flashing'),
        decking: laborCalculations.filter(c => c.calculation_type === 'decking'),
        profit: laborCalculations.filter(c => c.calculation_type === 'profit')
      },
      services_used: laborCalculations.map(calc => ({
        service_name: calc.service_name,
        quantity: calc.adjusted_quantity || calc.count || calc.linear_feet || calc.squares_with_waste || calc.squares,
        unit_price: calc.rate_per_unit,
        total: calc.total_cost
      }))
    });
    
  } catch (error) {
    console.error('Error calculating labor:', error);
    return Response.json({ error: 'Failed to calculate labor' }, { status: 500 });
  }
}