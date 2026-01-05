const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const mongoose = require('mongoose');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI).then(() => console.log('MongoDB connected'));

const packageDefinition = protoLoader.loadSync('./proto/payment.proto', {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});
const paymentProto = grpc.loadPackageDefinition(packageDefinition).payment;

const server = new grpc.Server();

server.addService(paymentProto.PaymentService.service, {
  ProcessPayment: (call, callback) => {
    const { orderId, amount, paymentMethod } = call.request;
    // Simulate: 90% success
    const status = Math.random() > 0.1 ? 'success' : 'failed';
    callback(null, { transactionId: 'tx-' + Date.now(), status });
  }
});

server.bindAsync('0.0.0.0:50054', grpc.ServerCredentials.createInsecure(), () => {
  console.log('Payment gRPC server running on 0.0.0.0:50054');
});