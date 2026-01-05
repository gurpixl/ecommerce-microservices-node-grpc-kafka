# E-Commerce Microservices Project

A from-scratch implementation of an **e-commerce application using
microservices architecture** built with **Node.js, Express.js, gRPC,
MongoDB (one database per service), and Apache Kafka** for event-driven
communication.

This project is designed to teach **advanced microservices concepts**
such as service isolation, inter-service communication, eventual
consistency using the **Saga pattern**, containerization, and
resilience.

------------------------------------------------------------------------

## Tech Stack

-   Node.js\
-   Express.js\
-   gRPC + Protocol Buffers\
-   MongoDB (one DB per service)\
-   Apache Kafka (KRaft mode)\
-   Docker & Docker Compose\
-   JWT Authentication

------------------------------------------------------------------------

## Architecture Overview

    Client
      │
      ▼
    [API Gateway / Direct gRPC or HTTP Calls] (future extension)
      │
      ├──► User Service       (Auth, Profiles)
      ├──► Product Service    (Catalog, Inventory)
      ├──► Order Service      (Orders, Cart)
      └──► Payment Service    (Payment Processing - simulated)

### Inter-Service Communication

-   **Synchronous:** gRPC (typed, high-performance communication)
-   **Asynchronous:** Kafka (event-driven Saga pattern)

Each service has its **own MongoDB instance** → true data isolation.

------------------------------------------------------------------------

## Services

  ----------------------------------------------------------------------------------
  Service Name      Responsibility                         gRPC     Mongo Kafka
                                                           Port      Port 
  ----------------- ---------------------------------- -------- --------- ----------
  user-service      Registration, Login, JWT Auth         50051     27017 No

  product-service   Product Catalog, Inventory            50052     27018 Consumer
                    Management                                            

  order-service     Order Creation & Orchestration        50053     27019 Producer

  payment-service   Simulated Payment Processing          50054     27020 No
  ----------------------------------------------------------------------------------

------------------------------------------------------------------------

## Project Structure

    ecommerce-microservices/
    ├── proto/                      # Shared .proto files + generated code
    │   ├── user.proto
    │   ├── product.proto
    │   ├── order.proto
    │   └── payment.proto
    ├── user-service/
    │   ├── models/
    │   ├── server.js               # gRPC server
    │   └── Dockerfile
    ├── product-service/
    │   ├── models/
    │   ├── kafka/consumer.js
    │   ├── server.js
    │   └── Dockerfile
    ├── order-service/
    │   ├── models/
    │   ├── clients/                # gRPC clients
    │   ├── kafka/producer.js
    │   ├── server.js
    │   └── Dockerfile
    ├── payment-service/
    │   ├── server.js
    │   └── Dockerfile
    ├── docker-compose.yml
    └── README.md

------------------------------------------------------------------------

## Prerequisites

-   Node.js v20+
-   Docker & Docker Compose
-   npm

------------------------------------------------------------------------

## Setup & Running

### 1. Clone Repository

``` bash
git clone <your-repo>
cd ecommerce-microservices
```

### 2. Generate gRPC Code (One-Time)

``` bash
npx grpc_tools_node_protoc   --js_out=import_style=commonjs,binary:./proto   --grpc_out=grpc_js:./proto   --proto_path=./proto   ./proto/*.proto
```

Copy generated files into each service:

``` bash
for service in user-service product-service order-service payment-service; do
  mkdir -p $service/proto
  cp proto/*.proto proto/*_pb.js proto/*_grpc_pb.js $service/proto/
done
```

### 3. Environment Variables

Each service uses a `.env` file.

Example (`order-service/.env`):

    MONGO_URI=mongodb://mongo-order:27017/orderdb

Docker service names are used for MongoDB hosts.

### 4. Start the Stack

``` bash
docker-compose down -v   # Optional clean start
docker-compose up --build -d
```

Wait until services are healthy:

``` bash
docker-compose ps
```

### 5. View Logs

``` bash
docker-compose logs -f order-service product-service
```

------------------------------------------------------------------------

## Testing the Flow

1.  Add a product (Product Service gRPC)
2.  Register/Login user (User Service)
3.  Create order (Order Service)
4.  Payment succeeds
5.  Inventory update event published to Kafka
6.  Product Service consumes event and deducts stock

✅ **Success:** Inventory is reduced in Product DB.

Tools: - BloomRPC - grpcurl

------------------------------------------------------------------------

## Event-Driven Saga Pattern

-   Order creation via synchronous gRPC calls
-   Payment success triggers Kafka event
-   Product Service deducts inventory asynchronously
-   Kafka ensures resilience if services are temporarily down

------------------------------------------------------------------------

## Future Improvements

-   API Gateway (Nginx / Envoy / Express Gateway)
-   JWT middleware for gRPC
-   Redis caching
-   Elasticsearch product search
-   Circuit breakers & retries
-   Monitoring (Prometheus + Grafana)
-   Kubernetes deployment
-   Compensation events (refunds)

------------------------------------------------------------------------

## Learning Outcomes

By completing this project, you will master:

-   Microservices architecture & boundaries
-   gRPC vs REST trade-offs
-   Protocol Buffers (contract-first design)
-   Event-driven architecture with Kafka
-   Saga pattern for distributed transactions
-   Polyglot persistence
-   Docker Compose orchestration
-   Resilient service communication

------------------------------------------------------------------------

**Happy Coding! 🚀**\
Built with ❤️ for learning advanced backend architecture\
**December 2025**