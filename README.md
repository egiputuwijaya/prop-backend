# Merchant Hub Backend API

Last modified: 6/05/2026

This project is the backend service for Merchant Hub, a platform designed to manage merchant registration, kiosk applications, user management, and administrative controls. Built with NestJS, this API provides a scalable, modular, and secure architecture for handling business processes between PUBLIC users, MERCHANTS, and ADMIN.

The system includes features such as:

Authentication & Role Management (ADMIN, MERCHANT, PUBLIC)
Merchant & Kiosk Application Workflow
File Upload (KTP, NIB, etc.)
Admin User Management (block/delete users)
Zone & Category Management

# Requirement

Before setting up the project, make sure your environment has:

- Node.js (v18 or higher recommended)
- npm or yarn
- PostgreSQL (v13 or higher)

# Outline

Outline

1. Clone the Project from GitHub repository
2. Installation
   A. Change Working Directory
   B. Install Dependencies
   C. Environment Configuration
   D. Database Setup
   E. Run the Application

---

### 1. Clone this repository (#outline)

To download the backend source code to your local machine:

To download the code from the repository to your local machine, use the following git clone command:

```
$ git clone https://github.com/aranustech/merchanthub-backend.git
```

This command will create a copy of the repository on your local machine, allowing you to access and modify the code.

### 2. Installation (#outline)

#### [A. Change Working Directory] (#outline)

Navigate into the project folder:

```
$ cd merchant-hub-backend
```

#### [B. Install Dependencies] (#outline)

Install all required dependencies:

```
$ npm install
```

or if you use yarn:

```
$ yarn install
```

#### [C. Environment Configuration] (#outline)

Copy the example environment file:

```
$ cp .env.example .env
```

Then configure your .env file:

##### AUTH

- JWT_SECRET=
- JWT_REFRESH_SECRET=
- JWT_TEMP_2FA=

##### PORT

PORT=3001

##### DATABASE

- DB_HOST=
- DB_PORT=
- DB_USERNAME=
- DB_PASSWORD=
- DB_NAME=

##### EMAIL

- EMAIL_HOST=
- EMAIL_PORT=
- EMAIL_USER=
- EMAIL_PASS=
- EMAIL_FROM=

NODE_ENV=development or production

##### CAPTCHA

- RECAPTCHA_SECRET=

#### [D. Database Setup] (#outline)

If you are using TypeORM synchronize (development only), ensure it is enabled in config.

(Optional) Seed data if available:

```
$ npm run seed:admin
```

#### [E. Run the Application] (#outline)

Start the development server:

```
$ npm run start:dev
```

For production:

```
$ npm run build
$ npm run start:prod
```

The API will be available at: http://localhost:3000

#### [E. API Documentation (Swagger)] (#outline)

API Documentation (Swagger)

Swagger is available at: http://localhost:3001/api#/

This allows you to test endpoints such as:

Auth (Login/Register)
Merchant Application
Kiosk Management
User Management (Admin)

### 3. Project Structure (#outline)

```
src/
│
├── auth/        # Authentication & authorization (Admin, Merchant, Public)
├── merchants/   # Merchant
├── kiosks/      # Kiosk management (Locations, Zone, Kios)
├── dashboard/   # Dashboard management (Admin, Merchant, Public)
├── common/      # Shared modules, guards, interceptors
├── ratings/     # Review and Rating (Public)
├── config/      # Environment & configuration
└── main.ts      # Entry point
```
