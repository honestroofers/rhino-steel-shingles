'use client';

import { useState, useEffect } from 'react';
import ServiceManagement from '../components/services/ServiceManagement';
import { adminAPI } from '../utils/api-client';
import type { Service } from '../types';

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const data = await adminAPI.get('/api/admin/services');
      setServices(data);
    } catch (error) {
      console.error('Error fetching services:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Service Management</h1>
        <p className="text-gray-600">Manage roofing services and pricing</p>
      </div>
      
      <ServiceManagement 
        services={services}
        onRefresh={fetchServices}
      />
    </div>
  );
}