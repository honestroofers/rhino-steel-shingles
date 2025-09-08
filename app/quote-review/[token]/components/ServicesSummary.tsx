// app/quote-review/[token]/components/ServicesSummary.tsx

import { Wrench } from 'lucide-react';
import { Service } from '../types';
import { useState, useEffect } from 'react';

interface ServicesSummaryProps {
  services: Service[];
  token?: string;
  packageId?: string;
}

interface ManagementFeeData {
  total_cost: number;
  base_fee: number;
  excess_squares: number;
  rate_per_excess_square: number;
  total_squares: number;
  formula: string;
}

export function ServicesSummary({ services, token, packageId }: ServicesSummaryProps) {
  const [expandedServices, setExpandedServices] = useState<Set<string>>(new Set());
  const [managementFeeData, setManagementFeeData] = useState<ManagementFeeData | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch dynamic management fee if token and packageId are provided
  useEffect(() => {
    const fetchManagementFee = async () => {
      if (!token || !packageId) return;
      
      setLoading(true);
      try {
        const laborResponse = await fetch('/api/calculate-labor-cost', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, packageId })
        });

        if (!laborResponse.ok) {
          throw new Error('Failed to calculate labor');
        }

        const laborData = await laborResponse.json();
        
        if (laborData.management_fee) {
          setManagementFeeData(laborData.management_fee);
        }
      } catch (error) {
        console.error('Error fetching management fee:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchManagementFee();
  }, [token, packageId]);

  // Toggle expanded state for a service
  const toggleExpanded = (serviceId: string) => {
    const newExpanded = new Set(expandedServices);
    if (newExpanded.has(serviceId)) {
      newExpanded.delete(serviceId);
    } else {
      newExpanded.add(serviceId);
    }
    setExpandedServices(newExpanded);
  };

  // Check if text needs truncation (more than ~100 characters on mobile)
  const needsTruncation = (text: string | undefined) => {
    return text && text.length > 100;
  };

  // Truncate text to approximately 2 lines on mobile
  const truncateText = (text: string, maxLength: number = 100) => {
    if (text.length <= maxLength) return text;
    const truncated = text.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    return truncated.substring(0, lastSpace) + '...';
  };

  // Process services to replace Project Management Fee with dynamic calculation
  const processedServices = services.map(service => {
    // If this is the Project Management Fee service and we have dynamic data
    if (service.service_name === 'Project Management Fee' && managementFeeData) {
      return {
        ...service,
        price_per_unit: managementFeeData.total_cost,
        unit_of_measure: 'project',
        // Keep original description without calculation details
        description: service.description || 'Project coordination, scheduling, quality control, and customer communication'
      };
    }
    return service;
  });

  // Group services by category
  const groupedServices = processedServices.reduce((acc, service) => {
    const category = service.category || 'Other';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(service);
    return acc;
  }, {} as Record<string, Service[]>);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
      <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4 flex items-center">
        <Wrench className="w-5 h-5 mr-2" />
        Included Services
        {loading && (
          <span className="text-sm font-normal text-gray-500 ml-2">(Updating...)</span>
        )}
      </h2>

      <div className="space-y-4">
        {Object.entries(groupedServices).map(([category, categoryServices]) => (
          <div key={category}>
            <h3 className="font-medium text-gray-900 mb-2 text-sm sm:text-base">{category}</h3>
            <div className="space-y-2">
              {categoryServices.map((service) => {
                const isExpanded = expandedServices.has(service.id);
                const showReadMore = needsTruncation(service.description);
                const isManagementFee = service.service_name === 'Project Management Fee';
                const isDynamic = isManagementFee && managementFeeData && managementFeeData.excess_squares > 0;

                return (
                  <div key={service.id} className="flex flex-col sm:flex-row sm:items-start sm:justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 text-sm sm:text-base">
                        {service.service_name}
                      </p>
                      {service.description && (
                        <>
                          {/* Mobile: Show truncated/expanded text */}
                          <p className="text-sm text-gray-600 mt-1 sm:hidden">
                            {isExpanded || !showReadMore 
                              ? service.description 
                              : truncateText(service.description)}
                          </p>
                          {showReadMore && (
                            <button
                              onClick={() => toggleExpanded(service.id)}
                              className="text-xs text-blue-600 hover:text-blue-700 font-medium mt-1 sm:hidden"
                            >
                              {isExpanded ? 'Read less' : 'Read more'}
                            </button>
                          )}
                          
                          {/* Desktop: Show full text */}
                          <p className="hidden sm:block text-sm text-gray-600 mt-1">
                            {service.description}
                          </p>
                        </>
                      )}
                    </div>
                    <div className="text-right mt-2 sm:mt-0 sm:ml-4">
                      {isManagementFee ? (
                        <p className="text-sm font-medium text-gray-900">
                          ${service.price_per_unit.toLocaleString()}
                        </p>
                      ) : (
                        <p className="text-sm text-gray-500">
                          ${service.price_per_unit}/{service.unit_of_measure}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}