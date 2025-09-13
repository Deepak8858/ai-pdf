# AI PDF - Comprehensive SaaS Platform

[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.0-38B2AC)](https://tailwindcss.com/)
[![AWS SDK](https://img.shields.io/badge/AWS%20SDK-v3-FF9900)](https://aws.amazon.com/sdk-for-javascript/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

A cutting-edge SaaS platform for AI-powered PDF document management, analysis, and processing. Built with modern technologies and enterprise-grade architecture for scalability and performance.

## 🚀 Features

### 🤖 AI-Powered Analysis
- **Document Summarization**: Generate concise summaries of lengthy PDFs
- **Question Answering**: Ask questions about document content and get intelligent responses
- **Content Extraction**: Extract key information, tables, and data points
- **Multi-language Support**: Translate and analyze documents in various languages
- **Semantic Search**: Find relevant content using natural language queries

### 📄 Document Processing
- **OCR Technology**: Convert scanned documents to searchable text
- **Batch Processing**: Handle multiple documents simultaneously
- **Format Support**: Process various PDF types including text-based and image-based
- **Metadata Extraction**: Automatically extract document properties and information
- **Version Control**: Track document changes and maintain history

### 🔐 Security & Authentication
- **Clerk Integration**: Secure authentication with social providers
- **Role-Based Access**: Control permissions and access levels
- **Data Encryption**: End-to-end encryption for sensitive documents
- **SOC 2 Compliance**: Enterprise-grade security standards
- **Audit Logging**: Track all user activities and document access

### 💳 Subscription Management
- **Stripe Integration**: Seamless payment processing
- **Multiple Plans**: Free, Pro, and Enterprise tiers
- **Usage Tracking**: Monitor API calls and document processing
- **Billing Portal**: Self-service subscription management
- **Webhook Handling**: Real-time payment event processing

### 📊 Analytics & Monitoring
- **Sentry Integration**: Error tracking and performance monitoring
- **Usage Analytics**: Detailed insights into platform usage
- **Performance Metrics**: Track response times and system health
- **Custom Dashboards**: Personalized analytics views
- **Alert System**: Proactive monitoring and notifications

## 🛠 Technology Stack

### Frontend
- **Next.js 15**: React framework with App Router and Turbopack
- **TypeScript**: Type-safe development
- **Tailwind CSS 4**: Utility-first styling
- **shadcn/ui**: Modern UI component library
- **Radix UI**: Accessible primitive components
- **Lucide React**: Beautiful icon library

### Backend
- **Next.js API Routes**: Serverless API endpoints
- **Supabase**: PostgreSQL database with real-time features
- **Clerk**: Authentication and user management
- **Stripe**: Payment processing and subscription management
- **BullMQ**: Background job processing with Redis

### AI & Machine Learning
- **Groq**: Fast inference for LLM models
- **LangChain.js**: LLM application framework
- **OpenAI**: Embeddings and advanced AI models
- **Pinecone**: Vector database for semantic search
- **Tesseract.js**: OCR for scanned documents

### Infrastructure
- **AWS S3**: Secure file storage with AWS SDK v3
- **Redis**: Caching and job queues
- **Sentry**: Error monitoring and performance tracking
- **Vercel**: Deployment and hosting platform

## 📋 Prerequisites

Before setting up the project, ensure you have:

- **Node.js 18+** installed
- **npm/yarn/pnpm** package manager
- **Redis** server running (for background jobs)
- **PostgreSQL** database (or Supabase account)

### Required Service Accounts

You'll need to set up accounts for:

1. **Supabase** - Database and real-time features
2. **Clerk** - Authentication services
3. **Groq** - AI inference (free tier available)
4. **OpenAI** - Embeddings and advanced AI
5. **Pinecone** - Vector database
6. **AWS** - S3 file storage
7. **Stripe** - Payment processing
8. **Sentry** - Error monitoring

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/ai-pdf.git
cd ai-pdf
```

### 2. Install Dependencies

```bash
# Using npm
npm install

# Using yarn
yarn install

# Using pnpm
pnpm install
```

### 3. Environment Setup

Copy the environment template and configure your services:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your service credentials:

```bash
# Database Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Authentication (Clerk)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
CLERK_WEBHOOK_SECRET=your_clerk_webhook_secret

# AI Services
GROQ_API_KEY=your_groq_api_key
OPENAI_API_KEY=your_openai_api_key
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_INDEX_NAME=your_pinecone_index

# AWS Configuration (S3)
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=us-east-1
AWS_S3_BUCKET_NAME=your_s3_bucket_name

# Payment Processing (Stripe)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

# Monitoring (Sentry)
NEXT_PUBLIC_SENTRY_DSN=your_sentry_dsn
SENTRY_AUTH_TOKEN=your_sentry_auth_token

# Redis Configuration
REDIS_URL=redis://localhost:6379
```

### 4. AWS S3 Setup

Install the latest AWS SDK v3 for JavaScript:

```bash
# Install AWS S3 client
npm install @aws-sdk/client-s3

# Install additional AWS utilities if needed
npm install @aws-sdk/s3-request-presigner
npm install @aws-sdk/signature-v4-crt  # For enhanced performance
```

Configure AWS credentials using one of these methods:

#### Option 1: Environment Variables
```bash
export AWS_ACCESS_KEY_ID=your_access_key_id
export AWS_SECRET_ACCESS_KEY=your_secret_access_key
export AWS_REGION=us-east-1
```

#### Option 2: AWS Credentials File
Create `~/.aws/credentials`:
```ini
[default]
aws_access_key_id = your_access_key_id
aws_secret_access_key = your_secret_access_key

[ai-pdf-profile]
aws_access_key_id = your_access_key_id
aws_secret_access_key = your_secret_access_key
```

Create `~/.aws/config`:
```ini
[default]
region = us-east-1
output = json

[profile ai-pdf-profile]
region = us-east-1
output = json
```

#### Option 3: IAM Roles (Recommended for Production)
For production deployments, use IAM roles with appropriate S3 permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject",
        "s3:GetObjectAcl",
        "s3:PutObjectAcl"
      ],
      "Resource": "arn:aws:s3:::your-bucket-name/*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket",
        "s3:GetBucketLocation"
      ],
      "Resource": "arn:aws:s3:::your-bucket-name"
    }
  ]
}
```

### 5. S3 Bucket Configuration

Set up CORS for your S3 bucket to allow browser uploads:

```bash
aws s3api put-bucket-cors --bucket your-bucket-name --cors-configuration '{
  "CORSRules": [
    {
      "AllowedOrigins": ["https://yourdomain.com", "http://localhost:3000"],
      "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
      "MaxAgeSeconds": 3000,
      "ExposeHeaders": ["ETag", "Date"],
      "AllowedHeaders": ["*"]
    }
  ]
}'
```

### 6. Database Setup

#### Using Supabase (Recommended)
1. Create a new Supabase project
2. Run the database migrations:

```bash
# Install Supabase CLI
npm install -g @supabase/cli

# Initialize Supabase
supabase init

# Link to your project
supabase link --project-ref your-project-ref

# Run migrations
supabase db reset
```

#### Local Development
```bash
# Start local Supabase
supabase start

# Apply migrations
supabase db reset
```

### 7. Development Server

Start the development server:

```bash
# Using npm
npm run dev

# Using yarn
yarn dev

# Using pnpm
pnpm dev

# With Turbopack (faster)
npm run dev --turbo
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## 🔧 Configuration

### AWS SDK v3 Configuration

The application uses AWS SDK v3 with modern ESM imports and tree-shaking:

```typescript
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// Initialize S3 client with automatic credential detection
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  // Credentials are automatically loaded from:
  // 1. Environment variables (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)
  // 2. Shared credentials file (~/.aws/credentials)
  // 3. IAM roles (for EC2/ECS/Lambda)
});
```

### Advanced S3 Configuration

For enhanced performance and features:

```typescript
import { S3Client } from '@aws-sdk/client-s3';
import { fromIni, fromEnv } from '@aws-sdk/credential-providers';

const s3Client = new S3Client({
  region: 'us-east-1',
  
  // Use specific credential provider
  credentials: fromEnv(), // or fromIni({ profile: 'ai-pdf-profile' })
  
  // Enable region redirects for unknown bucket regions
  followRegionRedirects: true,
  
  // Configure stream buffer size for large uploads
  requestStreamBufferSize: 64 * 1024,
  
  // Custom endpoint for localstack or S3-compatible services
  // endpoint: 'http://localhost:4566',
});
```

### Environment-Specific Configuration

#### Development
```bash
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

#### Production
```bash
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://yourdomain.com
```

## 🏗 Project Structure

```
ai-pdf/
├── src/
│   ├── app/                    # Next.js 15 App Router
│   │   ├── (auth)/            # Auth route group
│   │   ├── dashboard/         # Main dashboard
│   │   ├── api/              # API routes
│   │   └── globals.css       # Global styles
│   ├── components/           # React components
│   │   ├── ui/              # shadcn/ui components
│   │   └── ...              # Custom components
│   ├── lib/                 # Utilities and configurations
│   │   ├── aws/             # AWS SDK configurations
│   │   ├── supabase/        # Supabase client
│   │   ├── stripe/          # Stripe configuration
│   │   └── utils.ts         # Utility functions
│   ├── hooks/               # Custom React hooks
│   ├── types/               # TypeScript type definitions
│   └── middleware.ts        # Next.js middleware
├── public/                  # Static assets
├── docs/                   # Documentation
├── .env.example           # Environment template
├── next.config.js         # Next.js configuration
├── tailwind.config.js     # Tailwind CSS configuration
├── tsconfig.json          # TypeScript configuration
└── package.json          # Dependencies and scripts
```

## 🧪 Testing

### Unit Tests
```bash
npm run test
npm run test:watch
npm run test:coverage
```

### Integration Tests
```bash
# Set up test environment
AWS_SMOKE_TEST_REGION=us-east-1 AWS_SMOKE_TEST_BUCKET=test-bucket npm run test:e2e
```

### Load Testing
```bash
npm run test:load
```

### Load Testing
```bash
npm run test:load
```

## 🚀 Deployment

### Vercel (Recommended)

1. **Connect your repository** to Vercel
2. **Configure environment variables** in the Vercel dashboard
3. **Deploy** automatically on push to main branch

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

### AWS (Alternative)

Deploy using AWS services:

```bash
# Build the application
npm run build

# Deploy to AWS using your preferred method
# (ECS, Lambda, EC2, etc.)
```

### Docker

```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000
CMD ["npm", "start"]
```

## 🔐 Security

### Environment Variables
- Never commit `.env.local` or `.env` files
- Use environment variable validation
- Rotate API keys regularly

### AWS Security Best Practices
- Use IAM roles instead of access keys when possible
- Implement least privilege principle
- Enable S3 bucket versioning and logging
- Configure S3 bucket policies restrictively

### Content Security Policy
The application implements CSP headers for security:

```typescript
// next.config.js
const nextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline';"
          }
        ]
      }
    ]
  }
}
```

## 📊 Monitoring & Analytics

### Sentry Integration
```typescript
import { init } from '@sentry/nextjs';

init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 1.0,
});
```

### Performance Monitoring
- Real-time error tracking
- Performance metrics
- User session recordings
- Custom analytics events

## 🔍 Troubleshooting

### Common Issues

#### AWS S3 Connection Issues
```bash
# Test AWS credentials
aws sts get-caller-identity

# Test S3 access
aws s3 ls s3://your-bucket-name
```

#### CORS Issues
Ensure your S3 bucket CORS configuration allows your domain:
```json
{
  "AllowedOrigins": ["https://yourdomain.com"],
  "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
  "AllowedHeaders": ["*"],
  "ExposeHeaders": ["ETag", "Date"],
  "MaxAgeSeconds": 3000
}
```

#### Authentication Issues
- Verify Clerk configuration
- Check environment variables
- Ensure webhook endpoints are accessible

### Debug Mode
Enable debug logging:

```bash
# Enable debug mode
DEBUG=* npm run dev

# AWS SDK debug
AWS_SDK_JS_LOG=1 npm run dev
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow TypeScript best practices
- Use ESLint and Prettier for code formatting
- Write tests for new features
- Update documentation as needed
- Follow semantic versioning for releases

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - The React framework for production
- [AWS SDK for JavaScript v3](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/) - Modular AWS SDK
- [Clerk](https://clerk.dev/) - Authentication and user management
- [Supabase](https://supabase.io/) - Open source Firebase alternative
- [shadcn/ui](https://ui.shadcn.com/) - Beautiful UI components
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework

## 📞 Support

For support, please open an issue on GitHub or contact us at support@yourapp.com.

---

<p align="center">
  Made with ❤️ for the developer community
</p>
```

### 5. Start Development Server

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Visit [http://localhost:3000](http://localhost:3000) to see the application.

## 🗄 Database Schema

The application uses the following main tables:

### Users Table
```sql
create table users (
  id uuid primary key default uuid_generate_v4(),
  clerk_id text unique not null,
  email text unique not null,
  first_name text,
  last_name text,
  avatar_url text,
  subscription_tier text default 'free',
  subscription_status text default 'active',
  api_key text unique,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);
```

### Documents Table
```sql
create table documents (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references users(id) on delete cascade,
  title text not null,
  file_name text not null,
  file_size bigint not null,
  file_url text not null,
  content text,
  ocr_text text,
  summary text,
  status text default 'processing',
  metadata jsonb default '{}',
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);
```

## 🚀 Deployment

### Vercel Deployment (Recommended)

1. **Connect to Vercel**:
   ```bash
   npm i -g vercel
   vercel login
   vercel
   ```

2. **Configure Environment Variables**:
   Add all environment variables in the Vercel dashboard under Settings > Environment Variables.

3. **Deploy**:
   ```bash
   vercel --prod
   ```

### Docker Deployment

1. **Build Docker Image**:
   ```bash
   docker build -t ai-pdf .
   ```

2. **Run Container**:
   ```bash
   docker run -p 3000:3000 --env-file .env.local ai-pdf
   ```

### Manual Deployment

1. **Build the Application**:
   ```bash
   npm run build
   ```

2. **Start Production Server**:
   ```bash
   npm start
   ```

## 📁 Project Structure

```
ai-pdf/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── auth/              # Authentication pages
│   │   ├── dashboard/         # Dashboard pages
│   │   ├── api/               # API endpoints
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Landing page
│   ├── components/            # React components
│   │   ├── ui/                # shadcn/ui components
│   │   └── [feature]/         # Feature-specific components
│   ├── lib/                   # Utility libraries
│   │   ├── ai.ts              # AI service integration
│   │   ├── supabase.ts        # Database client
│   │   ├── stripe.ts          # Payment processing
│   │   ├── storage.ts         # File storage
│   │   └── utils.ts           # Helper functions
│   ├── types/                 # TypeScript type definitions
│   ├── workers/               # Background job workers
│   └── middleware.ts          # Next.js middleware
├── public/                    # Static assets
├── supabase/                  # Database migrations
├── docs/                      # Documentation
├── .env.example              # Environment template
├── package.json              # Dependencies
├── tailwind.config.js        # Tailwind configuration
├── tsconfig.json             # TypeScript configuration
└── next.config.js            # Next.js configuration
```

## 🔧 Configuration

### Stripe Setup

1. **Create Products**: Set up subscription plans in Stripe Dashboard
2. **Configure Webhooks**: Add webhook endpoint for `/api/webhooks/stripe`
3. **Test Mode**: Use test mode for development

### AWS S3 Setup

1. **Create Bucket**: Set up S3 bucket with proper CORS configuration
2. **IAM User**: Create IAM user with S3 read/write permissions
3. **Environment**: Configure AWS credentials in environment variables

### Pinecone Setup

1. **Create Index**: Set up vector index with 1536 dimensions
2. **Configure Environment**: Set environment and API key
3. **Namespace**: Use namespaces for tenant isolation

## 🧪 Testing

### Unit Tests
```bash
npm run test
```

### Integration Tests
```bash
npm run test:integration
```

### End-to-End Tests
```bash
npm run test:e2e
```

## 📈 Monitoring

### Sentry Integration
- Error tracking and performance monitoring
- Custom alerts and notifications
- Release tracking and deployment monitoring

### Custom Analytics
- User engagement metrics
- Document processing statistics
- API usage tracking

## 🔒 Security Considerations

### Data Protection
- All documents encrypted at rest and in transit
- GDPR and CCPA compliance features
- Data retention and deletion policies

### Authentication
- Multi-factor authentication support
- Session management and security
- Rate limiting and abuse prevention

### API Security
- JWT token validation
- Request rate limiting
- Input sanitization and validation

## 🤝 Contributing

1. **Fork the Repository**
2. **Create Feature Branch**: `git checkout -b feature/amazing-feature`
3. **Commit Changes**: `git commit -m 'Add amazing feature'`
4. **Push to Branch**: `git push origin feature/amazing-feature`
5. **Open Pull Request**

### Development Guidelines

- Follow TypeScript best practices
- Write comprehensive tests
- Update documentation
- Follow conventional commit messages

## 📚 API Documentation

### Authentication
All API endpoints require authentication via Clerk JWT tokens.

### Endpoints

#### Document Management
- `POST /api/upload` - Upload new document
- `GET /api/documents` - List user documents
- `GET /api/documents/[id]` - Get document details
- `DELETE /api/documents/[id]` - Delete document

#### AI Analysis
- `POST /api/ai/analyze` - Analyze document with AI
- `POST /api/ai/question` - Ask questions about document
- `POST /api/ai/summarize` - Generate document summary

#### Search
- `POST /api/search` - Semantic search across documents
- `GET /api/search/suggestions` - Get search suggestions

## 🐛 Troubleshooting

### Common Issues

#### Database Connection
```bash
# Check Supabase connection
npm run db:check

# Reset database
npm run db:reset
```

#### Redis Connection
```bash
# Start Redis server
redis-server

# Check Redis connection
redis-cli ping
```

#### Build Errors
```bash
# Clear Next.js cache
rm -rf .next

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) for the amazing React framework
- [Supabase](https://supabase.io/) for the backend platform
- [Clerk](https://clerk.dev/) for authentication services
- [shadcn/ui](https://ui.shadcn.com/) for beautiful UI components
- [Vercel](https://vercel.com/) for hosting and deployment

## 📧 Support

For support, email support@aipdf.com or join our [Discord community](https://discord.gg/aipdf).

---

**Built with ❤️ by the AI PDF Team**
