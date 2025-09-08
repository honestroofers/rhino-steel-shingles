import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  try {
    const { token, packageId } = await request.json();
    
    // Get quote with measurements
    const { data: quote, error: quoteError } = await supabase
      .from('quotes')
      .select('measurements, garage_measurements, include_garage, state')
      .eq('token', token)
      .single();
      
    if (quoteError) {
      return Response.json({ error: 'Quote not found' }, { status: 404 });
    }
    
    // Get package details to check the name
    const { data: packageDetails } = await supabase
      .from('packages')
      .select('brand, line')
      .eq('id', packageId)
      .single();

    // Check if this is the Honest Basics package
    const isHonestBasics = packageDetails && 
      (packageDetails.brand === 'Honest Basics' || 
       (packageDetails.brand === 'Honest' && packageDetails.line === 'Basics'));
    
    // Extract measurements and waste factor
    const measurements = quote.measurements || {};
    const garageMeasurements = quote.garage_measurements || {};
    
    // Get waste factor and convert from percentage to decimal
    // If stored as 17, convert to 1.17
    const wasteFactorPercent = parseFloat(measurements.waste_factor || 10); // Default 10%
    const wasteFactor = 1 + (wasteFactorPercent / 100);
    
    // Sales tax rates by state (as of 2025 - these should be maintained in a database)
    const salesTaxRates = {
      'AL': 0.04,    // Alabama - 4%
      'AK': 0.00,    // Alaska - 0%
      'AZ': 0.056,   // Arizona - 5.6%
      'AR': 0.065,   // Arkansas - 6.5%
      'CA': 0.0725,  // California - 7.25%
      'CO': 0.029,   // Colorado - 2.9%
      'CT': 0.0635,  // Connecticut - 6.35%
      'DE': 0.00,    // Delaware - 0%
      'FL': 0.06,    // Florida - 6%
      'GA': 0.04,    // Georgia - 4%
      'HI': 0.04,    // Hawaii - 4%
      'ID': 0.06,    // Idaho - 6%
      'IL': 0.0625,  // Illinois - 6.25%
      'IN': 0.07,    // Indiana - 7%
      'IA': 0.06,    // Iowa - 6%
      'KS': 0.065,   // Kansas - 6.5%
      'KY': 0.06,    // Kentucky - 6%
      'LA': 0.0445,  // Louisiana - 4.45%
      'ME': 0.055,   // Maine - 5.5%
      'MD': 0.06,    // Maryland - 6%
      'MA': 0.0625,  // Massachusetts - 6.25%
      'MI': 0.06,    // Michigan - 6%
      'MN': 0.06875, // Minnesota - 6.875%
      'MS': 0.07,    // Mississippi - 7%
      'MO': 0.04225, // Missouri - 4.225%
      'MT': 0.00,    // Montana - 0%
      'NE': 0.055,   // Nebraska - 5.5%
      'NV': 0.0685,  // Nevada - 6.85%
      'NH': 0.00,    // New Hampshire - 0%
      'NJ': 0.06625, // New Jersey - 6.625%
      'NM': 0.05125, // New Mexico - 5.125%
      'NY': 0.04,    // New York - 4%
      'NC': 0.0475,  // North Carolina - 4.75%
      'ND': 0.05,    // North Dakota - 5%
      'OH': 0.0575,  // Ohio - 5.75%
      'OK': 0.045,   // Oklahoma - 4.5%
      'OR': 0.00,    // Oregon - 0%
      'PA': 0.06,    // Pennsylvania - 6%
      'RI': 0.07,    // Rhode Island - 7%
      'SC': 0.06,    // South Carolina - 6%
      'SD': 0.045,   // South Dakota - 4.5%
      'TN': 0.07,    // Tennessee - 7%
      'TX': 0.0625,  // Texas - 6.25%
      'UT': 0.0485,  // Utah - 4.85%
      'VT': 0.06,    // Vermont - 6%
      'VA': 0.053,   // Virginia - 5.3%
      'WA': 0.065,   // Washington - 6.5%
      'WV': 0.06,    // West Virginia - 6%
      'WI': 0.05,    // Wisconsin - 5%
      'WY': 0.04,    // Wyoming - 4%
      'DC': 0.06     // D.C. - 6%
    };
    
    // Get the sales tax rate for the user's state
    const userState = quote.state?.toUpperCase() || 'MI'; // Default to Michigan if no state
    const salesTaxRate = salesTaxRates[userState] || 0.06; // Default 6% if state not found
    
    // Calculate total squares including garage if needed
    let totalSquares = parseFloat(measurements.total_square || 0);
    
    if (quote.include_garage && garageMeasurements.total_square) {
      totalSquares += parseFloat(garageMeasurements.total_square);
    }
    
    // Get package products with coverage info
    const { data: packageProducts, error: packageError } = await supabase
      .from('package_products')
      .select(`
        product:products!inner(
          id,
          name,
          category,
          brand,
          price_per_unit,
          unit_of_measure,
          coverage_per_unit,
          sku
        )
      `)
      .eq('package_id', packageId);
      
    if (packageError) {
      console.error('Package fetch error:', packageError);
      return Response.json({ error: 'Package not found' }, { status: 404 });
    }
    
    // Fetch additional products by exact names or SKUs
    const { data: additionalProducts } = await supabase
      .from('products')
      .select('*')
      .or(`name.in.(SmartVent Intake Vent,Attic Insulation Rafter Baffle,4' x 8' Sheet of OSB,1" x 6" Wood Board,Box Exhaust Vent),sku.in.(14MISF988B,14QAAWFBK,ATCS24B14,14IP81894,0150080103,0150080011,CAPMASTER,BATHVENT,KITCHENVENT,14CLADE2)`);
    
    // Create a map of additional products by exact name or SKU
    const additionalProductMap = {};
    if (additionalProducts) {
      additionalProducts.forEach(product => {
        switch(product.name) {
          case 'SmartVent Intake Vent':
            additionalProductMap.smartVent = product;
            break;
          case 'Attic Insulation Rafter Baffle':
            additionalProductMap.atticBaffle = product;
            break;
          case '4\' x 8\' Sheet of OSB':
            additionalProductMap.osb = product;
            break;
          case '1" x 6" Wood Board':
            additionalProductMap.woodBoard = product;
            break;
          case 'Box Exhaust Vent':
            additionalProductMap.boxVent = product;
            break;
        }
        
        // Map by SKU for flashing products and fasteners
        switch(product.sku) {
          case '14MISF988B':
            additionalProductMap.stepFlashing = product;
            break;
          case '14QAAWFBK':
            additionalProductMap.wallFlashing = product;
            break;
          case 'ATCS24B14':
            additionalProductMap.aluminumTrimCoil = product;
            break;
          case '14IP81894':
            additionalProductMap.pipeBoots = product;
            break;
          case '0150080103':
            additionalProductMap.plasticCapNails = product;
            break;
          case '0150080011':
            additionalProductMap.coilNails = product;
            break;
          case 'CAPMASTER':
            additionalProductMap.pipeBootCover = product;
            break;
          case 'BATHVENT':
            additionalProductMap.bathroomVent = product;
            break;
          case 'KITCHENVENT':
            additionalProductMap.kitchenVent = product;
            break;
          case '14CLADE2':
            additionalProductMap.dripEdge = product;
            break;
        }
      });
    }
    
    // Debug: Log what we're getting
    console.log('Package products:', packageProducts?.map(p => ({
      name: p.product.name,
      category: p.product.category,
      coverage_per_unit: p.product.coverage_per_unit,
      sku: p.product.sku
    })));
    console.log('Additional products found:', additionalProductMap);
    console.log('Is Honest Basics package:', isHonestBasics);
    
    // Calculate material costs
    const calculations = [];
    let totalMaterialCost = 0;
    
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
    
    // Check if we're using box vents instead of ridge vents
    const newBoxVents = parseFloat(allMeasurements.new_box_vents || 0);
    const useBoxVents = newBoxVents > 0;
    
    for (const item of packageProducts) {
      const product = item.product;
      const category = product.category?.toLowerCase();
      
      // Skip products that are handled as additional products
      if (product.sku === '14MISF988B' || 
          product.sku === '14QAAWFBK' || 
          product.sku === 'ATCS24B14' ||
          product.sku === '14IP81894' ||
          product.sku === '0150080103' ||
          product.sku === '0150080011' ||
          product.sku === '14CLADE2' ||
          category === 'drip edge') {
        continue;
      }
      
      // Handle shingles
      if (category === 'shingle') {
        // Formula: (total_square * waste_factor) * 3 = bundles needed
        const squaresWithWaste = totalSquares * wasteFactor;
        const bundlesNeeded = Math.ceil(squaresWithWaste * 3);
        
        // Only add if quantity > 0
        if (bundlesNeeded > 0) {
          const cost = bundlesNeeded * product.price_per_unit;
          
          calculations.push({
            product_id: product.id,
            product_name: product.name,
            category: product.category,
            calculation_type: 'shingle',
            formula: `(${totalSquares} squares Ã— ${wasteFactor.toFixed(2)} waste factor) Ã— 3 bundles/square = ${bundlesNeeded} bundles`,
            total_squares: totalSquares,
            waste_factor: wasteFactor,
            waste_factor_percent: wasteFactorPercent,
            bundles_per_square: 3,
            quantity_needed: bundlesNeeded,
            unit_price: product.price_per_unit,
            unit_of_measure: product.unit_of_measure || 'bundles',
            total_cost: cost
          });
          
          totalMaterialCost += cost;
        }
      }
      
      // Handle Ice & Water Shield
else if (category === 'ice & water shield' || category === 'ice and water shield') {
  const eaves = parseFloat(allMeasurements.eaves || 0);
  const valleys = parseFloat(allMeasurements.valleys || 0);
  const step = parseFloat(allMeasurements.step || 0);
  
  // Adjust eaves multiplier based on package
  // Honest Basics: 3 ft coverage (eaves Ã— 1)
  // All others: 6 ft coverage (eaves Ã— 2)
  const eavesMultiplier = isHonestBasics ? 1 : 2;
  
  const linearFeet = ((eaves * eavesMultiplier) + valleys + step) * wasteFactor;
  const rollsNeeded = Math.ceil(linearFeet / 66.7);
  
  // Only add if quantity > 0
  if (rollsNeeded > 0) {
    const cost = rollsNeeded * product.price_per_unit;
    
    calculations.push({
      product_id: product.id,
      product_name: product.name,
      category: product.category,
      calculation_type: 'ice_water_shield',
      formula: `((${eaves} eaves Ã— ${eavesMultiplier}) + ${valleys} valleys + ${step} step) Ã— ${wasteFactor.toFixed(2)} = ${linearFeet.toFixed(1)} ft Ã· 66.7 ft/roll = ${rollsNeeded} rolls`,
      measurements_used: {
        eaves: eaves,
        eaves_multiplier: eavesMultiplier,
        valleys: valleys,
        step: step
      },
      linear_feet_needed: linearFeet,
      feet_per_roll: 66.7,
      waste_factor: wasteFactor,
      waste_factor_percent: wasteFactorPercent,
      quantity_needed: rollsNeeded,
      unit_price: product.price_per_unit,
      unit_of_measure: product.unit_of_measure || 'rolls',
      total_cost: cost
    });
    
    totalMaterialCost += cost;
  }
}
      
      // Handle Underlayment
      else if (category === 'underlayment') {
        // First calculate ice & water shield area
        const eaves = parseFloat(allMeasurements.eaves || 0);
        const valleys = parseFloat(allMeasurements.valleys || 0);
        const step = parseFloat(allMeasurements.step || 0);
        
        // Ice & water linear feet (without waste factor for area calculation)
        const iceWaterLinearFeet = (eaves * 2) + valleys + step;
        
        // Convert to squares: linear feet Ã— 3 feet (36") Ã· 100
        const iceWaterSquares = (iceWaterLinearFeet * 3) / 100;
        
        // Subtract ice & water area from total squares
        const underlaymentSquares = Math.max(0, totalSquares - iceWaterSquares);
        
        // Apply waste factor
        const squaresWithWaste = underlaymentSquares * wasteFactor;
        
        // Calculate rolls needed (10 squares per roll)
        const rollsNeeded = Math.ceil(squaresWithWaste / 10);
        
        // Only add if quantity > 0
        if (rollsNeeded > 0) {
          const cost = rollsNeeded * product.price_per_unit;
          
          calculations.push({
            product_id: product.id,
            product_name: product.name,
            category: product.category,
            calculation_type: 'underlayment',
            formula: `(${totalSquares} total - ${iceWaterSquares.toFixed(2)} ice&water squares) Ã— ${wasteFactor.toFixed(2)} = ${squaresWithWaste.toFixed(2)} squares Ã· 10 = ${rollsNeeded} rolls`,
            measurements_used: {
              total_squares: totalSquares,
              ice_water_linear_feet: iceWaterLinearFeet,
              ice_water_squares: iceWaterSquares,
              underlayment_squares: underlaymentSquares
            },
            squares_needed: squaresWithWaste,
            squares_per_roll: 10,
            waste_factor: wasteFactor,
            waste_factor_percent: wasteFactorPercent,
            quantity_needed: rollsNeeded,
            unit_price: product.price_per_unit,
            unit_of_measure: product.unit_of_measure || 'rolls',
            total_cost: cost
          });
          
          totalMaterialCost += cost;
        }
      }
      
      // Handle Starter Shingle (using existing logic but with proper category name)
      else if (category === 'starter shingle' || category === 'starter strip' || category === 'starter strips') {
        const eaves = parseFloat(allMeasurements.eaves || 0);
        const rakes = parseFloat(allMeasurements.rakes || 0);
        const totalLinearFeet = (eaves + rakes) * wasteFactor;
        
        const coveragePerUnit = product.coverage_per_unit || 100; // Default 100 ft if not set
        const bundlesNeeded = Math.ceil(totalLinearFeet / coveragePerUnit);
        
        // Only add if quantity > 0
        if (bundlesNeeded > 0) {
          const cost = bundlesNeeded * product.price_per_unit;
          
          calculations.push({
            product_id: product.id,
            product_name: product.name,
            category: product.category,
            brand: product.brand,
            calculation_type: 'starter_shingle',
            formula: `(${eaves} eaves + ${rakes} rakes) Ã— ${wasteFactor.toFixed(2)} = ${totalLinearFeet.toFixed(1)} ft Ã· ${coveragePerUnit} ft/bundle = ${bundlesNeeded} bundles`,
            measurements_used: {
              eaves: eaves,
              rakes: rakes,
              total_linear_feet: totalLinearFeet
            },
            coverage_per_unit: coveragePerUnit,
            waste_factor: wasteFactor,
            waste_factor_percent: wasteFactorPercent,
            quantity_needed: bundlesNeeded,
            unit_price: product.price_per_unit,
            unit_of_measure: product.unit_of_measure || 'bundles',
            total_cost: cost
          });
          
          totalMaterialCost += cost;
        }
      }
      
      // Handle Hip/Ridge Shingle (using existing logic but with proper category name)
      else if (category === 'hip/ridge shingle' || category === 'ridge cap' || category === 'ridge caps') {
        const ridges = parseFloat(allMeasurements.ridges || 0);
        const hips = parseFloat(allMeasurements.hips || 0);
        const totalLinearFeet = (ridges + hips) * wasteFactor;
        
        const coveragePerUnit = product.coverage_per_unit || 35; // Default 35 ft if not set
        const bundlesNeeded = Math.ceil(totalLinearFeet / coveragePerUnit);
        
        // Only add if quantity > 0
        if (bundlesNeeded > 0) {
          const cost = bundlesNeeded * product.price_per_unit;
          
          calculations.push({
            product_id: product.id,
            product_name: product.name,
            category: product.category,
            brand: product.brand,
            calculation_type: 'hip_ridge_shingle',
            formula: `(${hips} hips + ${ridges} ridges) Ã— ${wasteFactor.toFixed(2)} = ${totalLinearFeet.toFixed(1)} ft Ã· ${coveragePerUnit} ft/bundle = ${bundlesNeeded} bundles`,
            measurements_used: {
              ridges: ridges,
              hips: hips,
              total_linear_feet: totalLinearFeet
            },
            coverage_per_unit: coveragePerUnit,
            waste_factor: wasteFactor,
            waste_factor_percent: wasteFactorPercent,
            quantity_needed: bundlesNeeded,
            unit_price: product.price_per_unit,
            unit_of_measure: product.unit_of_measure || 'bundles',
            total_cost: cost
          });
          
          totalMaterialCost += cost;
        }
      }
      
      // Handle Exhaust Ventilation
      else if (category === 'exhaust ventilation') {
        // Check if it's a ridge vent by looking at the product name
        if (product.name.toLowerCase().includes('ridge vent')) {
          // Skip ridge vent if we're using box vents
          if (!useBoxVents) {
            // Ridge Vent calculation - based on ridge length
            const ridges = parseFloat(allMeasurements.ridges || 0);
            const totalLinearFeet = ridges * wasteFactor;
            
            const coveragePerUnit = product.coverage_per_unit || 4; // Default 4 ft if not set
            const unitsNeeded = Math.ceil(totalLinearFeet / coveragePerUnit);
            
            // Only add if quantity > 0
            if (unitsNeeded > 0) {
              const cost = unitsNeeded * product.price_per_unit;
              
              calculations.push({
                product_id: product.id,
                product_name: product.name,
                category: product.category,
                brand: product.brand,
                calculation_type: 'ridge_vent',
                formula: `${ridges} ridges Ã— ${wasteFactor.toFixed(2)} = ${totalLinearFeet.toFixed(1)} ft Ã· ${coveragePerUnit} ft/unit = ${unitsNeeded} units`,
                measurements_used: {
                  ridges: ridges,
                  total_linear_feet: totalLinearFeet
                },
                coverage_per_unit: coveragePerUnit,
                waste_factor: wasteFactor,
                waste_factor_percent: wasteFactorPercent,
                quantity_needed: unitsNeeded,
                unit_price: product.price_per_unit,
                unit_of_measure: product.unit_of_measure || 'units',
                total_cost: cost
              });
              
              totalMaterialCost += cost;
            }
          }
        }
      }
    }
    
    // Add calculations for additional materials
    
    // 1. Edge Vent (if edge_vent = yes)
    if (allMeasurements.edge_vent === 'yes' && additionalProductMap.smartVent) {
      const eaves = parseFloat(allMeasurements.eaves || 0);
      const quantity = Math.ceil(eaves / 4);
      
      if (quantity > 0) {
        const product = additionalProductMap.smartVent;
        const cost = quantity * product.price_per_unit;
        
        calculations.push({
          product_id: product.id,
          product_name: product.name,
          category: product.category || 'Additional Materials',
          calculation_type: 'edge_vent',
          formula: `${eaves} eaves Ã· 4 = ${quantity} units`,
          measurements_used: {
            eaves: eaves
          },
          quantity_needed: quantity,
          unit_price: product.price_per_unit,
          unit_of_measure: product.unit_of_measure || 'units',
          total_cost: cost,
          image_url: product.image_url,
          description: product.description,
          brand: product.brand,
          sku: product.sku
        });
        
        totalMaterialCost += cost;
      }
    }
    
    // 2. Attic Baffles
    const atticBaffles = parseFloat(allMeasurements.attic_baffles || 0);
    if (atticBaffles > 0 && additionalProductMap.atticBaffle) {
      const product = additionalProductMap.atticBaffle;
      const cost = atticBaffles * product.price_per_unit;
      
      calculations.push({
        product_id: product.id,
        product_name: product.name,
        category: product.category || 'Additional Materials',
        calculation_type: 'attic_baffles',
        formula: `${atticBaffles} baffles Ã— ${product.price_per_unit}/baffle = ${cost.toFixed(2)}`,
        measurements_used: {
          attic_baffles: atticBaffles
        },
        quantity_needed: atticBaffles,
        unit_price: product.price_per_unit,
        unit_of_measure: product.unit_of_measure || 'each',
        total_cost: cost,
        image_url: product.image_url,
        description: product.description,
        brand: product.brand,
        sku: product.sku
      });
      
      totalMaterialCost += cost;
    }
    
    // 3. Plywood/OSB Sheets
    const plywoodSheets = parseFloat(allMeasurements.plywood_sheets || 0);
    if (plywoodSheets > 0 && additionalProductMap.osb) {
      const product = additionalProductMap.osb;
      const cost = plywoodSheets * product.price_per_unit;
      
      calculations.push({
        product_id: product.id,
        product_name: product.name,
        category: product.category || 'Additional Materials',
        calculation_type: 'plywood_sheets',
        formula: `${plywoodSheets} sheets Ã— ${product.price_per_unit}/sheet = ${cost.toFixed(2)}`,
        measurements_used: {
          plywood_sheets: plywoodSheets
        },
        quantity_needed: plywoodSheets,
        unit_price: product.price_per_unit,
        unit_of_measure: product.unit_of_measure || 'sheets',
        total_cost: cost,
        image_url: product.image_url,
        description: product.description,
        brand: product.brand,
        sku: product.sku
      });
      
      totalMaterialCost += cost;
    }
    
    // 4. Wood Boards (Fascia + Planks combined)
    const fasciaBoards = parseFloat(allMeasurements.fascia_boards || 0);
    const planks1x6 = parseFloat(allMeasurements.planks_1x6 || 0);
    const totalWoodBoards = fasciaBoards + planks1x6;
    
    if (totalWoodBoards > 0 && additionalProductMap.woodBoard) {
      const product = additionalProductMap.woodBoard;
      const cost = totalWoodBoards * product.price_per_unit;
      
      calculations.push({
        product_id: product.id,
        product_name: product.name,
        category: product.category || 'Additional Materials',
        calculation_type: 'wood_boards',
        formula: `${fasciaBoards} fascia + ${planks1x6} planks = ${totalWoodBoards} boards Ã— ${product.price_per_unit}/board = ${cost.toFixed(2)}`,
        measurements_used: {
          fascia_boards: fasciaBoards,
          planks_1x6: planks1x6,
          total_boards: totalWoodBoards
        },
        quantity_needed: totalWoodBoards,
        unit_price: product.price_per_unit,
        unit_of_measure: product.unit_of_measure || 'boards',
        total_cost: cost,
        image_url: product.image_url,
        description: product.description,
        brand: product.brand,
        sku: product.sku
      });
      
      totalMaterialCost += cost;
    }
    
    // 5. Box Vents (if new_box_vents > 0)
    if (newBoxVents > 0 && additionalProductMap.boxVent) {
      const product = additionalProductMap.boxVent;
      const cost = newBoxVents * product.price_per_unit;
      
      calculations.push({
        product_id: product.id,
        product_name: product.name,
        category: product.category || 'Additional Materials',
        calculation_type: 'box_vent',
        formula: `${newBoxVents} vents Ã— ${product.price_per_unit}/vent = ${cost.toFixed(2)}`,
        measurements_used: {
          new_box_vents: newBoxVents
        },
        quantity_needed: newBoxVents,
        unit_price: product.price_per_unit,
        unit_of_measure: product.unit_of_measure || 'each',
        total_cost: cost,
        note: 'Using box vents instead of ridge vent',
        image_url: product.image_url,
        description: product.description,
        brand: product.brand,
        sku: product.sku
      });
      
      totalMaterialCost += cost;
    }
    
    // 6. Step Flashing
    if (additionalProductMap.stepFlashing) {
      const step = parseFloat(allMeasurements.step || 0);
      // Convert step from feet to inches, then divide by 6
      const stepInInches = step * 12;
      const piecesNeeded = Math.ceil(stepInInches / 6);
      const bundlesNeeded = Math.ceil(piecesNeeded / 100);
      
      // Only add if quantity > 0
      if (bundlesNeeded > 0) {
        const product = additionalProductMap.stepFlashing;
        const cost = bundlesNeeded * product.price_per_unit;
        
        calculations.push({
          product_id: product.id,
          product_name: product.name,
          category: product.category || 'Additional Materials',
          brand: product.brand,
          sku: product.sku,
          calculation_type: 'step_flashing',
          formula: `${step} ft Ã— 12 = ${stepInInches} inches Ã· 6 inches/piece = ${piecesNeeded} pieces Ã· 100 pieces/bundle = ${bundlesNeeded} bundles`,
          measurements_used: {
            step_feet: step,
            step_inches: stepInInches,
            pieces_needed: piecesNeeded,
            pieces_per_bundle: 100
          },
          quantity_needed: bundlesNeeded,
          unit_price: product.price_per_unit,
          unit_of_measure: product.unit_of_measure || 'bundles',
          total_cost: cost,
          image_url: product.image_url,
          description: product.description
        });
        
        totalMaterialCost += cost;
      }
    }
    
    // 7. Wall Flashing
    if (additionalProductMap.wallFlashing) {
      const wall = parseFloat(allMeasurements.wall || 0);
      const totalLinearFeet = wall * wasteFactor;
      // Each piece is 10 feet long
      const piecesNeeded = Math.ceil(totalLinearFeet / 10);
      
      // Only add if quantity > 0
      if (piecesNeeded > 0) {
        const product = additionalProductMap.wallFlashing;
        const cost = piecesNeeded * product.price_per_unit;
        
        calculations.push({
          product_id: product.id,
          product_name: product.name,
          category: product.category || 'Additional Materials',
          brand: product.brand,
          sku: product.sku,
          calculation_type: 'wall_flashing',
          formula: `${wall} ft Ã— ${wasteFactor.toFixed(2)} = ${totalLinearFeet.toFixed(1)} ft Ã· 10 ft/piece = ${piecesNeeded} pieces`,
          measurements_used: {
            wall: wall,
            total_linear_feet: totalLinearFeet
          },
          feet_per_piece: 10,
          waste_factor: wasteFactor,
          waste_factor_percent: wasteFactorPercent,
          quantity_needed: piecesNeeded,
          unit_price: product.price_per_unit,
          unit_of_measure: product.unit_of_measure || 'pieces',
          total_cost: cost,
          image_url: product.image_url,
          description: product.description
        });
        
        totalMaterialCost += cost;
      }
    }
    
    // 8. Aluminum Trim Coil
    if (additionalProductMap.aluminumTrimCoil) {
      const chimneys = parseFloat(allMeasurements.chimneys || 0);
      const quantity = chimneys >= 1 ? 1 : 0;
      
      // Only add if quantity > 0
      if (quantity > 0) {
        const product = additionalProductMap.aluminumTrimCoil;
        const cost = quantity * product.price_per_unit;
        
        calculations.push({
          product_id: product.id,
          product_name: product.name,
          category: product.category || 'Additional Materials',
          brand: product.brand,
          sku: product.sku,
          calculation_type: 'aluminum_trim_coil',
          formula: `${chimneys} chimney(s) present = 1 coil needed`,
          measurements_used: {
            chimneys: chimneys
          },
          quantity_needed: quantity,
          unit_price: product.price_per_unit,
          unit_of_measure: product.unit_of_measure || 'each',
          total_cost: cost,
          image_url: product.image_url,
          description: product.description
        });
        
        totalMaterialCost += cost;
      }
    }
    
    // 9. Pipe Boots (moved from package products)
    if (additionalProductMap.pipeBoots) {
      const pipeBoots = parseFloat(allMeasurements.pipe_boots || 0);
      const quantity = pipeBoots; // 1:1 ratio
      
      // Only add if quantity > 0
      if (quantity > 0) {
        const product = additionalProductMap.pipeBoots;
        const cost = quantity * product.price_per_unit;
        
        calculations.push({
          product_id: product.id,
          product_name: product.name,
          category: product.category || 'Additional Materials',
          brand: product.brand,
          sku: product.sku,
          calculation_type: 'pipe_boots',
          formula: `${pipeBoots} pipe boots Ã— 1 = ${quantity} units`,
          measurements_used: {
            pipe_boots: pipeBoots
          },
          quantity_needed: quantity,
          unit_price: product.price_per_unit,
          unit_of_measure: product.unit_of_measure || 'each',
          total_cost: cost,
          image_url: product.image_url,
          description: product.description
        });
        
        totalMaterialCost += cost;
      }
    }
    
    // 10. Drip Edge (moved from package products)
    if (additionalProductMap.dripEdge) {
      const eaves = parseFloat(allMeasurements.eaves || 0);
      const rakes = parseFloat(allMeasurements.rakes || 0);
      const totalLinearFeet = (eaves + rakes) * wasteFactor;
      
      // Each piece is 10 feet long
      const piecesNeeded = Math.ceil(totalLinearFeet / 10);
      
      // Only add if quantity > 0
      if (piecesNeeded > 0) {
        const product = additionalProductMap.dripEdge;
        const cost = piecesNeeded * product.price_per_unit;
        
        calculations.push({
          product_id: product.id,
          product_name: product.name,
          category: product.category || 'Additional Materials',
          brand: product.brand,
          calculation_type: 'drip_edge',
          formula: `(${eaves} eaves + ${rakes} rakes) Ã— ${wasteFactor.toFixed(2)} = ${totalLinearFeet.toFixed(1)} ft Ã· 10 ft/piece = ${piecesNeeded} pieces`,
          measurements_used: {
            eaves: eaves,
            rakes: rakes,
            total_linear_feet: totalLinearFeet
          },
          feet_per_piece: 10,
          waste_factor: wasteFactor,
          waste_factor_percent: wasteFactorPercent,
          quantity_needed: piecesNeeded,
          unit_price: product.price_per_unit,
          unit_of_measure: product.unit_of_measure || 'pieces',
          total_cost: cost,
          image_url: product.image_url,
          description: product.description,
          sku: product.sku
        });
        
        totalMaterialCost += cost;
      }
    }
    
    // 11. Plastic Cap Nails (moved from package products)
    if (additionalProductMap.plasticCapNails) {
      // First, we need to calculate underlayment rolls used
      const eaves = parseFloat(allMeasurements.eaves || 0);
      const valleys = parseFloat(allMeasurements.valleys || 0);
      const step = parseFloat(allMeasurements.step || 0);
      
      // Ice & water linear feet (without waste factor for area calculation)
      const iceWaterLinearFeet = (eaves * 2) + valleys + step;
      // Convert to squares: linear feet Ã— 3 feet (36") Ã· 100
      const iceWaterSquares = (iceWaterLinearFeet * 3) / 100;
      // Subtract ice & water area from total squares
      const underlaymentSquares = Math.max(0, totalSquares - iceWaterSquares);
      // Apply waste factor
      const squaresWithWaste = underlaymentSquares * wasteFactor;
      // Calculate underlayment rolls needed (10 squares per roll)
      const underlaymentRolls = Math.ceil(squaresWithWaste / 10);
      
      // Now calculate cap nails: 500 per roll of underlayment
      const capNailsNeeded = underlaymentRolls * 500;
      const bucketsNeeded = Math.ceil(capNailsNeeded / 2000);
      
      // Only add if quantity > 0
      if (bucketsNeeded > 0) {
        const product = additionalProductMap.plasticCapNails;
        const cost = bucketsNeeded * product.price_per_unit;
        
        calculations.push({
          product_id: product.id,
          product_name: product.name,
          category: product.category || 'Additional Materials',
          brand: product.brand,
          sku: product.sku,
          calculation_type: 'plastic_cap_nails',
          formula: `${underlaymentRolls} underlayment rolls Ã— 500 nails/roll = ${capNailsNeeded} nails Ã· 2000 nails/bucket = ${bucketsNeeded} buckets`,
          measurements_used: {
            underlayment_rolls: underlaymentRolls,
            total_nails_needed: capNailsNeeded,
            nails_per_roll: 500,
            nails_per_bucket: 2000
          },
          quantity_needed: bucketsNeeded,
          unit_price: product.price_per_unit,
          unit_of_measure: product.unit_of_measure || 'buckets',
          total_cost: cost,
          image_url: product.image_url,
          description: product.description
        });
        
        totalMaterialCost += cost;
      }
    }
    
    // 12. Coil Nails (moved from package products)
    if (additionalProductMap.coilNails) {
      // 350 nails per square, apply waste factor to squares
      const squaresWithWaste = totalSquares * wasteFactor;
      const coilNailsNeeded = Math.ceil(squaresWithWaste * 350);
      const boxesNeeded = Math.ceil(coilNailsNeeded / 7200);
      
      // Only add if quantity > 0
      if (boxesNeeded > 0) {
        const product = additionalProductMap.coilNails;
        const cost = boxesNeeded * product.price_per_unit;
        
        calculations.push({
          product_id: product.id,
          product_name: product.name,
          category: product.category || 'Additional Materials',
          brand: product.brand,
          sku: product.sku,
          calculation_type: 'coil_nails',
          formula: `${squaresWithWaste.toFixed(2)} squares Ã— 350 nails/square = ${coilNailsNeeded} nails Ã· 7200 nails/box = ${boxesNeeded} boxes`,
          measurements_used: {
            total_squares_with_waste: squaresWithWaste,
            total_nails_needed: coilNailsNeeded,
            nails_per_square: 350,
            nails_per_box: 7200
          },
          quantity_needed: boxesNeeded,
          unit_price: product.price_per_unit,
          unit_of_measure: product.unit_of_measure || 'boxes',
          total_cost: cost,
          image_url: product.image_url,
          description: product.description
        });
        
        totalMaterialCost += cost;
      }
    }
    
    // 13. Pipe Boot Cover - Skip for Honest Basics package
    if (additionalProductMap.pipeBootCover && !isHonestBasics) {
      const pipeBoots = parseFloat(allMeasurements.pipe_boots || 0);
      const quantity = pipeBoots; // 1:1 ratio with pipe boots
      
      // Only add if quantity > 0
      if (quantity > 0) {
        const product = additionalProductMap.pipeBootCover;
        const cost = quantity * product.price_per_unit;
        
        calculations.push({
          product_id: product.id,
          product_name: product.name,
          category: product.category || 'Additional Materials',
          brand: product.brand,
          sku: product.sku,
          calculation_type: 'pipe_boot_cover',
          formula: `${pipeBoots} pipe boots Ã— 1 = ${quantity} covers`,
          measurements_used: {
            pipe_boots: pipeBoots
          },
          quantity_needed: quantity,
          unit_price: product.price_per_unit,
          unit_of_measure: product.unit_of_measure || 'each',
          total_cost: cost,
          image_url: product.image_url,
          description: product.description
        });
        
        totalMaterialCost += cost;
      }
    }
    
    // 14. Bathroom Exhaust Vent
    if (additionalProductMap.bathroomVent) {
      const bathroomVents = parseFloat(allMeasurements.bathroom_vents || 0);
      const quantity = bathroomVents;
      
      // Only add if quantity > 0
      if (quantity > 0) {
        const product = additionalProductMap.bathroomVent;
        const cost = quantity * product.price_per_unit;
        
        calculations.push({
          product_id: product.id,
          product_name: product.name,
          category: product.category || 'Additional Materials',
          brand: product.brand,
          sku: product.sku,
          calculation_type: 'bathroom_vent',
          formula: `${bathroomVents} bathroom vents Ã— ${product.price_per_unit}/vent = ${cost.toFixed(2)}`,
          measurements_used: {
            bathroom_vents: bathroomVents
          },
          quantity_needed: quantity,
          unit_price: product.price_per_unit,
          unit_of_measure: product.unit_of_measure || 'each',
          total_cost: cost,
          image_url: product.image_url,
          description: product.description
        });
        
        totalMaterialCost += cost;
      }
    }
    
    // 15. Kitchen Exhaust Vent
    if (additionalProductMap.kitchenVent) {
      const kitchenVents = parseFloat(allMeasurements.kitchen_vents || 0);
      const quantity = kitchenVents;
      
      // Only add if quantity > 0
      if (quantity > 0) {
        const product = additionalProductMap.kitchenVent;
        const cost = quantity * product.price_per_unit;
        
        calculations.push({
          product_id: product.id,
          product_name: product.name,
          category: product.category || 'Additional Materials',
          brand: product.brand,
          sku: product.sku,
          calculation_type: 'kitchen_vent',
          formula: `${kitchenVents} kitchen vents Ã— ${product.price_per_unit}/vent = ${cost.toFixed(2)}`,
          measurements_used: {
            kitchen_vents: kitchenVents
          },
          quantity_needed: quantity,
          unit_price: product.price_per_unit,
          unit_of_measure: product.unit_of_measure || 'each',
          total_cost: cost,
          image_url: product.image_url,
          description: product.description
        });
        
        totalMaterialCost += cost;
      }
    }
    
    // Calculate sales tax
    const salesTaxAmount = totalMaterialCost * salesTaxRate;
    const totalWithTax = totalMaterialCost + salesTaxAmount;
    
    return Response.json({
      success: true,
      measurements: {
        total_squares: totalSquares,
        waste_factor: wasteFactor,
        waste_factor_percent: wasteFactorPercent,
        includes_garage: quote.include_garage,
        using_box_vents: useBoxVents
      },
      calculations,
      total_material_cost: totalMaterialCost,
      sales_tax: {
        state: userState,
        rate: salesTaxRate,
        rate_percent: (salesTaxRate * 100).toFixed(3),
        amount: salesTaxAmount,
        total_with_tax: totalWithTax
      },
      breakdown: {
        shingles: calculations.filter(c => c.category?.toLowerCase() === 'shingle'),
        ice_water_shield: calculations.filter(c => c.calculation_type === 'ice_water_shield'),
        underlayment: calculations.filter(c => c.calculation_type === 'underlayment'),
        starter_shingle: calculations.filter(c => c.calculation_type === 'starter_shingle'),
        hip_ridge_shingle: calculations.filter(c => c.calculation_type === 'hip_ridge_shingle'),
        drip_edge: calculations.filter(c => c.calculation_type === 'drip_edge'),
        exhaust_ventilation: calculations.filter(c => c.calculation_type === 'ridge_vent' || c.calculation_type === 'box_vent'),
        fasteners: calculations.filter(c => c.calculation_type === 'plastic_cap_nails' || c.calculation_type === 'coil_nails'),
        flashing: calculations.filter(c => c.calculation_type === 'pipe_boots' || c.calculation_type === 'step_flashing' || c.calculation_type === 'wall_flashing' || c.calculation_type === 'aluminum_trim_coil'),
        additional_materials: calculations.filter(c => ['edge_vent', 'attic_baffles', 'plywood_sheets', 'wood_boards', 'box_vent', 'step_flashing', 'wall_flashing', 'aluminum_trim_coil', 'pipe_boots', 'drip_edge', 'plastic_cap_nails', 'coil_nails', 'pipe_boot_cover', 'bathroom_vent', 'kitchen_vent'].includes(c.calculation_type))
      }
    });
    
  } catch (error) {
    console.error('Error calculating materials:', error);
    return Response.json({ error: 'Failed to calculate materials' }, { status: 500 });
  }
}