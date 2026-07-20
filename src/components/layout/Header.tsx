import React from 'react';
import { Menu, UserCircle, Bell, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface HeaderProps {
  onMenuClick: () => void;
  onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick, onLogout }) => {
  const { currentUser } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <button
              type="button"
              className="text-gray-600 lg:hidden"
              onClick={onMenuClick}
              aria-label="Open sidebar"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="hidden sm:flex ml-4 lg:ml-0 font-semibold text-xl text-blue-900">
              Jalaram Hardware
            </div>
            <div className="flex sm:hidden ml-4 lg:ml-0 font-semibold text-xl text-blue-900">
              Jalaram
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <button className="text-gray-600 hover:text-gray-800 transition-colors">
              <Bell className="w-5 h-5" />
            </button>
            
            <div className="relative">
              <div className="flex items-center space-x-2">
                {/* <UserCircle className="w-8 h-8 text-blue-800" /> */}
                {/* <span className="hidden md:block text-sm font-medium text-gray-700">
                  {currentUser?.email?.split('@')[0] || 'User'}
                </span> */}
                <button 
                  onClick={onLogout}
                  className="p-1 rounded-full text-gray-600 hover:text-red-600 transition-colors"
                  title="Log out"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;