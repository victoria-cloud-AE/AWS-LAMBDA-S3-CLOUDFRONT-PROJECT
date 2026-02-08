# AWS Deployment Guide - TickKet

Complete guide for deploying the TickKet Next.js application to AWS using Lambda, S3, and CloudFront.

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Architecture Overview](#architecture-overview)
3. [Build Process](#build-process)
4. [AWS Lambda Setup](#aws-lambda-setup)
5. [S3 Bucket Configuration](#s3-bucket-configuration)
6. [CloudFront Distribution](#cloudfront-distribution)
7. [Custom Domain & SSL](#custom-domain--ssl)
8. [Environment Variables](#environment-variables)
9. [Deployment Verification](#deployment-verification)
10. [Cost Estimation](#cost-estimation)
11. [Monitoring & Alerts](#monitoring--alerts)
12. [Troubleshooting](#troubleshooting)

## Prerequisites

### Required Tools

- **Node.js**: 18.x or 20.x installed
- **npm**: 9.x or higher
- **AWS Account**: With administrative access
- **AWS CLI** (optional): For command-line deployment
- **Git**: For version control
- **WSL or Linux**: For OpenNext build (Windows users)

### AWS Services Required

- AWS Lambda
- Amazon S3
- Amazon CloudFront
- AWS Certificate Manager (ACM)
- Amazon Route 53 (optional, for DNS)

### Estimated Setup Time

- First-time deployment: 60-90 minutes
- Subsequent deployments: 10-15 minutes

## Architecture Overview

```
┌──────────────────────────────────────────────────────────┐
│                    Client Browser                        │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│              Custom Domain (Namecheap DNS)               │
│              tickket.yourdomain.com                      │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│                 Amazon CloudFront (CDN)                  │
│  • Global edge locations                                │
│  • SSL/TLS termination (ACM Certificate)                │
│  • Path-based routing                                   │
└─────────┬────────────────────────────┬───────────────────┘
          │                            │
          │ /_next/*                   │ /*
          │ /assets/*                  │ (dynamic)
          ▼                            ▼
┌─────────────────────┐    ┌──────────────────────────────┐
│   Amazon S3 Bucket  │    │      AWS Lambda Function     │
│                     │    │                              │
│  • Static assets    │    │  • Server-side rendering     │
│  • CSS/JS bundles   │    │  • API routes                │
│  • Images           │    │  • Dynamic pages             │
│  • Public files     │    │  • Next.js runtime           │
└─────────────────────┘    └──────────────────────────────┘
```

### Traffic Flow

1. **User Request** → Custom domain (tickket.yourdomain.com)
2. **DNS Resolution** → CloudFront distribution
3. **CloudFront Routing**:
   - Static paths (`/_next/*`, `/assets/*`) → S3
   - Dynamic paths (`/*`) → Lambda
4. **Response** → Cached at edge location → User

## Build Process

### Step 1: Prepare Your Environment

**For Windows Users** - Install WSL:

```bash
# Install Ubuntu on WSL
wsl --install -d Ubuntu

# Verify installation
wsl --version
```

**For All Users** - Install Node.js in WSL/Linux:

```bash
# Install nvm (Node Version Manager)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

# Reload shell
source ~/.bashrc

# Install Node.js LTS
nvm install --lts
nvm use --lts

# Verify installation
node --version  # Should show v18.x or v20.x
npm --version
```

### Step 2: Clean Build

```bash
# Navigate to project (in WSL/Linux)
cd /mnt/c/Users/YourUsername/TickKet  # Windows path in WSL
# OR
cd ~/TickKet  # Linux/Mac path

# Clean previous builds
rm -rf .next .open-next node_modules

# Install dependencies
npm install
```

### Step 3: Build with OpenNext

```bash
# Set environment variables for temp directories
export TMPDIR=/tmp
export TEMP=/tmp
export TMP=/tmp

# Build Next.js application
npm run build

# Convert to AWS Lambda format
npx @opennextjs/aws build
```

**Expected Output:**
```
✓ Compiled successfully
✓ Finished TypeScript
✓ Collecting page data
✓ Generating static pages
✓ Finalizing page optimization

OpenNext build complete.
```

### Step 4: Verify Build Output

```bash
# Check build structure
ls -la .open-next/

# Expected structure:
# .open-next/
# ├── server-functions/default/  (Lambda function code)
# ├── assets/                    (S3 static files)
# ├── cache/                     (ISR cache - optional)
# ├── image-optimization-function/
# ├── revalidation-function/
# └── warmer-function/
```

### Step 5: Create Lambda Deployment Package

```bash
# Navigate to server function directory
cd .open-next/server-functions/default

# Verify contents
ls -la
# Should see: index.mjs, package.json, .next/, node_modules/, etc.

# Create zip file (files at root of zip)
zip -r ../../lambda-function.zip .

# Go back to project root
cd ../../..

# Verify zip was created
ls -lh .open-next/lambda-function.zip
# Should show file size (typically 5-15 MB)
```

**Critical**: Files must be at the **root** of the zip, not in a subfolder.

## AWS Lambda Setup

### Step 1: Create Lambda Function

1. Go to **AWS Lambda Console** → Click **"Create function"**

2. **Basic information**:
   - **Function name**: `tickket-server` (or your preferred name)
   - **Runtime**: Node.js 20.x (or 18.x)
   - **Architecture**: x86_64
   - **Permissions**: Create new role with basic Lambda permissions

3. Click **"Create function"**

### Step 2: Upload Function Code

**Method 1: Direct Upload (if < 50MB)**

1. In Lambda function page, click **"Code"** tab
2. Click **"Upload from"** → **".zip file"**
3. Select `lambda-function.zip` from `.open-next/` folder
4. Click **"Save"**
5. Wait for upload to complete

**Method 2: Upload via S3 (if > 50MB)**

```bash
# Upload to S3
aws s3 cp .open-next/lambda-function.zip s3://your-deployment-bucket/

# Update Lambda from S3
aws lambda update-function-code \
  --function-name tickket-server \
  --s3-bucket your-deployment-bucket \
  --s3-key lambda-function.zip
```

### Step 3: Configure Lambda Settings

1. Go to **Configuration** → **General configuration** → **Edit**

2. Set the following:
   - **Memory**: 1024 MB (minimum recommended for Next.js)
   - **Timeout**: 30 seconds
   - **Ephemeral storage**: 512 MB (default)

3. Click **"Save"**

### Step 4: Configure Handler

1. Go to **Code** tab
2. Scroll to **Runtime settings** → Click **"Edit"**
3. **Handler**: `index.handler`
4. Click **"Save"**

### Step 5: Create Function URL

1. Go to **Configuration** → **Function URL** → **"Create function URL"**

2. Configure:
   - **Auth type**: NONE (for public access)
   - **Invoke mode**: BUFFERED (default)
   - **CORS**: Configure if needed

3. Click **"Save"**

4. **Copy the Function URL** (e.g., `https://abc123.lambda-url.us-east-1.on.aws`)

### Step 6: Test Lambda Function

**Option 1: Browser Test**

Visit the Function URL in your browser. You should see your homepage (without CSS/JS which are still on S3).

**Option 2: Test Event**

1. Click **"Test"** tab
2. **Event name**: test-event
3. **Event JSON**:

```json
{
  "version": "2.0",
  "routeKey": "$default",
  "rawPath": "/",
  "rawQueryString": "",
  "headers": {
    "accept": "text/html",
    "host": "example.com"
  },
  "requestContext": {
    "http": {
      "method": "GET",
      "path": "/",
      "protocol": "HTTP/1.1",
      "sourceIp": "1.2.3.4",
      "userAgent": "Mozilla/5.0"
    }
  },
  "isBase64Encoded": false
}
```

4. Click **"Test"**
5. Check response for HTML output

## S3 Bucket Configuration

### Step 1: Create S3 Bucket

1. Go to **Amazon S3 Console** → **"Create bucket"**

2. **Bucket settings**:
   - **Bucket name**: `tickket-static-assets` (must be globally unique)
   - **Region**: Same as Lambda (e.g., us-east-1)
   - **Block Public Access**: Keep enabled (CloudFront will access via OAC)
   - **Versioning**: Optional (recommended for rollback capability)
   - **Encryption**: SSE-S3 (default)

3. Click **"Create bucket"**

### Step 2: Upload Static Assets

**Method 1: AWS Console**

1. Open your S3 bucket
2. Click **"Upload"**
3. Navigate to `TickKet/.open-next/assets/` on your computer
4. Drag and drop **all contents** (including `_next/` folder and root files)
5. Click **"Upload"**

**Method 2: AWS CLI**

```bash
# From project root
cd .open-next/assets

# Sync to S3 (preserves folder structure)
aws s3 sync . s3://tickket-static-assets/ --recursive

# Verify upload
aws s3 ls s3://tickket-static-assets/ --recursive
```

### Step 3: Verify S3 Structure

Your bucket should look like:

```
s3://tickket-static-assets/
├── _next/
│   └── static/
│       └── ... (Next.js build files)
├── BUILD_ID
├── favicon.ico
├── file.svg
├── globe.svg
├── next.svg
├── vercel.svg
└── window.svg
```

### Step 4: Configure Bucket Policy (Later)

Don't configure bucket policy yet - CloudFront OAC will provide it automatically.

## CloudFront Distribution

### Step 1: Create Distribution

1. Go to **CloudFront Console** → **"Create distribution"**

2. **Origin settings**:
   - **Origin domain**: Your Lambda Function URL (without `https://`)
     - Example: `abc123.lambda-url.us-east-1.on.aws`
   - **Protocol**: HTTPS only
   - **Name**: Auto-filled (e.g., `lambda-origin`)

3. **Default cache behavior**:
   - **Viewer protocol policy**: Redirect HTTP to HTTPS
   - **Allowed HTTP methods**: GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE
   - **Cache policy**: CachingDisabled
   - **Origin request policy**: AllViewer
   - **Response headers policy**: None
   - **Compress objects automatically**: Yes

4. **Settings**:
   - **Price class**: Use all edge locations (or choose based on budget)
   - **Alternate domain names (CNAMEs)**: Leave blank for now
   - **Custom SSL certificate**: Leave blank for now

5. Click **"Create distribution"**

6. **Wait 5-15 minutes** for deployment (Status: Deploying → Deployed)

7. **Copy CloudFront domain** (e.g., `d1234abcdef.cloudfront.net`)

### Step 2: Add S3 Origin

1. Go to your distribution → **Origins** tab
2. Click **"Create origin"**

3. **Origin settings**:
   - **Origin domain**: Select your S3 bucket from dropdown
     - `tickket-static-assets.s3.amazonaws.com`
   - **Origin path**: Leave blank
   - **Name**: Auto-filled
   - **Origin access**: Origin access control settings (recommended)
   - Click **"Create new OAC"**
     - Use default settings
     - Click **"Create"**

4. Click **"Create origin"**

5. **IMPORTANT**: Copy the bucket policy CloudFront shows

### Step 3: Update S3 Bucket Policy

1. Go to **S3 Console** → Your bucket → **Permissions** tab
2. Scroll to **Bucket policy** → Click **"Edit"**
3. Paste the policy CloudFront provided
4. Click **"Save changes"**

**Example policy:**
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "AllowCloudFrontServicePrincipal",
    "Effect": "Allow",
    "Principal": {
      "Service": "cloudfront.amazonaws.com"
    },
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::tickket-static-assets/*",
    "Condition": {
      "StringEquals": {
        "AWS:SourceArn": "arn:aws:cloudfront::123456789012:distribution/ABCDEFG"
      }
    }
  }]
}
```

### Step 4: Create Behavior for `/_next/*`

1. Go to **Behaviors** tab → **"Create behavior"**

2. **Behavior settings**:
   - **Path pattern**: `/_next/*`
   - **Origin**: Select S3 bucket
   - **Viewer protocol policy**: Redirect HTTP to HTTPS
   - **Allowed HTTP methods**: GET, HEAD, OPTIONS
   - **Cache policy**: CachingOptimized
   - **Origin request policy**: None
   - **Response headers policy**: None
   - **Compress objects automatically**: Yes

3. Click **"Create behavior"**

### Step 5: Verify Behavior Priority

Go to **Behaviors** tab and ensure order:

```
Priority | Path Pattern    | Origin
---------|-----------------|--------
0        | /_next/*        | S3
1        | Default (*)     | Lambda
```

If order is wrong, select behavior and click **"Move up/down"**

### Step 6: Test CloudFront Distribution

Visit: `https://d1234abcdef.cloudfront.net`

- Homepage should load with full styling
- Check browser DevTools → Network tab
- `/_next/*` files should come from CloudFront
- Pages should render correctly

## Custom Domain & SSL

### Step 1: Request SSL Certificate (ACM)

**CRITICAL**: Certificate MUST be in **us-east-1** region for CloudFront!

1. Go to **AWS Certificate Manager** → **Switch to us-east-1**

2. Click **"Request certificate"** → **"Request a public certificate"**

3. **Domain names**:
   - Add: `tickket.yourdomain.com`
   - Optionally add: `*.yourdomain.com` (wildcard)

4. **Validation method**: DNS validation (recommended)

5. Click **"Request"**

### Step 2: Validate Domain

1. Click on your certificate (Status: Pending validation)

2. Expand domain name → Copy **CNAME name** and **CNAME value**

3. Go to **Namecheap** (or your DNS provider):
   - Domain List → Manage → **Advanced DNS**
   - Click **"Add New Record"**

4. **Add CNAME record**:
   - **Type**: CNAME Record
   - **Host**: Copy from ACM (remove your domain suffix)
     - Example: If ACM shows `_abc123.tickket.yourdomain.com`, enter `_abc123.tickket`
   - **Value**: Copy CNAME value from ACM
     - Example: `_xyz789.acm-validations.aws.`
   - **TTL**: Automatic

5. Click **"Save"**

6. **Wait 5-30 minutes** for validation

7. ACM status will change to **"Issued"**

### Step 3: Add Custom Domain to CloudFront

1. Go to CloudFront distribution → **General** tab → **Edit**

2. **Alternate domain names (CNAMEs)**:
   - Add: `tickket.yourdomain.com`

3. **Custom SSL certificate**:
   - Select your ACM certificate from dropdown

4. Click **"Save changes"**

5. Wait for distribution to redeploy (5-10 minutes)

### Step 4: Point Domain to CloudFront

1. Go to **Namecheap** → Domain → **Advanced DNS**

2. **Add CNAME record**:
   - **Type**: CNAME Record
   - **Host**: `tickket` (or your subdomain)
   - **Value**: Your CloudFront domain
     - Example: `d1234abcdef.cloudfront.net`
   - **TTL**: Automatic

3. Click **"Save"**

### Step 5: Test Custom Domain

Wait 10-30 minutes for DNS propagation, then visit:

```
https://tickket.yourdomain.com
```

Your app should load with SSL!

**Verify SSL**:
- Click padlock in browser
- Certificate should show as valid
- Issued by Amazon

## Environment Variables

### Lambda Environment Variables

1. Go to **Lambda function** → **Configuration** → **Environment variables**

2. Click **"Edit"** → **"Add environment variable"**

3. Add required variables:

```
# Reown Project ID (get from https://cloud.reown.com)
NEXT_PUBLIC_PROJECT_ID=your_project_id_here

# Supabase (if using)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Click **"Save"**

### Security Best Practices

- **Never commit** sensitive keys to Git
- Use **AWS Secrets Manager** for sensitive data
- Rotate credentials regularly
- Use different values for dev/staging/production

## Deployment Verification

### Checklist

- [ ] Lambda function responds successfully
- [ ] CloudFront distribution is deployed
- [ ] S3 assets are accessible via CloudFront
- [ ] Custom domain resolves correctly
- [ ] SSL certificate is valid and active
- [ ] All pages load correctly
- [ ] Static assets (CSS/JS) load from S3
- [ ] Dynamic routes work via Lambda
- [ ] API routes function correctly
- [ ] No console errors in browser
- [ ] Mobile responsiveness works

### Testing Scenarios

**1. Static Asset Loading**
```bash
# Test Next.js chunk loading
curl -I https://tickket.yourdomain.com/_next/static/chunks/main.js

# Should return 200 OK from CloudFront/S3
```

**2. Dynamic Page Rendering**
```bash
# Test server-side rendering
curl https://tickket.yourdomain.com/events

# Should return HTML with content
```

**3. API Endpoint Testing**
```bash
# Test API route
curl https://tickket.yourdomain.com/api/your-endpoint

# Should return JSON response
```

## Cost Estimation

### Monthly Cost Breakdown

| Service | Light Traffic | Medium Traffic | High Traffic |
|---------|--------------|----------------|--------------|
| **Lambda** | $0-2 | $5-15 | $20-50 |
| **CloudFront** | $0-3 | $10-30 | $50-150 |
| **S3** | $1-2 | $3-5 | $10-20 |
| **Route 53** | N/A* | N/A* | N/A* |
| **ACM** | FREE | FREE | FREE |
| **TOTAL** | **$1-7** | **$18-50** | **$80-220** |

*Using Namecheap DNS instead of Route 53

### Traffic Assumptions

- **Light**: <10K requests/month, <10GB transfer
- **Medium**: 100K requests/month, 100GB transfer
- **High**: 1M requests/month, 1TB transfer

### AWS Free Tier (First 12 Months)

- **Lambda**: 1M requests + 400K GB-seconds FREE/month
- **CloudFront**: 1TB transfer + 10M requests FREE/month
- **S3**: 5GB storage + 20K GET requests FREE/month

**With Free Tier**: Expect $0-5/month for light traffic

### Cost Optimization Tips

1. **Enable CloudFront compression** (reduces data transfer)
2. **Set appropriate cache TTLs** (reduces origin requests)
3. **Use Lambda reserved concurrency** (for cost predictability)
4. **Monitor CloudWatch metrics** (identify optimization opportunities)
5. **Clean up old Lambda versions** (reduces storage costs)

## Monitoring & Alerts

### CloudWatch Logs

**Lambda Logs**: `/aws/lambda/tickket-server`

**Access logs**:
1. Lambda → Monitor → View CloudWatch logs
2. Filter by error level, time range, keywords

### Key Metrics to Monitor

**Lambda Metrics**:
- Invocations
- Duration
- Errors
- Throttles
- Concurrent executions

**CloudFront Metrics**:
- Requests
- Bytes downloaded
- 4xx/5xx error rate
- Cache hit rate

**S3 Metrics**:
- Number of requests
- Bytes downloaded
- 4xx/5xx errors

### Setting Up Billing Alerts

1. Go to **AWS Billing Console** → **Budgets**

2. Click **"Create budget"**

3. **Budget setup**:
   - **Budget type**: Cost budget
   - **Budget name**: Monthly-Budget
   - **Period**: Monthly
   - **Budgeted amount**: $20 (or your threshold)

4. **Alert threshold**:
   - Threshold: 80% of budgeted amount
   - Email: your-email@example.com

5. Click **"Create budget"**

### CloudWatch Alarms

**Lambda Error Rate Alarm**:

1. Go to **CloudWatch** → **Alarms** → **Create alarm**

2. **Metric**: Lambda → Function name → Errors

3. **Conditions**:
   - Threshold type: Static
   - Greater than: 10
   - Datapoints: 2 out of 5

4. **Notification**: Create SNS topic → Add email

5. Click **"Create alarm"**

## Troubleshooting

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for detailed solutions.

### Quick Fixes

**Lambda timeout errors**:
```
Solution: Increase timeout to 30 seconds and memory to 1024 MB
```

**CloudFront 502/504 errors**:
```
Check CloudWatch logs for Lambda errors
Verify Lambda execution role permissions
```

**Static assets not loading**:
```
Verify S3 bucket policy is correct
Check CloudFront behavior path patterns
Clear CloudFront cache
```

**SSL certificate issues**:
```
Ensure certificate is in us-east-1 region
Verify DNS validation is complete
Check CNAME is pointing to CloudFront
```

## Next Steps

1. **Set up CI/CD**: Automate deployments with GitHub Actions
2. **Add monitoring**: Set up advanced CloudWatch dashboards
3. **Implement caching**: Configure ISR for dynamic pages
4. **Add database**: Connect to RDS or DynamoDB
5. **Configure WAF**: Add AWS WAF for security

---

**Need help?** See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) or open an issue on GitHub.