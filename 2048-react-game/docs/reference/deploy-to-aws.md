# AWS Deployment Reference

**Project**: 2048 React Game (React 18, TypeScript, Vite)
**Build output**: `dist/`
**Dev server port**: `3000`
**Allowed hosts**: `*.cloudfront.net` (configured in `vite.config.ts`)

---

## Table of Contents

- [Vite Build Configuration](#vite-build-configuration)
- [Environment Variables](#environment-variables)
- [S3 Static Website Hosting](#s3-static-website-hosting)
- [CloudFront Distribution](#cloudfront-distribution)
- [Origin Access Control (OAC)](#origin-access-control-oac)
- [AWS Amplify](#aws-amplify)
- [Route 53](#route-53)
- [ACM (Certificate Manager)](#acm-certificate-manager)
- [IAM Policy Templates](#iam-policy-templates)
- [AWS CLI Command Reference](#aws-cli-command-reference)
- [Error Code Reference](#error-code-reference)

---

## Vite Build Configuration

**File**: `vite.config.ts`

### Build Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `build.outDir` | `string` | `"dist"` | Output directory for built files |
| `build.assetsDir` | `string` | `"assets"` | Directory inside `outDir` for static assets |
| `build.sourcemap` | `boolean \| "inline" \| "hidden"` | `false` | Generate source maps |
| `build.minify` | `boolean \| "esbuild" \| "terser"` | `"esbuild"` | Minification strategy |
| `build.target` | `string \| string[]` | `"modules"` | Browser compatibility target |
| `build.rollupOptions.output.manualChunks` | `object \| function` | `undefined` | Manual chunk splitting configuration |
| `build.chunkSizeWarningLimit` | `number` | `500` | Chunk size warning threshold in kB |
| `build.emptyOutDir` | `boolean` | `true` | Empty `outDir` before build |
| `build.copyPublicDir` | `boolean` | `true` | Copy files from `public/` to `outDir` |
| `build.assetsInlineLimit` | `number` | `4096` | Asset size in bytes below which assets are inlined as base64 |
| `base` | `string` | `"/"` | Public base path; must match CloudFront origin path or S3 bucket prefix |

### Server Options (Dev Only)

| Option | Type | Current Value | Description |
|--------|------|---------------|-------------|
| `server.port` | `number` | `3000` | Dev server port |
| `server.host` | `boolean \| string` | `true` | Bind to all addresses |
| `server.allowedHosts` | `string[]` | `[".cloudfront.net"]` | Hosts allowed to access dev server |

### Deployment-Relevant Build Configuration

```typescript
// vite.config.ts — production deployment additions
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/',                          // Change to '/subpath/' if not hosted at root
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,                 // Set to true or 'hidden' for production debugging
    minify: 'esbuild',
    target: 'ES2020',                 // Matches tsconfig.json target
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
        },
      },
    },
  },
  server: {
    port: 3000,
    host: true,
    allowedHosts: ['.cloudfront.net'],
  },
});
```

---

## Environment Variables

### VITE_ Prefix Convention

Variables must be prefixed with `VITE_` to be exposed to client-side code. Non-prefixed variables are only accessible in `vite.config.ts` and server-side Node.js contexts.

| Scope | Prefix | Accessible In | Bundled Into Build |
|-------|--------|---------------|-------------------|
| Client | `VITE_` | Browser, React components | Yes — values embedded at build time |
| Server/Config | (none) | `vite.config.ts`, Node.js scripts | No |

### Build-Time vs Runtime

| Type | Mechanism | When Resolved | Changeable After Build |
|------|-----------|---------------|----------------------|
| Build-time | `import.meta.env.VITE_*` | During `npm run build` | No — requires rebuild |
| Runtime | Window-injected script | On page load | Yes — update injected script |

### Standard Vite Environment Variables

| Variable | Type | Description |
|----------|------|-------------|
| `import.meta.env.MODE` | `string` | `"production"` or `"development"` |
| `import.meta.env.BASE_URL` | `string` | Value of `base` in `vite.config.ts` |
| `import.meta.env.PROD` | `boolean` | `true` when `MODE === "production"` |
| `import.meta.env.DEV` | `boolean` | `true` when `MODE === "development"` |
| `import.meta.env.SSR` | `boolean` | `true` during server-side rendering |

### Custom Environment Variable Declaration

```typescript
// src/vite-env.d.ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_APP_VERSION: string;
  // Add additional VITE_ variables here
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

### Environment Files — Load Priority (highest to lowest)

| File | Loaded When |
|------|-------------|
| `.env.[mode].local` | Mode-specific, local overrides; not committed |
| `.env.[mode]` | Mode-specific |
| `.env.local` | All modes, local overrides; not committed |
| `.env` | All modes |

**Mode values**: `development` (dev server), `production` (build), or custom via `--mode` flag.

---

## S3 Static Website Hosting

### Bucket Configuration Schema

#### CreateBucket

```json
{
  "Bucket": "your-bucket-name",
  "CreateBucketConfiguration": {
    "LocationConstraint": "us-east-1"
  }
}
```

**Notes**:
- `LocationConstraint` must be omitted when creating in `us-east-1` (it is the default).
- Bucket name must be globally unique.
- Bucket name must be DNS-compliant (lowercase, hyphens allowed, 3–63 characters).

#### Static Website Hosting Configuration

```json
{
  "Bucket": "your-bucket-name",
  "WebsiteConfiguration": {
    "IndexDocument": {
      "Suffix": "index.html"
    },
    "ErrorDocument": {
      "Key": "index.html"
    }
  }
}
```

**Notes**:
- `ErrorDocument.Key` set to `index.html` enables client-side routing (React Router, etc.).
- Static website hosting is **not required** when using CloudFront with OAC. Use S3 REST endpoint instead.

#### Block Public Access Settings

| Setting | Type | Default (New Buckets) | Description |
|---------|------|-----------------------|-------------|
| `BlockPublicAcls` | boolean | `true` | Block public ACLs from being applied |
| `IgnorePublicAcls` | boolean | `true` | Ignore existing public ACLs |
| `BlockPublicPolicy` | boolean | `true` | Block bucket policies that grant public access |
| `RestrictPublicBuckets` | boolean | `true` | Restrict access to buckets with public policies |

**For CloudFront + OAC**: Keep all four `true`. Access is granted via bucket policy, not public access.

**For S3 static website hosting (public)**: Set all four to `false`.

#### Bucket Policy — Public Static Website Hosting

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::your-bucket-name/*"
    }
  ]
}
```

#### Bucket Policy — CloudFront OAC (Recommended)

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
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
    }
  ]
}
```

#### CORS Configuration

Required when assets are loaded from a different domain (e.g., a custom domain proxying to S3, or fonts/API calls from the SPA).

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedOrigins": [
      "https://your-domain.com",
      "https://*.cloudfront.net"
    ],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

| Field | Type | Description |
|-------|------|-------------|
| `AllowedHeaders` | `string[]` | Request headers allowed in preflight |
| `AllowedMethods` | `string[]` | HTTP methods; valid: `GET`, `PUT`, `POST`, `DELETE`, `HEAD` |
| `AllowedOrigins` | `string[]` | Origins; `*` wildcard supported but not with credentials |
| `ExposeHeaders` | `string[]` | Response headers exposed to browser |
| `MaxAgeSeconds` | `number` | Preflight cache duration |

#### S3 Bucket Endpoints

| Endpoint Type | Format | Use With |
|---------------|--------|----------|
| REST API endpoint | `your-bucket.s3.amazonaws.com` | CloudFront OAC (recommended) |
| REST API (path-style) | `s3.amazonaws.com/your-bucket` | Deprecated; avoid |
| Website endpoint | `your-bucket.s3-website-us-east-1.amazonaws.com` | Direct browser access; CloudFront legacy OAI |
| Regional REST endpoint | `your-bucket.s3.us-east-1.amazonaws.com` | CloudFront OAC (preferred for consistency) |

**Note**: When using CloudFront OAC, always use the **regional REST endpoint** as the CloudFront origin domain.

---

## CloudFront Distribution

### Distribution Configuration Schema

#### Origins

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `DomainName` | `string` | Yes | S3 regional REST endpoint: `bucket.s3.region.amazonaws.com` |
| `Id` | `string` | Yes | Unique identifier for this origin within the distribution |
| `OriginPath` | `string` | No | Path prefix appended to all requests to origin; default: `""` |
| `S3OriginConfig.OriginAccessIdentity` | `string` | Conditional | Empty string `""` when using OAC |
| `OriginAccessControlId` | `string` | Conditional | OAC ID when using OAC |
| `ConnectionAttempts` | `number` | No | 1–3; default: `3` |
| `ConnectionTimeout` | `number` | No | 1–10 seconds; default: `10` |
| `OriginShield.Enabled` | `boolean` | No | Default: `false` |
| `OriginShield.OriginShieldRegion` | `string` | Conditional | Required when `OriginShield.Enabled` is `true` |

#### Default Cache Behavior

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `TargetOriginId` | `string` | — | Must match an `Origins[].Id` |
| `ViewerProtocolPolicy` | `string` | `"allow-all"` | `"allow-all"`, `"https-only"`, `"redirect-to-https"` |
| `CachePolicyId` | `string` | — | Managed or custom cache policy ID |
| `OriginRequestPolicyId` | `string` | — | Controls which headers/cookies/query strings forwarded to origin |
| `ResponseHeadersPolicyId` | `string` | — | Adds/modifies response headers (e.g., security headers) |
| `Compress` | `boolean` | `false` | Enable automatic gzip/Brotli compression |
| `AllowedMethods` | `string[]` | `["GET","HEAD"]` | HTTP methods CloudFront processes; `"OPTIONS"` required for CORS |
| `CachedMethods` | `string[]` | `["GET","HEAD"]` | HTTP methods for which responses are cached |
| `FunctionAssociations` | `array` | `[]` | CloudFront Functions associations |
| `LambdaFunctionAssociations` | `array` | `[]` | Lambda@Edge associations |

#### Additional Cache Behaviors (Path Patterns)

Evaluated in order; first match wins. Default cache behavior acts as catch-all.

```json
{
  "PathPattern": "/assets/*",
  "TargetOriginId": "S3Origin",
  "ViewerProtocolPolicy": "redirect-to-https",
  "CachePolicyId": "658327ea-f89d-4fab-a63d-7e88639e58f6",
  "Compress": true
}
```

**Recommended path patterns for SPA deployment**:

| Path Pattern | Cache Policy | Purpose |
|--------------|-------------|---------|
| `/assets/*` | `CachingOptimized` (managed) | Vite-hashed JS/CSS/images; immutable |
| `/*.svg` | `CachingOptimized` (managed) | SVG assets |
| `/index.html` | `CachingDisabled` (managed) | Always serve fresh HTML |
| `*` (default) | `CachingOptimized` (managed) | All other paths |

#### Custom Error Responses — SPA Client-Side Routing

```json
{
  "CustomErrorResponses": [
    {
      "ErrorCode": 403,
      "ResponseCode": 200,
      "ResponsePagePath": "/index.html",
      "ErrorCachingMinTTL": 0
    },
    {
      "ErrorCode": 404,
      "ResponseCode": 200,
      "ResponsePagePath": "/index.html",
      "ErrorCachingMinTTL": 0
    }
  ]
}
```

**Note**: With S3 REST endpoint + OAC, unknown paths return HTTP 403 (AccessDenied), not 404. Both 403 and 404 must be mapped.

#### Distribution Settings

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `Enabled` | `boolean` | `true` | Enable/disable distribution |
| `Comment` | `string` | `""` | Free-text description |
| `PriceClass` | `string` | `"PriceClass_All"` | `"PriceClass_100"` (US/EU), `"PriceClass_200"` (US/EU/Asia), `"PriceClass_All"` |
| `Aliases` | `string[]` | `[]` | Custom domain names (CNAMEs); requires ACM certificate |
| `ViewerCertificate.ACMCertificateArn` | `string` | — | ACM certificate ARN; must be in `us-east-1` |
| `ViewerCertificate.SSLSupportMethod` | `string` | — | `"sni-only"` (recommended) or `"vip"` (legacy, costly) |
| `ViewerCertificate.MinimumProtocolVersion` | `string` | `"TLSv1"` | `"TLSv1.2_2021"` recommended |
| `HttpVersion` | `string` | `"http2"` | `"http1.1"`, `"http2"`, `"http2and3"`, `"http3"` |
| `IsIPV6Enabled` | `boolean` | `true` | Enable IPv6 |
| `DefaultRootObject` | `string` | `""` | Object returned for root URL requests; typically `"index.html"` |
| `Logging` | `object` | — | Access log configuration |
| `WebACLId` | `string` | `""` | AWS WAF Web ACL ARN |

#### Managed Cache Policy IDs

| Policy Name | ID | TTL (min/default/max) | Description |
|-------------|----|-----------------------|-------------|
| `CachingOptimized` | `658327ea-f89d-4fab-a63d-7e88639e58f6` | 1s / 24h / 31,536,000s | Default for static assets |
| `CachingDisabled` | `4135ea2d-6df8-44a3-9df3-4b5a84be39ad` | 0 / 0 / 0 | No caching; for `index.html` |
| `CachingOptimizedForUncompressedObjects` | `b2884449-e4de-46a7-ac36-70bc7f1ddd6d` | 1s / 24h / 31,536,000s | Like CachingOptimized but no compression |
| `Elemental-MediaPackage` | `08627262-05a9-4f76-9ded-b50ca2e3a84f` | 0 / 0 / 0 | Media streaming |
| `UseOriginCacheControlHeaders` | `83da9c7e-98b4-4e11-a168-04f0df8e2c65` | 0 / 0 / 31,536,000s | Pass-through from origin headers |

#### Managed Origin Request Policy IDs

| Policy Name | ID | Forwards |
|-------------|----|---------:|
| `AllViewer` | `216adef6-5c7f-47e4-b989-5492eafa07d3` | All headers, cookies, query strings |
| `CORS-S3Origin` | `88a5eaf4-2fd4-4709-b370-b4c650ea3fcf` | CORS headers to S3 |
| `CORS-CustomOrigin` | `59781a5b-3903-41f3-afcb-af62929ccde1` | CORS headers to custom origin |
| `UserAgentRefererHeaders` | `acba4595-bd28-49b8-b9fe-13317c0390fa` | User-Agent and Referer only |

#### Managed Response Headers Policy IDs

| Policy Name | ID | Description |
|-------------|----|-------------|
| `SecurityHeadersPolicy` | `67f7725c-6f97-4210-82d7-5512b31e9d03` | HSTS, CSP, XFO, XSS, nosniff |
| `CORSWithPreflightAndSecurityHeadersPolicy` | `eaab4381-ed33-4a86-88ca-d9558dc6cd63` | CORS preflight + security headers |
| `SimpleCORS` | `60669652-455b-4ae9-85a4-c4c02393f86c` | Basic CORS headers only |

---

## Origin Access Control (OAC)

OAC replaces the legacy Origin Access Identity (OAI). Required for S3 server-side encryption with AWS KMS.

### OAC Configuration Schema

| Field | Type | Required | Values | Description |
|-------|------|----------|--------|-------------|
| `Name` | `string` | Yes | — | Descriptive name |
| `Description` | `string` | No | — | Free-text description |
| `SigningProtocol` | `string` | Yes | `"sigv4"` | Signing protocol; only `"sigv4"` supported |
| `SigningBehavior` | `string` | Yes | See below | When to sign requests |
| `OriginAccessControlOriginType` | `string` | Yes | See below | Type of origin |

**`SigningBehavior` values**:

| Value | Description |
|-------|-------------|
| `"always"` | Always sign requests; use with S3 |
| `"never"` | Never sign; disables OAC functionality |
| `"no-override"` | Sign only if origin does not include `Authorization` header |

**`OriginAccessControlOriginType` values**:

| Value | Description |
|-------|-------------|
| `"s3"` | Amazon S3 |
| `"mediastore"` | AWS Elemental MediaStore |
| `"mediapackagev2"` | AWS Elemental MediaPackage v2 |
| `"lambda"` | Lambda function URL |

### OAC Creation JSON

```json
{
  "Name": "2048-game-oac",
  "Description": "OAC for 2048 game S3 bucket",
  "SigningProtocol": "sigv4",
  "SigningBehavior": "always",
  "OriginAccessControlOriginType": "s3"
}
```

---

## AWS Amplify

### Hosting Configuration

#### Branch Settings

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `branchName` | `string` | — | Git branch to deploy |
| `stage` | `string` | `"NONE"` | `"PRODUCTION"`, `"BETA"`, `"DEVELOPMENT"`, `"EXPERIMENTAL"`, `"PULL_REQUEST"` |
| `enableAutoBuild` | `boolean` | `true` | Trigger build on push |
| `enablePullRequestPreview` | `boolean` | `false` | Deploy PR previews |
| `framework` | `string` | `""` | Auto-detected; `"React"` for this project |
| `ttl` | `number` | `5` | CDN TTL for static assets in seconds (0–600) |

#### Build Settings — `amplify.yml`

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

| Field | Type | Description |
|-------|------|-------------|
| `version` | `number` | Schema version; must be `1` |
| `frontend.phases.preBuild.commands` | `string[]` | Commands run before build |
| `frontend.phases.build.commands` | `string[]` | Build commands |
| `frontend.artifacts.baseDirectory` | `string` | Directory containing build output; `dist` for Vite |
| `frontend.artifacts.files` | `string[]` | Files to deploy from `baseDirectory`; `['**/*']` for all |
| `frontend.cache.paths` | `string[]` | Paths to cache between builds |

#### Environment Variables in Amplify

| Setting | Description |
|---------|-------------|
| Variable name | Must use `VITE_` prefix for client-side exposure |
| Scope | Per-app or per-branch |
| Secret | Marked as secret; not shown in console after save |
| System variables | Injected by Amplify: `AWS_APP_ID`, `AWS_BRANCH`, `AWS_COMMIT_ID`, `AWS_JOB_ID` |

**Amplify system environment variables**:

| Variable | Description |
|----------|-------------|
| `AWS_APP_ID` | Amplify app ID |
| `AWS_BRANCH` | Branch being built |
| `AWS_COMMIT_ID` | Git commit SHA |
| `AWS_JOB_ID` | Build job ID |
| `AWS_REGION` | Region where app is hosted |
| `_LIVE_UPDATES` | JSON array of tool version updates |

#### Rewrites and Redirects — SPA Configuration

```json
[
  {
    "source": "</^[^.]+$|\\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json)$)([^.]+$)/>",
    "target": "/index.html",
    "status": "200",
    "condition": null
  }
]
```

**Status codes for Amplify redirects**:

| Code | Type | Description |
|------|------|-------------|
| `200` | Rewrite | Serve target file while preserving original URL |
| `301` | Redirect | Permanent redirect |
| `302` | Redirect | Temporary redirect |
| `404` | Not Found | Custom 404 page |
| `404-200` | Rewrite | Serve target on 404 (SPA fallback) |

#### Custom Domain in Amplify

| Field | Description |
|-------|-------------|
| `domainName` | Apex domain (e.g., `example.com`) |
| `subDomainSettings[].prefix` | Subdomain prefix; empty string for apex |
| `subDomainSettings[].branchName` | Branch to associate with subdomain |
| `enableAutoSubDomain` | Auto-create subdomains for branches |

---

## Route 53

### Record Types Used in AWS Deployments

| Record Type | Use Case | Value Format |
|-------------|----------|-------------|
| `A` | Apex domain to CloudFront or Amplify | Alias target |
| `AAAA` | Apex domain IPv6 to CloudFront | Alias target |
| `CNAME` | Subdomain to CloudFront domain | `d1234abcd.cloudfront.net` |
| `TXT` | Domain ownership verification (ACM, Amplify) | Quoted string |

**Note**: `CNAME` records cannot be created at the zone apex. Use `A`/`AAAA` Alias records instead.

### Alias Record Configuration

```json
{
  "Name": "example.com",
  "Type": "A",
  "AliasTarget": {
    "DNSName": "d1234abcdef.cloudfront.net",
    "EvaluateTargetHealth": false,
    "HostedZoneId": "Z2FDTNDATAQYW2"
  }
}
```

### CloudFront Hosted Zone IDs (for Alias records)

| Region | Hosted Zone ID |
|--------|---------------|
| Global (CloudFront) | `Z2FDTNDATAQYW2` |

**Note**: All CloudFront distributions share the same hosted zone ID regardless of origin region.

### Amplify Hosted Zone IDs (for Alias records)

| AWS Region | Hosted Zone ID |
|------------|---------------|
| us-east-1 | `Z2FDTNDATAQYW2` |
| us-east-2 | `Z2OJLYMUO9EFXC` |
| us-west-1 | `Z2OJLYMUO9EFXC` |
| us-west-2 | `Z2OJLYMUO9EFXC` |
| eu-west-1 | `Z2OJLYMUO9EFXC` |
| eu-central-1 | `Z2OJLYMUO9EFXC` |
| ap-northeast-1 | `Z2OJLYMUO9EFXC` |
| ap-southeast-1 | `Z2OJLYMUO9EFXC` |
| ap-southeast-2 | `Z2OJLYMUO9EFXC` |

**Note**: Verify exact hosted zone ID from the AWS Amplify console under the custom domain settings for your region.

### ACM Validation CNAME Records

When ACM issues a certificate using DNS validation, it provides CNAME records to add to Route 53.

| Field | Description |
|-------|-------------|
| `Name` | Generated subdomain (e.g., `_abc123.example.com`) |
| `Type` | Always `CNAME` |
| `Value` | ACM validation domain (e.g., `_xyz456.acm-validations.aws`) |
| TTL | `300` seconds recommended |

---

## ACM (Certificate Manager)

### Certificate Regions

| Deployment Target | Required Certificate Region |
|-------------------|-----------------------------|
| CloudFront | `us-east-1` (N. Virginia) — **always**, regardless of origin region |
| Amplify | Same region as Amplify app |
| API Gateway (edge-optimized) | `us-east-1` |
| API Gateway (regional) | Same region as API Gateway |
| ALB / ELB | Same region as load balancer |

### Certificate Request Schema

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `DomainName` | `string` | Yes | Primary domain (e.g., `example.com`) |
| `SubjectAlternativeNames` | `string[]` | No | Additional domains (e.g., `www.example.com`, `*.example.com`) |
| `ValidationMethod` | `string` | Yes | `"DNS"` or `"EMAIL"` |
| `IdempotencyToken` | `string` | No | Deduplication token (max 32 chars) |
| `KeyAlgorithm` | `string` | No | `"RSA_2048"` (default), `"RSA_4096"`, `"EC_prime256v1"`, `"EC_secp384r1"` |

### Certificate Status Values

| Status | Description |
|--------|-------------|
| `PENDING_VALIDATION` | Awaiting DNS or email validation |
| `ISSUED` | Certificate active and valid |
| `INACTIVE` | Not associated with any AWS resource |
| `EXPIRED` | Past expiration date |
| `VALIDATION_TIMED_OUT` | Validation not completed within 72 hours |
| `REVOKED` | Certificate has been revoked |
| `FAILED` | Issuance failed |

### Certificate Renewal

- ACM auto-renews certificates issued via ACM when in use (associated with an AWS resource).
- Certificates not associated with resources are not automatically renewed.
- DNS-validated certificates renew automatically when CNAME records remain in place.

---

## IAM Policy Templates

### S3 Deployment Policy

Grants permission to upload files to S3 and invalidate CloudFront cache.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "S3DeployAccess",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:ListBucket",
        "s3:GetBucketLocation",
        "s3:PutObjectAcl"
      ],
      "Resource": [
        "arn:aws:s3:::your-bucket-name",
        "arn:aws:s3:::your-bucket-name/*"
      ]
    },
    {
      "Sid": "CloudFrontInvalidation",
      "Effect": "Allow",
      "Action": [
        "cloudfront:CreateInvalidation",
        "cloudfront:GetInvalidation",
        "cloudfront:ListInvalidations"
      ],
      "Resource": "arn:aws:cloudfront::ACCOUNT_ID:distribution/DISTRIBUTION_ID"
    }
  ]
}
```

### S3 Bucket Management Policy

Full bucket management including creation and configuration.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "S3BucketManagement",
      "Effect": "Allow",
      "Action": [
        "s3:CreateBucket",
        "s3:DeleteBucket",
        "s3:GetBucketPolicy",
        "s3:PutBucketPolicy",
        "s3:DeleteBucketPolicy",
        "s3:GetBucketWebsite",
        "s3:PutBucketWebsite",
        "s3:DeleteBucketWebsite",
        "s3:GetBucketCORS",
        "s3:PutBucketCORS",
        "s3:DeleteBucketCors",
        "s3:GetBucketPublicAccessBlock",
        "s3:PutBucketPublicAccessBlock",
        "s3:GetBucketVersioning",
        "s3:PutBucketVersioning",
        "s3:ListAllMyBuckets"
      ],
      "Resource": "*"
    }
  ]
}
```

### CloudFront Management Policy

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "CloudFrontManagement",
      "Effect": "Allow",
      "Action": [
        "cloudfront:CreateDistribution",
        "cloudfront:UpdateDistribution",
        "cloudfront:GetDistribution",
        "cloudfront:GetDistributionConfig",
        "cloudfront:ListDistributions",
        "cloudfront:DeleteDistribution",
        "cloudfront:CreateInvalidation",
        "cloudfront:GetInvalidation",
        "cloudfront:ListInvalidations",
        "cloudfront:CreateOriginAccessControl",
        "cloudfront:GetOriginAccessControl",
        "cloudfront:UpdateOriginAccessControl",
        "cloudfront:DeleteOriginAccessControl",
        "cloudfront:ListOriginAccessControls"
      ],
      "Resource": "*"
    }
  ]
}
```

### Amplify Deployment Policy

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AmplifyDeployAccess",
      "Effect": "Allow",
      "Action": [
        "amplify:CreateApp",
        "amplify:UpdateApp",
        "amplify:DeleteApp",
        "amplify:GetApp",
        "amplify:ListApps",
        "amplify:CreateBranch",
        "amplify:UpdateBranch",
        "amplify:DeleteBranch",
        "amplify:GetBranch",
        "amplify:ListBranches",
        "amplify:StartJob",
        "amplify:StopJob",
        "amplify:GetJob",
        "amplify:ListJobs",
        "amplify:CreateDeployment",
        "amplify:StartDeployment",
        "amplify:CreateDomainAssociation",
        "amplify:UpdateDomainAssociation",
        "amplify:DeleteDomainAssociation",
        "amplify:GetDomainAssociation"
      ],
      "Resource": "*"
    }
  ]
}
```

### Route 53 Record Management Policy

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "Route53RecordManagement",
      "Effect": "Allow",
      "Action": [
        "route53:ChangeResourceRecordSets",
        "route53:GetHostedZone",
        "route53:ListHostedZones",
        "route53:ListResourceRecordSets",
        "route53:GetChange"
      ],
      "Resource": [
        "arn:aws:route53:::hostedzone/HOSTED_ZONE_ID",
        "arn:aws:route53:::change/*"
      ]
    },
    {
      "Sid": "Route53ListZones",
      "Effect": "Allow",
      "Action": "route53:ListHostedZones",
      "Resource": "*"
    }
  ]
}
```

### ACM Certificate Policy

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ACMCertificateManagement",
      "Effect": "Allow",
      "Action": [
        "acm:RequestCertificate",
        "acm:DescribeCertificate",
        "acm:ListCertificates",
        "acm:DeleteCertificate",
        "acm:GetCertificate",
        "acm:AddTagsToCertificate",
        "acm:ListTagsForCertificate"
      ],
      "Resource": "*"
    }
  ]
}
```

---

## AWS CLI Command Reference

### S3 Commands

#### Create Bucket

```bash
aws s3api create-bucket \
  --bucket BUCKET_NAME \
  --region REGION \
  --create-bucket-configuration LocationConstraint=REGION
```

| Flag | Required | Description |
|------|----------|-------------|
| `--bucket` | Yes | Bucket name |
| `--region` | No | Defaults to CLI config; must match `LocationConstraint` |
| `--create-bucket-configuration` | Conditional | Omit for `us-east-1` |

#### Block Public Access

```bash
aws s3api put-public-access-block \
  --bucket BUCKET_NAME \
  --public-access-block-configuration \
    "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"
```

#### Apply Bucket Policy

```bash
aws s3api put-bucket-policy \
  --bucket BUCKET_NAME \
  --policy file://bucket-policy.json
```

#### Configure Static Website Hosting

```bash
aws s3api put-bucket-website \
  --bucket BUCKET_NAME \
  --website-configuration '{
    "IndexDocument": {"Suffix": "index.html"},
    "ErrorDocument": {"Key": "index.html"}
  }'
```

#### Configure CORS

```bash
aws s3api put-bucket-cors \
  --bucket BUCKET_NAME \
  --cors-configuration file://cors.json
```

#### Sync Build Output to S3

```bash
aws s3 sync dist/ s3://BUCKET_NAME/ \
  --delete \
  --cache-control "max-age=31536000,public,immutable" \
  --exclude "index.html"

aws s3 cp dist/index.html s3://BUCKET_NAME/index.html \
  --cache-control "no-cache,no-store,must-revalidate" \
  --content-type "text/html"
```

| Flag | Description |
|------|-------------|
| `--delete` | Remove files in destination not present in source |
| `--cache-control` | Set `Cache-Control` header on uploaded objects |
| `--exclude PATTERN` | Exclude matching files from sync |
| `--include PATTERN` | Re-include excluded files |
| `--content-type` | Override MIME type |
| `--acl` | Set object ACL (e.g., `public-read`); avoid with OAC |
| `--dryrun` | Preview without making changes |
| `--storage-class` | `STANDARD` (default), `INTELLIGENT_TIERING`, `STANDARD_IA`, etc. |

### CloudFront Commands

#### Create Origin Access Control

```bash
aws cloudfront create-origin-access-control \
  --origin-access-control-config file://oac-config.json
```

#### Create Distribution

```bash
aws cloudfront create-distribution \
  --distribution-config file://distribution-config.json
```

#### Get Distribution Config (for updates)

```bash
aws cloudfront get-distribution-config \
  --id DISTRIBUTION_ID
```

#### Update Distribution

```bash
aws cloudfront update-distribution \
  --id DISTRIBUTION_ID \
  --distribution-config file://updated-config.json \
  --if-match ETAG
```

**Note**: `--if-match` value is the `ETag` returned by `get-distribution-config`.

#### Create Cache Invalidation

```bash
aws cloudfront create-invalidation \
  --distribution-id DISTRIBUTION_ID \
  --paths "/*"
```

| Invalidation path | Matches |
|-------------------|---------|
| `/*` | All files (counts as one invalidation path) |
| `/index.html` | Only `/index.html` |
| `/assets/*` | All files under `/assets/` |

**Note**: First 1,000 invalidation paths per month are free. `/*` counts as one path.

#### Wait for Distribution Deployment

```bash
aws cloudfront wait distribution-deployed \
  --id DISTRIBUTION_ID
```

#### List Distributions

```bash
aws cloudfront list-distributions \
  --query "DistributionList.Items[*].{Id:Id,Domain:DomainName,Status:Status}"
```

### ACM Commands

#### Request Certificate (must run in us-east-1 for CloudFront)

```bash
aws acm request-certificate \
  --domain-name example.com \
  --subject-alternative-names www.example.com \
  --validation-method DNS \
  --region us-east-1
```

#### Describe Certificate (get DNS validation records)

```bash
aws acm describe-certificate \
  --certificate-arn arn:aws:acm:us-east-1:ACCOUNT_ID:certificate/CERT_ID \
  --region us-east-1 \
  --query "Certificate.DomainValidationOptions"
```

#### Wait for Certificate Issuance

```bash
aws acm wait certificate-validated \
  --certificate-arn arn:aws:acm:us-east-1:ACCOUNT_ID:certificate/CERT_ID \
  --region us-east-1
```

### Route 53 Commands

#### List Hosted Zones

```bash
aws route53 list-hosted-zones \
  --query "HostedZones[*].{Name:Name,Id:Id}"
```

#### Upsert DNS Record

```bash
aws route53 change-resource-record-sets \
  --hosted-zone-id HOSTED_ZONE_ID \
  --change-batch file://record-change.json
```

**`record-change.json` for CloudFront Alias**:

```json
{
  "Changes": [
    {
      "Action": "UPSERT",
      "ResourceRecordSet": {
        "Name": "example.com",
        "Type": "A",
        "AliasTarget": {
          "HostedZoneId": "Z2FDTNDATAQYW2",
          "DNSName": "d1234abcdef.cloudfront.net",
          "EvaluateTargetHealth": false
        }
      }
    }
  ]
}
```

**`Action` values**: `CREATE`, `DELETE`, `UPSERT`

#### Get Change Status

```bash
aws route53 get-change \
  --id CHANGE_ID
```

**Change status values**: `PENDING`, `INSYNC`

### Amplify Commands

#### Create Amplify App

```bash
aws amplify create-app \
  --name "2048-react-game" \
  --repository "https://github.com/org/repo" \
  --platform WEB \
  --build-spec file://amplify.yml
```

#### Create Branch

```bash
aws amplify create-branch \
  --app-id APP_ID \
  --branch-name main \
  --stage PRODUCTION \
  --enable-auto-build
```

#### Start Manual Deployment (without Git)

```bash
aws amplify create-deployment \
  --app-id APP_ID \
  --branch-name main

# Upload zip of dist/ contents
aws amplify start-deployment \
  --app-id APP_ID \
  --branch-name main \
  --job-id JOB_ID \
  --source-url S3_SIGNED_URL
```

#### Get Job Status

```bash
aws amplify get-job \
  --app-id APP_ID \
  --branch-name main \
  --job-id JOB_ID \
  --query "job.summary.status"
```

**Job status values**: `PENDING`, `PROVISIONING`, `RUNNING`, `FAILED`, `SUCCEED`, `CANCELLING`, `CANCELLED`

---

## Error Code Reference

### S3 Error Codes

| Error Code | HTTP Status | Cause | Resolution |
|------------|-------------|-------|------------|
| `AccessDenied` | 403 | Missing bucket policy, block public access, or wrong IAM permissions | Check bucket policy and IAM; disable block public access if using public hosting |
| `NoSuchBucket` | 404 | Bucket does not exist or wrong region | Verify bucket name and region |
| `BucketAlreadyExists` | 409 | Bucket name taken globally | Choose a different bucket name |
| `BucketAlreadyOwnedByYou` | 409 | Bucket with same name already owned by your account | Bucket already exists; proceed |
| `NoSuchKey` | 404 | Object not found in bucket | Verify object key and sync was successful |
| `EntityTooLarge` | 400 | Single upload > 5 GB | Use multipart upload |
| `InvalidBucketName` | 400 | Bucket name does not conform to DNS rules | Use lowercase letters, numbers, hyphens; 3–63 chars |
| `MalformedPolicy` | 400 | Invalid bucket policy JSON | Validate JSON and ARN format |
| `InvalidLocationConstraint` | 400 | `LocationConstraint` mismatch or us-east-1 specified explicitly | Omit `LocationConstraint` for us-east-1 |

### CloudFront Error Codes

| Error Code | HTTP Status | Cause | Resolution |
|------------|-------------|-------|------------|
| `403 AccessDenied` | 403 | OAC/OAI misconfiguration; S3 path not accessible | Verify OAC ID on origin, S3 bucket policy includes CloudFront service principal and distribution ARN |
| `404 Not Found` | 404 | S3 object not found (REST endpoint) | Verify object exists; configure custom error response to serve `index.html` |
| `502 Bad Gateway` | 502 | CloudFront cannot connect to origin | Verify S3 endpoint URL; check regional vs global endpoint |
| `504 Gateway Timeout` | 504 | Origin did not respond in time | Check origin connection/read timeouts in distribution config |
| `InvalidViewerCertificate` | 400 | ACM cert not in `us-east-1` or not validated | Request/validate cert in `us-east-1` |
| `CNAMEAlreadyExists` | 409 | Domain alias already in use by another distribution | Remove alias from other distribution or use different domain |
| `TooManyInvalidationsInProgress` | 429 | More than 3,000 concurrent invalidation paths | Wait for current invalidations to complete |
| `DistributionAlreadyExists` | 409 | Duplicate distribution with same `CallerReference` | Use unique `CallerReference` per create request |

### ACM Error Codes

| Error Code | HTTP Status | Cause | Resolution |
|------------|-------------|-------|------------|
| `LimitExceededException` | 400 | Account certificate limit reached (default: 2,500 per region) | Request limit increase or delete unused certificates |
| `InvalidDomainValidationOptionsException` | 400 | Domain name format invalid | Use valid FQDN; wildcards only as leftmost label |
| `RequestInProgressException` | 409 | Identical request already in progress | Wait or use `IdempotencyToken` to retrieve existing request |
| `ResourceNotFoundException` | 404 | Certificate ARN not found or wrong region | Verify ARN and that you are in the correct region |
| `ValidationTimedOut` | — | DNS/email validation not completed within 72 hours | Re-request certificate; ensure CNAME records are live |

### Route 53 Error Codes

| Error Code | HTTP Status | Cause | Resolution |
|------------|-------------|-------|------------|
| `InvalidChangeBatch` | 400 | Invalid record set format or conflicting records | Validate JSON; check for existing CNAME at apex |
| `NoSuchHostedZone` | 404 | Hosted zone ID incorrect | Verify hosted zone ID with `list-hosted-zones` |
| `InvalidInput` | 400 | Malformed request | Check field formats and required values |
| `PriorRequestNotComplete` | 400 | Previous change not yet propagated | Wait for prior change to reach `INSYNC` status |
| `InvalidChangeBatch: [Tried to create a CNAME record at the zone apex]` | 400 | CNAME at apex not allowed | Use Alias A/AAAA record instead |
| `Throttling` | 400 | API rate limit exceeded (5 requests/second default) | Implement exponential backoff |

### Amplify Error Codes

| Error Code | HTTP Status | Cause | Resolution |
|------------|-------------|-------|------------|
| `NotFoundException` | 404 | App, branch, or job not found | Verify app ID, branch name, and job ID |
| `LimitExceededException` | 429 | Too many apps or branches | Delete unused resources or request limit increase |
| `UnauthorizedException` | 401 | Missing or invalid credentials | Check IAM permissions and AWS credentials |
| `BadRequestException` | 400 | Invalid build spec or configuration | Validate `amplify.yml` against schema |
| `DependentServiceFailureException` | 500 | Underlying service (CodeBuild, etc.) failure | Retry; check CloudWatch Logs for build output |
| Build: `FAILED` status | — | Build command exited non-zero | Check Amplify build logs; verify `npm run build` succeeds locally |

### Vite Build Errors

| Error | Cause | Resolution |
|-------|-------|------------|
| `Could not resolve "..."` | Missing dependency | Run `npm install`; check `package.json` |
| `[vite]: Rollup failed to resolve import` | Incorrect import path or missing module | Check relative import paths; install missing packages |
| `Environment variable "VITE_X" is not defined` | Missing `.env` file or unset variable in CI | Add variable to `.env.production` or CI environment |
| `TypeScript error: ...` | Type errors blocking build (`noEmit: false`) | Fix type errors or run `npm run typecheck` to see all errors |
| `chunk "X" is too large` | Single chunk exceeds `chunkSizeWarningLimit` | Add `manualChunks` to `build.rollupOptions.output` |
| `base` path asset 404 in production | `base` in `vite.config.ts` does not match deployment path | Set `base` to match CloudFront origin path or `"/"` for root |

---

## Cross-References

- Need step-by-step instructions? See [Deploy to AWS How-to](../how-to/deploy-to-aws.md)
- New to this? Try the [AWS Deployment Tutorial](../tutorials/deploy-to-aws.md)
