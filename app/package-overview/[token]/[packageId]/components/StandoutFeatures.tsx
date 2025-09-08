// app/package-overview/[token]/[packageId]/components/StandoutFeatures.tsx
import { Check } from 'lucide-react';

interface StandoutFeaturesProps {
  features: string[];
}

export function StandoutFeatures({ features }: StandoutFeaturesProps) {
  if (!features || features.length === 0) return null;
  
  return (
    <div className="bg-white rounded-lg shadow-md p-6 print:shadow-none print:border print:border-gray-300 print:p-4 features-list">
      <h3 className="font-semibold text-gray-900 mb-3">Standout Features</h3>
      <ul className="space-y-2">
        {features.map((feature, index) => (
          <li key={index} className="flex items-start">
            <Check className="w-5 h-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
            <span className="text-gray-700">{feature}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}