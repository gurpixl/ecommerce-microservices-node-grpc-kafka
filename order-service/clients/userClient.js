const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const packageDefinition = protoLoader.loadSync('./proto/user.proto', {/* options */});
const userProto = grpc.loadPackageDefinition(packageDefinition).user;

const userClient = new userProto.UserService('user-service:50051', grpc.credentials.createInsecure());

module.exports = userClient;