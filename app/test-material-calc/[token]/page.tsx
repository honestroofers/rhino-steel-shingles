'use client';

import { useEffect, useState } from 'react';
import { use } from 'react';

export default function TestMaterialCalc({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [calculations, setCalculations] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Using the package ID you provided
  const packageId = '8';
  
  useEffect(() => {
    const fetchCalculations = async () => {
      try {
        const response = await fetch('/api/calculate-material-cost', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, packageId })
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        setCalculations(data);
      } catch (error) {
        console.error('Error:', error);
        setError(error instanceof Error ? error.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };
    
    fetchCalculations();
  }, [token, packageId]);
  
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-xl">Loading calculations...</div>
    </div>
  );
  
  if (error) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-red-600">
        <h2 className="text-xl font-bold mb-2">Error</h2>
        <p>{error}</p>
      </div>
    </div>
  );
  
  if (!calculations?.success) return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4 text-red-600">Calculation Failed</h1>
      <pre className="bg-gray-100 p-4 rounded">
        {JSON.stringify(calculations, null, 2)}
      </pre>
    </div>
  );
  
  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Material Calculations Test</h1>
      
      <div className="bg-blue-50 p-4 rounded-lg mb-6">
        <h2 className="text-lg font-semibold mb-2">Test Parameters</h2>
        <p><span className="font-medium">Token:</span> {token}</p>
        <p><span className="font-medium">Package ID:</span> {packageId}</p>
      </div>
      
      <div className="bg-gray-50 p-4 rounded-lg mb-6">
        <h2 className="text-lg font-semibold mb-2">Measurements</h2>
        <p><span className="font-medium">Total Squares:</span> {calculations.measurements.total_squares}</p>
        <p><span className="font-medium">Waste Factor:</span> {calculations.measurements.waste_factor} ({calculations.measurements.waste_factor_percent}% waste)</p>
        <p><span className="font-medium">Includes Garage:</span> {calculations.measurements.includes_garage ? 'Yes' : 'No'}</p>
      </div>
      
      {calculations.calculations.length > 0 ? (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Material Calculations</h2>
          {calculations.calculations.map((calc: any, idx: number) => (
            <div key={idx} className="border border-gray-200 p-4 rounded-lg bg-white">
              <h3 className="font-bold text-lg">{calc.product_name}</h3>
              <p className="text-sm text-gray-600 mb-2">Category: {calc.category}</p>
              {calc.sku && <p className="text-sm text-gray-600 mb-2">SKU: {calc.sku}</p>}
              <div className="bg-gray-50 p-3 rounded text-sm font-mono mb-3">
                {calc.formula}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Quantity Needed</p>
                  <p className="font-semibold">{calc.quantity_needed} {calc.unit_of_measure}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Unit Price</p>
                  <p className="font-semibold">${calc.unit_price}</p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t">
                <p className="font-bold text-lg">Total Cost: ${calc.total_cost.toFixed(2)}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-yellow-50 p-4 rounded-lg">
          <p className="text-yellow-800">No products found in this package.</p>
        </div>
      )}
      
      <div className="mt-8 bg-green-50 p-6 rounded-lg">
        <h2 className="text-xl font-bold mb-3">Cost Summary</h2>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span>Material Cost:</span>
            <span className="font-semibold">${calculations.total_material_cost.toFixed(2)}</span>
          </div>
          
          {calculations.sales_tax && (
            <>
              <div className="flex justify-between text-gray-600">
                <span>Sales Tax ({calculations.sales_tax.state} - {calculations.sales_tax.rate_percent}%):</span>
                <span>${calculations.sales_tax.amount.toFixed(2)}</span>
              </div>
              <div className="border-t pt-2 mt-2">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total with Tax:</span>
                  <span className="text-green-600">${calculations.sales_tax.total_with_tax.toFixed(2)}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      
      {calculations.breakdown && (
        <div className="mt-8 bg-gray-50 p-6 rounded-lg">
          <h2 className="text-xl font-bold mb-3">Breakdown by Category</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            {Object.entries(calculations.breakdown).map(([category, items]: [string, any]) => (
              items.length > 0 && (
                <div key={category}>
                  <span className="font-medium capitalize">{category.replace(/_/g, ' ')}:</span> {items.length} item(s)
                </div>
              )
            ))}
          </div>
        </div>
      )}
      
      <div className="mt-8">
        <h3 className="font-semibold mb-2">Raw API Response:</h3>
        <pre className="bg-gray-100 p-4 rounded text-xs overflow-auto">
          {JSON.stringify(calculations, null, 2)}
        </pre>
      </div>
    </div>
  );
}