# Testing with Postman

Import [restaurant-ordering-api.postman_collection.json](restaurant-ordering-api.postman_collection.json) into Postman. Start the API against a local test database with its migrations applied. Set the collection's `baseUrl` to the API origin and `frontendOrigin` to the server's `FRONTEND_URL`. Use `COOKIE_SECURE=false` for a local API over plain HTTP and leave Postman's cookie jar enabled.

## Run a workflow

1. Set the collection's `email` and `password` for a test account. For a new Restaurant Admin, send **POST /auth/register**, copy the emailed token to `verificationToken`, and send **POST /auth/verify-email**. In development without SMTP, the API logs the link.
2. Send **POST /auth/login**. The response script saves `accessToken` for bearer-auth requests. Postman keeps the refresh cookie. **POST /auth/refresh** updates the access token, and **POST /auth/logout** clears it from the collection.
3. For restaurant setup, send **GET /business-onboarding/current** to recover an existing draft. Then send **PUT /business-onboarding/{setupId}** to start or resume setup. The request generates a UUID if needed and stores the returned `businessId`. You can also create a business via **POST /businesses** or select an existing `businessId` from **GET /businesses**.
4. Create a menu category before adding a menu item. Create a custom role before issuing an invitation. Successful create requests save the new resource IDs for follow-up requests. Set `membershipId` from the list of members to target a test member.
5. For invitations, set `inviteeEmail` and copy the emailed token to `invitationToken`. Choose `accept-new` with `inviteePassword` for a new account, or sign in as the matching verified account before using `accept`. For password reset, copy the emailed token to `resetToken`, set `newPassword`, and use that password for subsequent logins.

Use the Test Results tab to see the expected HTTP status and any response checks. Run requests in workflow order. The collection also contains cleanup requests and operations that require an emailed token or browser OAuth sign-in, so running every request in sequence will require manual setup. Keep credentials and tokens in local values or Postman Vault.

## Keep the collection up to date

The collection comes from the same NestJS OpenAPI document as Swagger. After generating Prisma Client, run `pnpm postman:watch` while editing API routes to regenerate the collection as changes are saved. For a one-time refresh, run `pnpm postman:generate`. These commands require neither a running API nor a database connection.

Provide Swagger metadata for new request bodies, authentication and success statuses. Put workflow-specific examples or response-variable mappings in `scripts/generate-postman.ts`. Include the regenerated JSON with API changes. `pnpm postman:check` and `pnpm test` fail if the checked-in collection is stale. Reimport the updated file into Postman to use the latest requests.
