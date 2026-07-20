import React, { useState, useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { Customer } from '../../models/types';

interface CustomerSearchSelectProps {
  customers: Customer[];
  value: string;
  onChange: (customerId: string) => void;
  onBlur?: () => void;
  error?: string;
  placeholder?: string;
}

const formatCustomerLabel = (customer: Customer) =>
  `${customer.name} - ${customer.village} (${customer.mobile})`;

const CustomerSearchSelect: React.FC<CustomerSearchSelectProps> = ({
  customers,
  value,
  onChange,
  onBlur,
  error,
  placeholder = 'Search by name, village, or mobile...',
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedCustomer = customers.find((customer) => customer.id === value);

  const filteredCustomers = customers.filter((customer) => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;

    return (
      customer.name.toLowerCase().includes(term) ||
      customer.village.toLowerCase().includes(term) ||
      customer.mobile.includes(term)
    );
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        if (selectedCustomer) {
          setSearchTerm(formatCustomerLabel(selectedCustomer));
        } else {
          setSearchTerm('');
        }
        onBlur?.();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onBlur, selectedCustomer]);

  useEffect(() => {
    if (selectedCustomer && !isOpen) {
      setSearchTerm(formatCustomerLabel(selectedCustomer));
    }
  }, [selectedCustomer, isOpen]);

  const handleSelect = (customer: Customer) => {
    onChange(customer.id);
    setSearchTerm(formatCustomerLabel(customer));
    setIsOpen(false);
    onBlur?.();
  };

  const handleClear = () => {
    onChange('');
    setSearchTerm('');
    setIsOpen(true);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
    setIsOpen(true);
    if (value) {
      onChange('');
    }
  };

  const handleFocus = () => {
    setIsOpen(true);
    if (selectedCustomer) {
      setSearchTerm('');
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-gray-400" />
        </div>
        <input
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={handleFocus}
          placeholder={placeholder}
          className={`block w-full pl-10 pr-10 py-2 rounded-md border shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm ${
            error ? 'border-red-300' : 'border-gray-300'
          }`}
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
            aria-label="Clear customer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute z-10 mt-1 w-full bg-white shadow-lg max-h-48 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm">
          {filteredCustomers.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-500">No customers found</div>
          ) : (
            filteredCustomers.map((customer) => (
              <button
                key={customer.id}
                type="button"
                onClick={() => handleSelect(customer)}
                className={`w-full text-left px-4 py-2 text-sm hover:bg-blue-50 ${
                  customer.id === value ? 'bg-blue-100 text-blue-900' : 'text-gray-900'
                }`}
              >
                <span className="font-medium">{customer.name}</span>
                <span className="text-gray-500"> - {customer.village}</span>
                <span className="text-gray-400 text-xs ml-1">({customer.mobile})</span>
              </button>
            ))
          )}
        </div>
      )}

      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
};

export default CustomerSearchSelect;
