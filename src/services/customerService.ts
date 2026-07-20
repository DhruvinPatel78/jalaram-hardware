import { db } from '../firebase/config';
import { collection, doc, addDoc, updateDoc, deleteDoc, getDoc, getDocs, query, orderBy, where } from 'firebase/firestore';
import { Customer, Payment, Sale } from '../models/types';

const sortByDateDesc = <T extends { date: string }>(items: T[]) =>
  [...items].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

// Create a new customer
export const createCustomer = async (customerData: Omit<Customer, 'id'>) => {
  try {
    const customerRef = await addDoc(collection(db, 'customers'), customerData);
    return { id: customerRef.id, ...customerData };
  } catch (error) {
    console.error('Error creating customer:', error);
    throw error;
  }
};

// Get all customers
export const getCustomers = async (): Promise<Customer[]> => {
  try {
    const customersQuery = query(collection(db, 'customers'), orderBy('name', 'asc'));
    const querySnapshot = await getDocs(customersQuery);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Customer));
  } catch (error) {
    console.error('Error getting customers:', error);
    throw error;
  }
};

// Get a customer by ID
export const getCustomerById = async (id: string): Promise<Customer | null> => {
  try {
    const customerDoc = await getDoc(doc(db, 'customers', id));
    
    if (customerDoc.exists()) {
      return { id: customerDoc.id, ...customerDoc.data() } as Customer;
    } else {
      return null;
    }
  } catch (error) {
    console.error('Error getting customer:', error);
    throw error;
  }
};

// Update a customer
export const updateCustomer = async (id: string, customerData: Partial<Customer>) => {
  try {
    const customerRef = doc(db, 'customers', id);
    await updateDoc(customerRef, customerData);
    return true;
  } catch (error) {
    console.error('Error updating customer:', error);
    throw error;
  }
};

// Delete a customer
export const deleteCustomer = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'customers', id));
    return true;
  } catch (error) {
    console.error('Error deleting customer:', error);
    throw error;
  }
};

// Get customer's unpaid sales
export const getCustomerUnpaidSales = async (customerId: string): Promise<Sale[]> => {
  try {
    const salesQuery = query(
      collection(db, 'sales'),
      where('customerId', '==', customerId)
    );
    
    const querySnapshot = await getDocs(salesQuery);
    
    const sales = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Sale));

    return sortByDateDesc(sales.filter(sale => !sale.isPaid));
  } catch (error) {
    console.error('Error getting customer unpaid sales:', error);
    throw error;
  }
};

// Get customer's purchase history
export const getCustomerPurchaseHistory = async (customerId: string): Promise<Sale[]> => {
  try {
    const salesQuery = query(
      collection(db, 'sales'),
      where('customerId', '==', customerId)
    );
    
    const querySnapshot = await getDocs(salesQuery);
    
    const sales = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Sale));

    return sortByDateDesc(sales);
  } catch (error) {
    console.error('Error getting customer purchase history:', error);
    throw error;
  }
};

// Add a payment for a customer
export const addCustomerPayment = async (payment: Omit<Payment, 'id'>) => {
  try {
    const paymentRef = await addDoc(collection(db, 'payments'), payment);
    
    // If the payment is for a specific sale, update the sale's isPaid status
    if (payment.saleId) {
      const saleRef = doc(db, 'sales', payment.saleId);
      await updateDoc(saleRef, { isPaid: true });
    }
    
    // Update the customer's totalDue amount
    if (payment.customerId) {
      const customerRef = doc(db, 'customers', payment.customerId);
      const customerDoc = await getDoc(customerRef);
      
      if (customerDoc.exists()) {
        const customer = customerDoc.data() as Customer;
        await updateDoc(customerRef, {
          totalDue: Math.max(0, (customer.totalDue || 0) - payment.amount)
        });
      }
    }
    
    return { id: paymentRef.id, ...payment };
  } catch (error) {
    console.error('Error adding customer payment:', error);
    throw error;
  }
};

// Get customer's payment history
export const getCustomerPayments = async (customerId: string): Promise<Payment[]> => {
  try {
    const paymentsQuery = query(
      collection(db, 'payments'),
      where('customerId', '==', customerId)
    );
    
    const querySnapshot = await getDocs(paymentsQuery);
    
    const payments = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Payment));

    return sortByDateDesc(payments);
  } catch (error) {
    console.error('Error getting customer payments:', error);
    throw error;
  }
};

// Get payments by date range
export const getPaymentsByDateRange = async (startDate: string, endDate: string): Promise<Payment[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, 'payments'));

    const payments = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Payment));

    const filtered = payments.filter(payment => {
      const paymentDate = new Date(payment.date);
      return paymentDate >= new Date(startDate) && paymentDate <= new Date(endDate);
    });

    return sortByDateDesc(filtered);
  } catch (error) {
    console.error('Error getting payments by date range:', error);
    throw error;
  }
};