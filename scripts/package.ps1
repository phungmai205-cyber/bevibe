try {
    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem

    $distPath = (Resolve-Path "dist").Path
    $zipNhanhPath = Join-Path (Get-Location) "cap-nhat-nhanh.zip"
    $zipFullPath = Join-Path (Get-Location) "cap-nhat-hosting.zip"

    if (Test-Path $zipNhanhPath) { Remove-Item $zipNhanhPath -Force }
    if (Test-Path $zipFullPath) { Remove-Item $zipFullPath -Force }

    $mode = [System.IO.Compression.ZipArchiveMode]::Create
    $level = [System.IO.Compression.CompressionLevel]::Optimal

    # 1. cap-nhat-nhanh.zip (bỏ qua video .mp4 để nhẹ và upload nhanh)
    Write-Host "Creating cap-nhat-nhanh.zip..."
    $zip1 = [System.IO.Compression.ZipFile]::Open($zipNhanhPath, $mode)
    $files = Get-ChildItem -Path $distPath -Recurse -File -Force
    foreach ($f in $files) {
        if ($f.Extension -ne ".mp4") {
            $relPath = $f.FullName.Substring($distPath.Length + 1).Replace("\", "/")
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip1, $f.FullName, $relPath, $level) | Out-Null
        }
    }
    $zip1.Dispose()

    # 2. cap-nhat-hosting.zip (toàn bộ dist bao gồm cả video)
    Write-Host "Creating cap-nhat-hosting.zip..."
    $zip2 = [System.IO.Compression.ZipFile]::Open($zipFullPath, $mode)
    foreach ($f in $files) {
        $relPath = $f.FullName.Substring($distPath.Length + 1).Replace("\", "/")
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip2, $f.FullName, $relPath, $level) | Out-Null
    }
    $zip2.Dispose()

    Write-Host "ALL PACKAGES CREATED SUCCESSFULLY:"
    Get-Item $zipNhanhPath, $zipFullPath | Select-Object Name, Length, LastWriteTime
} catch {
    Write-Host "ERROR:" $_.Exception.ToString()
}
