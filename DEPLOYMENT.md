# PropEase Production Deployment Guide

## Prerequisites

- Node.js 18+ and npm
- Nginx web server
- SSL certificate for propease.ai
- Access to your VM/server

## Environment Setup

1. **Create production environment file:**
```bash
cp .env .env.production
# Edit .env.production with your production values
```

2. **Required environment variables:**
```
VITE_HOST_URL=https://propease.ai
VITE_API_BASE_URL=https://api.propease.ai
VITE_SUPABASE_PROJECT_ID="your-project-id" 
VITE_SUPABASE_PUBLISHABLE_KEY="your-key"
VITE_SUPABASE_URL="your-supabase-url"
```

## Build Process

```bash
# Install exact dependencies
npm ci

# Type check (will fail build if TypeScript errors)
npm run type-check

# Lint check (will fail on console statements in production mode)
npm run lint

# Create production build
npm run build
```

The `dist/` folder contains your production-ready application.

## Server Setup

1. **Copy files to server:**
```bash
# Upload dist/ folder to your server
scp -r dist/* user@your-server:/var/www/propease/dist/
```

2. **Configure Nginx:**
```bash
# Copy the included nginx.conf to your server
sudo cp nginx.conf /etc/nginx/sites-available/propease
sudo ln -s /etc/nginx/sites-available/propease /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

3. **Update SSL certificate paths** in nginx.conf:
```nginx
ssl_certificate /path/to/your/certificate.crt;
ssl_certificate_key /path/to/your/private.key;
```

## Security Features

✅ **Console statements stripped** in production builds
✅ **Domain validation** - redirects non-propease.ai domains  
✅ **Security headers** configured in Nginx
✅ **TypeScript strict mode** enabled
✅ **ESLint production rules** enforced
✅ **Asset optimization** and long-term caching
✅ **Gzip compression** enabled

## Verification

1. **Check build output:**
```bash
ls -la dist/
# Should see index.html, assets/ folder, etc.
```

2. **Verify no console statements:**
```bash
# Check minified JS files don't contain console.log
grep -r "console\." dist/assets/
# Should return no results
```

3. **Test domain redirect:**
- Visit your site from a different domain
- Should redirect to https://propease.ai

## Performance Optimizations

- **Code splitting** - Vendor and UI chunks separated
- **Asset optimization** - Images, fonts, CSS minified  
- **Long-term caching** - 1 year cache for static assets
- **Gzip compression** - Reduces transfer sizes
- **Tree shaking** - Dead code eliminated

## Troubleshooting

**Build fails with TypeScript errors:**
- Fix TypeScript issues - `noEmitOnError` is enabled
- Check `npm run type-check` output

**Console statement linting errors:**
- Remove console statements from production code
- Or use `// eslint-disable-next-line no-console` for essential logs

**Domain redirect not working:**
- Check browser developer tools for JavaScript errors
- Verify environment variables are correctly loaded

**Nginx serving issues:**
- Check `sudo nginx -t` for configuration errors
- Verify file permissions: `sudo chown -R www-data:www-data /var/www/propease/`

## Monitoring

Monitor your application with:
- Nginx access/error logs: `/var/log/nginx/`
- Application performance via browser dev tools
- SSL certificate expiration dates
- Disk space usage for log files

## Updates

To deploy updates:
```bash
# Rebuild locally
npm ci && npm run build

# Upload new dist
scp -r dist/* user@server:/var/www/propease/dist/

# Clear any CDN caches if applicable
```