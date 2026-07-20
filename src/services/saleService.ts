import { db } from '../firebase/config';
import { collection, doc, addDoc, updateDoc, deleteDoc, getDoc, getDocs, query, orderBy, where, Timestamp } from 'firebase/firestore';
import {Sale, Customer, SaleItem} from '../models/types';

// Create a new sale
export const createSale = async (saleData: Omit<Sale, 'id'>) => {
  try {
    const saleRef = await addDoc(collection(db, 'sales'), saleData);

    // If sale has a customer and is not paid, update customer's totalDue
    if (saleData.customerId && !saleData.isPaid) {
      const customerRef = doc(db, 'customers', saleData.customerId);
      const customerDoc = await getDoc(customerRef);

      if (customerDoc.exists()) {
        const customer = customerDoc.data() as Customer;
        await updateDoc(customerRef, {
          totalDue: (customer.totalDue || 0) + saleData.totalAmount,
          totalPurchases: (customer.totalPurchases || 0) + 1,
          lastPurchaseDate: saleData.date
        });
      }
    }

    return { id: saleRef.id, ...saleData };
  } catch (error) {
    console.error('Error creating sale:', error);
    throw error;
  }
};

// Get all sales
export const getSales = async (): Promise<Sale[]> => {
  try {
    const salesQuery = query(collection(db, 'sales'), orderBy('date', 'desc'));
    const querySnapshot = await getDocs(salesQuery);

    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Sale));
  } catch (error) {
    console.error('Error getting sales:', error);
    throw error;
  }
};

// Get a sale by ID
export const getSaleById = async (id: string): Promise<Sale | null> => {
  try {
    const saleDoc = await getDoc(doc(db, 'sales', id));

    if (saleDoc.exists()) {
      return { id: saleDoc.id, ...saleDoc.data() } as Sale;
    } else {
      return null;
    }
  } catch (error) {
    console.error('Error getting sale:', error);
    throw error;
  }
};

// Update a sale
export const updateSale = async (id: string, saleData: Partial<Sale>) => {
  try {
    const saleRef = doc(db, 'sales', id);
    const oldSaleDoc = await getDoc(saleRef);
    console.log(oldSaleDoc.data(), id)
    const oldSale = oldSaleDoc.data() as Sale;

    // Update customer totalDue if necessary
    if (oldSale.customerId) {
      console.log("Hi")
      const customerRef = doc(db, 'customers', oldSale.customerId);
      const customerDoc = await getDoc(customerRef);

      if (customerDoc.exists()) {
        const customer = customerDoc.data() as Customer;
        // Remove old amount from totalDue
        if (!oldSale.isPaid) {
          await updateDoc(customerRef, {
            totalDue: Math.max(0, (customer.totalDue || 0) - oldSale.totalAmount)
          });
        }
      }
    }

    // Add new amount to totalDue for the customer
    if (saleData.customerId && !saleData.isPaid) {
      console.log("Hi 2")
      const customerRef = doc(db, 'customers', saleData.customerId);
      const customerDoc = await getDoc(customerRef);

      if (customerDoc.exists()) {
        const customer = customerDoc.data() as Customer;
        await updateDoc(customerRef, {
          totalDue: (customer.totalDue || 0) + saleData.totalAmount,
          lastPurchaseDate: oldSale.date
        });
      }
    }
    let tempData = {...saleData}
    if (!tempData.customerId){
      tempData.customerId = null;
    }
    await updateDoc(saleRef, tempData);
    return true;
  } catch (error) {
    console.error('Error updating sale:', error);
    throw error;
  }
};

// Delete a sale
export const deleteSale = async (id: string) => {
  try {
    const saleRef = doc(db, 'sales', id);
    const saleDoc = await getDoc(saleRef);
    const sale = saleDoc.data() as Sale;

    // Update customer totalDue if necessary
    if (sale.customerId && !sale.isPaid) {
      const customerRef = doc(db, 'customers', sale.customerId);
      const customerDoc = await getDoc(customerRef);

      if (customerDoc.exists()) {
        const customer = customerDoc.data() as Customer;
        await updateDoc(customerRef, {
          totalDue: Math.max(0, (customer.totalDue || 0) - sale.totalAmount),
          totalPurchases: Math.max(0, (customer.totalPurchases || 0) - 1)
        });
      }
    }

    await deleteDoc(saleRef);
    return true;
  } catch (error) {
    console.error('Error deleting sale:', error);
    throw error;
  }
};

// Get sales by date range
export const getSalesByDateRange = async (startDate: string, endDate: string): Promise<Sale[]> => {
  try {
    const salesQuery = query(
        collection(db, 'sales'),
        where('date', '>=', startDate),
        where('date', '<=', endDate),
        orderBy('date', 'desc')
    );

    const querySnapshot = await getDocs(salesQuery);

    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Sale));
  } catch (error) {
    console.error('Error getting sales by date range:', error);
    throw error;
  }
};

// Get sales by product id
export const getSalesByProduct = async (id: string): Promise<any> => {
  try {
    const salesQuery = query(
        collection(db, 'sales'),
        orderBy('date', 'desc')
    );

    const querySnapshot = await getDocs(salesQuery);

    const matchingSales: any = [];
    querySnapshot.forEach(docSnap => {
      const data = docSnap.data();
      // Look for at least one line‐item whose productId matches
      const hasThisProduct = data.products.some((lineItem: SaleItem) => lineItem.productId === id);
      if (hasThisProduct) {
        matchingSales.push({ id: docSnap.id, ...data });
      }
    });
    return matchingSales.length > 0 ? matchingSales[0] : null;

  } catch (error) {
    console.error('Error getting sales by date range:', error);
    throw error;
  }
};

// Get recent sales (last 7 days)
export const getRecentSales = async (): Promise<Sale[]> => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const salesQuery = query(
        collection(db, 'sales'),
        where('date', '>=', sevenDaysAgo.toISOString()),
        orderBy('date', 'desc')
    );

    const querySnapshot = await getDocs(salesQuery);

    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Sale));
  } catch (error) {
    console.error('Error getting recent sales:', error);
    throw error;
  }
};
