# How to Deploy the 2048 React Game to AWS

> **Goal**: Get the production build of this Vite/React/TypeScript app running on AWS.
> **Use case**: First deployment or redeployment after code changes.
> **Time required**: 15–60 minutes depending on scenario.

## Prerequisites

Before starting any section below, you should:

- Have the AWS CLI v2 installed and configured (`aws configure` with a profile that has sufficient IAM permissions)
- Have Node.js 18+ installed locally
- Be able to run `npm run build` successfully — it runs `tsc && vite build` and outputs to `dist/`
- Know your AWS account ID and preferred region (examples use `us-east-1`)

Verify your build works before deploying:

```bash
npm run build
# dist/ directory should appear with index.html and assets/
ls dist/
```

---

## Section 1: Deploy to S3 + CloudFront (Static Hosting)

> **Goal**: Serve the static `dist/` output from S3 via a CloudFront CDN with HTTPS.

This is the recommended path for this app. It has no server-side logic, so a static host is the right fit. CloudFront handles HTTPS, global caching, and SPA routing.

### Step 1: Create and configure the S3 bucket

```bash
# Replace with your chosen bucket name (must be globally unique)
BUCKET_NAME="2048-react-game-prod"
REGION="us-east-1"

aws s3api create-bucket \
  --bucket "$BUCKET_NAME" \
  --region "$REGION" \
  --create-bucket-configuration LocationConstraint="$REGION"

# Block all public access — CloudFront will access the bucket via OAC, not public URLs
aws s3api put-public-access-block \
  --bucket "$BUCKET_NAME" \
  --public-access-block-configuration \
    BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
```

**Note**: Do not enable static website hosting on the bucket. CloudFront Origin Access Control (OAC) works directly with the S3 REST API, which handles SPA routing better.

### Step 2: Create the CloudFront distribution with OAC

Create `cloudfront-config.json`:

```json
{
  "CallerReference": "2048-game-deploy-001",
  "Comment": "2048 React Game",
  "DefaultRootObject": "index.html",
  "Origins": {
    "Quantity": 1,
    "Items": [
      {
        "Id": "S3-2048-react-game-prod",
        "DomainName": "2048-react-game-prod.s3.us-east-1.amazonaws.com",
        "S3OriginConfig": {
          "OriginAccessIdentity": ""
        },
        "OriginAccessControlId": "PLACEHOLDER_OAC_ID"
      }
    ]
  },
  "DefaultCacheBehavior": {
    "TargetOriginId": "S3-2048-react-game-prod",
    "ViewerProtocolPolicy": "redirect-to-https",
    "CachePolicyId": "658327ea-f89d-4fab-a63d-7e88639e58f6",
    "Compress": true,
    "AllowedMethods": {
      "Quantity": 2,
      "Items": ["GET", "HEAD"]
    }
  },
  "CustomErrorResponses": {
    "Quantity": 1,
    "Items": [
      {
        "ErrorCode": 403,
        "ResponsePagePath": "/index.html",
        "ResponseCode": "200",
        "ErrorCachingMinTTL": 0
      }
    ]
  },
  "Enabled": true,
  "HttpVersion": "http2and3",
  "PriceClass": "PriceClass_100"
}
```

The `CustomErrorResponses` block is critical for SPA routing — it redirects 403 errors (S3 returns 403 for missing paths) back to `index.html` so React Router can handle the URL client-side.

First create an OAC, then the distribution:

```bash
# Create Origin Access Control
OAC_ID=$(aws cloudfront create-origin-access-control \
  --origin-access-control-config \
    Name=2048-game-oac,SigningProtocol=sigv4,SigningBehavior=always,OriginAccessControlOriginType=s3 \
  --query 'OriginAccessControl.Id' --output text)

echo "OAC ID: $OAC_ID"

# Replace the placeholder in the config file with the real OAC ID
sed -i "s/PLACEHOLDER_OAC_ID/$OAC_ID/" cloudfront-config.json

# Create the distribution
DISTRIBUTION_ID=$(aws cloudfront create-distribution \
  --distribution-config file://cloudfront-config.json \
  --query 'Distribution.Id' --output text)

CLOUDFRONT_DOMAIN=$(aws cloudfront get-distribution \
  --id "$DISTRIBUTION_ID" \
  --query 'Distribution.DomainName' --output text)

echo "Distribution ID: $DISTRIBUTION_ID"
echo "CloudFront domain: $CLOUDFRONT_DOMAIN"
```

### Step 3: Attach the bucket policy to allow CloudFront OAC

```bash
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

aws s3api put-bucket-policy --bucket "$BUCKET_NAME" --policy "{
  \"Version\": \"2012-10-17\",
  \"Statement\": [
    {
      \"Effect\": \"Allow\",
      \"Principal\": {\"Service\": \"cloudfront.amazonaws.com\"},
      \"Action\": \"s3:GetObject\",
      \"Resource\": \"arn:aws:s3:::${BUCKET_NAME}/*\",
      \"Condition\": {
        \"StringEquals\": {
          \"AWS:SourceArn\": \"arn:aws:cloudfront::${ACCOUNT_ID}:distribution/${DISTRIBUTION_ID}\"
        }
      }
    }
  ]
}"
```

### Step 4: Build and upload

```bash
npm run build

# Sync dist/ to S3
aws s3 sync dist/ "s3://$BUCKET_NAME/" --delete

# Set correct cache headers: long cache for hashed assets, no-cache for index.html
aws s3 cp "s3://$BUCKET_NAME/index.html" "s3://$BUCKET_NAME/index.html" \
  --metadata-directive REPLACE \
  --cache-control "no-cache, no-store, must-revalidate" \
  --content-type "text/html"
```

**Why the cache-control step matters**: Vite hashes asset filenames (`assets/index-Abc123.js`) so those can be cached forever. `index.html` is not hashed and must always be fetched fresh so users get the latest entry point.

### Step 5: Invalidate CloudFront cache after each deploy

```bash
aws cloudfront create-invalidation \
  --distribution-id "$DISTRIBUTION_ID" \
  --paths "/index.html"
```

Only `index.html` needs invalidating because all other files have content-hashed names and will change automatically.

**Expected result**: After the distribution finishes deploying (5–15 minutes on first create), visit `https://$CLOUDFRONT_DOMAIN` and the game loads.

### Troubleshooting

**Problem**: 403 or 404 when navigating directly to a path (e.g., `https://xyz.cloudfront.net/game`)
**Cause**: CloudFront returned S3's 403 for a nonexistent key instead of serving `index.html`
**Solution**: Confirm the `CustomErrorResponses` block in your distribution config maps error code 403 to `/index.html` with response code 200. Check in the console under Distribution > Error Pages.

**Problem**: `dist/` uploads succeed but the browser shows the old version
**Cause**: CloudFront is serving a cached copy of `index.html`
**Solution**: Run the invalidation command in Step 5. If you skipped setting `no-cache` on `index.html`, do Step 4's `aws s3 cp` step now.

**Problem**: `aws cloudfront create-distribution` fails with `NoSuchOriginAccessControl`
**Cause**: The OAC ID was not substituted correctly in `cloudfront-config.json`
**Solution**: `cat cloudfront-config.json | grep OriginAccessControlId` — it should show the real ID, not the placeholder string.

---

## Section 2: Deploy with AWS Amplify (CI/CD)

> **Goal**: Connect the repo to Amplify for automatic builds and deployments on every push.

Amplify is the right choice when you want push-to-deploy CI/CD without managing S3 or CloudFront manually.

### Step 1: Push your code to a Git provider

Amplify supports GitHub, GitLab, Bitbucket, and AWS CodeCommit. Ensure your code is pushed to a branch (e.g., `main`).

### Step 2: Create the Amplify app via CLI

```bash
# Create the app and connect to your repo
aws amplify create-app \
  --name "2048-react-game" \
  --repository "https://github.com/YOUR_ORG/2048-react-game" \
  --platform WEB \
  --oauth-token "YOUR_GITHUB_PERSONAL_ACCESS_TOKEN"

APP_ID=$(aws amplify list-apps \
  --query "apps[?name=='2048-react-game'].appId" \
  --output text)

echo "App ID: $APP_ID"
```

For GitHub, an OAuth token with `repo` scope is required. Alternatively, connect through the Amplify Console UI, which walks through GitHub App authorization.

### Step 3: Add the build specification

Create `amplify.yml` in the project root:

```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: dist
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
```

Commit and push this file. Amplify detects it automatically.

### Step 4: Create a branch deployment

```bash
aws amplify create-branch \
  --app-id "$APP_ID" \
  --branch-name "main" \
  --stage PRODUCTION \
  --enable-auto-build
```

### Step 5: Configure SPA rewrites

Amplify needs a rewrite rule so all paths serve `index.html`:

```bash
aws amplify update-app \
  --app-id "$APP_ID" \
  --custom-rules '[
    {
      "source": "</^[^.]+$|\\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json)$)([^.]+$)/>",
      "target": "/index.html",
      "status": "200"
    }
  ]'
```

This regex matches any path that doesn't look like a file with a known extension and rewrites it to `index.html`.

### Step 6: Trigger the first build

```bash
aws amplify start-job \
  --app-id "$APP_ID" \
  --branch-name "main" \
  --job-type RELEASE

# Watch build status
aws amplify get-job \
  --app-id "$APP_ID" \
  --branch-name "main" \
  --job-id 1 \
  --query 'job.summary.status'
```

**Expected result**: After the build completes, Amplify provides a URL in the format `https://main.APPID.amplifyapp.com`.

### Troubleshooting

**Problem**: Build fails with `tsc: command not found` or TypeScript errors
**Cause**: `npm ci` ran but TypeScript is a dev dependency; it should be included
**Solution**: Confirm `typescript` is in `devDependencies` in `package.json` (it is for this project). If Amplify is configured to prune dev dependencies, check the `preBuild` phase — `npm ci` installs all dependencies by default.

**Problem**: SPA routes return 404 in production but work locally
**Cause**: The custom rewrite rule was not saved or has a syntax error
**Solution**: Check the rule in the Amplify Console under App Settings > Rewrites and redirects. Verify the status is `200` (rewrite), not `301` or `302` (redirect).

**Problem**: Build succeeds but shows the previous version
**Cause**: Browser cached the old `index.html`
**Solution**: Amplify automatically invalidates its CDN on each deploy. Force-refresh in the browser (`Ctrl+Shift+R`). If consistently stale, confirm the build job completed successfully.

---

## Section 3: Deploy to Elastic Beanstalk (Server-Side Rendering)

> **Goal**: Run a Node.js Express server on Elastic Beanstalk to serve the app, needed if you add SSR or a backend API.

This app is currently a pure client-side SPA. Use this section only if you have added server-side rendering (e.g., with a custom Express server) or need a backend API alongside the frontend. For static-only deployments, use Section 1 or 2.

### Step 1: Add a Node.js server entry point

Create `server.js` in the project root:

```javascript
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from dist/
app.use(express.static(join(__dirname, 'dist')));

// SPA fallback — all unmatched routes return index.html
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

Install Express:

```bash
npm install express
```

Update `package.json` to add a start script:

```json
"scripts": {
  "start": "node server.js"
}
```

Build the app:

```bash
npm run build
```

### Step 2: Create the Elastic Beanstalk application bundle

Elastic Beanstalk expects a zip of the files the server needs. Do not include `node_modules` — EB runs `npm install` on the instance.

```bash
zip -r deploy.zip dist/ server.js package.json package-lock.json
```

### Step 3: Create the EB application and environment

```bash
# Create application
aws elasticbeanstalk create-application \
  --application-name "2048-react-game" \
  --description "2048 React game Node.js server"

# Create a storage location for the version bundle
BUCKET=$(aws elasticbeanstalk create-storage-location --query S3Bucket --output text)

# Upload the bundle
aws s3 cp deploy.zip "s3://$BUCKET/2048-react-game/deploy-v1.zip"

# Create an application version
aws elasticbeanstalk create-application-version \
  --application-name "2048-react-game" \
  --version-label "v1" \
  --source-bundle S3Bucket="$BUCKET",S3Key="2048-react-game/deploy-v1.zip"

# Create the environment (Node.js 20 platform)
aws elasticbeanstalk create-environment \
  --application-name "2048-react-game" \
  --environment-name "2048-game-prod" \
  --solution-stack-name "64bit Amazon Linux 2023 v6.2.0 running Node.js 20" \
  --version-label "v1" \
  --option-settings \
    Namespace=aws:elasticbeanstalk:application:environment,OptionName=NODE_ENV,Value=production \
    Namespace=aws:elasticbeanstalk:container:nodejs,OptionName=NodeCommand,Value="npm start"
```

To find the latest Node.js solution stack name:

```bash
aws elasticbeanstalk list-available-solution-stacks \
  --query "SolutionStacks[?contains(@, 'Node.js 20')]"
```

### Step 4: Deploy a new version

For subsequent deployments:

```bash
# Rebuild and repackage
npm run build
VERSION_LABEL="v$(date +%Y%m%d%H%M%S)"
zip -r deploy.zip dist/ server.js package.json package-lock.json

aws s3 cp deploy.zip "s3://$BUCKET/2048-react-game/${VERSION_LABEL}.zip"

aws elasticbeanstalk create-application-version \
  --application-name "2048-react-game" \
  --version-label "$VERSION_LABEL" \
  --source-bundle S3Bucket="$BUCKET",S3Key="2048-react-game/${VERSION_LABEL}.zip"

aws elasticbeanstalk update-environment \
  --application-name "2048-react-game" \
  --environment-name "2048-game-prod" \
  --version-label "$VERSION_LABEL"
```

**Expected result**: The EB console shows environment health as "Green" and the environment URL (e.g., `http://2048-game-prod.us-east-1.elasticbeanstalk.com`) serves the app.

### Troubleshooting

**Problem**: Environment health is "Red" or "Degraded" after deploy
**Cause**: Application failed to start
**Solution**: Pull the logs from EB to see the Node.js error:

```bash
aws elasticbeanstalk request-environment-info \
  --environment-name "2048-game-prod" \
  --info-type tail

# Wait ~30 seconds, then retrieve
aws elasticbeanstalk retrieve-environment-info \
  --environment-name "2048-game-prod" \
  --info-type tail
```

Common causes: missing `start` script in `package.json`, `dist/` not included in the zip, Express not listed in `dependencies` (it must not be in `devDependencies` only).

**Problem**: `npm start` fails with `Cannot find module 'express'`
**Cause**: Express is in `devDependencies` or was not committed to `package.json`
**Solution**: Move Express to `dependencies` and redeploy.

**Problem**: `PORT` binding error — app tries to use port 3000 but EB expects port 8080
**Cause**: EB injects `PORT=8080` via environment variable; the `server.js` above uses `process.env.PORT || 3000`, so it should bind correctly
**Solution**: Check your server code always reads `process.env.PORT`. Never hardcode 3000 in EB deployments.

---

## Section 4: Custom Domain with Route 53 + ACM Certificate

> **Goal**: Serve the app at your own domain (e.g., `2048.example.com`) over HTTPS.

This section assumes you have a hosted zone for your domain in Route 53. It applies to both the S3/CloudFront setup (Section 1) and Amplify (Section 2). Elastic Beanstalk requires a load balancer with HTTPS; that path is noted separately below.

### Step 1: Request a TLS certificate in ACM

ACM certificates for CloudFront **must be requested in `us-east-1`** regardless of where your other resources are.

```bash
DOMAIN="2048.example.com"

CERT_ARN=$(aws acm request-certificate \
  --domain-name "$DOMAIN" \
  --validation-method DNS \
  --region us-east-1 \
  --query CertificateArn --output text)

echo "Certificate ARN: $CERT_ARN"
```

### Step 2: Validate the certificate via DNS

Get the CNAME record ACM needs you to add:

```bash
aws acm describe-certificate \
  --certificate-arn "$CERT_ARN" \
  --region us-east-1 \
  --query 'Certificate.DomainValidationOptions[0].ResourceRecord'
```

Output looks like:

```json
{
  "Name": "_abc123.2048.example.com.",
  "Type": "CNAME",
  "Value": "_xyz456.acm-validations.aws."
}
```

Add this as a CNAME record in Route 53:

```bash
HOSTED_ZONE_ID=$(aws route53 list-hosted-zones-by-name \
  --dns-name "example.com" \
  --query 'HostedZones[0].Id' --output text | cut -d/ -f3)

# Replace Name and Value with the values from the describe-certificate output above
aws route53 change-resource-record-sets \
  --hosted-zone-id "$HOSTED_ZONE_ID" \
  --change-batch '{
    "Changes": [{
      "Action": "CREATE",
      "ResourceRecordSet": {
        "Name": "_abc123.2048.example.com.",
        "Type": "CNAME",
        "TTL": 300,
        "ResourceRecords": [{"Value": "_xyz456.acm-validations.aws."}]
      }
    }]
  }'
```

Wait for the certificate to reach `ISSUED` status (usually 1–5 minutes):

```bash
aws acm wait certificate-validated \
  --certificate-arn "$CERT_ARN" \
  --region us-east-1

echo "Certificate is valid."
```

### Step 3a: Attach the certificate to CloudFront (Section 1 path)

```bash
# Get the current distribution config and ETag
aws cloudfront get-distribution-config \
  --id "$DISTRIBUTION_ID" > dist-config-full.json

ETAG=$(jq -r '.ETag' dist-config-full.json)
jq '.DistributionConfig' dist-config-full.json > dist-config.json

# Edit dist-config.json to add the certificate and alias:
# "Aliases": {"Quantity": 1, "Items": ["2048.example.com"]},
# "ViewerCertificate": {
#   "ACMCertificateArn": "YOUR_CERT_ARN",
#   "SSLSupportMethod": "sni-only",
#   "MinimumProtocolVersion": "TLSv1.2_2021"
# }
```

Use `jq` to add the values programmatically:

```bash
jq --arg domain "$DOMAIN" --arg cert "$CERT_ARN" '
  .Aliases = {"Quantity": 1, "Items": [$domain]} |
  .ViewerCertificate = {
    "ACMCertificateArn": $cert,
    "SSLSupportMethod": "sni-only",
    "MinimumProtocolVersion": "TLSv1.2_2021",
    "CertificateSource": "acm"
  }
' dist-config.json > dist-config-updated.json

aws cloudfront update-distribution \
  --id "$DISTRIBUTION_ID" \
  --if-match "$ETAG" \
  --distribution-config file://dist-config-updated.json
```

### Step 3b: Attach the certificate to Amplify (Section 2 path)

```bash
aws amplify create-domain-association \
  --app-id "$APP_ID" \
  --domain-name "example.com" \
  --sub-domain-settings prefix="2048",branchName="main"
```

Amplify handles the ACM certificate automatically for its own managed domains. If using a custom certificate, provide the ARN in the Amplify Console under Domain Management.

### Step 4: Create the Route 53 alias record pointing to CloudFront

```bash
# Get the CloudFront domain name
CLOUDFRONT_DOMAIN=$(aws cloudfront get-distribution \
  --id "$DISTRIBUTION_ID" \
  --query 'Distribution.DomainName' --output text)

aws route53 change-resource-record-sets \
  --hosted-zone-id "$HOSTED_ZONE_ID" \
  --change-batch "{
    \"Changes\": [{
      \"Action\": \"CREATE\",
      \"ResourceRecordSet\": {
        \"Name\": \"$DOMAIN\",
        \"Type\": \"A\",
        \"AliasTarget\": {
          \"HostedZoneId\": \"Z2FDTNDATAQYW2\",
          \"DNSName\": \"$CLOUDFRONT_DOMAIN\",
          \"EvaluateTargetHealth\": false
        }
      }
    }]
  }"
```

`Z2FDTNDATAQYW2` is the fixed hosted zone ID for all CloudFront distributions — it is the same in every account and region.

**Expected result**: After DNS propagates (seconds for Route 53, up to a few minutes for TTL to clear), `https://2048.example.com` serves the game with a valid TLS certificate.

### Troubleshooting

**Problem**: `aws acm request-certificate` succeeds but certificate stays in `PENDING_VALIDATION`
**Cause**: The DNS CNAME record was not added, has a typo, or has not propagated yet
**Solution**: Verify the CNAME exists: `dig CNAME _abc123.2048.example.com`. If it resolves, wait a few more minutes. ACM checks periodically.

**Problem**: CloudFront update fails with `CNAMEAlreadyExists`
**Cause**: Another CloudFront distribution already has this domain as an alias
**Solution**: Find and remove the alias from the other distribution first:
```bash
aws cloudfront list-distributions \
  --query "DistributionList.Items[?Aliases.Items[?@=='$DOMAIN']].Id" \
  --output text
```

**Problem**: Browser shows "Your connection is not private" even after the cert is `ISSUED`
**Cause**: The CloudFront distribution update is still propagating globally (can take 5–15 minutes)
**Solution**: Wait for the distribution status to return to `Deployed`:
```bash
aws cloudfront wait distribution-deployed --id "$DISTRIBUTION_ID"
```

**Problem**: `dig A 2048.example.com` returns no results
**Cause**: Route 53 alias record was created but in the wrong hosted zone, or TTL for an older record has not expired
**Solution**: Confirm the record exists: `aws route53 list-resource-record-sets --hosted-zone-id $HOSTED_ZONE_ID --query "ResourceRecordSets[?Name=='$DOMAIN.']"`

---

## Cross-References

- New to AWS deployments? Start with [AWS Deployment Tutorial](../tutorials/deploy-to-aws.md)
- For all configuration options, see [AWS Deployment Reference](../reference/deploy-to-aws.md)
