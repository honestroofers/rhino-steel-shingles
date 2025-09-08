// app/admin/components/shared/TabNavigation.tsx
import { Settings, Package, Box, Wrench } from 'lucide-react';

interface TabNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  quotesCount: number;
  packagesCount: number;
  productsCount: number;
  servicesCount: number;
}

export default function TabNavigation({
  activeTab,
  onTabChange,
  quotesCount,
  packagesCount,
  productsCount,
  servicesCount
}: TabNavigationProps) {
  const tabs = [
    { id: 'quotes', label: 'Quote Management', icon: Settings, count: quotesCount },
    { id: 'packages', label: 'Package Management', icon: Package, count: packagesCount },
    { id: 'products', label: 'Product Management', icon: Box, count: productsCount },
    { id: 'services', label: 'Services Management', icon: Wrench, count: servicesCount }
  ];

  return (
    <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex-1 flex items-center justify-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Icon className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">{tab.label}</span>
            <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
          </button>
        );
      })}
    </div>
  );
}
