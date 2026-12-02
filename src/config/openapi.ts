const responseEnvelope = {
  type: "object",
  properties: {
    success: { type: "boolean", example: true },
    data: {},
  },
  required: ["success", "data"],
};

const errorEnvelope = {
  type: "object",
  properties: {
    success: { type: "boolean", example: false },
    error: {
      type: "object",
      properties: {
        code: { type: "string" },
        message: { type: "string" },
      },
      required: ["code", "message"],
    },
  },
  required: ["success", "error"],
};

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Real Estate Listing API",
    version: "1.0.0",
    description:
      "Property listings, development projects, contact messages, authentication, enquiries, and image management.",
  },
  servers: [{ url: "/api/v1" }],
  tags: [
    { name: "Health" },
    { name: "Authentication" },
    { name: "Properties" },
    { name: "Wishlist" },
    { name: "Inquiries" },
    { name: "Projects" },
    { name: "Contact messages" },
    { name: "Hero content" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas: {
      SuccessResponse: responseEnvelope,
      ErrorResponse: errorEnvelope,
      PropertyInput: {
        type: "object",
        required: [
          "title",
          "description",
          "propertyType",
          "city",
          "locality",
          "area",
        ],
        properties: {
          title: { type: "string", minLength: 4, maxLength: 180 },
          description: { type: "string", minLength: 20 },
          propertyType: {
            type: "string",
            enum: ["VILLA", "APARTMENT", "HOUSE", "COMMERCIAL", "LAND"],
          },
          price: { type: "number", nullable: true },
          currency: { type: "string", example: "INR" },
          city: { type: "string" },
          locality: { type: "string" },
          bedrooms: {
            type: "integer",
            minimum: 0,
            description: "Required except for LAND listings, which default to 0.",
          },
          bathrooms: { type: "integer", nullable: true },
          area: { type: "number", minimum: 0, exclusiveMinimum: true },
          areaUnit: { type: "string", example: "sq.ft." },
          areaDescription: { type: "string", nullable: true },
          features: { type: "array", items: { type: "string" } },
          label: { type: "string", nullable: true },
        },
      },
      InquiryInput: {
        type: "object",
        required: ["fullName", "email", "message"],
        properties: {
          fullName: { type: "string", minLength: 2, maxLength: 120 },
          email: { type: "string", format: "email" },
          phone: { type: "string", maxLength: 32 },
          message: { type: "string", minLength: 10, maxLength: 4000 },
        },
      },
      ProjectInput: {
        type: "object",
        required: ["name", "place", "status", "type", "image"],
        properties: {
          name: { type: "string", minLength: 2, maxLength: 120 },
          place: { type: "string", minLength: 2, maxLength: 180 },
          status: { type: "string", minLength: 2, maxLength: 80 },
          type: { type: "string", minLength: 2, maxLength: 100 },
          image: { type: "string", format: "uri", maxLength: 2048 },
        },
      },
      ProjectUpdate: {
        type: "object",
        minProperties: 1,
        properties: {
          name: { type: "string", minLength: 2, maxLength: 120 },
          place: { type: "string", minLength: 2, maxLength: 180 },
          status: { type: "string", minLength: 2, maxLength: 80 },
          type: { type: "string", minLength: 2, maxLength: 100 },
          image: { type: "string", format: "uri", maxLength: 2048 },
        },
      },
      ContactMessageInput: {
        type: "object",
        required: ["fullName", "email", "interest", "message"],
        properties: {
          fullName: { type: "string", minLength: 2, maxLength: 120 },
          email: { type: "string", format: "email", maxLength: 320 },
          interest: { type: "string", minLength: 2, maxLength: 80 },
          message: { type: "string", minLength: 10, maxLength: 4000 },
        },
      },
      PropertyUpdate: {
        type: "object",
        minProperties: 1,
        properties: {
          title: { type: "string", minLength: 4, maxLength: 180 },
          description: { type: "string", minLength: 20 },
          propertyType: {
            type: "string",
            enum: ["VILLA", "APARTMENT", "HOUSE", "COMMERCIAL", "LAND"],
          },
          price: { type: "number", nullable: true },
          currency: { type: "string", example: "INR" },
          city: { type: "string" },
          locality: { type: "string" },
          bedrooms: { type: "integer", minimum: 0 },
          bathrooms: { type: "integer", nullable: true },
          area: { type: "number", minimum: 0, exclusiveMinimum: true },
          areaUnit: { type: "string" },
          areaDescription: { type: "string", nullable: true },
          features: { type: "array", items: { type: "string" } },
          label: { type: "string", nullable: true },
          status: {
            type: "string",
            enum: ["DRAFT", "PUBLISHED", "SOLD", "RENTED"],
          },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Check API and database availability",
        responses: {
          "200": { description: "API and database are available." },
          "500": { description: "Database is unavailable." },
        },
      },
    },
    "/auth/register": {
      post: {
        tags: ["Authentication"],
        summary: "Register a user account",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string" },
                  email: { type: "string", format: "email" },
                  password: { type: "string", minLength: 12, maxLength: 72 },
                  phone: { type: "string" },
                },
              },
            },
          },
        },
        responses: { "201": { description: "Account created." }, "409": { description: "Email already registered." } },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Authentication"],
        summary: "Log in and receive an access token",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email" },
                  password: { type: "string" },
                },
              },
            },
          },
        },
        responses: { "200": { description: "Login successful." }, "401": { description: "Invalid credentials." } },
      },
    },
    "/auth/refresh": {
      post: {
        tags: ["Authentication"],
        summary: "Rotate the HTTP-only refresh cookie",
        responses: { "200": { description: "Access token refreshed." }, "401": { description: "Refresh token invalid or expired." } },
      },
    },
    "/auth/logout": {
      post: {
        tags: ["Authentication"],
        summary: "Revoke the current refresh token",
        responses: { "200": { description: "Logged out." } },
      },
    },
    "/auth/me": {
      get: {
        tags: ["Authentication"],
        summary: "Get the authenticated user",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Current user." }, "401": { description: "Authentication required." } },
      },
      patch: {
        tags: ["Authentication"],
        summary: "Update the authenticated user's profile",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                minProperties: 1,
                properties: {
                  name: { type: "string", minLength: 2, maxLength: 120 },
                  phone: { type: "string", nullable: true, maxLength: 32 },
                },
              },
            },
          },
        },
        responses: { "200": { description: "Profile updated." }, "401": { description: "Authentication required." } },
      },
    },
    "/wishlist": {
      get: {
        tags: ["Wishlist"],
        summary: "List the authenticated user's saved published properties",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Saved properties." }, "401": { description: "Authentication required." } },
      },
    },
    "/wishlist/{propertyId}": {
      post: {
        tags: ["Wishlist"],
        summary: "Save a published property",
        security: [{ bearerAuth: [] }],
        parameters: [{ in: "path", name: "propertyId", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "201": { description: "Property saved." }, "404": { description: "Property not found." } },
      },
      delete: {
        tags: ["Wishlist"],
        summary: "Remove a property from the wishlist",
        security: [{ bearerAuth: [] }],
        parameters: [{ in: "path", name: "propertyId", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Property removed." } },
      },
    },
    "/properties": {
      get: {
        tags: ["Properties"],
        summary: "Search and paginate published properties",
        parameters: [
          { in: "query", name: "city", schema: { type: "string" } },
          { in: "query", name: "location", schema: { type: "string" } },
          { in: "query", name: "minPrice", schema: { type: "number" } },
          { in: "query", name: "maxPrice", schema: { type: "number" } },
          { in: "query", name: "propertyType", schema: { type: "string" } },
          { in: "query", name: "bedrooms", schema: { type: "integer" } },
          { in: "query", name: "sort", schema: { type: "string", enum: ["newest", "oldest", "price_asc", "price_desc"] } },
          { in: "query", name: "limit", schema: { type: "integer", minimum: 1, maximum: 50 } },
          { in: "query", name: "cursor", schema: { type: "string", format: "uuid" } },
        ],
        responses: { "200": { description: "Property page." } },
      },
      post: {
        tags: ["Properties"],
        summary: "Create a property listing",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PropertyInput" },
            },
          },
        },
        responses: { "201": { description: "Property created." }, "403": { description: "Agent or administrator role required." } },
      },
    },
    "/properties/{id}": {
      get: {
        tags: ["Properties"],
        summary: "Get a published property",
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Property details." }, "404": { description: "Property not found." } },
      },
      patch: {
        tags: ["Properties"],
        summary: "Update an owned property",
        security: [{ bearerAuth: [] }],
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string", format: "uuid" } }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/PropertyUpdate" } } },
        },
        responses: { "200": { description: "Property updated." } },
      },
      delete: {
        tags: ["Properties"],
        summary: "Delete an owned property and its images",
        security: [{ bearerAuth: [] }],
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Property deleted." } },
      },
    },
    "/properties/{id}/similar": {
      get: {
        tags: ["Properties"],
        summary: "Find similar properties",
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Similar listings." } },
      },
    },
    "/properties/{id}/images": {
      post: {
        tags: ["Properties"],
        summary: "Upload property images",
        security: [{ bearerAuth: [] }],
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string", format: "uuid" } }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: { images: { type: "array", items: { type: "string", format: "binary" } } },
              },
            },
          },
        },
        responses: { "201": { description: "Images uploaded." }, "413": { description: "Image size limit exceeded." } },
      },
    },
    "/properties/{id}/images/{imageId}": {
      delete: {
        tags: ["Properties"],
        summary: "Delete a property image",
        security: [{ bearerAuth: [] }],
        parameters: [
          { in: "path", name: "id", required: true, schema: { type: "string", format: "uuid" } },
          { in: "path", name: "imageId", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: { "200": { description: "Image deleted." } },
      },
    },
    "/projects": {
      get: {
        tags: ["Projects"],
        summary: "List development projects",
        parameters: [
          { in: "query", name: "limit", schema: { type: "integer", minimum: 1, maximum: 50 } },
          { in: "query", name: "cursor", schema: { type: "string", format: "uuid" } },
        ],
        responses: { "200": { description: "Project page." } },
      },
      post: {
        tags: ["Projects"],
        summary: "Create a development project",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ProjectInput" },
            },
          },
        },
        responses: { "201": { description: "Project created." }, "403": { description: "Administrator role required." } },
      },
    },
    "/projects/{id}": {
      patch: {
        tags: ["Projects"],
        summary: "Update a development project",
        security: [{ bearerAuth: [] }],
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string", format: "uuid" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ProjectUpdate" },
            },
          },
        },
        responses: { "200": { description: "Project updated." }, "404": { description: "Project not found." } },
      },
      delete: {
        tags: ["Projects"],
        summary: "Delete a development project",
        security: [{ bearerAuth: [] }],
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Project deleted." }, "404": { description: "Project not found." } },
      },
    },
    "/contact-messages": {
      get: {
        tags: ["Contact messages"],
        summary: "List contact form messages",
        security: [{ bearerAuth: [] }],
        parameters: [
          { in: "query", name: "limit", schema: { type: "integer", minimum: 1, maximum: 50 } },
          { in: "query", name: "cursor", schema: { type: "string", format: "uuid" } },
        ],
        responses: { "200": { description: "Contact message page." }, "403": { description: "Administrator role required." } },
      },
      post: {
        tags: ["Contact messages"],
        summary: "Save a contact form message",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ContactMessageInput" },
            },
          },
          "/hero-content/{page}": {
            get: {
              tags: ["Hero content"],
              summary: "Get public hero content for a page",
              parameters: [
                {
                  in: "path",
                  name: "page",
                  required: true,
                  schema: {
                    type: "string",
                    enum: ["HOME", "ABOUT", "CONTACT", "PROJECTS", "PROPERTIES", "SERVICES"],
                  },
                },
              ],
              responses: { "200": { description: "Page hero content, ordered by position." } },
            },
          },
          "/hero-content/manage": {
            get: {
              tags: ["Hero content"],
              summary: "List all hero content for admin management",
              security: [{ bearerAuth: [] }],
              responses: {
                "200": { description: "Configured hero content." },
                "403": { description: "Administrator role required." },
              },
            },
          },
          "/hero-content": {
            post: {
              tags: ["Hero content"],
              summary: "Create a page hero or homepage slide",
              security: [{ bearerAuth: [] }],
              requestBody: {
                required: true,
                content: {
                  "application/json": {
                    schema: {
                      type: "object",
                      required: ["page", "position", "title", "description"],
                      properties: {
                        page: { type: "string", enum: ["HOME", "ABOUT", "CONTACT", "PROJECTS", "PROPERTIES", "SERVICES"] },
                        position: { type: "integer", minimum: 0, maximum: 999 },
                        eyebrow: { type: "string", maxLength: 80 },
                        searchTitle: { type: "string", maxLength: 80 },
                        title: { type: "string", minLength: 2, maxLength: 120 },
                        description: { type: "string", minLength: 2, maxLength: 500 },
                        imageUrl: { type: "string", format: "uri", maxLength: 2048 },
                      },
                    },
                  },
                  "multipart/form-data": {
                    schema: {
                      type: "object",
                      required: ["page", "position", "title", "description", "image"],
                      properties: {
                        page: { type: "string" },
                        position: { type: "integer" },
                        title: { type: "string", maxLength: 120 },
                        description: { type: "string", maxLength: 500 },
                        image: { type: "string", format: "binary" },
                      },
                    },
                  },
                },
              },
              responses: {
                "201": { description: "Hero content created." },
                "409": { description: "The page already has hero content or the slide order is taken." },
              },
            },
          },
          "/hero-content/{id}": {
            patch: {
              tags: ["Hero content"],
              summary: "Update hero text, image, order, or floating cards",
              security: [{ bearerAuth: [] }],
              parameters: [{ in: "path", name: "id", required: true, schema: { type: "string", format: "uuid" } }],
              requestBody: {
                required: true,
                content: {
                  "application/json": {
                    schema: {
                      type: "object",
                      properties: {
                        position: { type: "integer", minimum: 0, maximum: 999 },
                        eyebrow: { type: "string", maxLength: 80, nullable: true },
                        searchTitle: { type: "string", maxLength: 80, nullable: true },
                        title: { type: "string", minLength: 2, maxLength: 120 },
                        description: { type: "string", minLength: 2, maxLength: 500 },
                        imageUrl: { type: "string", format: "uri", maxLength: 2048 },
                        card1Title: { type: "string", maxLength: 80, nullable: true },
                        card1ImageUrl: { type: "string", format: "uri", maxLength: 2048, nullable: true },
                        card2Title: { type: "string", maxLength: 80, nullable: true },
                        card2ImageUrl: { type: "string", format: "uri", maxLength: 2048, nullable: true },
                      },
                    },
                  },
                  "multipart/form-data": {
                    schema: {
                      type: "object",
                      properties: {
                        position: { type: "integer", minimum: 0, maximum: 999 },
                        eyebrow: { type: "string", maxLength: 80 },
                        searchTitle: { type: "string", maxLength: 80 },
                        title: { type: "string", minLength: 2, maxLength: 120 },
                        description: { type: "string", minLength: 2, maxLength: 500 },
                        image: { type: "string", format: "binary" },
                      },
                    },
                  },
                },
              },
              responses: {
                "200": { description: "Hero content updated." },
                "404": { description: "Hero content not found." },
              },
            },
            delete: {
              tags: ["Hero content"],
              summary: "Delete a homepage slide",
              security: [{ bearerAuth: [] }],
              parameters: [{ in: "path", name: "id", required: true, schema: { type: "string", format: "uuid" } }],
              responses: {
                "200": { description: "Homepage slide deleted." },
                "400": { description: "A page hero or final homepage slide cannot be deleted." },
              },
            },
          },
        },
        responses: { "201": { description: "Message saved." } },
      },
    },
    "/properties/{propertyId}/inquiries": {
      post: {
        tags: ["Inquiries"],
        summary: "Submit an enquiry for a published property",
        parameters: [{ in: "path", name: "propertyId", required: true, schema: { type: "string", format: "uuid" } }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/InquiryInput" } } },
        },
        responses: { "201": { description: "Enquiry submitted." }, "409": { description: "Duplicate enquiry." } },
      },
    },
    "/inquiries": {
      get: {
        tags: ["Inquiries"],
        summary: "List enquiries belonging to the agent or administrator",
        security: [{ bearerAuth: [] }],
        responses: { "200": { description: "Enquiry page." }, "403": { description: "Agent or administrator role required." } },
      },
    },
    "/inquiries/{id}/status": {
      patch: {
        tags: ["Inquiries"],
        summary: "Update an enquiry status",
        security: [{ bearerAuth: [] }],
        parameters: [{ in: "path", name: "id", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Enquiry status updated." } },
      },
    },
  },
} as const;
