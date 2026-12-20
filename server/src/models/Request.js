import mongoose from 'mongoose';

const requestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    endpointRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Endpoint',
      required: true,
      index: true,
    },
    endpointId: {
      type: String,
      required: true,
      index: true,
    },
    method: {
      type: String,
      required: true,
      uppercase: true,
      enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
    },
    originalUrl: {
      type: String,
      required: true,
    },
    sourceIp: {
      type: String,
      default: '',
    },
    contentType: {
      type: String,
      default: '',
    },
    headers: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    query: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    body: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    rawBody: {
      type: String,
      default: '',
    },
    payloadSize: {
      type: Number,
      default: 0,
    },
    idempotencyKey: {
      type: String,
      default: null,
    },
    receivedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    captureStatus: {
      type: String,
      enum: ['Captured'],
      default: 'Captured',
    },
    forwardingStatus: {
      type: String,
      enum: ['Received', 'Pending', 'Forwarded', 'Failed'],
      default: 'Received',
      index: true,
    },
    destinationStatusCode: {
      type: Number,
      default: null,
    },
    destinationResponseHeaders: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    destinationResponse: {
      type: String,
      default: '',
    },
    deliveryDuration: {
      type: Number,
      default: null,
    },
    errorMessage: {
      type: String,
      default: '',
    },
    retryCount: {
      type: Number,
      default: 0,
    },
  },
  {
    versionKey: false,
  }
);

requestSchema.index({ userId: 1, receivedAt: -1 });
requestSchema.index({ userId: 1, endpointId: 1, receivedAt: -1 });
requestSchema.index({ userId: 1, forwardingStatus: 1, receivedAt: -1 });
requestSchema.index(
  { endpointId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string', $gt: '' } },
  }
);

export const Request = mongoose.model('Request', requestSchema);
