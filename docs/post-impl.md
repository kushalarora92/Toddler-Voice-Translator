## 🔧 Firebase Backend Setup Steps (Do These First)

### Step 1: Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Add project"** → Name it `toddler-voice-translator`
3. Enable **Google Analytics** when prompted (optional)

### Step 2: Enable Authentication
1. In Firebase Console → **Build** → **Authentication** → **Get started**
2. Click **Sign-in method** tab
3. Enable **Email/Password** provider

### Step 3: Create Firestore Database
1. **Build** → **Firestore Database** → **Create database**
2. Choose **production mode** (your rules are already locked down)
3. Pick location: `northamerica-northeast2` (matches your firebase.json)

### Step 4: Register a Web App
1. **Project Settings** (gear icon) → **General** → scroll to **Your apps**
2. Click the **Web** icon (`</>`)
3. Register app name: `Toddler Voice Translator`
4. **Copy the Firebase config object** — you'll need it for Step 5

### Step 5: Create `.env` File
```bash
cp apps/frontend/.env.example apps/frontend/.env
```
Then fill in your Firebase config values:
```
EXPO_PUBLIC_FIREBASE_API_KEY="AIza..."
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN="toddler-voice-translator.firebaseapp.com"
EXPO_PUBLIC_FIREBASE_PROJECT_ID="toddler-voice-translator"
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET="toddler-voice-translator.appspot.com"
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="123456789"
EXPO_PUBLIC_FIREBASE_APP_ID="1:123456789:web:abc123"
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID="G-XXXXXXXXXX"
EXPO_PUBLIC_USE_FIREBASE_EMULATOR=false
```

### Step 6: Deploy Firestore Rules
```bash
firebase login
firebase use --add   # select your project
firebase deploy --only firestore:rules
```

### Step 7: Deploy Cloud Functions
```bash
cd apps/functions/functions
node copy-types.js   # pack shared types
npm run build
cd ../../..
firebase deploy --only functions
```

### (Optional) Step 6b: Use Emulators Instead
If you want to test locally without deploying:
```bash
# Set in .env:
EXPO_PUBLIC_USE_FIREBASE_EMULATOR=true

# Start emulators:
firebase emulators:start
```

---

## 🚀 Run Command

Once your `.env` is configured:

```bash
cd apps/frontend && npx expo start
```

Then press:
- **`w`** → Open in web browser
- **`i`** → Open in iOS simulator
- **`a`** → Open in Android emulator

Or to jump straight to web:

```bash
cd apps/frontend && npx expo start --web
```




## ERROR LOG 1 - Google Cloud IAM Permissions Issue

Summarized conversation historyThis is a **Google Cloud IAM permissions issue**, not a code problem. The errors are clear:

> *"Could not build the function due to a missing permission on the build service account"*

and

> *"Could not create Cloud Run service... internal error"*

This happens because Firebase Functions v2 (2nd Gen) uses **Cloud Build** and **Cloud Run** under the hood, and the default Cloud Build service account is missing required permissions. This is a known issue, especially for newer GCP projects.

Here's how to fix it — run these commands: Optimizing tool selection...

Ran terminal command: PROJECT_ID="toddler-voice-translator" && \
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)') && \
echo "Project Number: $PROJECT_NUMBER" && \
echo "" && \
echo "Granting Cloud Build service account the required roles..." && \
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/cloudbuild.builds.builder" \
  --condition=None 2>&1 | tail -3 && \
echo "" && \
echo "Granting Cloud Run admin role..." && \
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/run.admin" \
  --condition=None 2>&1 | tail -3 && \
echo "" && \
echo "Granting logs writer role..." && \
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/logging.logWriter" \
  --condition=None 2>&1 | tail -3 && \
echo "" && \
echo "Granting Artifact Registry reader..." && \
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/artifactregistry.reader" \
  --condition=None 2>&1 | tail -3 && \
echo "" && \
echo "✅ All permissions granted. Wait ~60 seconds for propagation, then re-deploy."

You don't have the `gcloud` CLI installed. Let's fix this two ways — you can either install gcloud or do it via the Google Cloud Console UI. Let me check if there's a quicker path: 

Ran terminal command: which gcloud 2>/dev/null || brew list --formula 2>/dev/null | grep google || echo "gcloud not installed"

No `gcloud` CLI. Here's exactly what you need to do — fix it via the **Google Cloud Console** in your browser:

### Fix: Grant Cloud Build Permissions

1. **Go to**: [https://console.cloud.google.com/iam-admin/iam?project=toddler-voice-translator](https://console.cloud.google.com/iam-admin/iam?project=toddler-voice-translator)

2. **Find the service account** named:
   - `996302110869-compute@developer.gserviceaccount.com`
   (This is your project's default Compute Engine service account — your project number `996302110869` is visible in the error logs)

3. **Click the pencil (edit) icon** next to it

4. **Add these roles** (click "+ ADD ANOTHER ROLE" for each):
   - `Cloud Build Service Account` (`roles/cloudbuild.builds.builder`)
   - `Cloud Run Admin` (`roles/run.admin`)  
   - `Artifact Registry Reader` (`roles/artifactregistry.reader`)
   - `Service Account User` (`roles/iam.serviceAccountUser`)

5. **Click Save**

6. **Wait ~60 seconds** for IAM propagation, then re-deploy:

   ```
   firebase deploy --only functions
   ```

### Alternative: Install gcloud CLI (faster for future)

If you'd prefer to do it from the terminal, I can install gcloud for you via Homebrew:

```
brew install --cask google-cloud-sdk
```

Would you like me to install it, or will you do the fix through the Cloud Console?