const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const packageDefinition = protoLoader.loadSync('./proto/payment.proto', {/* options */});
const paymentProto = grpc.loadPackageDefinition(packageDefinition).payment;

const paymentClient = new paymentProto.PaymentService('payment-service:50054', grpc.credentials.createInsecure());

module.exports = paymentClient;