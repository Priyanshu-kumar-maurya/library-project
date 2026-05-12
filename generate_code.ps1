$files = @(
    "server.js",
    "public\index.html",
    "public\login.html",
    "public\register.html",
    "public\css\style.css",
    "public\js\app.js",
    "public\js\books.js",
    "public\js\members.js",
    "public\js\issue.js",
    "public\js\return.js",
    "public\js\fines.js",
    "public\js\reports.js",
    "public\js\profile.js",
    "public\js\reservations.js",
    "public\js\db.js"
)

$out = "Source_Code_Appendix.txt"
Set-Content $out "LIBRARY MANAGEMENT SYSTEM - SOURCE CODE APPENDIX`n"

foreach ($f in $files) {
    if (Test-Path $f) {
        Add-Content $out "`n`n========================================================================"
        Add-Content $out "FILE: $f"
        Add-Content $out "========================================================================`n"
        Get-Content $f | Add-Content $out
    }
}
Write-Output "File generated successfully!"
