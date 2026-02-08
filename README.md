# TickKet - Event Ticketing Platform

> A modern, serverless event ticketing platform built with Next.js 16, deployed on AWS infrastructure with Lambda, CloudFront, and S3.

## 🎯 Overview

TickKet is a full-stack event management and ticketing platform that enables organizers to create, manage, and sell tickets for events while providing attendees with a seamless ticket purchasing and management experience.

## ✨ Key Features

### For Event Organizers
- **Event Creation & Management** - Create and customize events with detailed information
- **Ticket Management** - Define ticket types, pricing, and availability
- **Organizer Dashboard** - Real-time analytics and ticket sales tracking
- **Revenue Tracking** - Monitor sales performance and revenue metrics

### For Attendees
- **Event Discovery** - Browse and search available events
- **Ticket Purchase** - Secure ticket purchasing flow
- **Ticket Management** - View and manage purchased tickets
- **Market Place** - Secondary ticket marketplace for resale

### Platform Features
- **User Authentication** - Secure user accounts and authentication
- **Responsive Design** - Mobile-first, responsive UI
- **Real-time Updates** - Live ticket availability updates
- **Notifications** - Email and in-app notifications
- **Settings Management** - Customizable user preferences

## 🏗️ Tech Stack

### Frontend
- **Framework**: Next.js 16.1.6 (App Router)
- **Runtime**: React with Turbopack
- **Styling**: Tailwind CSS (assumed)
- **TypeScript**: Type-safe development

### Backend & Infrastructure
- **Compute**: AWS Lambda (serverless functions)
- **CDN**: Amazon CloudFront (global content delivery)
- **Storage**: Amazon S3 (static assets)
- **Build Tool**: OpenNext v3.9.14 (Next.js to AWS adapter)

### Deployment Architecture
```
┌─────────────┐
│   Route 53  │  (DNS - Custom Domain)
└──────┬──────┘
       │
┌──────▼──────────┐
│   CloudFront    │  (CDN + SSL/TLS)
└────┬───────┬────┘
     │       │
     │       └──────────┐
     │                  │
┌────▼─────┐    ┌──────▼──────┐
│ Lambda   │    │     S3      │
│ (Server) │    │  (Assets)   │
└──────────┘    └─────────────┘
```



## 📋 Prerequisites

- **Node.js**: 18.x or 20.x
- **npm**: 9.x or higher
- **AWS Account**: With appropriate permissions
- **AWS CLI**: Configured with credentials (optional but recommended)
- **Git**: For version control

## 🚀 Quick Start

### Local Development

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/tickket.git
   cd tickket
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

4. **Run development server**
   ```bash
   npm run dev
   ```

5. **Open browser**
   ```
   http://localhost:3000
   ```

### Production Build

1. **Build for production**
   ```bash
   npm run build
   ```

2. **Test production build locally**
   ```bash
   npm start
   ```

## 📁 Project Structure

```
TickKet/
├── app/                          # Next.js App Router
│   ├── about/                    # About page
│   ├── api/                      # API routes
│   ├── create-event/             # Event creation
│   ├── dashboard/                # Dashboard pages
│   │   ├── organizer/            # Organizer dashboard
│   │   └── tickets/              # Ticket management
│   ├── events/                   # Event listings & details
│   │   └── [id]/                 # Dynamic event pages
│   ├── faq/                      # FAQ page
│   ├── market/                   # Marketplace
│   ├── my-tickets/               # User tickets
│   ├── privacy/                  # Privacy policy
│   ├── settings/                 # User settings
│   │   └── notifications/        # Notification settings
│   └── terms/                    # Terms of service
├── public/                       # Static assets
│   ├── favicon.ico
│   ├── manifest.webmanifest
│   └── *.svg                     # SVG assets
├── .env.local                    # Environment variables (not in git)
├── .env.example                  # Example environment variables
├── next.config.js/ts             # Next.js configuration
├── package.json                  # Dependencies
├── tsconfig.json                 # TypeScript configuration
└── tailwind.config.js/ts         # Tailwind CSS configuration
```

## 🌐 Application Routes

| Route | Type | Description |
|-------|------|-------------|
| `/` | SSR | Homepage |
| `/about` | SSR | About page |
| `/events` | SSR | Event listings |
| `/events/[id]` | SSR | Event details |
| `/create-event` | SSR | Create new event |
| `/dashboard/organizer` | SSR | Organizer dashboard |
| `/dashboard/tickets` | SSR | Ticket management |
| `/market` | SSR | Ticket marketplace |
| `/my-tickets` | SSR | User's purchased tickets |
| `/settings` | SSR | User settings |
| `/settings/notifications` | SSR | Notification preferences |
| `/faq` | SSR | FAQ page |
| `/privacy` | SSR | Privacy policy |
| `/terms` | SSR | Terms of service |
| `/manifest.webmanifest` | Static | PWA manifest |
| `/robots.txt` | Static | SEO robots file |
| `/sitemap.xml` | Static | SEO sitemap |

**Legend**: SSR = Server-Side Rendered (ƒ symbol in build output)

## 🔧 Configuration

### Environment Variables

Create a `.env.local` file in the root directory:

```env
# Reown Project ID (get from https://cloud.reown.com)
NEXT_PUBLIC_PROJECT_ID=your_project_id_here

# Supabase (if using)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# AWS (for local development/testing)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key

# Add other environment variables as needed
```

### Next.js Configuration

The `next.config.js` file contains build and runtime configuration. Key settings:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Add your configuration here
  images: {
    // Configure image optimization if needed
    remotePatterns: [
      // Add allowed image domains
    ],
  },
};

module.exports = nextConfig;
```

## 📦 Build Process

The project uses OpenNext to convert Next.js builds into AWS-compatible serverless functions:

```bash
# Standard Next.js build
npm run build

# OpenNext build for AWS deployment
npx @opennextjs/aws build
```

### Build Output (.open-next/)

```
.open-next/
├── server-functions/
│   └── default/              # Main Lambda function
│       ├── index.mjs         # Lambda handler
│       ├── .next/            # Next.js build output
│       └── node_modules/     # Dependencies
├── assets/                   # Static files for S3
│   ├── _next/                # Next.js static assets
│   └── *.svg, *.ico          # Public files
├── cache/                    # ISR cache (optional)
├── image-optimization-function/  # Image optimization Lambda
├── revalidation-function/    # ISR revalidation Lambda
└── warmer-function/          # Lambda warmer (optional)
```

## 🚀 Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for comprehensive deployment instructions including:

- AWS account setup
- Lambda function deployment
- S3 bucket configuration
- CloudFront distribution setup
- Custom domain configuration with ACM
- Environment variable management

### Quick Deployment Checklist

- [ ] AWS account created and configured
- [ ] Next.js app built with OpenNext
- [ ] Lambda function created and code uploaded
- [ ] S3 bucket created and assets uploaded
- [ ] CloudFront distribution configured
- [ ] SSL certificate issued via ACM
- [ ] Custom domain pointed to CloudFront
- [ ] Environment variables configured
- [ ] Testing completed

## 🧪 Testing

```bash
# Run tests (if configured)
npm test

# Run linting
npm run lint

# Type checking
npm run type-check
```

## 📊 Monitoring & Logging

### CloudWatch Logs
All Lambda function logs are automatically sent to CloudWatch Logs:

```
Log Group: /aws/lambda/your-function-name
```

### Metrics to Monitor
- Lambda invocation count
- Lambda duration
- Lambda errors
- CloudFront cache hit rate
- S3 request count

### Setting Up Alarms
See [DEPLOYMENT.md](./DEPLOYMENT.md#monitoring-and-alerts) for CloudWatch alarm configuration.

## 🐛 Troubleshooting

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for common issues and solutions.

### Quick Fixes

**Build Issues**
```bash
# Clean build artifacts
rm -rf .next .open-next node_modules
npm install
npm run build
```

**Lambda Function URL returns 403**
- Check Function URL auth type is set to NONE
- Verify Lambda execution role has necessary permissions

**CloudFront returns 502/504**
- Check Lambda function timeout (increase to 30s)
- Check Lambda memory (increase to 1024MB)
- Review CloudWatch logs for errors

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Team

- **Enuma Victoria** -  - [GitHub](https://github.com/victoria-cloud-AE)
 App Built with ❤️ by [Jeremiah](https://github.com/jeremiah-eth)

## 🙏 Acknowledgments

- Next.js team for the amazing framework
- OpenNext for AWS Lambda adapter
- AWS for serverless infrastructure

## 📚 Additional Documentation

- [Architecture Guide](./ARCHITECTURE.md) - Technical architecture details
- [Deployment Guide](./DEPLOYMENT.md) - Complete AWS deployment walkthrough
- [API Documentation](./API.md) - API endpoints and usage
- [Troubleshooting](./TROUBLESHOOTING.md) - Common issues and solutions


