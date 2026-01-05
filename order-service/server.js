const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const mongoose = require('mongoose');
const Order = require('./models/Order');
const userClient = require('./clients/userClient');
const productClient = require('./clients/productClient');
const paymentClient = require('./clients/paymentClient');
const { Kafka } = require('@confluentinc/kafka-javascript').KafkaJS;
const kafka = new Kafka({kafkaJS: { clientId: 'order-service', brokers: ['kafkabroker:9092'] }});
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI).then(() => console.log('MongoDB connected'));

const packageDefinition = protoLoader.loadSync('./proto/order.proto', {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});
const orderProto = grpc.loadPackageDefinition(packageDefinition).order;

const server = new grpc.Server();

server.addService(orderProto.OrderService.service, {
  CreateOrder: async (call, callback) => {
    const { userId, items } = call.request;
    try{
      // Call UserService to verify user
      userClient.GetUser({ userId }, async (err, userRes) => {
        console.log({err, userRes})
        if (err || !userRes) return callback({ code: grpc.status.NOT_FOUND });
        
        let total = 0;
        for (let item of items) {
          // Call ProductService.GetProduct
          await new Promise((resolve) => {
            productClient.GetProduct({ productId: item.productId }, (err, prod) => {
              if (err || !prod) return callback({ code: grpc.status.NOT_FOUND });
              if (prod.stock < item.quantity) return callback({ code: grpc.status.FAILED_PRECONDITION, details: 'Out of stock' });
              total += prod.price * item.quantity;
              // Update stock (call another RPC if needed)
              resolve();
            });
          });
        }
        
        // Create order
        const order = new Order({ userId, items, total, status: 'pending' });
        await order.save();
        
        // Call PaymentService
        paymentClient.ProcessPayment({ orderId: order._id, amount: total, paymentMethod: 'credit' }, (err, payRes) => {
          if (err || payRes.status !== 'success') {
            order.status = 'failed';
          } else {
            order.status = 'paid';
            // Publish event to Kafka for inventory update
          }
          order.save();
          callback(null, { id: order._id, userId, items, total, status: order.status });
        });

        
        const producer = await kafka.producer();
        const conn = await producer.connect();
        const resp = await producer.send({
          topic: 'inventory-update',
          messages: [{ value: JSON.stringify({ orderId: order._id, items:items }) }]
        });
        console.log({
          producer,
          conn,
          resp
        })
      });
    }
    catch(e){
      return callback({ code: grpc.status.NOT_FOUND, message: e.message });
    }
  },
  GetOrder: async (call, callback) => {
      const { orderId } = call.request;
      const order = await Order.findById(orderId);
      if (!order) return callback({ code: grpc.status.NOT_FOUND });
      callback(null, { id: order._id, items: order.items, total: order.total, status: order.status });
  },  
});

const main = async ()=>{
  // const kafka = new Kafka({kafkaJS: { clientId: 'order-service', brokers: ['kafkabroker:9092'] }});
  const admin = kafka.admin();
  const topicName = 'inventory-update';
  await admin.connect();
  await admin.createTopics({
    topics: [{ topic: topicName, numPartitions: 1, replicationFactor: 1 }], // Specify desired configuration
  });
  await admin.disconnect();
}

server.bindAsync('0.0.0.0:50053', grpc.ServerCredentials.createInsecure(), async () => {
  console.log('Order gRPC server running on 0.0.0.0:50053');
  main();
});