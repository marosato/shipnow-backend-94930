export const USER_ROLES = Object.freeze({ ADMIN: 'admin', USER: 'user', DRIVER: 'driver' });
export const PRODUCT_STATUS = Object.freeze({
  AVAILABLE: 'available',
  OUT_OF_STOCK: 'out_of_stock'
});

export const ORDER_STATUS = Object.freeze({
  PENDING: 'pending', IN_TRANSIT: 'in_transit', DELIVERED: 'delivered'
});
export const ORDER_PRIORITY = Object.freeze({ NORMAL: 'normal', HIGH: 'high' });
export const DELIVERY_STATUS = Object.freeze({
  UNASSIGNED: 'unassigned', IN_TRANSIT: 'in_transit', DELIVERED: 'delivered'
});

export const MOCK_ROLES = Object.freeze({
  [USER_ROLES.USER]: 'cliente',
  [USER_ROLES.DRIVER]: 'repartidor'
});
