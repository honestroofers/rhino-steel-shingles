// app/admin/components/modals/ProductModal.tsx
'use client';

import { useState, useEffect } from 'react';
import { X, Upload, Image, Plus, Trash2, Edit2, Star, HelpCircle } from 'lucide-react';
import { adminAPI } from '../../utils/api-client';
import type { Product } from '../../types';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  onSave: (productData: any) => void;
  saving: boolean;
}

interface Variant {
  id?: string;
  color_name: string;
  sku: string;
  image_url: string;
  is_popular?: boolean;
}

export default function ProductModal({ 
  isOpen, 
  onClose, 
  product, 
  onSave,
  saving 
}: ProductModalProps) {
  const [activeTab, setActiveTab] = useState('basic');
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    sku: '',
    unitOfMeasure: '',
    pricePerUnit: '',
    brand: '',
    description: '',
    video_url: '',
    image_url: '',
    active: true,
    is_parent: false,
    why_needed: '',
    coverage_per_unit: ''  // Add this field
  });
  const [imagePreview, setImagePreview] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState(false);
  
  // Variants state
  const [variants, setVariants] = useState<Variant[]>([]);
  const [editingVariant, setEditingVariant] = useState<Variant | null>(null);
  const [showVariantForm, setShowVariantForm] = useState(false);
  const [variantFormData, setVariantFormData] = useState<Variant>({
    color_name: '',
    sku: '',
    image_url: '',
    is_popular: false
  });
  const [variantImagePreview, setVariantImagePreview] = useState<string>('');
  const [uploadingVariantImage, setUploadingVariantImage] = useState(false);

  const productCategories = [
    'Fastener',
    'Underlayment', 
    'Ice & Water Shield',
    'Sealant',
    'Shingle',
    'Hip/Ridge Shingle',
    'Starter Shingle',
    'Exhaust Ventilation',
    'Intake Ventilation',
    'Skylight',
    'Flashing',
    'Drip Edge',
    'Accessory'
  ];

  const unitsOfMeasure = [
    'Square',
    'Linear Foot',
    'Each',
    'Bundle',
    'Roll',
    'Gallon',
    'Pound',
    'Box'
  ];

  // Categories that support color variants
  const variantCategories = ['Shingle', 'Drip Edge', 'Flashing'];
  const showVariantsTab = variantCategories.includes(formData.category);
  
  // Categories that need coverage information
  const coverageCategories = ['Hip/Ridge Shingle', 'Starter Shingle', 'Ridge Cap', 'Starter Strip'];
  const showCoverageField = coverageCategories.some(cat => 
    formData.category.toLowerCase().includes(cat.toLowerCase())
  ) || (formData.category === 'Exhaust Ventilation' && formData.name.toLowerCase().includes('ridge vent'));

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || '',
        category: product.category || '',
        sku: product.sku || '',
        unitOfMeasure: product.unit_of_measure || '',
        pricePerUnit: product.price_per_unit?.toString() || '',
        brand: product.brand || '',
        description: product.description || '',
        video_url: product.video_url || '',
        image_url: product.image_url || '',
        active: product.active !== false,
        is_parent: product.is_parent || false,
        why_needed: product.why_needed || '',
        coverage_per_unit: product.coverage_per_unit?.toString() || ''  // Add this field
      });
      setImagePreview(product.image_url || '');
      
      // Load variants if this is a parent product
      if (product.id && product.is_parent) {
        loadVariants(product.id);
      }
    } else {
      setFormData({
        name: '',
        category: '',
        sku: '',
        unitOfMeasure: '',
        pricePerUnit: '',
        brand: '',
        description: '',
        video_url: '',
        image_url: '',
        active: true,
        is_parent: false,
        why_needed: '',
        coverage_per_unit: ''  // Add this field
      });
      setImagePreview('');
      setVariants([]);
    }
    
    // Reset to basic tab when modal opens
    setActiveTab('basic');
  }, [product, isOpen]);

  const loadVariants = async (productId: string) => {
    try {
      const data = await adminAPI.get(`/api/admin/products/${productId}/variants`);
      setVariants(data);
    } catch (error) {
      console.error('Error loading variants:', error);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, isVariant = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB');
      return;
    }

    if (isVariant) {
      setUploadingVariantImage(true);
    } else {
      setUploadingImage(true);
    }
    
    try {
      // Create FormData
      const formData = new FormData();
      formData.append('file', file);

      // Upload to server using adminAPI
      const { url } = await adminAPI.postFormData('/api/admin/upload-image', formData);
      
      // Update form and preview
      if (isVariant) {
        setVariantImagePreview(url);
        setVariantFormData(prev => ({ ...prev, image_url: url }));
      } else {
        setImagePreview(url);
        setFormData(prev => ({ ...prev, image_url: url }));
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      alert(`Failed to upload image: ${error.message}`);
    } finally {
      if (isVariant) {
        setUploadingVariantImage(false);
      } else {
        setUploadingImage(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // If this is a variantable category, set is_parent to true
    const isParent = showVariantsTab;
    
    // Debug logging
    console.log('ProductModal - Form submission:', {
      category: formData.category,
      showCoverageField: showCoverageField,
      coverage_per_unit_raw: formData.coverage_per_unit,
      coverage_per_unit_type: typeof formData.coverage_per_unit,
      coverage_per_unit_parsed: formData.coverage_per_unit ? parseFloat(formData.coverage_per_unit) : null
    });
    
    const dataToSave = {
      name: formData.name,
      category: formData.category,
      sku: formData.sku,
      unit_of_measure: formData.unitOfMeasure,
      price_per_unit: parseFloat(formData.pricePerUnit),
      brand: formData.brand,
      description: formData.description,
      video_url: formData.video_url,
      image_url: formData.image_url,
      active: formData.active,
      is_parent: isParent,
      why_needed: formData.why_needed,
      coverage_per_unit: formData.coverage_per_unit ? parseFloat(formData.coverage_per_unit) : null,
      variants: isParent ? variants : undefined
    };
    
    console.log('ProductModal - Data being sent to onSave:', dataToSave);
    
    onSave(dataToSave);
  };

  const handleAddVariant = () => {
    setEditingVariant(null);
    setVariantFormData({
      color_name: '',
      sku: '',
      image_url: '',
      is_popular: false
    });
    setVariantImagePreview('');
    setShowVariantForm(true);
  };

  const handleEditVariant = (variant: Variant) => {
    setEditingVariant(variant);
    setVariantFormData(variant);
    setVariantImagePreview(variant.image_url || '');
    setShowVariantForm(true);
  };

  const handleSaveVariant = () => {
    if (!variantFormData.color_name || !variantFormData.sku) {
      alert('Please fill in all required fields');
      return;
    }

    if (editingVariant) {
      // Update existing variant
      setVariants(variants.map(v => 
        v.id === editingVariant.id ? { ...variantFormData, id: v.id } : v
      ));
    } else {
      // Add new variant
      setVariants([...variants, { ...variantFormData, id: `temp-${Date.now()}` }]);
    }

    setShowVariantForm(false);
    setVariantFormData({ color_name: '', sku: '', image_url: '', is_popular: false });
    setVariantImagePreview('');
  };

  const handleDeleteVariant = (variantId: string | undefined) => {
    if (!variantId) return;
    setVariants(variants.filter(v => v.id !== variantId));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-900">
              {product ? 'Edit Product' : 'Add New Product'}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Tab Navigation */}
          {showVariantsTab && (
            <div className="flex border-b mb-6">
              <button
                onClick={() => setActiveTab('basic')}
                className={`px-4 py-2 text-sm font-medium ${
                  activeTab === 'basic'
                    ? 'text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Basic Info
              </button>
              <button
                onClick={() => setActiveTab('variants')}
                className={`px-4 py-2 text-sm font-medium ${
                  activeTab === 'variants'
                    ? 'text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Color Variants ({variants.length})
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Basic Info Tab */}
            {activeTab === 'basic' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value="">Select Category</option>
                      {productCategories.map(category => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">SKU</label>
                    <input
                      type="text"
                      value={formData.sku}
                      onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                      placeholder="e.g., GAF-TLHDZ-001"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Unit of Measure *</label>
                    <select
                      value={formData.unitOfMeasure}
                      onChange={(e) => setFormData(prev => ({ ...prev, unitOfMeasure: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value="">Select Unit</option>
                      {unitsOfMeasure.map(unit => (
                        <option key={unit} value={unit}>{unit}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Price Per Unit *</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-gray-500">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.pricePerUnit}
                        onChange={(e) => setFormData(prev => ({ ...prev, pricePerUnit: e.target.value }))}
                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Brand</label>
                    <input
                      type="text"
                      value={formData.brand}
                      onChange={(e) => setFormData(prev => ({ ...prev, brand: e.target.value }))}
                      placeholder="e.g., GAF, Owens Corning"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Coverage Per Unit Field - Conditionally shown */}
                {showCoverageField && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Coverage Per Unit (Linear Feet) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.coverage_per_unit}
                      onChange={(e) => setFormData(prev => ({ ...prev, coverage_per_unit: e.target.value }))}
                      placeholder="e.g., 35 for ridge cap, 100 for starter strip"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required={showCoverageField}
                    />
                    <p className="text-xs text-gray-600 mt-1">
                      <strong>Important:</strong> Specify how many linear feet one {formData.unitOfMeasure || 'unit'} covers. 
                      This is used to calculate material quantities based on roof measurements.
                    </p>
                    <div className="mt-2 text-xs text-gray-600 space-y-1">
                      <p>• <strong>Ridge Cap:</strong> Typically 30-35 linear feet per bundle</p>
                      <p>• <strong>Starter Strip:</strong> Typically 80-120 linear feet per bundle</p>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Brief description of the product..."
                  />
                </div>

                {/* Why Needed Field */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <HelpCircle className="w-4 h-4 inline mr-1" />
                    Why Is This Product Needed?
                  </label>
                  <textarea
                    value={formData.why_needed}
                    onChange={(e) => setFormData(prev => ({ ...prev, why_needed: e.target.value }))}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Explain why this product is essential for a roofing system. This will be shown to customers when they click 'Why needed?' on the package overview and quote review pages."
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Provide a clear explanation that helps customers understand the importance of this product in their roofing system.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Image
                  </label>
                  <div className="space-y-2">
                    {imagePreview && (
                      <div className="relative w-32 h-32 border rounded-lg overflow-hidden">
                        <img 
                          src={imagePreview} 
                          alt="Product preview" 
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setImagePreview('');
                            setFormData(prev => ({ ...prev, image_url: '' }));
                          }}
                          className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    <div className="flex items-center gap-4">
                      <label className="flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 cursor-pointer transition-colors">
                        <Upload className="w-4 h-4 mr-2" />
                        {uploadingImage ? 'Uploading...' : 'Upload Image'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload(e, false)}
                          className="hidden"
                          disabled={uploadingImage}
                        />
                      </label>
                      <span className="text-xs text-gray-500">or</span>
                      <input
                        type="url"
                        value={formData.image_url}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, image_url: e.target.value }));
                          setImagePreview(e.target.value);
                        }}
                        placeholder="Enter image URL"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      />
                    </div>
                    <p className="text-xs text-gray-500">
                      Upload an image or provide a URL. Max size: 5MB. Formats: JPG, PNG, WebP
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Video URL</label>
                  <input
                    type="url"
                    value={formData.video_url}
                    onChange={(e) => setFormData(prev => ({ ...prev, video_url: e.target.value }))}
                    placeholder="https://youtube.com/embed/..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Enter a YouTube embed URL or other video URL
                  </p>
                </div>

                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.active}
                      onChange={(e) => setFormData(prev => ({ ...prev, active: e.target.checked }))}
                      className="mr-2"
                    />
                    <span className="text-sm font-medium text-gray-700">Active Product</span>
                  </label>
                </div>
              </div>
            )}

            {/* Variants Tab */}
            {activeTab === 'variants' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-600">
                    Manage color variants for this product. Each variant will have its own SKU and image.
                  </p>
                  <button
                    type="button"
                    onClick={handleAddVariant}
                    className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Variant
                  </button>
                </div>

                {/* Variants List */}
                <div className="space-y-3">
                  {variants.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      No color variants added yet. Click "Add Variant" to create one.
                    </div>
                  ) : (
                    variants.map((variant) => (
                      <div key={variant.id} className="flex items-center gap-4 p-4 border rounded-lg">
                        {variant.image_url ? (
                          <img 
                            src={variant.image_url} 
                            alt={variant.color_name}
                            className="w-16 h-16 object-cover rounded"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center">
                            <Image className="w-8 h-8 text-gray-400" />
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="font-medium flex items-center gap-2">
                            {variant.color_name}
                            {variant.is_popular && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                <Star className="w-3 h-3 mr-1" />
                                Popular
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-gray-500">SKU: {variant.sku}</div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditVariant(variant)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVariant(variant.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Variant Form Modal */}
                {showVariantForm && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
                      <h4 className="text-lg font-semibold mb-4">
                        {editingVariant ? 'Edit Variant' : 'Add Color Variant'}
                      </h4>
                      
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Color Name *
                          </label>
                          <input
                            type="text"
                            value={variantFormData.color_name}
                            onChange={(e) => setVariantFormData(prev => ({ ...prev, color_name: e.target.value }))}
                            placeholder="e.g., Charcoal, Weathered Wood"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            SKU *
                          </label>
                          <input
                            type="text"
                            value={variantFormData.sku}
                            onChange={(e) => setVariantFormData(prev => ({ ...prev, sku: e.target.value }))}
                            placeholder="e.g., GAF-TLHDZ-001-CHAR"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Color Image
                          </label>
                          <div className="space-y-2">
                            {variantImagePreview && (
                              <div className="relative w-24 h-24 border rounded-lg overflow-hidden">
                                <img 
                                  src={variantImagePreview} 
                                  alt="Variant preview" 
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setVariantImagePreview('');
                                    setVariantFormData(prev => ({ ...prev, image_url: '' }));
                                  }}
                                  className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <label className="flex items-center px-3 py-1.5 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 cursor-pointer transition-colors text-sm">
                                <Upload className="w-3 h-3 mr-1.5" />
                                {uploadingVariantImage ? 'Uploading...' : 'Upload'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handleImageUpload(e, true)}
                                  className="hidden"
                                  disabled={uploadingVariantImage}
                                />
                              </label>
                              <input
                                type="url"
                                value={variantFormData.image_url}
                                onChange={(e) => {
                                  setVariantFormData(prev => ({ ...prev, image_url: e.target.value }));
                                  setVariantImagePreview(e.target.value);
                                }}
                                placeholder="Or enter URL"
                                className="flex-1 px-2 py-1.5 border border-gray-300 rounded text-sm"
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={variantFormData.is_popular || false}
                              onChange={(e) => setVariantFormData(prev => ({ ...prev, is_popular: e.target.checked }))}
                              className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                            />
                            <span className="text-sm font-medium text-gray-700">Popular Color?</span>
                            <Star className="w-4 h-4 text-orange-500" />
                          </label>
                          <p className="text-xs text-gray-500 mt-1 ml-6">
                            Mark this color as popular to highlight it for customers
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-3 mt-6">
                        <button
                          type="button"
                          onClick={() => {
                            setShowVariantForm(false);
                            setVariantFormData({ color_name: '', sku: '', image_url: '', is_popular: false });
                            setVariantImagePreview('');
                          }}
                          className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveVariant}
                          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                          {editingVariant ? 'Update' : 'Add'} Variant
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Submit Buttons */}
            <div className="flex gap-3 pt-6 border-t">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {saving ? 'Saving...' : (product ? 'Update Product' : 'Create Product')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}