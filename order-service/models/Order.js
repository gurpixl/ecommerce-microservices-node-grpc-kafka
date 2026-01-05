const mongoose = require('mongoose');

const { Schema } = mongoose;

// Schema for individual items in the order
const orderItemSchema = new Schema({
  productId: {
    type: String,               // We store as string since Mongo _id is string
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  // Optional: you can add image snapshot if needed
  // image: { type: String },
}, { _id: false }); // No separate _id for sub-documents

// Main Order schema
const orderSchema = new Schema({
  orderId: {
    type: String,
    unique: true,
    default: () => `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    // Example: ORD-1734967200000-456
  },

  userId: {
    type: String,
    required: true,
    index: true, // Important for querying orders by user
  },

  items: [orderItemSchema],

  total: {
    type: Number,
    required: true,
    min: 0,
  },

  status: {
    type: String,
    enum: ['pending', 'confirmed', 'paid', 'shipped', 'delivered', 'cancelled', 'failed'],
    default: 'pending',
  },

  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now,
  },

  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Index for efficient querying
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1 });

module.exports = mongoose.model('Order', orderSchema);