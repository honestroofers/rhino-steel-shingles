'use client';

import { useState, useEffect } from 'react';
import PackageManagement from '../components/packages/PackageManagement';
import { adminAPI } from '../utils/api-client';
import type { Package, Product, Service } from '../types';

export default function PackagesPage() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [packagesData, productsData, servicesData] = await Promise.all([
        adminAPI.get('/api/admin/packages'),
        adminAPI.get('/api/admin/products'),
        adminAPI.get('/api/admin/services')
      ]);
      
      setPackages(packagesData);
      setProducts(productsData);
      setServices(servicesData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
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
        <h1 className="text-2xl font-bold text-gray-900">Package Management</h1>
        <p className="text-gray-600">Manage roofing packages and pricing</p>
      </div>
      
      <PackageManagement 
        packages={packages}
        products={products}
        services={services}
        onRefresh={fetchData}
      />
    </div>
  );
}