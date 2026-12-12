# 🔥 Firebase Setup Guide

Your Sports IQ app now supports Firebase! Here's how to set it up.



## ⚡ Quick Start (5 minutes)

### Step 1: Create Firebase Project
1. Go to [https://console.firebase.google.com](https://console.firebase.google.com)
2. Click **"Create a project"**
3. Name it: `sports-iq` (or any name)
4. Click **"Create"**

### Step 2: Register Web App
1. In Firebase Console, click the **Web icon** (looks like `</>`
2. Name it: `sports-iq-web`
3. Click **"Register app"**
4. Copy the Firebase config (you'll see the credentials)

### Step 3: Set Up Environment Variables
1. In your project root, create `.env.local` file (copy from `.env.example`)
2. Paste your Firebase credentials:
```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_id
VITE_FIREBASE_APP_ID=your_app_id
```

### Step 4: Enable Authentication
1. In Firebase Console, go to **Authentication**
2. Click **"Get started"**
3. Click **Email/Password** provider
4. Toggle **"Enable"** ON
5. Click **"Save"**

### Step 5: Create Firestore Database
1. Go to **Firestore Database**
2. Click **"Create database"**
3. Select **"Start in production mode"**
4. Choose your region (closest to you)
5. Click **"Create"**

### Step 6: Set Database Rules
Replace the rules with this (allows users to read/write their own data):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
  }
}
```

Then click **"Publish"**

---

## 🎉 That's It!

The app now automatically:
- ✅ Saves user accounts to Firebase
- ✅ Syncs data across devices
- ✅ Keeps data in the cloud
- ✅ Encrypts passwords securely

---

## 📱 What Works

### **With Firebase Configured:**
- Cloud user authentication
- Multi-device data sync
- Cloud backup
- Real user accounts

### **Without Firebase (Still Works!):**
- localStorage (local device only)
- Full app functionality
- No cloud backup
- Data lost if browser cleared

---

## 🚀 Deployment to GitHub Pages

Your app will work on GitHub Pages with or without Firebase:

**Without Firebase:**
- ✅ Works immediately
- ❌ Data only on that device
- ❌ No backup

**With Firebase:**
- ✅ Works immediately
- ✅ Data synced across devices
- ✅ Cloud backup
- ✅ Secure accounts

---

## 🔐 Security Notes

1. **Never commit `.env.local`** (already in .gitignore)
2. **Never share your credentials** publicly
3. **Firebase credentials are safe to have in environment variables**
4. **Passwords are securely hashed by Firebase**

---

## 💰 Pricing Reminder

Firebase FREE tier includes:
- 1 GB storage
- 10 GB database reads/writes
- 100 concurrent users
- Unlimited authentications

**Perfect for your app!**

---

## ✅ Verification

After setup, the browser console will show:
```
✅ Firebase initialized successfully
```

If you see warnings, Firebase will work in fallback mode (using localStorage).

---

## 🆘 Troubleshooting

**"Firebase not configured"?**
- Check `.env.local` file exists
- Check all credentials are pasted correctly
- Restart dev server: `npm run dev`

**Data not syncing across devices?**
- Verify same account is used
- Check Firestore database is created
- Check database rules are published

**Still having issues?**
- Check Firebase Console for errors
- Verify authentication is enabled
- Try restarting the app

---

## 📚 Next Steps

The app automatically syncs with Firebase when configured:
1. Users register with email/password
2. Data saves to cloud
3. Users can access from any device
4. GitHub Pages deployment works seamlessly

Enjoy! 🎉
