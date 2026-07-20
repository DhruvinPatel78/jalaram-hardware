import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Sale } from '../../models/types';
import { getCustomerById } from '../../services/customerService';

const RecentSalesWidget: React.FC = () => {
  const [recentSales, setRecentSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [customerNames, setCustomerNames] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchRecentSales = async () => {
      try {
        const salesQuery = query(
          collection(db, 'sales'),
          orderBy('date', 'desc'),
          limit(4)
        );
        
        const querySnapshot = await getDocs(salesQuery);
        const sales = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as Sale));
        
        setRecentSales(sales);

        // Fetch customer names
        const customerIds = sales
          .filter(sale => sale.customerId)
          .map(sale => sale.customerId as string);
        
        const uniqueCustomerIds = Array.from(new Set(customerIds));
        const namesMap: Record<string, string> = {};
        
        for (const id of uniqueCustomerIds) {
          const customer = await getCustomerById(id);
          if (customer) {
            namesMap[id] = customer.name;
          }
        }
        
        setCustomerNames(namesMap);
      } catch (error) {
        console.error('Error fetching recent sales:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRecentSales();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-amber-100 text-amber-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    if (diffInHours < 48) return 'Yesterday';
    return `${Math.floor(diffInHours / 24)} days ago`;
  };

  if (loading) {
    return (
      <div className="p-4 space-y-4">
        {[...Array(5)].map((_, index) => (
          <div key={index} className="animate-pulse">
            <div className="h-16 bg-gray-100 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-hidden flex flex-col justify-between">
      <ul className="divide-y divide-gray-200">
        {recentSales.map((sale) => (
          <li key={sale.id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
            <Link to={`/sales/${sale.id}`} className="block">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {sale.customerId ? customerNames[sale.customerId] : 'Walk-in Customer'}
                  </p>
                  <div className="flex items-center mt-1">
                    <span className="text-xs text-gray-500">{formatTimeAgo(sale.date)}</span>
                    <span className="mx-1 text-gray-400">•</span>
                    <span className="text-xs text-gray-500">{sale.paymentMode}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-sm font-medium text-gray-900">
                    ₹{sale.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                  <span className={`mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(sale.isPaid ? 'paid' : 'pending')}`}>
                    {sale.isPaid ? 'Paid' : 'Pending'}
                  </span>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <div className="py-3 px-4 bg-gray-50 text-center">
        <Link 
          to="/sales" 
          className="text-sm font-medium text-blue-700 hover:text-blue-500 transition-colors"
        >
          View all sales
        </Link>
      </div>
    </div>
  );
};

export default RecentSalesWidget;