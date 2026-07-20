import React, { useState, useEffect } from 'react';
import { Plus, Search, Eye, Calendar, Edit, Trash2 } from 'lucide-react';
import { Sale } from '../../models/types';
import {
  getSales,
  deleteSale
} from '../../services/saleService';
import { getCustomerById } from '../../services/customerService';
import NewSaleModal from './NewSaleModal';
import SaleViewModal from './SaleViewModal';
import SaleEditModal from './SaleEditModal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import moment from 'moment';

const PAGE_SIZE_OPTIONS = [10, 20, 50];

const SalesPage: React.FC = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [isNewSaleModalOpen, setIsNewSaleModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [customerNames, setCustomerNames] = useState<Record<string, string>>({});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [saleToDelete, setSaleToDelete] = useState<Sale | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchSales = async () => {
    try {
      setLoading(true);
      const salesData = await getSales();
      setSales(salesData);
      
      // Fetch customer names for all sales that have customers
      const customerIds = Array.from(
        new Set(
          salesData
            .filter(sale => sale.customerId)
            .map(sale => sale.customerId)
        )
      );
      
      const namesMap: Record<string, string> = {};
      
      for (const id of customerIds) {
        if (id) {
          const customer = await getCustomerById(id);
          if (customer) {
            namesMap[id] = customer.name;
          }
        }
      }
      
      setCustomerNames(namesMap);
    } catch (error) {
      console.error('Error fetching sales:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  const handleAddSale = () => {
    setIsNewSaleModalOpen(true);
  };

  const handleViewSale = (sale: Sale) => {
    setSelectedSale(sale);
    setIsViewModalOpen(true);
  };

  const handleEditSale = (sale: Sale) => {
    setSelectedSale(sale);
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (sale: Sale) => {
    setSaleToDelete(sale);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (saleToDelete) {
      try {
        setDeleteLoading(true);
        await deleteSale(saleToDelete.id);
        await fetchSales();
        setShowDeleteConfirm(false);
        setSaleToDelete(null);
      } catch (error) {
        console.error('Error deleting sale:', error);
      } finally {
        setDeleteLoading(false);
      }
    }
  };

  const handleCloseNewSaleModal = (saleAdded: boolean = false) => {
    setIsNewSaleModalOpen(false);
    if (saleAdded) {
      fetchSales();
    }
  };

  const handleCloseViewModal = () => {
    setIsViewModalOpen(false);
    setSelectedSale(null);
  };

  const handleCloseEditModal = (saleUpdated: boolean = false) => {
    setIsEditModalOpen(false);
    setSelectedSale(null);
    if (saleUpdated) {
      fetchSales();
    }
  };

  const getCustomerName = (customerId?: string) => {
    if (!customerId) return 'Walk-in';
    return customerNames[customerId] || 'Unknown Customer';
  };

  const getStatusBadgeClass = (isPaid: boolean) => {
    return isPaid
      ? 'bg-green-100 text-green-800'
      : 'bg-amber-100 text-amber-800';
  };

  const filteredSales = sales.filter(sale => {
    const customer = getCustomerName(sale.customerId);
    const matchesSearch =
      customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sale.paymentMode.toLowerCase().includes(searchTerm.toLowerCase());

    const saleDate = moment(sale.date);
    const matchesStart = !startDate || saleDate.isSameOrAfter(moment(startDate, 'YYYY-MM-DD').startOf('day'));
    const matchesEnd = !endDate || saleDate.isSameOrBefore(moment(endDate, 'YYYY-MM-DD').endOf('day'));

    return matchesSearch && matchesStart && matchesEnd;
  });

  // Pagination calculations
  const totalItems = filteredSales.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedSales = filteredSales.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, startDate, endDate, itemsPerPage]);

  const handlePageSizeChange = (size: number) => {
    setItemsPerPage(size);
    setCurrentPage(1);
  };

  const clearDateFilter = () => {
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sales</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage your sales records
          </p>
        </div>
        <div className="mt-4 md:mt-0">
          <button
            onClick={handleAddSale}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-800 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Sale
          </button>
        </div>
      </div>

      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <div className="flex flex-col lg:flex-row lg:items-end gap-4">
            <div className="flex-1 min-w-0">
              <label htmlFor="searchSales" className="block text-xs text-gray-500 mb-1">
                Search
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-4 w-4 text-gray-400" />
                </div>
                <input
                  type="text"
                  id="searchSales"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Search sales..."
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="sm:w-40">
                <label htmlFor="startDate" className="block text-xs text-gray-500 mb-1">
                  From
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="date"
                    id="startDate"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="sm:w-40">
                <label htmlFor="endDate" className="block text-xs text-gray-500 mb-1">
                  To
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="date"
                    id="endDate"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={clearDateFilter}
                  className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors whitespace-nowrap"
                >
                  Clear dates
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="hidden md:block bg-white shadow-sm rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <p className="text-gray-500">Loading sales...</p>
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500">No sales found.</p>
          </div>
        ) : (
          <>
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
                      Products
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Payment Method
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginatedSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                          <div className="text-sm text-gray-900">
                            {moment(sale.date).format('DD/MM/YYYY h:m A')}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {getCustomerName(sale.customerId)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                              {sale.products
  .map(item => (
                                <div key={item.productId} className="mb-1">
                                  {item.productName} x {item.quantity} = ₹{item.total.toFixed(2)}
                                </div>
                              ))}
                            </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          ₹{sale.totalAmount.toFixed(2)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {sale.paymentMode}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(sale.isPaid)}`}>
                          {sale.isPaid ? 'Paid' : 'Pending'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                        <button
                          onClick={() => handleViewSale(sale)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          <Eye className="h-4 w-4 inline" />
                        </button>
                        <button
                          onClick={() => handleEditSale(sale)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          <Edit className="h-4 w-4 inline" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(sale)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="h-4 w-4 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              itemsPerPage={itemsPerPage}
              totalItems={totalItems}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
              onPageSizeChange={handlePageSizeChange}
            />
          </>
        )}
      </div>

      <div className="flex flex-col md:hidden">
        {loading ? (
          <div className="p-8 text-center">
            <p className="text-gray-500">Loading sales...</p>
          </div>
        ) : filteredSales.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500">No sales found.</p>
          </div>
        ) : (
          <>
            <div className="my-2">
              {paginatedSales.map((sale) => (
                <div key={`mobile_${sale.id}`} className="w-full p-4 rounded-2xl shadow-md bg-white space-y-3 shadow-sm mb-2">
  {/* Header: Customer Info & Payment Badge */}
  <div className="flex justify-between items-start">
    <div>
      <h2 className="text-lg font-semibold">{getCustomerName(sale.customerId)}</h2>
      <p className="text-sm text-gray-500">{moment(sale.date).format('DD/MM/YYYY h:m A')}</p>
    </div>
    <div>
      {/* Payment Badge - dynamically switch colors */}
      <span className={`text-xs px-3 py-1 rounded-full font-medium  ${sale.isPaid ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
        {sale.paymentMode} • {sale.isPaid ? 'Paid' : 'Pending'}
      </span>
      {/* Example for pending:
           => Cash • Pending
      */}
    </div>
  </div>

  {/* Itemized Bill */}
  <div className="text-sm text-gray-700">
    <ul className="list-disc list-inside space-y-1">
      {sale.products
  .map(item => (
                                <li key={item.productId} className="mb-1">
                                  {item.productName} x {item.quantity} = ₹{item.total.toFixed(2)}
                                </li>
                              ))}
    </ul>
  </div>

  {/* Total */}
  <div className="flex justify-between items-center font-medium">
    <span>Total</span>
    <span className="text-lg font-semibold text-gray-800">₹ {sale.totalAmount.toFixed(2)}</span>
  </div>

  {/* Actions */}
  <div className="flex justify-end gap-10 text-sm font-medium">
    <button className="text-blue-600" onClick={() => handleViewSale(sale)}>View</button>
    <button className="text-yellow-600" onClick={() => handleEditSale(sale)}>Edit</button>
    <button className="text-red-600" onClick={() => handleDeleteClick(sale)}>Delete</button>
  </div>
</div>
              ))}
            </div>
            
            <div className="bg-white rounded-lg shadow-sm">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                itemsPerPage={itemsPerPage}
                totalItems={totalItems}
                pageSizeOptions={PAGE_SIZE_OPTIONS}
                onPageSizeChange={handlePageSizeChange}
              />
            </div>
          </>
        )}
      </div>

      {isNewSaleModalOpen && (
        <NewSaleModal
          isOpen={isNewSaleModalOpen}
          onClose={handleCloseNewSaleModal}
        />
      )}

      {isViewModalOpen && selectedSale && (
        <SaleViewModal
          isOpen={isViewModalOpen}
          onClose={handleCloseViewModal}
          sale={selectedSale}
        />
      )}

      {isEditModalOpen && selectedSale && (
        <SaleEditModal
          isOpen={isEditModalOpen}
          onClose={handleCloseEditModal}
          sale={selectedSale}
        />
      )}

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete Sale"
        message={`Are you sure you want to delete this sale? This action cannot be undone and may affect customer balances.`}
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setSaleToDelete(null);
        }}
        loading={deleteLoading}
      />
    </div>
  );
};

export default SalesPage;