// app/admin/components/packages/PackageGrid.tsx
import { useState } from 'react';
import { Pencil, Trash2, Package, ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import type { Package as PackageType } from '../../types';

interface PackageGridProps {
  packages: PackageType[];
  onEdit: (pkg: PackageType) => void;
  onDelete: (packageId: string) => void;
  deleting: string | null;
  searchTerm: string;
}

type SortField = 'brand' | 'line' | 'warranty' | 'wind_rating' | 'hail_rating' | 'algae_protection' | 'est_lifespan';
type SortDirection = 'asc' | 'desc' | null;

export default function PackageGrid({
  packages,
  onEdit,
  onDelete,
  deleting,
  searchTerm
}: PackageGridProps) {
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // Cycle through: asc -> desc -> null
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else if (sortDirection === 'desc') {
        setSortDirection(null);
        setSortField(null);
      } else {
        setSortDirection('asc');
      }
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ChevronsUpDown className="w-4 h-4 text-gray-400" />;
    }
    if (sortDirection === 'asc') {
      return <ChevronUp className="w-4 h-4 text-blue-600" />;
    }
    if (sortDirection === 'desc') {
      return <ChevronDown className="w-4 h-4 text-blue-600" />;
    }
    return <ChevronsUpDown className="w-4 h-4 text-gray-400" />;
  };

  // Sort packages
  const sortedPackages = [...packages].sort((a, b) => {
    if (!sortField || !sortDirection) return 0;

    const aValue = a[sortField] || '';
    const bValue = b[sortField] || '';

    // Handle numeric sorting for ratings
    if (sortField === 'wind_rating' || sortField === 'hail_rating') {
      const aNum = parseInt(aValue.toString().replace(/\D/g, '')) || 0;
      const bNum = parseInt(bValue.toString().replace(/\D/g, '')) || 0;
      return sortDirection === 'asc' ? aNum - bNum : bNum - aNum;
    }

    // String sorting for other fields
    const comparison = aValue.toString().localeCompare(bValue.toString());
    return sortDirection === 'asc' ? comparison : -comparison;
  });

  if (packages.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-12 text-center">
        <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No packages found</h3>
        <p className="text-gray-500 mb-4">
          {searchTerm 
            ? 'Try adjusting your search criteria.'
            : 'Get started by adding your first roof package.'}
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left">
                  <button
                    onClick={() => handleSort('brand')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700 transition-colors"
                  >
                    Brand
                    {getSortIcon('brand')}
                  </button>
                </th>
                <th className="px-6 py-3 text-left">
                  <button
                    onClick={() => handleSort('line')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700 transition-colors"
                  >
                    Product Line
                    {getSortIcon('line')}
                  </button>
                </th>
                <th className="px-6 py-3 text-left">
                  <button
                    onClick={() => handleSort('warranty')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700 transition-colors"
                  >
                    Warranty
                    {getSortIcon('warranty')}
                  </button>
                </th>
                <th className="px-6 py-3 text-left">
                  <button
                    onClick={() => handleSort('wind_rating')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700 transition-colors"
                  >
                    Wind Rating
                    {getSortIcon('wind_rating')}
                  </button>
                </th>
                <th className="px-6 py-3 text-left">
                  <button
                    onClick={() => handleSort('hail_rating')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700 transition-colors"
                  >
                    Hail Rating
                    {getSortIcon('hail_rating')}
                  </button>
                </th>
                <th className="px-6 py-3 text-left">
                  <button
                    onClick={() => handleSort('algae_protection')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700 transition-colors"
                  >
                    Algae Protection
                    {getSortIcon('algae_protection')}
                  </button>
                </th>
                <th className="px-6 py-3 text-left">
                  <button
                    onClick={() => handleSort('est_lifespan')}
                    className="flex items-center gap-1 text-xs font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700 transition-colors"
                  >
                    Est. Life Span
                    {getSortIcon('est_lifespan')}
                  </button>
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sortedPackages.map((pkg) => (
                <tr key={pkg.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{pkg.brand}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{pkg.line}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">{pkg.warranty || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">{pkg.wind_rating || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">{pkg.hail_rating || 'Class 2'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">{pkg.algae_protection || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">{pkg.est_lifespan || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => onEdit(pkg)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit package"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(pkg.id)}
                        disabled={deleting === pkg.id}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        title="Delete package"
                      >
                        {deleting === pkg.id ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Package count and sort status */}
      <div className="mt-4 flex justify-between items-center text-sm text-gray-600">
        <div>
          Showing {sortedPackages.length} package{sortedPackages.length !== 1 ? 's' : ''}
        </div>
        {sortField && sortDirection && (
          <div className="text-blue-600">
            Sorted by {sortField.replace('_', ' ')} ({sortDirection === 'asc' ? 'ascending' : 'descending'})
          </div>
        )}
      </div>
    </div>
  );
}