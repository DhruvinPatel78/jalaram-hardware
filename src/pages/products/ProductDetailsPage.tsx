import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar } from 'lucide-react';
import { format, endOfDay, startOfDay } from 'date-fns';
import { getProductById } from '../../services/productService';
import { getSalesByProduct } from '../../services/saleService';
import { getCustomers } from '../../services/customerService';
import { Product, Sale, Customer, SaleItem } from '../../models/types';
import Pagination from '../../components/common/Pagination';

const PAGE_SIZE_OPTIONS = [10, 20, 50];

type PaymentFilter = 'All' | 'Cash' | 'Debit' | 'UPI';

interface HistoryRow {
  key: string;
  sale: Sale;
  item: SaleItem;
}

const ProductDetailsPage: React.FC = () => {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [allSales, setAllSales] = useState<Sale[]>([]);
  const [customers, setCustomers] = useState<Record<string, Customer>>({});
  const [loading, setLoading] = useState(true);
  const [salesLoading, setSalesLoading] = useState(true);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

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
    const loadProduct = async () => {
      try {
        setLoading(true);
        setSalesLoading(true);
        if (id) {
          const [productData, productSales] = await Promise.all([
            getProductById(id),
            getSalesByProduct(id),
          ]);

          setProduct(productData);
          setAllSales(productSales);

          if (productSales.length > 0) {
            const dates = productSales.map(sale => new Date(sale.date).getTime());
            setStartDate(startOfDay(new Date(Math.min(...dates))));
            setEndDate(endOfDay(new Date(Math.max(...dates))));
          } else {
            const now = new Date();
            setStartDate(startOfDay(now));
            setEndDate(endOfDay(now));
          }
        }
      } catch (error) {
        console.error('Error loading product data:', error);
      } finally {
        setLoading(false);
        setSalesLoading(false);
      }
    };

    loadProduct();
  }, [id]);

  useEffect(() => {
    setCurrentPage(1);
  }, [startDate, endDate, paymentFilter, itemsPerPage]);

  const filteredSales = allSales.filter(sale => {
    if (startDate && endDate) {
      const saleTime = new Date(sale.date).getTime();
      if (saleTime < startOfDay(startDate).getTime() || saleTime > endOfDay(endDate).getTime()) {
        return false;
      }
    }

    if (paymentFilter !== 'All' && sale.paymentMode !== paymentFilter) {
      return false;
    }

    return true;
  });

  const historyRows: HistoryRow[] = filteredSales.flatMap(sale =>
    sale.products
      .filter(item => item.productId === id)
      .map((item, index) => ({
        key: `${sale.id}-${index}`,
        sale,
        item,
      }))
  );

  const totalItems = historyRows.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedRows = historyRows.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getCustomerName = (customerId?: string) => {
    if (!customerId) return 'Walk-in';
    return customers[customerId]?.name || 'Unknown Customer';
  };

  const calculateTotals = () => {
    let quantity = 0;
    let amount = 0;

    historyRows.forEach(({ item }) => {
      quantity += item.quantity;
      amount += item.total;
    });

    return { quantity, amount };
  };

  const handlePageSizeChange = (size: number) => {
    setItemsPerPage(size);
    setCurrentPage(1);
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
          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-medium text-gray-900">Sales History</h3>
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="sm:w-44">
                <label className="block text-xs text-gray-500 mb-1">
                  Start Date
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="date"
                    value={startDate ? format(startDate, 'yyyy-MM-dd') : ''}
                    onChange={(e) => setStartDate(e.target.value ? startOfDay(new Date(e.target.value)) : null)}
                    className="block w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="sm:w-44">
                <label className="block text-xs text-gray-500 mb-1">
                  End Date
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="date"
                    value={endDate ? format(endDate, 'yyyy-MM-dd') : ''}
                    onChange={(e) => setEndDate(e.target.value ? endOfDay(new Date(e.target.value)) : null)}
                    className="block w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="sm:w-44">
                <label className="block text-xs text-gray-500 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)}
                  className="block w-full py-2 px-3 text-sm border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 bg-white h-[38px]"
                >
                  <option value="All">All</option>
                  <option value="Cash">Cash</option>
                  <option value="Debit">Debit</option>
                  <option value="UPI">UPI</option>
                </select>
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Payment Method
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {salesLoading ? (
                <tr>
                  <td colSpan={6}>
                    <p className="w-full text-center py-4 animate-pulse">Loading...</p>
                  </td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <p className="w-full text-center py-4 text-gray-500">No sales found for this period.</p>
                  </td>
                </tr>
              ) : (
                paginatedRows.map(({ key, sale, item }) => (
                  <tr key={key} className="hover:bg-gray-50">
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
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {sale.paymentMode}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!salesLoading && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            itemsPerPage={itemsPerPage}
            totalItems={totalItems}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            onPageSizeChange={handlePageSizeChange}
          />
        )}
      </div>
    </div>
  );
};

export default ProductDetailsPage;
