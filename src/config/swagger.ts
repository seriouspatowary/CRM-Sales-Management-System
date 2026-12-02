import swaggerJsdoc from "swagger-jsdoc";

export const swaggerSpec = swaggerJsdoc({
  failOnErrors: true,

  definition: {
    openapi: "3.0.3",

    info: {
      title: "CRM Sales Management API",
      version: "1.0.0",
      description:
        "API for managing leads, customers, deals and sales activities.",
    },

    servers: [
      {
        url: "/api",
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },

      schemas: {
        ErrorResponse: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: false,
            },
            message: {
              type: "string",
              example: "Resource not found",
            },
          },
        },
      },
    },
  },

  apis: ["./docs/*.yaml"],
});