const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const mongoose = require('mongoose');
const { Kafka } = require('@confluentinc/kafka-javascript').KafkaJS;
const kafka = new Kafka({kafkaJS: { clientId: 'order-service', brokers: ['kafkabroker:9092'], groupId: 'inventory-group', allowAutoTopicCreation: true }});
const Product = require('./models/Product');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI).then(() => console.log('MongoDB connected'));

const packageDefinition = protoLoader.loadSync('./proto/product.proto', {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});
const productProto = grpc.loadPackageDefinition(packageDefinition).product;

const server = new grpc.Server();


server.addService(productProto.ProductService.service, {
  AddProduct: async (call, callback) => {
    const { name, price, stock } = call.request;
    const product = new Product({ name, price, stock });
    await product.save();
    callback(null, { id: product._id, name, price, stock });
  },
  GetProduct: async (call, callback) => {
    const { productId } = call.request;
    if (!productId) return callback({ code: grpc.status.NOT_FOUND });
    const product = await Product.findById(productId);
    if (!product) return callback({ code: grpc.status.NOT_FOUND });
    callback(null, { id: product._id, name: product.name, price: product.price, stock: product.stock });
  },
  ListProducts: (call) => {  // Streaming response
    Product.find().cursor().on('data', (doc) => {
      call.write({ id: doc._id, name: doc.name, price: doc.price, stock: doc.stock });
    }).on('end', () => call.end());
  }
});

server.bindAsync('0.0.0.0:50052', grpc.ServerCredentials.createInsecure(), async () => {
  console.log('Product gRPC server running on 0.0.0.0:50052');
  
  const consumer = kafka.consumer();
  await consumer.connect();
  await consumer.subscribe({ topic: 'inventory-update'});
  await consumer.run({
    eachMessage: async ({ message }) => {
      console.log({messageFromKafka: message.value.toString('utf8')})
      const { items } = JSON.parse(message.value.toString('utf8'));
      for (let item of items) {
        await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
      }
    }
  });
});