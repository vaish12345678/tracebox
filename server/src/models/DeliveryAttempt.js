import mongoose from 'mongoose';

const deliveryAttemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Request',
      required: true,
      index: true,
    },
    attemptNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    attemptType: {
      type: String,
      enum: ['initial', 'retry', 'replay'],
      required: true,
    },
    status: {
      type: String,
      enum: ['Forwarded', 'Failed'],
      required: true,
    },
    destinationUrl: {
      type: String,
      default: '',
    },
    responseStatusCode: {
      type: Number,
      default: null,
    },
    responseHeaders: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    responseBody: {
      type: String,
      default: '',
    },
    duration: {
      type: Number,
      default: 0,
    },
    errorMessage: {
      type: String,
      default: '',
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

deliveryAttemptSchema.index({ requestId: 1, attemptNumber: 1 });
deliveryAttemptSchema.index({ userId: 1, createdAt: -1 });

export const DeliveryAttempt = mongoose.model('DeliveryAttempt', deliveryAttemptSchema);
