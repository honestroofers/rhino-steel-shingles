// app/admin/components/packages/PackageManagement.tsx
'use client';

import { useState } from 'react';
import { Plus, Search, Package } from 'lucide-react';
import PackageGrid from './PackageGrid';
import PackageModal from '../modals/PackageModal';
import AddProductModal from '../modals/AddProductModal';
import AddServiceModal from '../modals/AddServiceModal';
import { adminAPI } from '../../utils/api-client';
import type { Package as PackageType, Product, Service, PackageProduct, PackageService } from '../../types';

interface PackageManagementProps {
  packages: PackageType[];
  products: Product[];
  services: Service[];
  onRefresh: () => void;
}

export default function PackageManagement({ packages, products, services, onRefresh }: PackageManagementProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingPackage, setEditingPackage] = useState<PackageType | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  
  // Package-Product relationship states
  const [packageProducts, setPackageProducts] = useState<PackageProduct[]>([]);
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [loadingPackageProducts, setLoadingPackageProducts] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [addingProduct, setAddingProduct] = useState(false);

  // Package-Service relationship states
  const [packageServices, setPackageServices] = useState<PackageService[]>([]);
  const [availableServices, setAvailableServices] = useState<Service[]>([]);
  const [loadingPackageServices, setLoadingPackageServices] = useState(false);
  const [showAddServiceModal, setShowAddServiceModal] = useState(false);
  const [addingService, setAddingService] = useState(false);

  // Filter packages
  const filteredPackages = packages.filter(pkg => {
    return searchTerm === '' ||
           pkg.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
           pkg.line.toLowerCase().includes(searchTerm.toLowerCase()) ||
           pkg.features.some(f => f.toLowerCase().includes(searchTerm.toLowerCase()));
  });

  // Reset modal states when closing
  const handleCloseModal = () => {
    setShowModal(false);
    setEditingPackage(null);
    setShowAddProductModal(false);
    setShowAddServiceModal(false);
    setPackageProducts([]);
    setPackageServices([]);
    setAvailableProducts([]);
    setAvailableServices([]);
  };

  // Fetch products for a specific package
  const fetchPackageProducts = async (packageId: string) => {
    if (!packageId) return;
    
    setLoadingPackageProducts(true);
    try {
      const data = await adminAPI.get(`/api/admin/packages/${packageId}/products`);
      setPackageProducts(data);
    } catch (error) {
      console.error('Error fetching package products:', error);
    } finally {
      setLoadingPackageProducts(false);
    }
  };

  // Fetch services for a specific package
  const fetchPackageServices = async (packageId: string) => {
    if (!packageId) return;
    
    setLoadingPackageServices(true);
    try {
      const data = await adminAPI.get(`/api/admin/packages/${packageId}/services`);
      setPackageServices(data);
    } catch (error) {
      console.error('Error fetching package services:', error);
    } finally {
      setLoadingPackageServices(false);
    }
  };

  // Fetch available products for a package
  const fetchAvailableProducts = async (packageId: string) => {
    if (!packageId) return;
    
    try {
      const data = await adminAPI.get(`/api/admin/packages/${packageId}/available-products`);
      setAvailableProducts(data);
    } catch (error) {
      console.error('Error fetching available products:', error);
    }
  };

  // Fetch available services for a package
  const fetchAvailableServices = async (packageId: string) => {
    if (!packageId) return;
    
    try {
      const data = await adminAPI.get(`/api/admin/packages/${packageId}/available-services`);
      setAvailableServices(data);
    } catch (error) {
      console.error('Error fetching available services:', error);
    }
  };

  // Save package
  const savePackage = async (packageData: any) => {
    setSaving(true);
    try {
      if (editingPackage) {
        await adminAPI.put(`/api/admin/packages/${editingPackage.id}`, packageData);
      } else {
        await adminAPI.post('/api/admin/packages', packageData);
      }
      
      await onRefresh();
      handleCloseModal();
      alert(`✅ Package ${editingPackage ? 'updated' : 'created'} successfully!`);
    } catch (error: any) {
      console.error('Error saving package:', error);
      alert(`❌ Failed to ${editingPackage ? 'update' : 'create'} package: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Delete package
  const deletePackage = async (packageId: string) => {
    if (!confirm('Are you sure you want to delete this package? This action cannot be undone.')) {
      return;
    }

    setDeleting(packageId);
    try {
      await adminAPI.delete(`/api/admin/packages/${packageId}`);
      await onRefresh();
      alert('✅ Package deleted successfully!');
    } catch (error: any) {
      console.error('Error deleting package:', error);
      alert(`❌ Failed to delete package: ${error.message}`);
    } finally {
      setDeleting(null);
    }
  };

  // Add product to package
  const addProductToPackage = async (productId: string) => {
    if (!editingPackage) return;
    
    setAddingProduct(true);
    try {
      await adminAPI.post(`/api/admin/packages/${editingPackage.id}/products`, { product_id: productId });
      
      await fetchPackageProducts(editingPackage.id);
      await fetchAvailableProducts(editingPackage.id);
      setShowAddProductModal(false);
      alert('✅ Product added to package!');
    } catch (error: any) {
      console.error('Error adding product to package:', error);
      alert(`❌ Failed to add product: ${error.message}`);
    } finally {
      setAddingProduct(false);
    }
  };

  // Add service to package
  const addServiceToPackage = async (serviceId: string) => {
    if (!editingPackage) return;
    
    setAddingService(true);
    try {
      await adminAPI.post(`/api/admin/packages/${editingPackage.id}/services`, { service_id: serviceId });
      
      await fetchPackageServices(editingPackage.id);
      await fetchAvailableServices(editingPackage.id);
      setShowAddServiceModal(false);
      alert('✅ Service added to package!');
    } catch (error: any) {
      console.error('Error adding service to package:', error);
      alert(`❌ Failed to add service: ${error.message}`);
    } finally {
      setAddingService(false);
    }
  };

  // Remove product from package
  const removeProductFromPackage = async (packageId: string, productId: string) => {
    if (!confirm('Remove this product from the package?')) return;
    
    try {
      await adminAPI.delete(`/api/admin/packages/${packageId}/products/${productId}`);
      
      await fetchPackageProducts(packageId);
      await fetchAvailableProducts(packageId);
      alert('✅ Product removed from package!');
    } catch (error: any) {
      console.error('Error removing product:', error);
      alert(`❌ Failed to remove product: ${error.message}`);
    }
  };

  // Remove service from package
  const removeServiceFromPackage = async (packageId: string, serviceId: string) => {
    if (!confirm('Remove this service from the package?')) return;
    
    try {
      await adminAPI.delete(`/api/admin/packages/${packageId}/services/${serviceId}`);
      
      await fetchPackageServices(packageId);
      await fetchAvailableServices(packageId);
      alert('✅ Service removed from package!');
    } catch (error: any) {
      console.error('Error removing service:', error);
      alert(`❌ Failed to remove service: ${error.message}`);
    }
  };

  const handleEdit = (pkg: PackageType) => {
    // Reset modal states before editing
    setShowAddProductModal(false);
    setShowAddServiceModal(false);
    setEditingPackage(pkg);
    setShowModal(true);
  };

  const handleAdd = () => {
    // Reset modal states before adding
    setShowAddProductModal(false);
    setShowAddServiceModal(false);
    setEditingPackage(null);
    setShowModal(true);
  };

  return (
    <>
      {/* Controls */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div className="flex-1">
            <div className="relative">
              <Search className="w-5 h-5 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search packages by brand, line, or features..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <button
            onClick={handleAdd}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Package
          </button>
        </div>
      </div>

      {/* Packages Grid */}
      <PackageGrid
        packages={filteredPackages}
        onEdit={handleEdit}
        onDelete={deletePackage}
        deleting={deleting}
        searchTerm={searchTerm}
      />

      {/* Package Modal */}
      <PackageModal
        isOpen={showModal}
        onClose={handleCloseModal}
        package={editingPackage}
        onSave={savePackage}
        saving={saving}
        packageProducts={packageProducts}
        packageServices={packageServices}
        availableProducts={availableProducts}
        availableServices={availableServices}
        loadingPackageProducts={loadingPackageProducts}
        loadingPackageServices={loadingPackageServices}
        onFetchPackageProducts={fetchPackageProducts}
        onFetchPackageServices={fetchPackageServices}
        onFetchAvailableProducts={fetchAvailableProducts}
        onFetchAvailableServices={fetchAvailableServices}
        onAddProductToPackage={addProductToPackage}
        onAddServiceToPackage={addServiceToPackage}
        onRemoveProductFromPackage={removeProductFromPackage}
        onRemoveServiceFromPackage={removeServiceFromPackage}
        showAddProductModal={showAddProductModal}
        setShowAddProductModal={setShowAddProductModal}
        showAddServiceModal={showAddServiceModal}
        setShowAddServiceModal={setShowAddServiceModal}
        addingProduct={addingProduct}
        addingService={addingService}
      />

      {/* Add Product Modal - Only render when editing a package and explicitly shown */}
      {editingPackage && showAddProductModal && (
        <AddProductModal
          isOpen={true}
          onClose={() => setShowAddProductModal(false)}
          availableProducts={availableProducts}
          onAddProduct={addProductToPackage}
          adding={addingProduct}
        />
      )}

      {/* Add Service Modal - Only render when editing a package and explicitly shown */}
      {editingPackage && showAddServiceModal && (
        <AddServiceModal
          isOpen={true}
          onClose={() => setShowAddServiceModal(false)}
          availableServices={availableServices}
          onAddService={addServiceToPackage}
          adding={addingService}
        />
      )}
    </>
  );
}