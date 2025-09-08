// app/admin/components/services/ServiceManagement.tsx
'use client';

import { useState } from 'react';
import { Plus, Search, Wrench } from 'lucide-react';
import ServiceGrid from './ServiceGrid';
import ServiceModal from '../modals/ServiceModal';
import { adminAPI } from '../../utils/api-client';
import type { Service } from '../../types';

interface ServiceManagementProps {
  services: Service[];
  onRefresh: () => void;
}

export default function ServiceManagement({ services, onRefresh }: ServiceManagementProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Get unique categories
  const getCategories = () => {
    const categories = [...new Set(services.map(s => s.category))].filter(Boolean);
    return categories.sort();
  };

  // Filter services
  const filteredServices = services.filter(service => {
    const matchesSearch = searchTerm === '' ||
      service.service_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      service.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = categoryFilter === 'all' || 
      service.category === categoryFilter;
    
    return matchesSearch && matchesCategory;
  });

  // Group services by category
  const groupedServices = filteredServices.reduce((groups, service) => {
    const category = service.category || 'Uncategorized';
    if (!groups[category]) {
      groups[category] = [];
    }
    groups[category].push(service);
    return groups;
  }, {} as Record<string, Service[]>);

  // Save service
  const saveService = async (serviceData: any) => {
    setSaving(true);
    try {
      // Transform snake_case to camelCase to match API expectations
      const apiData = {
        serviceName: serviceData.service_name,
        category: serviceData.category,
        pricePerUnit: serviceData.price_per_unit,
        unitOfMeasure: serviceData.unit_of_measure,
        description: serviceData.description,
        active: serviceData.active
      };
      
      if (editingService) {
        await adminAPI.put(`/api/admin/services/${editingService.id}`, apiData);
      } else {
        await adminAPI.post('/api/admin/services', apiData);
      }
      
      await onRefresh();
      setShowModal(false);
      setEditingService(null);
      alert(`✅ Service ${editingService ? 'updated' : 'created'} successfully!`);
    } catch (error: any) {
      console.error('Error saving service:', error);
      alert(`❌ Failed to ${editingService ? 'update' : 'create'} service: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Delete service
  const deleteService = async (serviceId: string) => {
    if (!confirm('Are you sure you want to delete this service? This action cannot be undone.')) {
      return;
    }

    setDeleting(serviceId);
    try {
      await adminAPI.delete(`/api/admin/services/${serviceId}`);
      await onRefresh();
      alert('✅ Service deleted successfully!');
    } catch (error: any) {
      console.error('Error deleting service:', error);
      alert(`❌ Failed to delete service: ${error.message}`);
    } finally {
      setDeleting(null);
    }
  };

  const handleEdit = (service: Service) => {
    setEditingService(service);
    setShowModal(true);
  };

  const handleAdd = () => {
    setEditingService(null);
    setShowModal(true);
  };

  return (
    <>
      {/* Controls */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 flex-1">
            <div className="flex-1">
              <div className="relative">
                <Search className="w-5 h-5 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search services by name or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Categories</option>
                {getCategories().map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
          </div>
          
          <button
            onClick={handleAdd}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Service
          </button>
        </div>
      </div>

      {/* Services Grid */}
      <ServiceGrid
        groupedServices={groupedServices}
        onEdit={handleEdit}
        onDelete={deleteService}
        deleting={deleting}
        searchTerm={searchTerm}
        categoryFilter={categoryFilter}
      />

      {/* Service Modal */}
      <ServiceModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingService(null);
        }}
        service={editingService}
        onSave={saveService}
        saving={saving}
      />
    </>
  );
}