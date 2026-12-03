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
            description: "Enter your access token",
          },

          cookieAuth: {
            type: "apiKey",
            in: "cookie",
            name: "refreshToken",
            description: "HTTP-only refresh token cookie",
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
                example: "Authentication required",
              },
            },
          },

          ValidationErrorResponse: {
            type: "object",
            properties: {
              success: {
                type: "boolean",
                example: false,
              },
              message: {
                type: "string",
                example: "Validation failed",
              },
              errors: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    field: {
                      type: "string",
                      example: "email",
                    },
                    message: {
                      type: "string",
                      example: "Invalid email address",
                    },
                  },
                },
              },
            },
          },

          AuthenticatedUser: {
            type: "object",
            properties: {
              id: {
                type: "string",
                example: "675012345678901234567890",
              },
              name: {
                type: "string",
                example: "CRM Admin",
              },
              email: {
                type: "string",
                example: "admin@example.com",
              },
              phone: {
                type: "string",
                example: "9876543210",
              },
              roles: {
                type: "array",
                items: {
                  type: "string",
                },
                example: ["ADMIN"],
              },
              permissions: {
                type: "array",
                items: {
                  type: "string",
                },
                example: [
                  "users:create",
                  "users:read",
                  "leads:read",
                ],
              },
            },
          },
        },
      },
  },

  apis: ["./docs/*.yaml"],
});