'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  LayoutDashboard,
  FileText,
  Package,
  Box,
  Wrench,
  MessageSquare,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  Phone,
  Users,
  TrendingUp,
  BookOpen,
  DollarSign
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  icon: any;
  href?: string;
  badge?: number;
  badgeColor?: string;
  children?: NavItem[];
}

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [unreadSMS, setUnreadSMS] = useState(0);
  const [pendingQuotes, setPendingQuotes] = useState(0);
  const [expandedItems, setExpandedItems] = useState<string[]>([]); // Default collapsed

  // Navigation items with Pricebook as parent
  const navItems: NavItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      href: '/admin'
    },
    {
      id: 'quotes',
      label: 'Quotes',
      icon: FileText,
      href: '/admin/quotes',
      badge: pendingQuotes,
      badgeColor: 'bg-yellow-500'
    },
    {
      id: 'pricebook',
      label: 'Pricebook',
      icon: BookOpen,
      children: [
        {
          id: 'packages',
          label: 'Packages',
          icon: Package,
          href: '/admin/packages'
        },
        {
          id: 'products',
          label: 'Products',
          icon: Box,
          href: '/admin/products'
        },
        {
          id: 'services',
          label: 'Services',
          icon: Wrench,
          href: '/admin/services'
        }
      ]
    },
    {
      id: 'sms',
      label: 'Messages',
      icon: MessageSquare,
      href: '/admin/sms',
      badge: unreadSMS,
      badgeColor: 'bg-blue-500'
    },
    {
      id: 'customers',
      label: 'Customers',
      icon: Users,
      href: '/admin/customers'
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: TrendingUp,
      href: '/admin/reports'
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      href: '/admin/settings'
    }
  ];

  // Fetch badge counts
  useEffect(() => {
    fetchCounts();
    const interval = setInterval(fetchCounts, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  // Auto-expand Pricebook if we're on a child page
  useEffect(() => {
    if (pathname.includes('/admin/packages') || 
        pathname.includes('/admin/products') || 
        pathname.includes('/admin/services')) {
      if (!expandedItems.includes('pricebook')) {
        setExpandedItems([...expandedItems, 'pricebook']);
      }
    }
  }, [pathname]);

  const fetchCounts = async () => {
    try {
      // Fetch pending quotes count
      const quotesRes = await fetch('/api/admin/quotes/pending-count');
      if (quotesRes.ok) {
        const data = await quotesRes.json();
        setPendingQuotes(data.count || 0);
      }

      // Fetch unread SMS count
      const smsRes = await fetch('/api/admin/sms/unread-count');
      if (smsRes.ok) {
        const data = await smsRes.json();
        setUnreadSMS(data.count || 0);
      }
    } catch (error) {
      console.error('Error fetching counts:', error);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    router.push('/admin/login');
  };

  const isActive = (href: string) => {
    if (href === '/admin') {
      return pathname === '/admin';
    }
    return pathname.startsWith(href);
  };

  const toggleExpanded = (itemId: string) => {
    setExpandedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  const renderNavItem = (item: NavItem, depth = 0) => {
    const Icon = item.icon;
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.includes(item.id);
    const active = item.href ? isActive(item.href) : false;
    const isChildActive = hasChildren && item.children.some(child => 
      child.href ? isActive(child.href) : false
    );

    // For parent items with children
    if (hasChildren) {
      return (
        <div key={item.id}>
          <button
            onClick={() => toggleExpanded(item.id)}
            className={`
              w-full flex items-center justify-between
              px-3 py-2.5
              rounded-lg
              transition-all duration-200
              group
              ${isChildActive
                ? 'bg-blue-50 text-blue-600' 
                : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
              }
            `}
          >
            <div className="flex items-center">
              <Icon className={`
                ${isCollapsed ? 'w-6 h-6' : 'w-5 h-5'}
                ${isChildActive ? 'text-blue-600' : 'text-gray-500 group-hover:text-gray-700'}
                transition-colors
              `} />
              {!isCollapsed && (
                <>
                  <span className="ml-3 font-medium">{item.label}</span>
                </>
              )}
            </div>
            {!isCollapsed && (
              <ChevronDown className={`
                w-4 h-4 transition-transform duration-200
                ${isExpanded ? 'rotate-180' : ''}
                ${isChildActive ? 'text-blue-600' : 'text-gray-400'}
              `} />
            )}
          </button>

          {/* Children */}
          {!isCollapsed && isExpanded && (
            <div className="mt-1 space-y-1">
              {item.children.map(child => (
                <Link
                  key={child.id}
                  href={child.href!}
                  className={`
                    flex items-center
                    pl-11 pr-3 py-2
                    rounded-lg
                    transition-all duration-200
                    group
                    ${isActive(child.href!) 
                      ? 'bg-blue-100 text-blue-700 font-medium' 
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }
                  `}
                >
                  <child.icon className={`
                    w-4 h-4 mr-3
                    ${isActive(child.href!) ? 'text-blue-700' : 'text-gray-400 group-hover:text-gray-600'}
                  `} />
                  <span className="text-sm">{child.label}</span>
                </Link>
              ))}
            </div>
          )}

          {/* Collapsed state - show children as tooltip submenu */}
          {isCollapsed && (
            <div className="relative group">
              <div className="
                absolute left-full ml-2 px-2 py-1
                bg-gray-900 text-white text-sm
                rounded-md whitespace-nowrap
                opacity-0 pointer-events-none
                group-hover:opacity-100
                transition-opacity
                z-50
                min-w-[150px]
              ">
                <div className="font-semibold mb-1 pb-1 border-b border-gray-700">
                  {item.label}
                </div>
                {item.children.map(child => (
                  <Link
                    key={child.id}
                    href={child.href!}
                    className="block py-1 hover:text-blue-300"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {child.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    // Regular nav items (no children)
    return (
      <Link
        key={item.id}
        href={item.href!}
        className={`
          flex items-center justify-between
          px-3 py-2.5
          rounded-lg
          transition-all duration-200
          group
          relative
          ${active 
            ? 'bg-blue-50 text-blue-600' 
            : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
          }
        `}
      >
        <div className="flex items-center">
          <Icon className={`
            ${isCollapsed ? 'w-6 h-6' : 'w-5 h-5'}
            ${active ? 'text-blue-600' : 'text-gray-500 group-hover:text-gray-700'}
            transition-colors
          `} />
          {!isCollapsed && (
            <span className="ml-3 font-medium">{item.label}</span>
          )}
        </div>
        
        {/* Badge */}
        {item.badge && item.badge > 0 && (
          <span className={`
            ${isCollapsed ? 'absolute top-1 right-1' : ''}
            px-2 py-0.5
            text-xs font-semibold text-white
            ${item.badgeColor || 'bg-red-500'}
            rounded-full
            min-w-[20px] text-center
          `}>
            {item.badge > 99 ? '99+' : item.badge}
          </span>
        )}

        {/* Tooltip for collapsed state */}
        {isCollapsed && (
          <div className="
            absolute left-full ml-2 px-2 py-1
            bg-gray-900 text-white text-sm
            rounded-md whitespace-nowrap
            opacity-0 pointer-events-none
            group-hover:opacity-100
            transition-opacity
            z-50
          ">
            {item.label}
          </div>
        )}
      </Link>
    );
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-md"
      >
        {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
          fixed lg:static
          inset-y-0 left-0
          z-40
          flex flex-col
          bg-white
          border-r border-gray-200
          transition-all duration-300
          ${isCollapsed ? 'w-20' : 'w-64'}
        `}
      >
        {/* Logo/Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
          {!isCollapsed && (
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">H</span>
              </div>
              <span className="ml-3 font-semibold text-gray-900">Honest Admin</span>
            </div>
          )}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:block p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
          >
            {isCollapsed ? (
              <ChevronRight className="w-5 h-5 text-gray-600" />
            ) : (
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            )}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4">
          <div className="px-3 space-y-1">
            {navItems.map(item => renderNavItem(item))}
          </div>
        </nav>

        {/* Bottom Section */}
        <div className="border-t border-gray-200 p-4">
          {/* Quick Actions */}
          <div className="mb-4 space-y-2">
            <button
              onClick={() => router.push('/admin/quick-call')}
              className="w-full flex items-center justify-center px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Phone className="w-4 h-4" />
              {!isCollapsed && <span className="ml-2">Quick Call</span>}
            </button>
          </div>

          {/* User Section */}
          <div className={`
            flex items-center justify-between
            p-3 bg-gray-50 rounded-lg
            ${isCollapsed ? 'flex-col space-y-2' : ''}
          `}>
            {!isCollapsed && (
              <div className="flex-1 min-w-0 mr-3">
                <p className="text-sm font-medium text-gray-900 truncate">Admin User</p>
                <p className="text-xs text-gray-500 truncate">admin@honestroofers.com</p>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-white rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}