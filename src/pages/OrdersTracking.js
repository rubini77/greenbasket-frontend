import React, { useEffect, useRef, useState } from 'react';
import { Container, Row, Col, Card, Table, Badge, Alert, Spinner } from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchUserOrders } from '../redux/slices/ordersSlice';
const OrdersTracking = () => {
 const dispatch = useDispatch();
 const navigate = useNavigate();
 const { isAuthenticated, user } = useSelector(state => state.auth);
 const { orders, loading, error } = useSelector(state => state.orders);
 const hasFetchedRef = useRef(false);
 // DEBUG: Track everything
 console.log('🎨 OrdersTracking RENDER - orders count:', orders.length);
 console.log('📋 Orders data:', orders);
  
 useEffect(() => {
   if (isAuthenticated && !loading && !hasFetchedRef.current) {
   dispatch(fetchUserOrders());
    hasFetchedRef.current = true; 
  }
 }, [isAuthenticated, dispatch, loading]);
 const getStatusVariant = (status) => {
  switch (status?.toLowerCase()) {
   case 'delivered': return 'success';
   case 'shipped': return 'primary';
   case 'processing': return 'warning';
   case 'confirmed': return 'info';
   case 'cancelled': return 'danger';
   case 'pending': return 'secondary';
   default: return 'secondary';
  }
 };
 const getStatusText = (status) => {
  if (!status) return 'Pending';
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
 };
 const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-US', {
   year: 'numeric',
   month: 'short',
   day: 'numeric'
  });
 };
 // FIX 1: Get unique order items to prevent duplicates
 const getUniqueOrderItems = (items) => {
  if (!items || !Array.isArray(items)) return [];
   
  const uniqueItems = [];
  const seenProductIds = new Set();
   
  items.forEach(item => {
   const productId = item.product?.id || item.productId;
   if (productId && !seenProductIds.has(productId)) {
    seenProductIds.add(productId);
    uniqueItems.push(item);
   } else if (!productId) {
    // If no product ID, include it anyway (fallback)
    uniqueItems.push(item);
   }
  });
   
  console.log('🔄 Unique items:', uniqueItems.length, 'from original:', items.length);
  return uniqueItems;
 };
 // FIX 2: Calculate final total with tax and shipping (matching checkout)
 const calculateOrderTotal = (order) => {
  const subtotal = order.totalAmount || order.total || 0;
  const tax = subtotal * 0.1; // 10% tax
  const shipping = subtotal > 50 ? 0 : 5.00; // Same logic as checkout
   
  return {
   subtotal: subtotal,
   tax: tax,
   shipping: shipping,
   finalTotal: subtotal + tax + shipping
  };
 };
 if (!isAuthenticated) {
  return (
   <Container className="my-5">
    <Alert variant="warning">
     Please <Alert.Link onClick={() => navigate('/signin')}>sign in</Alert.Link> to view your orders.
    </Alert>
   </Container>
  );
 }
 if (loading) {
  return (
   <Container className="my-5 text-center">
    <Spinner animation="border" role="status" variant="success" />
    <div className="mt-2">Loading your orders...</div>
   </Container>
  );
 }
 return (
  <Container className="my-5">
   <Row>
    <Col>
     <h2 className="text-success mb-4">📦 My Orders</h2>
     <p className="text-muted">Track your order status and history</p>
    </Col>
   </Row>
   {error && (
    <Alert variant="danger" className="mb-4">
     {error}
    </Alert>
   )}
   {orders.length === 0 ? (
    <Card>
     <Card.Body className="text-center py-5">
      <div className="mb-4">
       <span style={{ fontSize: '4rem' }}>📦</span>
      </div>
      <h4>No orders found</h4>
      <p className="text-muted mb-4">You haven't placed any orders yet.</p>
      <button 
       className="btn btn-success"
       onClick={() => navigate('/')}
      >
       🛒 Start Shopping
      </button>
     </Card.Body>
    </Card>
   ) : (
    <div className="orders-list">
     {orders.map(order => {
      const orderTotal = calculateOrderTotal(order);
      const uniqueItems = getUniqueOrderItems(order.orderItems || order.items || []);
       
      return (
       <Card key={order.orderId || order.id} className="mb-4 shadow-sm">
        <Card.Header className="bg-light">
         <Row className="align-items-center">
          <Col md={6}>
           <h5 className="mb-1">Order #{order.orderId || order.id}</h5>
           <small className="text-muted">
            Placed on {formatDate(order.orderDate || order.createdAt)}
           </small>
          </Col>
          <Col md={6} className="text-md-end">
           <Badge bg={getStatusVariant(order.orderStatus)} className="fs-6">
            {getStatusText(order.orderStatus)}
           </Badge>
           <div className="mt-1">
            <strong className="text-success">
             Rs.{orderTotal.finalTotal.toFixed(2)}
            </strong>
           </div>
          </Col>
         </Row>
        </Card.Header>
        <Card.Body>
         {/* Order Items */}
         <h6 className="mb-3">Items ({uniqueItems.length}):</h6>
         <div className="table-responsive">
          <Table bordered>
           <thead>
            <tr>
             <th>Product</th>
             <th>Quantity</th>
             <th>Price</th>
             <th>Total</th>
            </tr>
           </thead>
           <tbody>
            {uniqueItems.map((item, index) => (
             <tr key={`order-${order.orderId}-item-${item.orderItemId || item.product?.id || index}`}>
              <td>
               <div className="d-flex align-items-center">
                <img 
                 src={item.product?.image 
                  ? `${process.env.REACT_APP_API_URL}/public/get-product-image/${item.product.image}`
                  : '/placeholder-image.png'
                 }
                 alt={item.product?.productName || item.name}
                 style={{ 
                  width: '50px', 
                  height: '50px', 
                  objectFit: 'cover', 
                  borderRadius: '8px' 
                 }}
                 className="me-3"
                 onError={(e) => {
                  e.target.src = '/placeholder-image.png';
                 }}
                />
                <div>
                 <strong>{item.product?.productName || item.name}</strong>
                 <br />
                 <small className="text-muted">
                  {item.product?.brandName || item.brandName}
                 </small>
                </div>
               </div>
              </td>
              <td className="align-middle">{item.quantity}</td>
              <td className="align-middle">
               Rs.{(item.orderedProductPrice || item.price)?.toFixed(2)}
              </td>
              <td className="align-middle">
               <strong>
                Rs.{((item.orderedProductPrice || item.price) * item.quantity)?.toFixed(2)}
               </strong>
              </td>
             </tr>
            ))}
           </tbody>
          </Table>
         </div>
         {/* Price Breakdown - FIXED: Show same calculation as checkout */}
         <Row className="mt-3">
          <Col md={6}>
           <h6>Price Breakdown:</h6>
           <div className="d-flex justify-content-between">
            <span>Subtotal:</span>
            <span>Rs.{orderTotal.subtotal.toFixed(2)}</span>
           </div>
           <div className="d-flex justify-content-between">
            <span>Tax (10%):</span>
            <span>Rs.{orderTotal.tax.toFixed(2)}</span>
           </div>
           <div className="d-flex justify-content-between">
            <span>Shipping:</span>
            <span className={orderTotal.shipping === 0 ? 'text-success' : ''}>
             {orderTotal.shipping === 0 ? 'FREE' : `Rs.${orderTotal.shipping.toFixed(2)}`}
            </span>
           </div>
           <hr />
           <div className="d-flex justify-content-between fw-bold">
            <span>Total:</span>
            <span className="text-success">Rs.{orderTotal.finalTotal.toFixed(2)}</span>
           </div>
          </Col>
          <Col md={6}>
           <h6>Shipping Address:</h6>
           <p className="mb-2">{order.address}</p>
            
           <h6 className="mt-3">Payment Method:</h6>
           <Badge bg="outline-success" className="text-success">
            {order.payment?.paymentMethod || 'COD'}
           </Badge>
          </Col>
         </Row>
         {/* Order Progress */}
         <div className="mt-4">
          <h6>Order Progress:</h6>
          <div className="progress" style={{ height: '10px' }}>
           <div 
            className={`progress-bar ${
             order.orderStatus === 'PENDING' ? 'bg-secondary w-10' :
             order.orderStatus === 'CONFIRMED' ? 'bg-info w-25' :
             order.orderStatus === 'PROCESSING' ? 'bg-warning w-50' :
             order.orderStatus === 'SHIPPED' ? 'bg-primary w-75' :
             order.orderStatus === 'DELIVERED' ? 'bg-success w-100' :
             order.orderStatus === 'CANCELLED' ? 'bg-danger w-100' :
             'bg-secondary w-10'
            }`}
           ></div>
          </div>
          <div className="d-flex justify-content-between mt-2 text-sm">
           <small>Ordered</small>
           <small>Confirmed</small>
           <small>Processing</small>
           <small>Shipped</small>
           <small>Delivered</small>
          </div>
         </div>
        </Card.Body>
       </Card>
      );
     })}
    </div>
   )}
  </Container>
 );
};
export default OrdersTracking;