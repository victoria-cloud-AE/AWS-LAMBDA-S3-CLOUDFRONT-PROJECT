# Troubleshooting Guide - TickKet

Common issues and solutions for deploying and running TickKet on AWS infrastructure.

## 📋 Table of Contents

1. [Build Issues](#build-issues)
2. [Lambda Deployment Issues](#lambda-deployment-issues)
3. [CloudFront Issues](#cloudfront-issues)
4. [S3 Issues](#s3-issues)
5. [SSL/Domain Issues](#ssldomain-issues)
6. [Runtime Errors](#runtime-errors)
7. [Performance Issues](#performance-issues)
8. [Debugging Tools](#debugging-tools)

---

## Build Issues

### OpenNext Build Fails with "ENOENT" Error

**Symptom:**
```
ERROR Error: ENOENT: no such file or directory, mkdtemp 'C:\Temp\...'
ERROR Could not install dependencies
```

**Cause:** OpenNext trying to use Windows temp directory in WSL/Git Bash

**Solution:**

```bash
# Set environment variables before building
export TMPDIR=/tmp
export TEMP=/tmp
export TMP=/tmp

# Then run build
npx @opennextjs/aws build
```

**Alternative:** Use WSL Ubuntu instead of Git Bash/MINGW64

---

### Node.js Not Found in WSL

**Symptom:**
```
Command 'node' not found, but can be installed with:
sudo apt install nodejs
```

**Cause:** Node.js not installed in WSL environment

**Solution:**

```bash
# Install nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

# Reload shell
source ~/.bashrc

# Install Node.js
nvm install --lts
nvm use --lts

# Verify
node --version
npm --version
```

---

### Build Completes but Missing Files

**Symptom:**
```bash
ls .open-next/server-functions/default
# Output: index.mjs package.json (missing .next/ and node_modules/)
```

**Cause:** Build failed silently or dependencies not installed

**Solution:**

```bash
# Clean everything
rm -rf .next .open-next node_modules

# Reinstall dependencies
npm install

# Rebuild
npm run build
npx @opennextjs/aws build

# Verify output
ls -la .open-next/server-functions/default
# Should see: .next/, node_modules/, index.mjs, package.json
```

---

### TypeScript Errors During Build

**Symptom:**
```
Type error: Cannot find module '...' or its type declarations
```

**Solution:**

```bash
# Install type definitions
npm install --save-dev @types/node @types/react @types/react-dom

# Check tsconfig.json
{
  "compilerOptions": {
    "strict": false,  // Temporarily disable for debugging
    "skipLibCheck": true
  }
}

# Rebuild
npm run build
```

---

## Lambda Deployment Issues

### "Cannot find module 'index'" Error

**Symptom:**
```json
{
  "errorType": "Runtime.ImportModuleError",
  "errorMessage": "Error: Cannot find module 'index'"
}
```

**Cause:** ZIP file structure is wrong - files are in a subfolder instead of at root

**Solution:**

```bash
# WRONG: Zipping the folder
cd .open-next/server-functions
zip -r function.zip default/  # ❌ Creates default/ inside zip

# CORRECT: Zipping from inside the folder
cd .open-next/server-functions/default
zip -r ../function.zip .  # ✅ Files at root of zip

# Verify structure
unzip -l ../function.zip | head -20
# Should show: index.mjs, package.json, .next/, etc. at root
```

**Also check:** Handler must be set to `index.handler` in Lambda configuration

---

### Lambda Timeout Error

**Symptom:**
```
Task timed out after 3.00 seconds
```

**CloudWatch Logs:**
```
REPORT RequestId: xxx Duration: 3000.00 ms Status: timeout
```

**Cause:** Default 3-second timeout is too short for Next.js cold starts

**Solution:**

1. Go to Lambda → **Configuration** → **General configuration** → **Edit**
2. Set **Timeout**: 30 seconds
3. Set **Memory**: 1024 MB (also helps with performance)
4. Click **Save**

---

### "Forbidden" Error on Function URL

**Symptom:**
```
Forbidden
```

**Cause:** Function URL auth type set to AWS_IAM instead of NONE

**Solution:**

1. Go to Lambda → **Configuration** → **Function URL**
2. **Auth type**: Change to **NONE**
3. Click **Save**
4. Test again

---

### "Internal Server Error" on Function URL

**Symptom:**
```
Internal Server Error
```

**Cause:** Runtime error in Lambda function

**Solution:**

1. Go to Lambda → **Monitor** → **View CloudWatch logs**
2. Click most recent log stream
3. Look for error messages:

**Common errors:**

**Missing environment variables:**
```javascript
// Add in Lambda Configuration → Environment variables
NODE_ENV=production
```

**Memory exhausted:**
```
Increase Memory to 1024 MB or 2048 MB
```

**Timeout during data fetch:**
```
Increase Timeout to 30 seconds
Check database connection
```

---

### Lambda Deployment Package Too Large

**Symptom:**
```
Deployment package size exceeds 50 MB limit
```

**Solution 1: Upload via S3**

```bash
# Upload to S3
aws s3 cp lambda-function.zip s3://your-deployment-bucket/

# Update Lambda from S3
aws lambda update-function-code \
  --function-name tickket-server \
  --s3-bucket your-deployment-bucket \
  --s3-key lambda-function.zip
```

**Solution 2: Use Lambda Layers**

```bash
# Create layer for node_modules
cd .open-next/server-functions/default
mkdir -p layer/nodejs
cp -r node_modules layer/nodejs/
cd layer
zip -r ../../dependencies-layer.zip .

# Upload layer
aws lambda publish-layer-version \
  --layer-name tickket-dependencies \
  --zip-file fileb://../../dependencies-layer.zip

# Remove node_modules from function zip
# Update Lambda to use layer
```

---

## CloudFront Issues

### CloudFront Returns 502/504 Errors

**Symptom:**
```
502 Bad Gateway
504 Gateway Timeout
```

**Cause:** Lambda function error or timeout

**Solution:**

1. **Check CloudWatch Logs** for Lambda errors
2. **Increase Lambda timeout** to 30 seconds
3. **Increase Lambda memory** to 1024 MB
4. **Verify origin configuration**:
   - Origin domain is correct Lambda Function URL
   - Protocol is HTTPS only

---

### Static Assets Not Loading (CSS/JS Missing)

**Symptom:**
- Homepage loads but no styling
- Browser console shows 404 for `/_next/static/*` files

**Cause:** CloudFront behavior not routing `/_next/*` to S3

**Solution:**

1. Go to CloudFront → **Behaviors**
2. **Create behavior**:
   - Path pattern: `/_next/*`
   - Origin: Select S3 bucket
   - Cache policy: CachingOptimized
   - Click **Create**
3. **Verify order**:
   ```
   Priority 0: /_next/*  → S3
   Priority 1: Default(*) → Lambda
   ```
4. Wait 5-10 minutes for deployment
5. **Clear CloudFront cache**:
   - Go to **Invalidations** → **Create invalidation**
   - Paths: `/*`
   - Click **Create**

---

### CloudFront Shows Old Version

**Symptom:**
Changes deployed to Lambda/S3 but old version still showing

**Cause:** CloudFront edge cache not invalidated

**Solution:**

```bash
# Get distribution ID
aws cloudfront list-distributions --query "DistributionList.Items[*].Id"

# Create invalidation
aws cloudfront create-invalidation \
  --distribution-id YOUR_DISTRIBUTION_ID \
  --paths "/*"
```

**Or via Console:**
1. CloudFront → Your distribution → **Invalidations**
2. **Create invalidation**
3. Object paths: `/*`
4. **Create**

**Wait 5-15 minutes** for invalidation to complete

---

### CloudFront Certificate Error

**Symptom:**
```
CloudFront wasn't able to connect to the origin
```

**Cause:** SSL/TLS configuration mismatch

**Solution:**

1. **Verify origin protocol**: Should be HTTPS only
2. **Check Lambda Function URL**: Must use HTTPS
3. **Update behavior**:
   - Viewer protocol policy: Redirect HTTP to HTTPS
   - Origin protocol policy: HTTPS only

---

## S3 Issues

### S3 Bucket Access Denied

**Symptom:**
```
<Error>
  <Code>AccessDenied</Code>
  <Message>Access Denied</Message>
</Error>
```

**Cause:** Missing or incorrect bucket policy for CloudFront

**Solution:**

1. Go to **CloudFront** → Your distribution → **Origins**
2. Select S3 origin → **Edit**
3. Note the policy shown (or copy it)
4. Go to **S3** → Your bucket → **Permissions**
5. **Bucket policy** → **Edit**
6. Paste the CloudFront-provided policy:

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
    "Resource": "arn:aws:s3:::your-bucket-name/*",
    "Condition": {
      "StringEquals": {
        "AWS:SourceArn": "arn:aws:cloudfront::ACCOUNT_ID:distribution/DISTRIBUTION_ID"
      }
    }
  }]
}
```

7. Click **Save changes**

---

### Assets Not Found in S3

**Symptom:**
```
404 Not Found for /_next/static/chunks/...
```

**Cause:** Assets not uploaded or uploaded to wrong location

**Solution:**

```bash
# Verify S3 structure
aws s3 ls s3://your-bucket-name/ --recursive

# Should see:
# _next/static/chunks/...
# _next/static/css/...
# BUILD_ID
# favicon.ico
# etc.

# If missing, re-upload
cd .open-next/assets
aws s3 sync . s3://your-bucket-name/ --recursive

# Verify upload
aws s3 ls s3://your-bucket-name/_next/
```

---

## SSL/Domain Issues

### ACM Certificate Stuck in "Pending Validation"

**Symptom:**
Certificate status shows "Pending validation" for > 30 minutes

**Cause:** DNS validation CNAME not added or incorrect

**Solution:**

1. **Verify CNAME record in DNS**:
   - Go to ACM → Your certificate
   - Copy CNAME name and value
   - Check in Namecheap → Advanced DNS

2. **CNAME format for Namecheap**:
   ```
   Type: CNAME Record
   Host: _abc123def456.tickket  (remove domain suffix)
   Value: _xyz789.acm-validations.aws.
   TTL: Automatic
   ```

3. **Wait 5-30 minutes** for DNS propagation

4. **Test DNS resolution**:
   ```bash
   nslookup _abc123def456.tickket.yourdomain.com
   # Should return the validation CNAME
   ```

---

### Custom Domain Shows Certificate Error

**Symptom:**
```
NET::ERR_CERT_COMMON_NAME_INVALID
```

**Cause:** Certificate doesn't match domain or not properly attached

**Solution:**

1. **Verify certificate**:
   - ACM certificate must be in **us-east-1** region
   - Domain name must match exactly
   - Status must be "Issued"

2. **Check CloudFront configuration**:
   - Alternate domain names (CNAMEs): `tickket.yourdomain.com`
   - Custom SSL certificate: Selected from dropdown
   - Viewers: Redirect HTTP to HTTPS

3. **Wait 10-15 minutes** for changes to deploy

---

### Domain Not Resolving to CloudFront

**Symptom:**
```
This site can't be reached
DNS_PROBE_FINISHED_NXDOMAIN
```

**Cause:** DNS CNAME not configured or not propagated

**Solution:**

1. **Add CNAME in Namecheap**:
   ```
   Type: CNAME Record
   Host: tickket
   Value: d1234abcdef.cloudfront.net
   TTL: Automatic
   ```

2. **Test DNS propagation**:
   ```bash
   nslookup tickket.yourdomain.com
   # Should return CloudFront domain
   ```

3. **Wait 5-60 minutes** for global DNS propagation

4. **Use DNS checker**: https://dnschecker.org

---

## Runtime Errors

### API Routes Return 404

**Symptom:**
```
GET /api/events → 404 Not Found
```

**Cause:** API route not properly deployed or Lambda routing issue

**Solution:**

1. **Verify route exists**:
   ```bash
   ls app/api/events/route.ts
   ```

2. **Check build output**:
   ```bash
   npm run build
   # Look for /api/events in route list
   ```

3. **Test locally first**:
   ```bash
   npm run dev
   curl http://localhost:3000/api/events
   ```

4. **Rebuild and redeploy**:
   ```bash
   npx @opennextjs/aws build
   # Re-zip and upload to Lambda
   ```

---

### Environment Variables Not Working

**Symptom:**
```javascript
process.env.DATABASE_URL is undefined
```

**Cause:** Environment variables not set in Lambda

**Solution:**

1. **Set in Lambda Configuration**:
   - Lambda → Configuration → Environment variables → Edit
   - Add: `DATABASE_URL=your_value`
   - Click Save

2. **For client-side variables**, prefix with `NEXT_PUBLIC_`:
   ```bash
   NEXT_PUBLIC_PROJECT_ID=your_project_id_here
   ```

3. **Rebuild** after changing env vars:
   ```bash
   npm run build
   npx @opennextjs/aws build
   # Redeploy
   ```

---

### Database Connection Errors

**Symptom:**
```
Error: Connection timeout
Error: Cannot connect to database
```

**Solution:**

**Check connection string**:
```bash
# Lambda environment variables
DATABASE_URL=postgresql://user:pass@host:5432/db
```

**If using VPC**:
- Lambda must be in same VPC as database
- Security groups must allow connections
- Use NAT Gateway for internet access

**Connection pooling**:
```typescript
// Use connection pooling for serverless
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1, // Important for Lambda
});
```

---

## Performance Issues

### Slow Page Load Times

**Symptom:**
Pages take 5-10+ seconds to load

**Diagnostic:**

```bash
# Check CloudFront cache hit rate
aws cloudwatch get-metric-statistics \
  --namespace AWS/CloudFront \
  --metric-name CacheHitRate \
  --dimensions Name=DistributionId,Value=YOUR_DIST_ID \
  --start-time 2026-02-01T00:00:00Z \
  --end-time 2026-02-06T00:00:00Z \
  --period 3600 \
  --statistics Average
```

**Solutions:**

1. **Increase Lambda memory**: 1024 MB → 2048 MB
2. **Enable CloudFront compression**: Check "Compress objects automatically"
3. **Optimize images**: Use Next.js Image component
4. **Enable caching**: Add Cache-Control headers
5. **Reduce bundle size**: Analyze with:
   ```bash
   npm run build
   # Check bundle sizes in output
   ```

---

### High Lambda Costs

**Symptom:**
Unexpected high AWS bills

**Diagnostic:**

```bash
# Check Lambda invocations
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Invocations \
  --dimensions Name=FunctionName,Value=tickket-server \
  --start-time 2026-02-01T00:00:00Z \
  --end-time 2026-02-06T00:00:00Z \
  --period 86400 \
  --statistics Sum
```

**Solutions:**

1. **Improve CloudFront caching** (reduce Lambda invocations)
2. **Set reserved concurrency** (limit max concurrent executions)
3. **Optimize Lambda memory** (lower if possible)
4. **Add CloudFront caching** for API responses where appropriate

---

## Debugging Tools

### CloudWatch Logs Insights

Query Lambda logs:

```sql
fields @timestamp, @message
| filter @message like /ERROR/
| sort @timestamp desc
| limit 20
```

### Testing CloudFront Behavior

```bash
# Test which origin serves the request
curl -I https://tickket.yourdomain.com/_next/static/chunks/main.js

# Look for X-Cache header:
# Hit from cloudfront = cached
# Miss from cloudfront = fetched from origin
```

### Lambda Test Events

**Homepage test:**
```json
{
  "rawPath": "/",
  "requestContext": {
    "http": { "method": "GET" }
  }
}
```

**API test:**
```json
{
  "rawPath": "/api/events",
  "requestContext": {
    "http": { "method": "GET" }
  }
}
```

### Local Debugging

```bash
# Run locally with production build
npm run build
npm start

# Check specific route
curl http://localhost:3000/api/events
```

---

## Getting Help

### Information to Provide

When asking for help, include:

1. **Error message** (full stack trace)
2. **CloudWatch logs** (last 20 lines)
3. **Steps to reproduce**
4. **Expected vs actual behavior**
5. **Configuration**:
   - Lambda settings (memory, timeout)
   - CloudFront behaviors
   - Environment variables (redacted)

### Useful Commands

```bash
# Check Lambda logs
aws logs tail /aws/lambda/tickket-server --follow

# Check CloudFront distribution
aws cloudfront get-distribution --id YOUR_DIST_ID

# List S3 bucket contents
aws s3 ls s3://your-bucket/ --recursive

# Check certificate status
aws acm describe-certificate --certificate-arn YOUR_CERT_ARN --region us-east-1
```

---

## Additional Resources

- [AWS Lambda Troubleshooting](https://docs.aws.amazon.com/lambda/latest/dg/lambda-troubleshooting.html)
- [CloudFront Troubleshooting](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/troubleshooting-distributions.html)
- [Next.js Debugging](https://nextjs.org/docs/pages/building-your-application/configuring/debugging)
- [OpenNext Issues](https://github.com/sst/open-next/issues)

---

**Last Updated**: February 2026