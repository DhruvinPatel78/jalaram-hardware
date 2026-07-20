import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar } from 'lucide-react';
import { format, endOfMonth, subDays } from 'date-fns';
import { getProductById } from '../../services/productService';
import { getSalesByDateRange, getSalesByProduct } from '../../services/saleService';
import { getCustomers } from '../../services/customerService';
import { Product, Sale, Customer } from '../../models/types';

const ProductDetailsPage: React.FC = () => {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [customers, setCustomers] = useState<Record<string, Customer>>({});
  const [loading, setLoading] = useState(true);
  const [salesLoading, setSalesLoading] = useState(true);
  const [startDate, setStartDate] = useState<Date>(subDays(new Date(), 1));
  const [endDate, setEndDate] = useState<Date>(endOfMonth(new Date()));


  useEffect(() => {
    const loadProduct = async() => {
      try{
        setLoading(true);
        if (id) {
          const [productData, productSales] = await Promise.all([
            getProductById(id),
            getSalesByProduct(id)
          ]);

          setProduct(productData);
          setStartDate(productSales?.date || subDays(new Date(), 1))
        }
      } catch (error) {
        console.error('Error loading product data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadProduct();
  },[id])

  useEffect(() => {
    const loadCustomers = async () => {
      try {
        const customersData = await getCustomers();
        const customersMap: Record<string, Customer> = {};
        customersData.forEach(customer => {
          customersMap[customer.id] = customer;
        });
        setCustomers(customersMap);
      } catch (error) {
        console.error('Error loading customers:', error);
      }
    };

    loadCustomers();
  }, []);

  useEffect(() => {
    const loadProductData = async () => {
      try {
        if (id && product) {
          setSalesLoading(true)
          const salesData = await getSalesByDateRange(startDate, endDate.toISOString());

          // Filter sales to only include those containing this product
          const filteredSales = salesData.filter(sale =>
              sale.products.some(item => item.productId === id)
          );

          setSales(filteredSales);
        }
      } catch (error) {
        console.error('Error loading product data:', error);
      } finally {
        setSalesLoading(false)
      }
    };

    loadProductData();
  }, [id, product, startDate, endDate]);

  const getCustomerName = (customerId?: string) => {
    if (!customerId) return 'Walk-in';
    return customers[customerId]?.name || 'Unknown Customer';
  };

  const calculateTotals = () => {
    let quantity = 0;
    let amount = 0;

    sales.forEach(sale => {
      sale.products
          .filter(item => item.productId === id)
          .forEach(item => {
            quantity += item.quantity;
            amount += item.total;
          });
    });

    return { quantity, amount };
  };

  if (loading) {
    return (
        <div className="p-8 text-center">
          <p className="text-gray-500">Loading product details...</p>
        </div>
    );
  }

  if (!product) {
    return (
        <div className="p-8 text-center">
          <p className="text-gray-500">Product not found.</p>
          <Link
              to="/products"
              className="mt-4 inline-flex items-center text-blue-600 hover:text-blue-800"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Products
          </Link>
        </div>
    );
  }

  const totals = calculateTotals();

  return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <Link
                to="/products"
                className="mr-4 text-blue-600 hover:text-blue-800 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Product Details</h1>
          </div>
        </div>

        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">{product.title}</h2>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-500">Price</p>
                    <p className="text-lg font-medium text-gray-900">₹{product.price?.toFixed(2) || '0.00'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Last Updated</p>
                    <p className="text-gray-900">{new Date(product.updatedDate).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Sales Summary</h3>
                <div className="bg-white p-4 rounded-lg shadow-sm">
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-gray-500">Total Quantity Sold</p>
                      <p className="text-lg font-bold text-blue-800">{totals.quantity.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Total Revenue</p>
                      <p className="text-lg font-bold text-blue-800">₹{totals.amount.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium text-gray-900">Sales History</h3>
              <div className="flex space-x-4">
                <div>
                  <label className="block text-sm text-gray-500 mb-1">Start Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                        type="date"
                        value={format(startDate, 'yyyy-MM-dd')}
                        onChange={(e) => setStartDate(new Date(e.target.value))}
                        className="pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-gray-500 mb-1">End Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                        type="date"
                        value={format(endDate, 'yyyy-MM-dd')}
                        onChange={(e) => setEndDate(new Date(e.target.value))}
                        className="pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Quantity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total
                </th>
              </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
              {salesLoading ? <tr><td colSpan={5}><p className="w-full text-center py-4 animate-pulse">Loading...</p></td></tr> : sales.map((sale) => (
                  sale.products
                      .filter(item => item.productId === id)
                      .map((item, index) => (
                          <tr key={`${sale.id}-${index}`} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {new Date(sale.date).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {getCustomerName(sale.customerId)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {item.quantity}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              ₹{item.price.toFixed(2)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              ₹{item.total.toFixed(2)}
                            </td>
                          </tr>
                      ))
              )) }
              </tbody>
            </table>
          </div>
        </div>
      </div>
  );
};

export default ProductDetailsPage;