import mongoose from 'mongoose';

const endpointSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    endpointId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Endpoint name is required'],
      trim: true,
      minlength: [2, 'Endpoint name must be at least 2 characters'],
      maxlength: [100, 'Endpoint name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: '',
    },
    destinationUrl: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    forwardingEnabled: {
      type: Boolean,
      default: false,
    },
    maxRetries: {
      type: Number,
      default: 3,
      min: 0,
      max: 5,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

endpointSchema.index({ userId: 1, createdAt: -1 });
endpointSchema.index({ userId: 1, isActive: 1 });

export const Endpoint = mongoose.model('Endpoint', endpointSchema);
