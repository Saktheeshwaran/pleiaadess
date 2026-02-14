# NewPleiadess Hosting Guide (AWS)

This guide details the step-by-step process to deploy the **NewPleiadess** application (FastAPI Backend + React Frontend + PostgreSQL) on Amazon Web Services (AWS).

## Prerequisites

1.  **AWS Account**: You need an active AWS account.
2.  **AWS CLI**: Installed and configured locally (`aws configure`).
3.  **EB CLI** (Elastic Beanstalk CLI): Installed (`pip install awsebcli`).
4.  **Boththe Backend and Frontend** code locally.

---

## Part 1: Database Setup (AWS RDS)

We will set up a PostgreSQL database using Amazon Relational Database Service (RDS).

1.  **Log in to AWS Console** and search for **RDS**.
2.  **Create Database**:
    *   Click **Create database**.
    *   Choose **Standard create**.
    *   **Engine**: PostgreSQL.
    *   **Templates**: Free tier (if eligible) or Dev/Test.
    *   **Settings**:
        *   **DB identifier**: `pleiadess-db` (or similar).
        *   **Master username**: `postgres`.
        *   **Master password**: Create a strong password (SAVE THIS!).
    *   **Connectivity**:
        *   **Public access**: Yes (for easier initial setup/debugging, though No is more secure for prod).
        *   **VPC Security Group**: Create new called `rds-launch-wizard`.
    *   **Additional Configuration**:
        *   **Initial database name**: `pleiadess` (Crucial!).
3.  **Click Create database**. Wait for it to become "Available".
4.  **Get Endpoint**: Once available, click the DB identifier and copy the **Endpoint** string (e.g., `pleiadess-db.xyz.us-east-1.rds.amazonaws.com`).

---

## Part 2: Backend Deployment (AWS Elastic Beanstalk)

We will deploy the FastAPI backend using Elastic Beanstalk.

1.  **Navigate to Backend Directory**:
    ```bash
    cd miai-main/backend
    ```

2.  **Initialize Elastic Beanstalk**:
    ```bash
    eb init
    ```
    *   **Region**: Select your region (e.g., `us-east-1`).
    *   **Application Name**: `pleiadess-backend`.
    *   **Platform**: `Python`.
    *   **Platform Branch**: `Python 3.11 running on 64bit Amazon Linux 2023`.
    *   **SSH**: Yes (optional, good for debugging).

3.  **Create Environment**:
    ```bash
    eb create pleiadess-backend-env
    ```
    *   This will take a few minutes. It uploads your code and provisions EC2 instances.

4.  **Set Environment Variables**:
    You need to tell the backend how to connect to the database.
    ```bash
    eb setenv DATABASE_URL="postgresql://postgres:YOUR_DB_PASSWORD@YOUR_DB_ENDPOINT:5432/pleiadess" SECRET_KEY="your-secret-key" ALGORITHM="HS256" ACCESS_TOKEN_EXPIRE_MINUTES=30
    ```
    *   Replace `YOUR_DB_PASSWORD` with the password from Part 1.
    *   Replace `YOUR_DB_ENDPOINT` with the endpoint from Part 1.

5.  **Open Application**:
    ```bash
    eb open
    ```
    *   This should open your backend URL in the browser. You might see a "Not Found" or API docs page (usually at `/docs`).
    *   **Copy this URL** (e.g., `http://pleiadess-backend-env.xyz.elasticbeanstalk.com`).

---

## Part 3: Frontend Deployment (AWS Amplify)

We will deploy the React (Vite) frontend using AWS Amplify.

1.  **Push Code to GitHub**: Ensure your latest code is pushed to your GitHub repository.

2.  **Log in to AWS Console** and search for **Amplify**.
3.  **Create New App**:
    *   Click **New app** -> **Host web app**.
    *   Select **GitHub**.
4.  **Authorize GitHub**: Allow AWS Amplify to access your repositories.
5.  **Select Repository**: Choose `NewPleiadess`.
6.  **Branch**: Select `main`.
7.  **Build Settings**:
    *   **Monorepo**: Enable "My app is a monorepo".
    *   **Root of app**: `miai-main/frontend`.
    *   **Build Settings**: The repository now includes an `amplify.yml` file at the root. Amplify should automatically detect this and pre-fill the build settings (Build command: `npm run build`, Output directory: `dist`).
    *   If it doesn't auto-detect, manually ensure settings match the `amplify.yml`.
8.  **Environment Variables**:
    *   Key: `VITE_API_URL`
    *   Value: The **Backend URL** from Part 2 (no trailing slash, e.g., `http://pleiadess-backend-env.xyz.elasticbeanstalk.com`).
9.  **Save and Deploy**: Click **Save and deploy**.

Amplify will pull your code, build it using the settings in `amplify.yml`, and deploy it. Once done, it will give you a public URL (e.g., `https://main.xyz.amplifyapp.com`).

---

## Part 4: Final Configuration (CORS)

If your frontend cannot talk to the backend, it's likely a CORS issue.

1.  **Update Backend Environment**:
    We need to tell the backend to allow requests from your new Frontend URL.
    ```bash
    cd miai-main/backend
    eb setenv ALLOWED_ORIGINS="http://localhost:5173,https://YOUR_AMPLIFY_APP_URL.amplifyapp.com"
    ```
    *   Replace `YOUR_AMPLIFY_APP_URL` with the actual URL from Part 3.

2.  **Redeploy Backend**:
    Elastic Beanstalk updates automatically after `setenv`, but to be sure:
    ```bash
    eb deploy
    ```

---

## Troubleshooting

-   **502 Bad Gateway**: Usually means the backend crashed. Check logs: `eb logs`.
-   **Database Errors**: Ensure the Security Group for RDS allows inbound traffic on port 5432 from anywhere (0.0.0.0/0) or specifically from your Elastic Beanstalk Security Group.
-   **Frontend "Network Error"**: Check the console (F12). Ensure `VITE_API_URL` is set correctly in Amplify and `ALLOWED_ORIGINS` includes the Amplify domain in the backend.
