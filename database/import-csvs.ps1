$csvFolder = "C:\Users\yren\Desktop\Arbeit\3cx-import"
$database = "fp_3cx_dashboard_prototyp"
$user = "postgres"
$psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"

$password = Read-Host "PostgreSQL-Passwort"
$env:PGPASSWORD = $password

$files = Get-ChildItem -Path $csvFolder -Filter "*.csv"

Write-Host "Gefundene CSV-Dateien: $($files.Count)"

foreach ($file in $files) {

    Write-Host ""
    Write-Host "Importiere: $($file.Name)"

    # Staging-Tabelle leeren
    & $psql `
        -U $user `
        -d $database `
        -c "TRUNCATE TABLE call_reports_import;"

    if ($LASTEXITCODE -ne 0) {
        Write-Error "Fehler beim Leeren der Import-Tabelle."
        exit 1
    }

    # CSV in Staging-Tabelle importieren
    $csvPath = $file.FullName.Replace("\", "/")

    & $psql `
        -U $user `
        -d $database `
        -c "\copy call_reports_import FROM '$csvPath' WITH (FORMAT csv, HEADER true, DELIMITER ',', ENCODING 'UTF8');"

    if ($LASTEXITCODE -ne 0) {
        Write-Error "Fehler beim Import von $($file.Name)"
        exit 1
    }

    # Daten aus Staging-Tabelle in call_reports übernehmen
    & $psql `
        -U $user `
        -d $database `
        -f "$PSScriptRoot\import.sql"

    if ($LASTEXITCODE -ne 0) {
        Write-Error "Fehler beim Übertragen von $($file.Name)"
        exit 1
    }

    Write-Host "Fertig: $($file.Name)"
}

# Staging-Tabelle am Ende leeren
& $psql `
    -U $user `
    -d $database `
    -c "TRUNCATE TABLE call_reports_import;"

Write-Host ""
Write-Host "Alle CSV-Dateien wurden verarbeitet."