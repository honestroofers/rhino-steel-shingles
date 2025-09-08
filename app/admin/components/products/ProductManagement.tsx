// app/admin/components/products/ProductManagement.tsx
'use client';

import { useState } from 'react';
import { Plus, Search, Box } from 'lucide-react';
import ProductGrid from './ProductGrid';
import ProductModal from '../modals/ProductModal';
import { adminAPI } from '../../utils/api-client';
import type { Product } from '../../types';

interface ProductManagementProps {
  products: Product[];
  onRefresh: () => void;
}

export default function ProductManagement({ products, onRefresh }: ProductManagementProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Get unique categories
  const getCategories = () => {
    const categories = [...new Set(products.map(p => p.category))].filter(Boolean);
    return categories.sort();
  };

  // Filter products
  const filteredProducts = products.filter(product => {
    const matchesSearch = searchTerm === '' ||
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.brand?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = categoryFilter === 'all' || 
      product.category === categoryFilter;
    
    return matchesSearch && matchesCategory;
  });

  // Group products by category
  const groupedProducts = filteredProducts.reduce((groups, product) => {
    const category = product.category || 'Uncategorized';
    if (!groups[category]) {
      groups[category] = [];
    }
    groups[category].push(product);
    return groups;
  }, {} as Record<string, Product[]>);

  // Save product - with field transformation and variants support
  const saveProduct = async (productData: any) => {
    setSaving(true);
    
    // Debug logging
    console.log('ProductManagement - Received from modal:', productData);
    
    try {
      // Transform to match API expectations (mixed format)
      const apiData = {
        name: productData.name,
        category: productData.category,
        sku: productData.sku,
        unitOfMeasure: productData.unit_of_measure,  // API expects camelCase
        pricePerUnit: productData.price_per_unit,    // API expects camelCase
        brand: productData.brand,
        description: productData.description,
        video_url: productData.video_url,
        image_url: productData.image_url,
        active: productData.active,
        is_parent: productData.is_parent || false,
        why_needed: productData.why_needed,         // ADD THIS LINE
        coverage_per_unit: productData.coverage_per_unit,  // ADD THIS LINE
        variants: productData.variants || []  // Include variants
      };
      
      console.log('ProductManagement - Sending to API:', apiData);
      
      if (editingProduct) {
        await adminAPI.put(`/api/admin/products/${editingProduct.id}`, apiData);
      } else {
        await adminAPI.post('/api/admin/products', apiData);
      }
      
      await onRefresh();
      setShowModal(false);
      setEditingProduct(null);
      alert(`✅ Product ${editingProduct ? 'updated' : 'created'} successfully!`);
    } catch (error: any) {
      console.error('Error saving product:', error);
      alert(`❌ Failed to ${editingProduct ? 'update' : 'create'} product: ${error.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  // Delete product
  const deleteProduct = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
      return;
    }

    setDeleting(productId);
    try {
      await adminAPI.delete(`/api/admin/products/${productId}`);
      await onRefresh();
      alert('✅ Product deleted successfully!');
    } catch (error: any) {
      console.error('Error deleting product:', error);
      alert(`❌ Failed to delete product: ${error.message}`);
    } finally {
      setDeleting(null);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setShowModal(true);
  };

  const handleAdd = () => {
    setEditingProduct(null);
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
                  placeholder="Search products by name, brand, or SKU..."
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
            Add Product
          </button>
        </div>
        
        {/* Note about variants */}
        <div className="mt-4 text-sm text-gray-600">
          <p>💡 Products in the Shingles, Drip Edge, and Flashing categories support color variants.</p>
        </div>
      </div>

      {/* Products Grid */}
      <ProductGrid
        groupedProducts={groupedProducts}
        onEdit={handleEdit}
        onDelete={deleteProduct}
        deleting={deleting}
        searchTerm={searchTerm}
        categoryFilter={categoryFilter}
      />

      {/* Product Modal */}
      <ProductModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingProduct(null);
        }}
        product={editingProduct}
        onSave={saveProduct}
        saving={saving}
      />
    </>
  );
}