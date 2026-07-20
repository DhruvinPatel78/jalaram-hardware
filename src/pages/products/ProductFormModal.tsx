import React, { useState } from 'react';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { X } from 'lucide-react';
import { Product } from '../../models/types';
import { createProduct, updateProduct } from '../../services/productService';
import { useAuth } from '../../contexts/AuthContext';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: (productAdded?: boolean) => void;
  product: Product | null;
  soldProductsId: string[];
}

interface ProductFormValues {
  title: string;
  price: number;
}

const validationSchema = Yup.object().shape({
  title: Yup.string()
    .required('Product name is required')
    .min(2, 'Product name must be at least 2 characters'),
  price: Yup.number()
    .required('Price is required')
    .min(0, 'Price must be positive')
    .test('is-decimal', 'Amount can\'t have more than 2 decimal places', 
      (value) => !value || Number.isInteger(value * 100)),
});

const ProductFormModal: React.FC<ProductFormModalProps> = ({ isOpen, onClose, product, soldProductsId }) => {
  const [loading, setLoading] = useState(false);
  const { currentUser } = useAuth();

  const handleSubmit = async (values: ProductFormValues) => {
    if (!currentUser) return;
    
    try {
      setLoading(true);
      const now = new Date().toISOString();
      
      if (product) {
        await updateProduct(product.id, {
          ...values,
          updatedDate: now,
          updatedBy: currentUser.uid,
        });
      } else {
        await createProduct({
          ...values,
          createdDate: now,
          updatedDate: now,
          createdBy: currentUser.uid,
          updatedBy: currentUser.uid,
        });
      }
      
      onClose(true);
    } catch (error) {
      console.error('Error saving product:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const initialValues: ProductFormValues = {
    title: product?.title || '',
    price: product?.price || 0,
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
          onClick={() => onClose()}
        ></div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">
          &#8203;
        </span>

        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <div className="flex justify-between items-center px-6 py-4 border-b">
            <h3 className="text-lg font-medium text-gray-900">
              {product ? 'Edit Product' : 'Add New Product'}
            </h3>
            <button
              type="button"
              className="text-gray-400 hover:text-gray-500"
              onClick={() => onClose()}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <Formik
            initialValues={initialValues}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
          >
            {({ errors, touched }) => (
              <Form>
                <div className="px-6 py-4">
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                        Product Name
                      </label>
                      <Field
                        type="text"
                        id="title"
                        name="title"
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                      />
                      {errors.title && touched.title && (
                        <p className="mt-1 text-xs text-red-600">{errors.title}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="price" className="block text-sm font-medium text-gray-700">
                        Price (₹)
                      </label>
                      <Field
                        type="number"
                        id="price"
                        name="price"
                        step="0.01"
                        min="0"
                        disabled={soldProductsId.includes(product?.id || '')}
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm disabled:cursor-not-allowed disabled:bg-gray-300"
                      />
                      {errors.price && touched.price && (
                        <p className="mt-1 text-xs text-red-600">{errors.price}</p>
                      )}
                    </div>
                  </div>
                </div>

                {soldProductsId.includes(product?.id || '') && (
                  <div className="px-6 py-4">
                    <p className="block text-sm font-medium text-red-700">
                      Note: Sales already present for this product. Price updates are not allowed.
                    </p>
                  </div>
                )}

                <div className="px-6 py-4 bg-gray-50 flex justify-end">
                  <button
                    type="button"
                    className="mr-3 px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    onClick={() => onClose()}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-800 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Saving...' : 'Save Product'}
                  </button>
                </div>
              </Form>
            )}
          </Formik>
        </div>
      </div>
    </div>
  );
};

export default ProductFormModal;
