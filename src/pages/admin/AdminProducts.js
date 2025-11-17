import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Row, Col, Card, Alert } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { addProduct, updateProduct, deleteProduct, setProducts } from '../../redux/slices/productsSlice';
import { showToast } from '../../redux/slices/toastSlice';
import { productsAPI } from '../../services/api';
const AdminProducts = () => {
 const dispatch = useDispatch();
 const { products } = useSelector(state => state.products);
 const [showModal, setShowModal] = useState(false);
 const [editingProduct, setEditingProduct] = useState(null);
 const [showDeleteModal, setShowDeleteModal] = useState(false);
 const [productToDelete, setProductToDelete] = useState(null);
 const [uploading, setUploading] = useState(false);
 const [formErrors, setFormErrors] = useState({});
  
 const [formData, setFormData] = useState({
  productName: '',
  brandName: '',
  category: 'FRUITS',
  quantity: 1, 
  productPrice: 0,
  discount: 0,
  specialPrice: 0
 });
 const [imageFile, setImageFile] = useState(null);
 const categories = [
  { value: 'FRUITS', label: 'Fruits' },
  { value: 'NUTS', label: 'Nuts' },
  { value: 'VEGETABLES', label: 'Vegetables' }
 ];
 useEffect(() => {
  fetchProducts();
 }, [dispatch]);
 // Calculate special price whenever productPrice or discount changes
 useEffect(() => {
  if (formData.productPrice > 0 && formData.discount >= 0) {
   const calculatedSpecialPrice = formData.productPrice - (formData.productPrice * formData.discount / 100);
   setFormData(prev => ({
    ...prev,
    specialPrice: parseFloat(calculatedSpecialPrice.toFixed(2))
   }));
  }
 }, [formData.productPrice, formData.discount]);
 const fetchProducts = async () => {
  try {
   const response = await productsAPI.getAllProducts();
   dispatch(setProducts(response));
  } catch (error) {
   console.error('Failed to fetch products:', error);
   dispatch(showToast({ 
    message: 'Failed to fetch products!', 
    type: 'error' 
   }));
  }
 };
 // Form validation function
 const validateForm = () => {
  const errors = {};
  // Product Name validation
  if (!formData.productName.trim()) {
   errors.productName = 'Product name is required';
  } else if (formData.productName.trim().length < 2) {
   errors.productName = 'Product name must be at least 2 characters long';
  } else if (formData.productName.trim().length > 100) {
   errors.productName = 'Product name must be less than 100 characters';
  }
  // Brand Name validation
  if (!formData.brandName.trim()) {
   errors.brandName = 'Brand name is required';
  } else if (formData.brandName.trim().length < 2) {
   errors.brandName = 'Brand name must be at least 2 characters long';
  } else if (formData.brandName.trim().length > 50) {
   errors.brandName = 'Brand name must be less than 50 characters';
  }
  // Quantity validation - STRICTER RULES
  if (formData.quantity < 1) { // Changed from 0 to 1
   errors.quantity = 'Quantity must be at least 1';
  } else if (formData.quantity > 100000) {
   errors.quantity = 'Quantity is too large';
  } else if (!Number.isInteger(Number(formData.quantity))) {
   errors.quantity = 'Quantity must be a whole number';
  }
  // Price validation
  if (formData.productPrice <= 0) { // Changed from < 0 to <= 0
   errors.productPrice = 'Price must be greater than 0';
  } else if (formData.productPrice > 1000000) {
   errors.productPrice = 'Price is too large';
  }
  // Discount validation
  if (formData.discount < 0) {
   errors.discount = 'Discount cannot be negative';
  } else if (formData.discount > 100) {
   errors.discount = 'Discount cannot exceed 100%';
  }
  // Special Price validation
  if (formData.specialPrice < 0) {
   errors.specialPrice = 'Special price cannot be negative';
  } else if (formData.specialPrice > formData.productPrice) {
   errors.specialPrice = 'Special price cannot be greater than regular price';
  }
  // Image validation for new products
  if (!editingProduct && !imageFile) {
   errors.imageFile = 'Product image is required for new products';
  }
  setFormErrors(errors);
  return Object.keys(errors).length === 0;
 };
 const handleShowModal = (product = null) => {
  if (product) {
   setEditingProduct(product);
   setFormData({
    productName: product.productName || '',
    brandName: product.brandName || '',
    category: product.category || 'FRUITS',
    quantity: product.quantity || 1, // Default to 1 instead of 0
    productPrice: product.productPrice || 0,
    discount: product.discount || 0,
    specialPrice: product.specialPrice || 0
   });
  } else {
   setEditingProduct(null);
   setFormData({
    productName: '',
    brandName: '',
    category: 'FRUITS',
    quantity: 1, // Default to 1 instead of 0
    productPrice: 0,
    discount: 0,
    specialPrice: 0
   });
  }
  setImageFile(null);
  setFormErrors({});
  setShowModal(true);
 };
 const handleCloseModal = () => {
  setShowModal(false);
  setEditingProduct(null);
  setImageFile(null);
  setFormErrors({});
 };
 const handleImageChange = (e) => {
  const file = e.target.files[0];
  if (file) {
   if (!file.type.startsWith('image/')) {
    dispatch(showToast({ 
     message: 'Please select a valid image file!', 
     type: 'error' 
    }));
    e.target.value = '';
    setFormErrors(prev => ({ ...prev, imageFile: 'Please select a valid image file' }));
    return;
   }
    
   if (file.size > 5 * 1024 * 1024) {
    dispatch(showToast({ 
     message: 'Image size should be less than 5MB!', 
     type: 'error' 
    }));
    e.target.value = '';
    setFormErrors(prev => ({ ...prev, imageFile: 'Image size should be less than 5MB' }));
    return;
   }
    
   setImageFile(file);
   setFormErrors(prev => ({ ...prev, imageFile: '' }));
  }
 };
 const handleSubmit = async (e) => {
  e.preventDefault();
   
  // Validate form before submission
  if (!validateForm()) {
   dispatch(showToast({ 
    message: 'Please fix the form errors before submitting!', 
    type: 'error' 
   }));
   return;
  }
  setUploading(true);
  try {
   // Prepare product data - use 'price' for API request if that's what your backend expects
   const productData = {
    productName: formData.productName.trim(),
    brandName: formData.brandName.trim(),
    category: formData.category,
    quantity: parseInt(formData.quantity),
    price: parseFloat(formData.productPrice), // Map productPrice to price for API
    discount: parseFloat(formData.discount),
    specialPrice: parseFloat(formData.specialPrice)
   };
   console.log('Submitting product data:', productData);
   if (editingProduct) {
    // Update existing product
    const response = await productsAPI.updateProduct(editingProduct.id, productData);
     
    // Update image separately if provided
    if (imageFile) {
     try {
      const imageResponse = await productsAPI.updateProductImage(editingProduct.id, imageFile);
      // Merge image data with product data
      response.image = imageResponse.image;
     } catch (imageError) {
      console.error('Image update failed, but product was updated:', imageError);
      dispatch(showToast({
       message: 'Product updated but image upload failed!',
       type: 'warning'
      }));
     }
    }
    dispatch(updateProduct(response));
    dispatch(showToast({ 
     message: 'Product updated successfully!', 
     type: 'success' 
    }));
     
   } else {
    // Add new product
    const response = await productsAPI.createProduct(productData);
     
    // Upload image if provided
    if (imageFile) {
     try {
      const imageResponse = await productsAPI.updateProductImage(response.id, imageFile);
      // Merge image data with product data
      response.image = imageResponse.image;
     } catch (imageError) {
      console.error('Image upload failed, but product was created:', imageError);
      dispatch(showToast({
       message: 'Product created but image upload failed!',
       type: 'warning'
      }));
     }
    }
    dispatch(addProduct(response));
    dispatch(showToast({ 
     message: 'Product added successfully!', 
     type: 'success' 
    }));
   }
   handleCloseModal();
   fetchProducts(); // Refresh the list
    
  } catch (error) {
   console.error('Operation failed:', error);
    
   let errorMessage = 'Operation failed!';
    
   if (error.response?.status === 401) {
    errorMessage = 'Authentication failed! Please login again.';
   } else if (error.response?.status === 400) {
    errorMessage = error.response.data?.message || 'Invalid product data!';
   } else if (error.response?.status === 409) {
    errorMessage = 'Product with this name already exists!';
   } else if (error.response?.data?.message) {
    errorMessage = error.response.data.message;
   }
    
   dispatch(showToast({ 
    message: errorMessage, 
    type: 'error' 
   }));
  } finally {
   setUploading(false);
  }
 };
 const handleDelete = async (productId) => {
  try {
   await productsAPI.deleteProduct(productId);
   dispatch(deleteProduct(productId));
   setShowDeleteModal(false);
   dispatch(showToast({ 
    message: 'Product deleted successfully!', 
    type: 'success' 
   }));
  } catch (error) {
   console.error('Delete failed:', error);
   const errorMessage = error.response?.status === 401 
    ? 'Authentication failed! Please login again.'
    : 'Failed to delete product!';
    
   dispatch(showToast({ 
    message: errorMessage, 
    type: 'error' 
   }));
  }
 };
 const handleChange = (e) => {
  const { name, value } = e.target;
   
  // Clear error for this field when user starts typing
  if (formErrors[name]) {
   setFormErrors(prev => ({ ...prev, [name]: '' }));
  }
  setFormData(prev => ({
   ...prev,
   [name]: value
  }));
 };
 // Helper function to format price display and handle NaN
 const formatPrice = (price) => {
  const numericPrice = parseFloat(price);
  if (isNaN(numericPrice)) {
   return 'Rs. 0.00';
  }
  return `Rs. ${numericPrice.toFixed(2)}`;
 };
 // Fixed safeDisplay function - don't treat empty strings as invalid
 const safeDisplay = (value, fallback = 'N/A') => {
  if (value === null || value === undefined || value === '') {
   return fallback;
  }
   
  // For numbers, check if it's NaN
  if (typeof value === 'number' && isNaN(value)) {
   return fallback;
  }
   
  return value;
 };
 return (
  <div>
   <div className="d-flex justify-content-between align-items-center mb-4">
    <h2>Manage Products</h2>
    <Button variant="success" onClick={() => handleShowModal()}>
     + Add New Product
    </Button>
   </div>
    
   <Card>
    <Card.Body className="p-0">
     <div className="table-responsive">
      <Table responsive striped hover className="mb-0">
       <thead className="bg-light">
        <tr>
         <th>Image</th>
         <th>Name</th>
         <th>Brand</th>
         <th>Category</th>
         <th>Price</th>
         <th>Special Price</th>
         <th>Quantity</th>
         <th>Actions</th>
        </tr>
       </thead>
       <tbody>
        {products.map(product => (
         <tr key={product.id}>
          <td>
           <img 
            src={`${process.env.REACT_APP_API_URL}/public/get-product-image/${product.image}`}
            alt={product.productName}
            className="admin-product-img"
            style={{ width: '50px', height: '50px', objectFit: 'cover' }}
            onError={(e) => {
             e.target.src = '/placeholder-image.png';
            }}
           />
          </td>
          <td className="fw-semibold">{safeDisplay(product.productName)}</td>
          <td>{safeDisplay(product.brandName)}</td>
          <td>
           <span className="badge bg-secondary">{safeDisplay(product.category)}</span>
          </td>
          <td className="fw-bold">{formatPrice(product.productPrice)}</td>
          <td className="fw-bold text-success">{formatPrice(product.specialPrice)}</td>
          <td>
           <span className={`badge ${product.quantity > 0 ? 'bg-primary' : 'bg-danger'}`}>
            {safeDisplay(product.quantity)}
           </span>
          </td>
          <td>
           <div className="d-flex flex-wrap gap-1">
            <Button
             variant="outline-primary"
             size="sm"
             onClick={() => handleShowModal(product)}
            >
             Edit
            </Button>
            <Button
             variant="outline-danger"
             size="sm"
             onClick={() => {
              setProductToDelete(product.id);
              setShowDeleteModal(true);
             }}
            >
             Delete
            </Button>
           </div>
          </td>
         </tr>
        ))}
       </tbody>
      </Table>
     </div>
    </Card.Body>
   </Card>
   {/* Add/Edit Product Modal */}
   <Modal show={showModal} onHide={handleCloseModal} size="lg">
    <Modal.Header closeButton>
     <Modal.Title>
      {editingProduct ? 'Edit Product' : 'Add New Product'}
     </Modal.Title>
    </Modal.Header>
    <Form onSubmit={handleSubmit} noValidate>
     <Modal.Body>
      <Row>
       <Col md={6}>
        <Form.Group className="mb-3">
         <Form.Label>Product Name *</Form.Label>
         <Form.Control
          type="text"
          name="productName"
          value={formData.productName}
          onChange={handleChange}
          required
          placeholder="Enter product name"
          isInvalid={!!formErrors.productName}
         />
         <Form.Control.Feedback type="invalid">
          {formErrors.productName}
         </Form.Control.Feedback>
        </Form.Group>
       </Col>
       <Col md={6}>
        <Form.Group className="mb-3">
         <Form.Label>Brand Name *</Form.Label>
         <Form.Control
          type="text"
          name="brandName"
          value={formData.brandName}
          onChange={handleChange}
          required
          placeholder="Enter brand name"
          isInvalid={!!formErrors.brandName}
         />
         <Form.Control.Feedback type="invalid">
          {formErrors.brandName}
         </Form.Control.Feedback>
        </Form.Group>
       </Col>
      </Row>
       
      <Row>
       <Col md={6}>
        <Form.Group className="mb-3">
         <Form.Label>Category *</Form.Label>
         <Form.Select
          name="category"
          value={formData.category}
          onChange={handleChange}
          required
         >
          {categories.map(cat => (
           <option key={cat.value} value={cat.value}>
            {cat.label}
           </option>
          ))}
         </Form.Select>
        </Form.Group>
       </Col>
       <Col md={6}>
        <Form.Group className="mb-3">
         <Form.Label>Quantity *</Form.Label>
         <Form.Control
          type="number"
          name="quantity"
          min="1" // Changed from 0 to 1
          max="100000"
          step="1"
          value={formData.quantity}
          onChange={handleChange}
          required
          placeholder="Enter quantity (minimum 1)"
          isInvalid={!!formErrors.quantity}
         />
         <Form.Control.Feedback type="invalid">
          {formErrors.quantity}
         </Form.Control.Feedback>
         <Form.Text className="text-muted">
          Minimum quantity is 1
         </Form.Text>
        </Form.Group>
       </Col>
      </Row>
      <Row>
       <Col md={4}>
        <Form.Group className="mb-3">
         <Form.Label>Price (Rs.) *</Form.Label>
         <Form.Control
          type="number"
          step="0.01"
          min="0.01" // Changed from 0 to 0.01
          max="1000000"
          name="productPrice"
          value={formData.productPrice}
          onChange={handleChange}
          required
          placeholder="Enter price"
          isInvalid={!!formErrors.productPrice}
         />
         <Form.Control.Feedback type="invalid">
          {formErrors.productPrice}
         </Form.Control.Feedback>
        </Form.Group>
       </Col>
       <Col md={4}>
        <Form.Group className="mb-3">
         <Form.Label>Discount (%)</Form.Label>
         <Form.Control
          type="number"
          step="0.01"
          min="0"
          max="100"
          name="discount"
          value={formData.discount}
          onChange={handleChange}
          placeholder="Enter discount"
          isInvalid={!!formErrors.discount}
         />
         <Form.Control.Feedback type="invalid">
          {formErrors.discount}
         </Form.Control.Feedback>
         {formData.discount > 0 && (
          <Form.Text className="text-muted">
           You're offering {formData.discount}% off
          </Form.Text>
         )}
        </Form.Group>
       </Col>
       <Col md={4}>
        <Form.Group className="mb-3">
         <Form.Label>Special Price (Rs.) *</Form.Label>
         <Form.Control
          type="number"
          step="0.01"
          min="0"
          name="specialPrice"
          value={formData.specialPrice}
          onChange={handleChange}
          required
          placeholder="Calculated automatically"
          readOnly
          className="bg-light"
          isInvalid={!!formErrors.specialPrice}
         />
         <Form.Control.Feedback type="invalid">
          {formErrors.specialPrice}
         </Form.Control.Feedback>
         <Form.Text className="text-success">
          {formData.discount > 0 ? 
           `Save: Rs. ${(formData.productPrice - formData.specialPrice).toFixed(2)} (${formData.discount}% off)` : 
           'No discount applied'}
         </Form.Text>
        </Form.Group>
       </Col>
      </Row>
      <Form.Group className="mb-3">
       <Form.Label>Product Image {!editingProduct && '*'}</Form.Label>
       <Form.Control
        type="file"
        accept="image/*"
        onChange={handleImageChange}
        required={!editingProduct}
        isInvalid={!!formErrors.imageFile}
       />
       <Form.Control.Feedback type="invalid">
        {formErrors.imageFile}
       </Form.Control.Feedback>
       <Form.Text className="text-muted">
        {editingProduct ? 'Select new image to update current one (optional)' : 'Select product image (Max 5MB)'}
       </Form.Text>
      </Form.Group>
       
      {imageFile && (
       <Alert variant="info" className="py-2">
        <small>Selected file: {imageFile.name} ({(imageFile.size / 1024 / 1024).toFixed(2)} MB)</small>
       </Alert>
      )}
     </Modal.Body>
     <Modal.Footer>
      <Button variant="secondary" onClick={handleCloseModal} disabled={uploading}>
       Cancel
      </Button>
      <Button variant="success" type="submit" disabled={uploading}>
       {uploading ? 'Processing...' : (editingProduct ? 'Update Product' : 'Add Product')}
      </Button>
     </Modal.Footer>
    </Form>
   </Modal>
   {/* Delete Confirmation Modal */}
   <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)}>
    <Modal.Header closeButton>
     <Modal.Title>Confirm Delete</Modal.Title>
    </Modal.Header>
    <Modal.Body>
     Are you sure you want to delete this product? This action cannot be undone.
    </Modal.Body>
    <Modal.Footer>
     <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
      Cancel
     </Button>
     <Button variant="danger" onClick={() => handleDelete(productToDelete)}>
      Delete
     </Button>
    </Modal.Footer>
   </Modal>
  </div>
 );
};
export default AdminProducts;