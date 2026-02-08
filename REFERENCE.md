# Quick Reference Guide - TickKet

Fast reference for common commands, configurations, and deployment tasks.

## 🚀 Quick Start Commands

### Local Development
```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

### Build for AWS
```bash
# Set environment variables (WSL/Linux)
export TMPDIR=/tmp
export TEMP=/tmp
export TMP=/tmp

# Build Next.js
npm run build

# Convert to Lambda format
npx @opennextjs/aws build

# Create Lambda deployment package
cd .open-next/server-functions/default
zip -r ../../lambda-function.zip .
cd ../../..
```

---

## 📦 Deployment Checklist

### Pre-Deployment
- [ ] Code committed to Git
- [ ] Environment variables configured
- [ ] Tests passing (if applicable)
- [ ] Dependencies up to date

### Build Phase
- [ ] Clean previous builds: `rm -rf .next .open-next`
- [ ] Install dependencies: `npm install`
- [ ] Run Next.js build: `npm run build`
- [ ] Run OpenNext build: `npx @opennextjs/aws build`
- [ ] Verify build output exists
- [ ] Create Lambda zip package
- [ ] Verify zip structure (files at root)

### Lambda Deployment
- [ ] Upload function code (ZIP or S3)
- [ ] Set handler: `index.handler`
- [ ] Set runtime: Node.js 20.x
- [ ] Set memory: 1024 MB minimum
- [ ] Set timeout: 30 seconds
- [ ] Configure environment variables
- [ ] Create/verify Function URL
- [ ] Test Lambda function

### S3 Deployment
- [ ] Create S3 bucket (if first time)
- [ ] Upload assets from `.open-next/assets/`
- [ ] Verify folder structure
- [ ] Configure bucket policy (from CloudFront)

### CloudFront Setup
- [ ] Create distribution (if first time)
- [ ] Add Lambda origin
- [ ] Add S3 origin
- [ ] Create behavior for `/_next/*` → S3
- [ ] Verify behavior priority order
- [ ] Wait for deployment
- [ ] Test CloudFront domain

### SSL & Domain
- [ ] Request ACM certificate (us-east-1)
- [ ] Add DNS validation CNAME
- [ ] Wait for certificate issuance
- [ ] Add custom domain to CloudFront
- [ ] Select SSL certificate
- [ ] Add domain CNAME to DNS
- [ ] Wait for DNS propagation
- [ ] Test HTTPS on custom domain

### Post-Deployment
- [ ] Clear CloudFront cache
- [ ] Test all major routes
- [ ] Check CloudWatch logs
- [ ] Verify static assets load
- [ ] Test API endpoints
- [ ] Monitor for errors
- [ ] Set up billing alerts

---

## 🔧 AWS CLI Commands

### Lambda
```bash
# List functions
aws lambda list-functions

# Update function code from S3
aws lambda update-function-code \
  --function-name tickket-server \
  --s3-bucket your-bucket \
  --s3-key lambda-function.zip

# Update function code from local file
aws lambda update-function-code \
  --function-name tickket-server \
  --zip-file fileb://lambda-function.zip

# Update environment variables
aws lambda update-function-configuration \
  --function-name tickket-server \
  --environment Variables="{NODE_ENV=production,API_KEY=xyz}"

# View function configuration
aws lambda get-function-configuration \
  --function-name tickket-server

# Invoke function (test)
aws lambda invoke \
  --function-name tickket-server \
  --payload '{"rawPath":"/","requestContext":{"http":{"method":"GET"}}}' \
  response.json
```

### S3
```bash
# List buckets
aws s3 ls

# List bucket contents
aws s3 ls s3://your-bucket/ --recursive

# Upload directory
aws s3 sync ./local-folder s3://your-bucket/

# Upload single file
aws s3 cp file.txt s3://your-bucket/

# Download file
aws s3 cp s3://your-bucket/file.txt ./

# Delete object
aws s3 rm s3://your-bucket/file.txt

# Empty bucket
aws s3 rm s3://your-bucket/ --recursive

# Set bucket policy
aws s3api put-bucket-policy \
  --bucket your-bucket \
  --policy file://policy.json
```

### CloudFront
```bash
# List distributions
aws cloudfront list-distributions

# Get distribution config
aws cloudfront get-distribution \
  --id YOUR_DISTRIBUTION_ID

# Create invalidation
aws cloudfront create-invalidation \
  --distribution-id YOUR_DISTRIBUTION_ID \
  --paths "/*"

# List invalidations
aws cloudfront list-invalidations \
  --distribution-id YOUR_DISTRIBUTION_ID
```

### ACM (SSL Certificates)
```bash
# List certificates (must be in us-east-1)
aws acm list-certificates --region us-east-1

# Describe certificate
aws acm describe-certificate \
  --certificate-arn YOUR_CERT_ARN \
  --region us-east-1

# Request certificate
aws acm request-certificate \
  --domain-name tickket.yourdomain.com \
  --validation-method DNS \
  --region us-east-1
```

### CloudWatch Logs
```bash
# List log groups
aws logs describe-log-groups

# Tail Lambda logs (live)
aws logs tail /aws/lambda/tickket-server --follow

# Get recent logs
aws logs tail /aws/lambda/tickket-server --since 1h

# Filter logs for errors
aws logs filter-log-events \
  --log-group-name /aws/lambda/tickket-server \
  --filter-pattern "ERROR"
```

---

## 🛠️ Configuration Templates

### Lambda Environment Variables
```bash
# Production
NODE_ENV=production
# Reown Project ID (get from https://cloud.reown.com)
NEXT_PUBLIC_PROJECT_ID=your_project_id_here

# Supabase (if using)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Database (example)
DATABASE_URL=postgresql://user:pass@host:5432/dbname
REDIS_URL=redis://host:6379

# API Keys (example)
STRIPE_SECRET_KEY=sk_live_...
SENDGRID_API_KEY=SG...

# Feature Flags
ENABLE_ANALYTICS=true
MAINTENANCE_MODE=false
```

### CloudFront Cache Policy (for API with short TTL)
```json
{
  "MinTTL": 0,
  "DefaultTTL": 300,
  "MaxTTL": 3600,
  "ParametersInCacheKeyAndForwardedToOrigin": {
    "EnableAcceptEncodingGzip": true,
    "HeadersConfig": {
      "HeaderBehavior": "whitelist",
      "Headers": {
        "Items": ["Authorization", "CloudFront-Viewer-Country"]
      }
    },
    "QueryStringsConfig": {
      "QueryStringBehavior": "all"
    },
    "CookiesConfig": {
      "CookieBehavior": "all"
    }
  }
}
```

### S3 Bucket Policy (CloudFront OAC)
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
        "AWS:SourceArn": "arn:aws:cloudfront::123456789012:distribution/EDFDVBD6EXAMPLE"
      }
    }
  }]
}
```

---

## 📊 Monitoring Queries

### CloudWatch Logs Insights

**Find all errors:**
```sql
fields @timestamp, @message
| filter @message like /ERROR/
| sort @timestamp desc
| limit 50
```

**Find slow requests (>1s):**
```sql
fields @timestamp, @duration, @requestId
| filter @duration > 1000
| sort @duration desc
| limit 20
```

**Count requests by path:**
```sql
fields @timestamp, @message
| parse @message /rawPath":"(?<path>[^"]+)/
| stats count() by path
| sort count desc
```

**Memory usage:**
```sql
fields @timestamp, @maxMemoryUsed
| sort @timestamp desc
| limit 50
```

---

## 🐛 Common Issues Quick Fixes

### Lambda Issues

**Timeout:**
```
Lambda → Configuration → General → Edit
Timeout: 30 seconds
Memory: 1024 MB
```

**Cannot find module 'index':**
```bash
# Recreate zip with files at root
cd .open-next/server-functions/default
zip -r ../function.zip .
```

**Forbidden:**
```
Lambda → Configuration → Function URL
Auth type: NONE
```

### CloudFront Issues

**502/504 Errors:**
```
1. Check CloudWatch logs
2. Increase Lambda timeout
3. Verify origin configuration
```

**Assets not loading:**
```bash
# Create invalidation
aws cloudfront create-invalidation \
  --distribution-id YOUR_ID \
  --paths "/*"
```

**Wrong behavior priority:**
```
CloudFront → Behaviors
Ensure: /_next/* (priority 0) before Default (*)
```

### S3 Issues

**Access Denied:**
```
S3 → Bucket → Permissions → Bucket Policy
Add CloudFront OAC policy
```

**Missing files:**
```bash
# Re-sync assets
cd .open-next/assets
aws s3 sync . s3://your-bucket/ --recursive
```

---

## 📈 Performance Optimization

### Lambda Cold Start Reduction
```javascript
// Minimize dependencies
// Use bundling
// Implement Lambda warming (optional)

// Example warmer event (EventBridge)
// Rate: rate(5 minutes)
// Target: Lambda function
// Payload: {"warmer": true}
```

### CloudFront Caching
```
Static assets (/_next/*):
- Cache-Control: public, max-age=31536000, immutable
- CloudFront TTL: 1 year

Dynamic pages:
- Cache-Control: no-cache
- CloudFront TTL: 0
```

### Image Optimization
```typescript
// Next.js Image component
import Image from 'next/image';

<Image
  src="/image.jpg"
  width={800}
  height={600}
  alt="Description"
  quality={75}
  priority={false}  // Lazy load
/>
```

---

## 💰 Cost Monitoring

### Set Up Billing Alert
```bash
# Via AWS Budgets
1. Billing → Budgets → Create budget
2. Type: Cost budget
3. Amount: $20/month
4. Alert: 80% threshold
5. Email: your@email.com
```

### Check Current Costs
```bash
# Via CLI (requires permissions)
aws ce get-cost-and-usage \
  --time-period Start=2026-02-01,End=2026-02-06 \
  --granularity MONTHLY \
  --metrics BlendedCost \
  --group-by Type=SERVICE
```

### Cost Optimization Checklist
- [ ] CloudFront caching enabled
- [ ] S3 lifecycle policies configured
- [ ] Lambda reserved concurrency set
- [ ] Old Lambda versions deleted
- [ ] CloudWatch log retention set
- [ ] Unused resources deleted

---

## 🔐 Security Best Practices

### Environment Variables
```bash
# Never commit to Git
echo ".env.local" >> .gitignore

# Use AWS Secrets Manager for sensitive data
aws secretsmanager create-secret \
  --name tickket/production/db \
  --secret-string '{"username":"admin","password":"xyz"}'

# Retrieve in Lambda
const secret = await secretsManager.getSecretValue({
  SecretId: 'tickket/production/db'
}).promise();
```

### IAM Least Privilege
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": [
      "s3:GetObject",
      "s3:PutObject"
    ],
    "Resource": "arn:aws:s3:::specific-bucket/*"
  }]
}
```

### CloudFront Security Headers
```javascript
// next.config.js
module.exports = {
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        {
          key: 'X-Frame-Options',
          value: 'DENY'
        },
        {
          key: 'X-Content-Type-Options',
          value: 'nosniff'
        },
        {
          key: 'Referrer-Policy',
          value: 'strict-origin-when-cross-origin'
        }
      ]
    }];
  }
};
```

---

## 📞 Support Resources

### AWS Support
- [AWS Support Center](https://console.aws.amazon.com/support/)
- [AWS Documentation](https://docs.aws.amazon.com/)
- [AWS Forums](https://forums.aws.amazon.com/)

### Next.js Resources
- [Next.js Documentation](https://nextjs.org/docs)
- [Next.js Discord](https://nextjs.org/discord)
- [Next.js GitHub](https://github.com/vercel/next.js)

### OpenNext
- [OpenNext Docs](https://open-next.js.org/)
- [OpenNext GitHub](https://github.com/sst/open-next)
- [OpenNext Discord](https://discord.gg/sst)

---

## 🔄 Update Workflow

### Deploy Code Update
```bash
# 1. Pull latest code
git pull origin main

# 2. Install dependencies
npm install

# 3. Build
export TMPDIR=/tmp
npm run build
npx @opennextjs/aws build

# 4. Package Lambda
cd .open-next/server-functions/default
zip -r ../../lambda-function.zip .
cd ../../..

# 5. Upload to Lambda
aws lambda update-function-code \
  --function-name tickket-server \
  --zip-file fileb://.open-next/lambda-function.zip

# 6. Update S3 assets (if changed)
aws s3 sync .open-next/assets/ s3://your-bucket/

# 7. Invalidate CloudFront
aws cloudfront create-invalidation \
  --distribution-id YOUR_ID \
  --paths "/*"

# 8. Monitor logs
aws logs tail /aws/lambda/tickket-server --follow
```

### Rollback
```bash
# Revert to previous Lambda version
aws lambda update-function-code \
  --function-name tickket-server \
  --s3-bucket your-backup-bucket \
  --s3-key lambda-function-v1.zip

# Restore S3 from versioning
aws s3api list-object-versions \
  --bucket your-bucket \
  --prefix _next/

# Copy previous version
aws s3api copy-object \
  --copy-source your-bucket/file?versionId=VERSION_ID \
  --bucket your-bucket \
  --key file
```

---

**Last Updated**: February 2026
**Version**: 1.0