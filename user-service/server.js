const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI).then(() => console.log('MongoDB connected'));

const packageDefinition = protoLoader.loadSync('./proto/user.proto', {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});
const userProto = grpc.loadPackageDefinition(packageDefinition).user;

const server = new grpc.Server();

server.addService(userProto.UserService.service, {
  RegisterUser: async (call, callback) => {
    try {
      const { username, email, password } = call.request;
      const user = new User({ username, email, password });  // Hash password in prod!
      await user.save();
      callback(null, { id: user._id, username, email });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, details: err.message });
    }
  },
  LoginUser: async (call, callback) => {
    try {
      const { email, password } = call.request;
      const user = await User.findOne({ email });
      if (!user || user.password !== password) {  // Compare hashed in prod
        return callback({ code: grpc.status.UNAUTHENTICATED, details: 'Invalid credentials' });
      }
      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
      callback(null, { token, user: { id: user._id, username: user.username, email } });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, details: err.message });
    }
  },
  GetUser: async (call, callback) => {
    try {
      const { userId } = call.request;
      const user = await User.findById(userId);
      if (!user) return callback({ code: grpc.status.NOT_FOUND, details: 'User not found' });
      callback(null, { id: user._id, username: user.username, email: user.email });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, details: err.message });
    }
  }
});

server.bindAsync('0.0.0.0:50051', grpc.ServerCredentials.createInsecure(), () => {
  console.log('User gRPC server running on 0.0.0.0:50051');
});