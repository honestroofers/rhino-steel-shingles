// app/admin/components/modals/PackageModal.tsx
'use client';

import { useState, useEffect } from 'react';
import { X, Plus, Trash2, Box, Wrench, Upload, Image as ImageIcon, FileText } from 'lucide-react';
import type { Package as PackageType, Product, Service, PackageProduct, PackageService } from '../../types';
import { adminAPI } from '../../utils/api-client';


interface PackageModalProps {
  isOpen: boolean;
  onClose: () => void;
  package: PackageType | null;
  onSave: (packageData: any) => void;
  saving: boolean;
  packageProducts: PackageProduct[];
  packageServices: PackageService[];
  availableProducts: Product[];
  availableServices: Service[];
  loadingPackageProducts: boolean;
  loadingPackageServices: boolean;
  onFetchPackageProducts: (packageId: string) => void;
  onFetchPackageServices: (packageId: string) => void;
  onFetchAvailableProducts: (packageId: string) => void;
  onFetchAvailableServices: (packageId: string) => void;
  onAddProductToPackage: (productId: string) => void;
  onAddServiceToPackage: (serviceId: string) => void;
  onRemoveProductFromPackage: (packageId: string, productId: string) => void;
  onRemoveServiceFromPackage: (packageId: string, serviceId: string) => void;
  showAddProductModal: boolean;
  setShowAddProductModal: (show: boolean) => void;
  showAddServiceModal: boolean;
  setShowAddServiceModal: (show: boolean) => void;
  addingProduct: boolean;
  addingService: boolean;
}

export default function PackageModal(props: PackageModalProps) {
  const {
    isOpen,
    onClose,
    package: pkg,
    onSave,
    saving,
    packageProducts,
    packageServices,
    loadingPackageProducts,
    loadingPackageServices,
    onFetchPackageProducts,
    onFetchPackageServices,
    onFetchAvailableProducts,
    onFetchAvailableServices,
    onRemoveProductFromPackage,
    onRemoveServiceFromPackage,
    setShowAddProductModal,
    setShowAddServiceModal
  } = props;

  const [activeTab, setActiveTab] = useState('basic');
  const [formData, setFormData] = useState({
    brand: '',
    line: '',
    price: '',
    warranty: '',
    description: '',
    features: [''],
    categories: [] as string[],
    active: true,
    windRating: '',
    hailRating: 'Class 2',
    algaeProtection: '',
    estLifespan: '',
    images: [] as string[],
    // Warranty fields
    materialWarrantySummary: '',
    materialWarrantyFull: '',
    materialWarrantyDocumentUrl: '',
    workmanshipWarrantyYears: '10 Years',
    workmanshipWarrantySummary: '',
    workmanshipWarrantyFull: ''
  });

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});
  const [uploadingWarrantyDoc, setUploadingWarrantyDoc] = useState(false);
  const [warrantyDocProgress, setWarrantyDocProgress] = useState(0);

  const priorityCategories = [
    'lowest-price',
    'best-warranty', 
    'longest-lifespan',
    'wind-resistance',
    'hail-resistance',
    'algae-protection'
  ];

  useEffect(() => {
    if (pkg) {
      setFormData({
        brand: pkg.brand || '',
        line: pkg.line || '',
        price: pkg.price?.toString() || '',
        warranty: pkg.warranty || '',
        description: pkg.description || '',
        features: pkg.features || [''],
        categories: pkg.categories || [],
        active: pkg.active !== false,
        windRating: pkg.wind_rating || '',
        hailRating: pkg.hail_rating || 'Class 2',
        algaeProtection: pkg.algae_protection || '',
        estLifespan: pkg.est_lifespan || '',
        images: pkg.images || [],
        // Warranty fields
        materialWarrantySummary: pkg.material_warranty_summary || '',
        materialWarrantyFull: pkg.material_warranty_full || '',
        materialWarrantyDocumentUrl: pkg.material_warranty_document_url || '',
        workmanshipWarrantyYears: pkg.workmanship_warranty_years || '10 Years',
        workmanshipWarrantySummary: pkg.workmanship_warranty_summary || '',
        workmanshipWarrantyFull: pkg.workmanship_warranty_full || ''
      });
      
      // Fetch package products and services when editing existing package
      if (pkg.id) {
        onFetchPackageProducts(pkg.id);
        onFetchPackageServices(pkg.id);
        onFetchAvailableProducts(pkg.id);
        onFetchAvailableServices(pkg.id);
      }
    } else {
      setFormData({
        brand: '',
        line: '',
        price: '',
        warranty: '',
        description: '',
        features: [''],
        categories: [],
        active: true,
        windRating: '',
        hailRating: 'Class 2',
        algaeProtection: '',
        estLifespan: '',
        images: [],
        // Warranty fields
        materialWarrantySummary: '',
        materialWarrantyFull: '',
        materialWarrantyDocumentUrl: '',
        workmanshipWarrantyYears: '10 Years',
        workmanshipWarrantySummary: '',
        workmanshipWarrantyFull: ''
      });
    }
  }, [pkg, isOpen]);

  const handleFeatureChange = (index: number, value: string) => {
    const newFeatures = [...formData.features];
    newFeatures[index] = value;
    setFormData(prev => ({ ...prev, features: newFeatures }));
  };

  const addFeature = () => {
    setFormData(prev => ({ ...prev, features: [...prev.features, ''] }));
  };

  const removeFeature = (index: number) => {
    const newFeatures = formData.features.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, features: newFeatures }));
  };

  const handleCategoryToggle = (category: string) => {
    const newCategories = formData.categories.includes(category)
      ? formData.categories.filter(c => c !== category)
      : [...formData.categories, category];
    setFormData(prev => ({ ...prev, categories: newCategories }));
  };

  const handleImageUpload = async (files: FileList) => {
    setUploading(true);
    const uploadedUrls: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const tempId = `temp-${Date.now()}-${i}`;
      
      // Show progress for each file
      setUploadProgress(prev => ({ ...prev, [tempId]: 0 }));

      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('type', 'package');

        // Use adminAPI instead of fetch
        const data = await adminAPI.postFormData('/api/admin/upload-image', formData);
        uploadedUrls.push(data.url);
        
        // Update progress to 100%
        setUploadProgress(prev => ({ ...prev, [tempId]: 100 }));
        
        // Remove progress after a delay
        setTimeout(() => {
          setUploadProgress(prev => {
            const newProgress = { ...prev };
            delete newProgress[tempId];
            return newProgress;
          });
        }, 1000);
      } catch (error: any) {
        console.error('Error uploading image:', error);
        alert(`Failed to upload ${file.name}: ${error.message}`);
        setUploadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[tempId];
          return newProgress;
        });
      }
    }

    if (uploadedUrls.length > 0) {
      setFormData(prev => ({ ...prev, images: [...prev.images, ...uploadedUrls] }));
    }
    
    setUploading(false);
  };

  const handleWarrantyDocumentUpload = async (file: File) => {
    if (!file) return;
    
    if (file.type !== 'application/pdf') {
      alert('Please select a PDF file.');
      return;
    }
    
    if (file.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB.');
      return;
    }
    
    setUploadingWarrantyDoc(true);
    setWarrantyDocProgress(0);
    
    try {
      const formDataForUpload = new FormData();
      formDataForUpload.append('file', file);
      formDataForUpload.append('type', 'warranty-document');
      
      const data = await adminAPI.postFormData('/api/admin/upload-document', formDataForUpload);
      
      setFormData(prev => ({ ...prev, materialWarrantyDocumentUrl: data.url }));
      alert('Warranty document uploaded successfully!');
    } catch (error: any) {
      console.error('Error uploading warranty document:', error);
      alert(`Failed to upload document: ${error.message}`);
    } finally {
      setUploadingWarrantyDoc(false);
      setWarrantyDocProgress(0);
    }
  };

  const removeImage = (index: number) => {
    const newImages = formData.images.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, images: newImages }));
  };

  const moveImage = (fromIndex: number, toIndex: number) => {
    const newImages = [...formData.images];
    const [movedImage] = newImages.splice(fromIndex, 1);
    newImages.splice(toIndex, 0, movedImage);
    setFormData(prev => ({ ...prev, images: newImages }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const filteredFeatures = formData.features.filter(f => f.trim() !== '');
    onSave({
      brand: formData.brand,
      line: formData.line,
      price: parseInt(formData.price),
      warranty: formData.warranty,
      description: formData.description,
      features: filteredFeatures,
      categories: formData.categories,
      active: formData.active,
      wind_rating: formData.windRating,
      hail_rating: formData.hailRating,
      algae_protection: formData.algaeProtection,
      est_lifespan: formData.estLifespan,
      images: formData.images,
      // Warranty fields
      material_warranty_summary: formData.materialWarrantySummary,
      material_warranty_full: formData.materialWarrantyFull,
      material_warranty_document_url: formData.materialWarrantyDocumentUrl,
      workmanship_warranty_years: formData.workmanshipWarrantyYears,
      workmanship_warranty_summary: formData.workmanshipWarrantySummary,
      workmanship_warranty_full: formData.workmanshipWarrantyFull
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-900">
              {pkg ? 'Edit Package' : 'Add New Package'}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Tab Navigation */}
          <div className="flex space-x-1 bg-gray-100 rounded-lg p-1 mb-6">
            <button
              onClick={() => setActiveTab('basic')}
              className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'basic'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Basic Info
            </button>
            <button
              onClick={() => setActiveTab('warranty')}
              className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'warranty'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Warranty
            </button>
            {pkg && (
              <>
                <button
                  onClick={() => setActiveTab('products')}
                  className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === 'products'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Products ({packageProducts.length})
                </button>
                <button
                  onClick={() => setActiveTab('services')}
                  className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === 'services'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Services ({packageServices.length})
                </button>
              </>
            )}
          </div>

          {/* Basic Information Tab */}
          {activeTab === 'basic' && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h4 className="text-lg font-semibold text-gray-900">Basic Information</h4>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Brand *</label>
                    <input
                      type="text"
                      value={formData.brand}
                      onChange={(e) => setFormData(prev => ({ ...prev, brand: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Product Line *</label>
                    <input
                      type="text"
                      value={formData.line}
                      onChange={(e) => setFormData(prev => ({ ...prev, line: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Price *</label>
                    <input
                      type="number"
                      value={formData.price}
                      onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Warranty *</label>
                    <input
                      type="text"
                      value={formData.warranty}
                      onChange={(e) => setFormData(prev => ({ ...prev, warranty: e.target.value }))}
                      placeholder="e.g., Lifetime Limited, 30 Year Limited"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <p className="text-xs text-gray-500 mb-2">
                      Use **bold**, *italic*, and - for bullet points
                    </p>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      rows={5}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                      placeholder="Enter description with markdown formatting:&#10;**Bold text**&#10;*Italic text*&#10;- Bullet point 1&#10;- Bullet point 2"
                    />
                    {/* Preview */}
                    {formData.description && (
                      <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                        <p className="text-xs font-medium text-gray-600 mb-1">Preview:</p>
                        <div 
                          className="text-sm text-gray-700 prose prose-sm max-w-none"
                          dangerouslySetInnerHTML={{ 
                            __html: formData.description
                              .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                              .replace(/\*(.+?)\*/g, '<em>$1</em>')
                              .replace(/^- (.+)$/gm, '<li>$1</li>')
                              .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
                              .replace(/\n/g, '<br/>')
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Specifications */}
                <div className="space-y-4">
                  <h4 className="text-lg font-semibold text-gray-900">Specifications</h4>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Wind Rating</label>
                    <input
                      type="text"
                      value={formData.windRating}
                      onChange={(e) => setFormData(prev => ({ ...prev, windRating: e.target.value }))}
                      placeholder="e.g., 130 mph, 150 mph"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hail Rating</label>
                    <select
                      value={formData.hailRating}
                      onChange={(e) => setFormData(prev => ({ ...prev, hailRating: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="Class 2">Class 2</option>
                      <option value="Class 3">Class 3</option>
                      <option value="Class 4">Class 4</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Algae Protection</label>
                    <input
                      type="text"
                      value={formData.algaeProtection}
                      onChange={(e) => setFormData(prev => ({ ...prev, algaeProtection: e.target.value }))}
                      placeholder="e.g., 25 Years, 20 Years"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Est. Life Span</label>
                    <input
                      type="text"
                      value={formData.estLifespan}
                      onChange={(e) => setFormData(prev => ({ ...prev, estLifespan: e.target.value }))}
                      placeholder="e.g., 50+ Years, 30-40 Years"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={formData.active}
                        onChange={(e) => setFormData(prev => ({ ...prev, active: e.target.checked }))}
                        className="mr-2"
                      />
                      <span className="text-sm font-medium text-gray-700">Active Package</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Package Images - Now immediately after the grid */}
              <div className="border-t pt-6 mt-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Package Images</h4>
                <div className="space-y-4">
                  {/* Image Upload Area */}
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 hover:border-gray-400 transition-colors bg-gray-50">
                    <input
                      type="file"
                      id="package-images"
                      multiple
                      accept="image/*"
                      onChange={(e) => e.target.files && handleImageUpload(e.target.files)}
                      className="hidden"
                      disabled={uploading}
                    />
                    <label
                      htmlFor="package-images"
                      className={`flex flex-col items-center cursor-pointer ${
                        uploading ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    >
                      <Upload className="w-12 h-12 text-gray-400 mb-3" />
                      <span className="text-base font-medium text-gray-700">
                        {uploading ? 'Uploading...' : 'Click to upload package images'}
                      </span>
                      <span className="text-sm text-gray-500 mt-1">
                        or drag and drop
                      </span>
                      <span className="text-xs text-gray-400 mt-2">
                        JPG, PNG, GIF, WEBP up to 5MB each • Upload multiple images
                      </span>
                    </label>
                  </div>

                  {/* Upload Progress */}
                  {Object.entries(uploadProgress).map(([id, progress]) => (
                    <div key={id} className="bg-gray-50 rounded p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm text-gray-600">Uploading...</span>
                        <span className="text-sm text-gray-600">{progress}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  ))}

                  {/* Image Preview Grid */}
                  {formData.images.length > 0 && (
                    <div>
                      <p className="text-sm text-gray-600 mb-3">
                        {formData.images.length} image{formData.images.length !== 1 ? 's' : ''} uploaded • Drag to reorder • First image is primary
                      </p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {formData.images.map((url, index) => (
                          <div key={index} className="relative group">
                            <img
                              src={url}
                              alt={`Package image ${index + 1}`}
                              className="w-full h-32 object-cover rounded-lg border-2 border-gray-200"
                            />
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity rounded-lg flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                              {index > 0 && (
                                <button
                                  type="button"
                                  onClick={() => moveImage(index, index - 1)}
                                  className="p-1 bg-white rounded text-gray-700 hover:bg-gray-100"
                                  title="Move left"
                                >
                                  ←
                                </button>
                              )}
                              {index < formData.images.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() => moveImage(index, index + 1)}
                                  className="p-1 bg-white rounded text-gray-700 hover:bg-gray-100"
                                  title="Move right"
                                >
                                  →
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => removeImage(index)}
                                className="p-1 bg-red-500 text-white rounded hover:bg-red-600"
                                title="Remove image"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                            {index === 0 && (
                              <span className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded">
                                Primary
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Features */}
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Features</h4>
                <div className="space-y-2">
                  {formData.features.map((feature, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="text"
                        value={feature}
                        onChange={(e) => handleFeatureChange(index, e.target.value)}
                        placeholder="Enter a feature"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      {formData.features.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeFeature(index)}
                          className="px-3 py-2 text-red-600 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addFeature}
                    className="flex items-center px-4 py-2 text-blue-600 border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Feature
                  </button>
                </div>
              </div>

              {/* Priority Categories */}
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Priority Categories</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {priorityCategories.map(category => (
                    <label key={category} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={formData.categories.includes(category)}
                        onChange={() => handleCategoryToggle(category)}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700 capitalize">
                        {category.replace('-', ' ')}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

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
                  {saving ? 'Saving...' : (pkg ? 'Update Package' : 'Create Package')}
                </button>
              </div>
            </form>
          )}

          {/* Warranty Tab */}
          {activeTab === 'warranty' && (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Material Warranty Section */}
              <div className="border-b pb-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Material Warranty</h4>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Material Warranty Summary
                    </label>
                    <p className="text-xs text-gray-500 mb-2">
                      Brief 1-2 sentence summary that will be shown to customers
                    </p>
                    <textarea
                      value={formData.materialWarrantySummary}
                      onChange={(e) => setFormData(prev => ({ ...prev, materialWarrantySummary: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows={2}
                      placeholder="e.g., 50-year manufacturer's warranty covering defects in roofing materials, including premature deterioration and manufacturing flaws."
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Manufacturer's Warranty Document
                    </label>
                    <p className="text-xs text-gray-500 mb-2">
                      Upload the official manufacturer's warranty PDF document
                    </p>
                    
                    {/* Current Document Display */}
                    {formData.materialWarrantyDocumentUrl && (
                      <div className="mb-3 p-3 bg-gray-50 rounded-lg flex items-center justify-between">
                        <div className="flex items-center">
                          <FileText className="w-5 h-5 text-red-600 mr-2" />
                          <span className="text-sm text-gray-700">Warranty document uploaded</span>
                        </div>
                        <div className="flex gap-2">
                          <a
                            href={formData.materialWarrantyDocumentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                          >
                            View Document
                          </a>
                          <button
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, materialWarrantyDocumentUrl: '' }))}
                            className="text-red-600 hover:text-red-700 text-sm"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    )}
                    
                    {/* PDF Upload Area */}
                    {!formData.materialWarrantyDocumentUrl && (
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 hover:border-gray-400 transition-colors bg-gray-50">
                        <input
                          type="file"
                          id="warranty-document"
                          accept=".pdf"
                          onChange={(e) => e.target.files && handleWarrantyDocumentUpload(e.target.files[0])}
                          className="hidden"
                          disabled={uploadingWarrantyDoc}
                        />
                        <label
                          htmlFor="warranty-document"
                          className={`flex flex-col items-center cursor-pointer ${
                            uploadingWarrantyDoc ? 'opacity-50 cursor-not-allowed' : ''
                          }`}
                        >
                          <Upload className="w-8 h-8 text-gray-400 mb-2" />
                          <span className="text-sm font-medium text-gray-700">
                            {uploadingWarrantyDoc ? 'Uploading...' : 'Click to upload warranty PDF'}
                          </span>
                          <span className="text-xs text-gray-400 mt-1">
                            PDF files only, up to 10MB
                          </span>
                        </label>
                      </div>
                    )}
                    
                    {/* Upload Progress for Warranty Document */}
                    {uploadingWarrantyDoc && (
                      <div className="mt-2 bg-gray-50 rounded p-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-gray-600">Uploading warranty document...</span>
                          <span className="text-sm text-gray-600">{warrantyDocProgress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${warrantyDocProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Workmanship Warranty Section */}
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Workmanship Warranty</h4>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Workmanship Warranty Duration
                    </label>
                    <input
                      type="text"
                      value={formData.workmanshipWarrantyYears}
                      onChange={(e) => setFormData(prev => ({ ...prev, workmanshipWarrantyYears: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., 10 Years"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Workmanship Warranty Summary
                    </label>
                    <p className="text-xs text-gray-500 mb-2">
                      Brief 1-2 sentence summary that will be shown to customers
                    </p>
                    <textarea
                      value={formData.workmanshipWarrantySummary}
                      onChange={(e) => setFormData(prev => ({ ...prev, workmanshipWarrantySummary: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows={2}
                      placeholder="e.g., Comprehensive warranty by Honest Roofers covering installation quality, ensuring proper workmanship and addressing any installation-related issues."
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Workmanship Warranty Full Text
                    </label>
                    <p className="text-xs text-gray-500 mb-2">
                      Complete warranty terms and conditions
                    </p>
                    <textarea
                      value={formData.workmanshipWarrantyFull}
                      onChange={(e) => setFormData(prev => ({ ...prev, workmanshipWarrantyFull: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows={12}
                      placeholder="Enter the full workmanship warranty text including coverage details, exclusions, claim process, etc."
                    />
                  </div>
                </div>
              </div>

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
                  {saving ? 'Saving...' : (pkg ? 'Update Warranty' : 'Save Warranty')}
                </button>
              </div>
            </form>
          )}

          {/* Products Tab */}
          {activeTab === 'products' && pkg && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-semibold text-gray-900">Package Products</h4>
                <button
                  onClick={() => setShowAddProductModal(true)}
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Product
                </button>
              </div>

              {loadingPackageProducts ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                  <p className="text-gray-600">Loading products...</p>
                </div>
              ) : packageProducts.length > 0 ? (
                <div className="space-y-3">
                  {packageProducts.map((item) => (
                    <div key={item.id} className="bg-gray-50 rounded-lg p-4 flex items-center justify-between">
                      <div className="flex-1">
                        <h5 className="font-medium text-gray-900">{item.products.name}</h5>
                        <p className="text-sm text-gray-600">
                          {item.products.brand} • {item.products.category} • ${item.products.price_per_unit}/{item.products.unit_of_measure}
                        </p>
                        <p className="text-xs text-blue-600 mt-1">
                          Quantity calculated based on roof measurements
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => onRemoveProductFromPackage(pkg.id, item.product_id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Remove product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Box className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No products assigned</h3>
                  <p className="text-gray-500 mb-4">
                    Add products to this package to create a complete roofing system.
                  </p>
                  <button
                    onClick={() => setShowAddProductModal(true)}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Product
                  </button>
                </div>
              )}

              <div className="flex gap-3 pt-6 border-t">
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          {/* Services Tab */}
          {activeTab === 'services' && pkg && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-semibold text-gray-900">Package Services</h4>
                <button
                  onClick={() => setShowAddServiceModal(true)}
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Service
                </button>
              </div>

              {loadingPackageServices ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                  <p className="text-gray-600">Loading services...</p>
                </div>
              ) : packageServices.length > 0 ? (
                <div className="space-y-3">
                  {packageServices.map((item) => (
                    <div key={item.id} className="bg-gray-50 rounded-lg p-4 flex items-center justify-between">
                      <div className="flex-1">
                        <h5 className="font-medium text-gray-900">{item.services.service_name}</h5>
                        <p className="text-sm text-gray-600">
                          {item.services.category} • ${item.services.price_per_unit}/{item.services.unit_of_measure}
                        </p>
                        {item.services.description && (
                          <p className="text-xs text-gray-500 mt-1">{item.services.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => onRemoveServiceFromPackage(pkg.id, item.service_id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Remove service"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Wrench className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No services assigned</h3>
                  <p className="text-gray-500 mb-4">
                    Add services to this package for labor, equipment, and miscellaneous costs.
                  </p>
                  <button
                    onClick={() => setShowAddServiceModal(true)}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Service
                  </button>
                </div>
              )}

              <div className="flex gap-3 pt-6 border-t">
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}