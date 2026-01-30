# PropEase Frontend

Production-ready React application for PropEase - AI-powered proposal generation platform.

## Quick Start

```bash
# Install dependencies
npm ci

# Build for production
npm run build

# The dist/ folder is ready for deployment
```

## Environment Configuration

### Production (.env.production)
```
VITE_HOST_URL=https://propease.ai
VITE_API_BASE_URL=https://api.propease.ai
VITE_SUPABASE_PROJECT_ID="your-project-id"
VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-key"
VITE_SUPABASE_URL="your-supabase-url"
```

### Development (.env)
```
VITE_API_BASE_URL=http://localhost:8000
VITE_SUPABASE_PROJECT_ID="your-project-id"
VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-key"
VITE_SUPABASE_URL="your-supabase-url"
```

## Deployment

### Build Process
```bash
npm ci                # Install exact dependencies
npm run type-check    # Verify TypeScript compilation
npm run lint          # Check code quality
npm run build         # Create production build
```

### Nginx Configuration
```nginx
server {
    listen 80;
    listen [::]:80;
    server_name propease.ai www.propease.ai;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name propease.ai www.propease.ai;

    # SSL Configuration
    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Security Headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Serve static files
    root /var/www/propease/dist;
    index index.html;

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # API proxy
    location /api/ {
        proxy_pass https://api.propease.ai/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Handle client-side routing
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## Development

```bash
npm run dev           # Start development server
npm run lint:fix      # Fix linting issues
npm run type-check    # Check TypeScript types
```

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite
- **UI**: Tailwind CSS, Radix UI, shadcn/ui
- **Backend**: Supabase (Auth, Database, Storage)
- **API**: Custom Python backend
- **Build**: Vite with Terser optimization

## Security Features

- ✅ Domain validation (redirects non-propease.ai domains)
- ✅ Console logging stripped in production
- ✅ Security headers configured
- ✅ Environment variable validation
- ✅ TypeScript strict mode enabled
- ✅ ESLint error on console statements in production

## Build Output

The `npm run build` command creates optimized static files in the `dist/` directory:

- Minified and tree-shaken JavaScript
- Optimized CSS with Tailwind purging
- Compressed assets with long-term caching
- Source maps for production debugging
- Console statements and debugger removed

Ready for deployment on any static hosting service or web server.