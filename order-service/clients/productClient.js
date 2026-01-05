const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const packageDefinition = protoLoader.loadSync('./proto/product.proto', {/* options */});
const productProto = grpc.loadPackageDefinition(packageDefinition).product;

const productClient = new productProto.ProductService('product-service:50052', grpc.credentials.createInsecure());

module.exports = productClient;