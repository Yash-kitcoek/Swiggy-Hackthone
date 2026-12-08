# Test all pages for errors
Write-Host "Testing Campus Table - All Pages" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

$baseUrl = "http://localhost:3000"
$pages = @{
    "Home Page" = "/"
    "Judge Mode" = "/judge"
    "Student Portal (Browse)" = "/drops"
    "Restaurant Dashboard" = "/restaurant"
    "Admin Dashboard" = "/admin"
    "Research & Analytics" = "/research"
    "Feedback Form" = "/feedback"
}

$success = 0
$failed = 0
$errors = @()

foreach ($page in $pages.GetEnumerator()) {
    $name = $page.Key
    $path = $page.Value
    $url = "$baseUrl$path"
    
    Write-Host "Testing: $name" -NoNewline
    Write-Host " ($url)" -ForegroundColor Gray
    
    try {
        $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 10 -ErrorAction Stop
        
        if ($response.StatusCode -eq 200) {
            # Check for error messages in content
            $content = $response.Content
            if ($content -match "Error:|Cannot read|undefined|Application error") {
                Write-Host "  ❌ FAILED - Page loaded but contains errors" -ForegroundColor Red
                $failed++
                $errors += "$name - Contains error in content"
            } else {
                Write-Host "  ✅ SUCCESS - Status: $($response.StatusCode)" -ForegroundColor Green
                $success++
            }
        } else {
            Write-Host "  ⚠️  WARNING - Status: $($response.StatusCode)" -ForegroundColor Yellow
            $failed++
            $errors += "$name - Status code: $($response.StatusCode)"
        }
    }
    catch {
        Write-Host "  ❌ FAILED - $($_.Exception.Message)" -ForegroundColor Red
        $failed++
        $errors += "$name - $($_.Exception.Message)"
    }
    
    Start-Sleep -Milliseconds 500
}

Write-Host ""
Write-Host "=================================" -ForegroundColor Cyan
Write-Host "Test Summary:" -ForegroundColor Cyan
Write-Host "  ✅ Passed: $success" -ForegroundColor Green
Write-Host "  ❌ Failed: $failed" -ForegroundColor Red
Write-Host ""

if ($failed -gt 0) {
    Write-Host "Failed Pages:" -ForegroundColor Red
    foreach ($error in $errors) {
        Write-Host "  - $error" -ForegroundColor Red
    }
    Write-Host ""
    exit 1
} else {
    Write-Host "🎉 All pages working correctly!" -ForegroundColor Green
    Write-Host ""
    exit 0
}
