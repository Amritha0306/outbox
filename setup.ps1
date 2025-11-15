# Setup script for Windows PowerShell
# Run this script to set up and start the Onebox Email Aggregator

Write-Host "🚀 Onebox Email Aggregator - Setup Script" -ForegroundColor Cyan
Write-Host "=========================================`n" -ForegroundColor Cyan

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host "⚠️  .env file not found. Copying from .env.example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "✅ Created .env file. Please edit it with your credentials before continuing.`n" -ForegroundColor Green
    Write-Host "Required configuration:" -ForegroundColor Yellow
    Write-Host "  - GEMINI_API_KEY (get from https://makersuite.google.com/app/apikey)" -ForegroundColor Yellow
    Write-Host "  - EMAIL_1_USER and EMAIL_1_PASSWORD" -ForegroundColor Yellow
    Write-Host "  - EMAIL_2_USER and EMAIL_2_PASSWORD`n" -ForegroundColor Yellow
    
    $continue = Read-Host "Have you configured .env? (y/n)"
    if ($continue -ne "y") {
        Write-Host "Please configure .env and run this script again." -ForegroundColor Red
        exit
    }
}

# Check if Docker is running
Write-Host "🐳 Checking Docker..." -ForegroundColor Cyan
try {
    docker ps | Out-Null
    Write-Host "✅ Docker is running`n" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker is not running. Please start Docker Desktop and try again." -ForegroundColor Red
    exit
}

# Start Docker services
Write-Host "📊 Starting Elasticsearch and ChromaDB..." -ForegroundColor Cyan
docker-compose up -d

Write-Host "`n⏳ Waiting 30 seconds for Elasticsearch to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 30

# Check if Elasticsearch is ready
try {
    $response = Invoke-WebRequest -Uri "http://localhost:9200" -UseBasicParsing -TimeoutSec 5
    Write-Host "✅ Elasticsearch is ready" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Elasticsearch may not be ready yet. Continuing anyway..." -ForegroundColor Yellow
}

# Install backend dependencies
Write-Host "`n📦 Installing backend dependencies..." -ForegroundColor Cyan
npm install

Write-Host "`n✅ Setup complete!`n" -ForegroundColor Green
Write-Host "To start the application:" -ForegroundColor Cyan
Write-Host "  1. Backend:  npm run dev" -ForegroundColor White
Write-Host "  2. Frontend: cd frontend && npm install && npm run dev`n" -ForegroundColor White
Write-Host "Backend will run on: http://localhost:3000" -ForegroundColor Yellow
Write-Host "Frontend will run on: http://localhost:5173`n" -ForegroundColor Yellow

$startNow = Read-Host "Start backend now? (y/n)"
if ($startNow -eq "y") {
    Write-Host "`n🚀 Starting backend...`n" -ForegroundColor Cyan
    npm run dev
}
