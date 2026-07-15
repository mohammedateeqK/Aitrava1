@echo off
echo ================================
echo   OrchTravelAI - Firebase Deploy
echo ================================
echo.
echo Step 1: Logging into Google...
firebase login
echo.
echo Step 2: Initializing Firebase project...
firebase init hosting --project %1
echo.
echo Step 3: Deploying to Firebase Hosting...
firebase deploy --only hosting
echo.
echo Done! Your site is live on Firebase Hosting.
