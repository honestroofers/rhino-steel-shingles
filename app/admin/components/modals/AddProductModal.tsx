// app/admin/components/modals/AddProductModal.tsx
'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type { Product } from '../../types';

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableProducts: Product[];
  onAddProduct: (productId: string) => void;
  adding: boolean;
}

export default function AddProductModal({ 
  isOpen, 
  onClose, 
  availableProducts, 
  onAddProduct,
  adding 
}: AddProductModalProps) {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');

  // Get unique categories from available products
  const getAvailableCategories = () => {
    const categories = [...new Set(availableProducts.map(p => p.category))].filter(Boolean);
    return categories.sort();
  };

  // Filter products by selected category
  const getProductsByCategory = () => {
    if (!selectedCategory) return [];
    return availableProducts.filter(p => p.category === selectedCategory).sort((a, b) => a.name.localeCompare(b.name));
  };

  useEffect(() => {
    if (isOpen) {
      setSelectedCategory('');
      setSelectedProduct('');
    }
  }, [isOpen]);

  // Reset product selection when category changes
  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setSelectedProduct(''); // Reset product when category changes
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedProduct) {
      onAddProduct(selectedProduct);
    }
  };

  if (!isOpen) return null;

  const availableCategories = getAvailableCategories();
  const filteredProducts = getProductsByCategory();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Add Product to Package</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Category *</label>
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
            <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              disabled={!selectedCategory}
            >
              <option value="">
                {selectedCategory ? 'Select a product' : 'Choose a category first'}
              </option>
              {filteredProducts.map(product => (
                <option key={product.id} value={product.id}>
                  {product.name} - ${product.price_per_unit}/{product.unit_of_measure}
                  {product.brand && ` (${product.brand})`}
                </option>
              ))}
            </select>
            {selectedCategory && filteredProducts.length === 0 && (
              <p className="text-sm text-gray-500 mt-1">No products available in this category</p>
            )}
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> Product quantities will be automatically calculated based on individual roof measurements when customers build their quotes.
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
              disabled={adding || !selectedProduct}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {adding ? 'Adding...' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}