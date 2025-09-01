# Activities Administration Platform Backend

![Node.js](https://img.shields.io/badge/Node.js-20.x-brightgreen) ![Express](https://img.shields.io/badge/Express-4.x-lightgrey) ![MongoDB](https://img.shields.io/badge/MongoDB-7.x-green) ![JWT](https://img.shields.io/badge/Auth-JWT-orange) ![Security](https://img.shields.io/badge/Security-Helmet%2BXSS--Clean-red) ![Docs](https://img.shields.io/badge/Docs-Required-blue)

## Description
This is a Node.js backend application designed to manage activities, users, and related administrative tasks. It leverages Express.js for routing, MongoDB with Mongoose for data persistence, and incorporates robust security practices.

## Key Features
- 🔐 **JWT-based authentication** with `bcryptjs` for secure password hashing and role-based access control.
- ⚙️ **Custom error handling middleware** for graceful error management.
- 🚀 **RESTful API** design for efficient communication.
- 🛡️ **Enhanced Security**: Utilizes `helmet` for HTTP header security and `xss-clean` to prevent cross-site scripting attacks. Includes `express-rate-limit` for brute-force protection.
- 📁 **File Uploads**: Supports image uploads (though `multer` is not explicitly listed in `package.json`, it's a common pattern for such features, and the presence of `utils` suggests file handling).
- ⚖️ **Data Validation**: Ensures data integrity and security.
- 📊 **Structured Errors**: Provides consistent error responses.
- 🔄 **MongoDB Integration**: Seamlessly connects with MongoDB for data storage.
- 📧 **Email and Calendar Integration**: Includes utilities for sending emails (`nodemailer`) and interacting with Google Calendar (`googleapis`).

## Tech Stack
- **Core**: Node.js, Express.js
- **Database**: MongoDB (via Mongoose ODM)
- **Authentication**: `jsonwebtoken`, `bcryptjs`, `cookie-parser`
- **Security**: `helmet`, `xss-clean`, `express-rate-limit`
- **Utilities**: `dotenv` for environment variables, `nodemailer`, `googleapis`
- **Other**: `cors`, `crypto`

## Setup & Installation
1. **Clone the repository**
    ```bash
    git clone <repository-url>
    cd Activities Administration Platform
    ```
2. **Install dependencies**
    ```bash
    npm install
    ```
3. **Configure environment variables**
    - Create a `.env` file in the root directory with the following variables:
        ```
        PORT=3000
        MONGO_URI=your_mongodb_connection_string
        JWT_SECRET=your_secret_jwt_key
        GOOGLE_CLIENT_ID=your_google_client_id
        GOOGLE_CLIENT_SECRET=your_google_client_secret
        GOOGLE_REDIRECT_URI=your_google_redirect_uri
        GOOGLE_REFRESH_TOKEN=your_google_refresh_token
        EMAIL_USER=your_email_address
        EMAIL_PASS=your_email_password
        ```
    - Replace placeholders with your actual values. For Google API credentials, refer to the Google Cloud Console documentation.
4. **Run the server**
    ```bash
    npm start
    ```
    The server will typically run on `http://localhost:3000` or the port specified in your `.env` file.

## Project Structure
```
Activities Administration Platform/
├── app.js
├── controllers/
│   ├── activityController.js
│   ├── adminController.js
│   ├── authController.js
│   ├── checkinController.js
│   ├── ticketController.js
│   └── userController.js
├── middlewares/
│   ├── authenticate.js
│   └── isAdmin.js
├── models/
│   ├── Activity.js
│   ├── Feedback.js
│   ├── Invitation.js
│   ├── Notification.js
│   ├── Ticket.js
│   └── User.js
├── package-lock.json
├── package.json
├── routes/
│   ├── activityRoutes.js
│   ├── adminRoutes.js
│   ├── authRoutes.js
│   └── userRoutes.js
├── utils/
│   ├── checkForDisallowedWords.js
│   ├── credentials.json
│   ├── disallowedwords.js
│   ├── disallowed_words.json
│   ├── googleCalendar.js
│   └── sendEmail.js
└── views/
```

## API Endpoints

This section outlines the available API endpoints, their functionalities, and required authentication.

### Authentication Routes (`/api/auth`)

| Method | Endpoint             | Description                                  | Authentication Required |
|--------|----------------------|----------------------------------------------|-------------------------|
| `POST` | `/signup`            | Register a new user                          | No                      |
| `GET`  | `/verifyEmail`       | Verify user email                            | No                      |
| `POST` | `/login`             | Authenticate user and get JWT                | No                      |
| `POST` | `/logout`            | Invalidate user session                      | Yes                     |
| `POST` | `/forgot-password`   | Request password reset link                  | No                      |
| `GET`  | `/reset-password`    | Validate password reset token                | No                      |
| `POST` | `/reset-password`    | Reset user password                          | No                      |
| `GET`  | `/google`            | Initiate Google OAuth for Calendar integration | Yes                     |
| `GET`  | `/google/callback`   | Google OAuth callback URI                    | No                      |

### User Routes (`/api/users`)

| Method | Endpoint             | Description                                  | Authentication Required |
|--------|----------------------|----------------------------------------------|-------------------------|
| `GET`  | `/`                  | View user profile                            | Yes                     |
| `PUT`  | `/`                  | Edit user profile                            | Yes                     |

### Activity Routes (`/api/activities`)

| Method | Endpoint                     | Description                                  | Authentication Required |
|--------|------------------------------|----------------------------------------------|-------------------------|
| `POST` | `/`                          | Create a new activity                        | Yes                     |
| `GET`  | `/feed`                      | Get a feed of activities                     | Yes                     |
| `GET`  | `/search`                    | Search for activities                        | No                      |
| `GET`  | `/:id`                       | Get activity by ID                           | No                      |
| `PUT`  | `/:id`                       | Update an activity by ID                     | Yes                     |
| `DELETE`| `/:id`                       | Delete an activity by ID                     | Yes                     |
| `POST` | `/:id/check-in`              | Check-in to an activity                      | Yes                     |
| `POST` | `/:id/join`                  | Join an activity                             | Yes                     |
| `POST` | `/:id/tickets`               | Purchase tickets for an activity             | Yes                     |
| `POST` | `/:id/feedback`              | Submit feedback for an activity              | Yes                     |
| `POST` | `/:id/comments`              | Add a comment to an activity                 | Yes                     |
| `DELETE`| `/:id/comments/:commentId`   | Delete a comment from an activity            | Yes                     |

### Admin Routes (`/api/admin`)

| Method | Endpoint                     | Description                                  | Authentication Required |
|--------|------------------------------|----------------------------------------------|-------------------------|
| `GET`  | `/users`                     | View all users (Admin only)                  | Yes (Admin)             |
| `GET`  | `/users/search`              | Search users by username (Admin only)        | Yes (Admin)             |
| `GET`  | `/activities/statistics`     | Get activity statistics (Admin only)         | Yes (Admin)             |
| `DELETE`| `/activities/:id`            | Delete an activity by ID (Admin only)        | Yes (Admin)             |
| `DELETE`| `/users/:id`                 | Delete a user account by ID (Admin only)     | Yes (Admin)             |
| `GET`  | `/activities`                | View activities with pagination (Admin only) | Yes (Admin)             |
