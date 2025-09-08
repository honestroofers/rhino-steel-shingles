// app/admin/components/modals/AddServiceModal.tsx
'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type { Service } from '../../types';

interface AddServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableServices: Service[];
  onAddService: (serviceId: string) => void;
  adding: boolean;
}

export default function AddServiceModal({ 
  isOpen, 
  onClose, 
  availableServices, 
  onAddService,
  adding 
}: AddServiceModalProps) {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedService, setSelectedService] = useState('');

  // Get unique categories from available services
  const getAvailableCategories = () => {
    const categories = [...new Set(availableServices.map(s => s.category))].filter(Boolean);
    return categories.sort();
  };

  // Filter services by selected category
  const getServicesByCategory = () => {
    if (!selectedCategory) return [];
    return availableServices.filter(s => s.category === selectedCategory).sort((a, b) => a.service_name.localeCompare(b.service_name));
  };

  useEffect(() => {
    if (isOpen) {
      setSelectedCategory('');
      setSelectedService('');
    }
  }, [isOpen]);

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setSelectedService('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedService) {
      onAddService(selectedService);
    }
  };

  if (!isOpen) return null;

  const availableCategories = getAvailableCategories();
  const filteredServices = getServicesByCategory();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Add Service to Package</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Service Category *</label>
            <select
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Select a category first</option>
              {availableCategories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Service *</label>
            <select
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              disabled={!selectedCategory}
            >
              <option value="">
                {selectedCategory ? 'Select a service' : 'Choose a category first'}
              </option>
              {filteredServices.map(service => (
                <option key={service.id} value={service.id}>
                  {service.service_name} - ${service.price_per_unit}/{service.unit_of_measure}
                </option>
              ))}
            </select>
            {selectedCategory && filteredServices.length === 0 && (
              <p className="text-sm text-gray-500 mt-1">No services available in this category</p>
            )}
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> Service quantities will be calculated based on roof measurements and package requirements.
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={adding || !selectedService}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {adding ? 'Adding...' : 'Add Service'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
