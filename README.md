# My Wellness Companion

make a sports health app for everyone which includes health metrics and diets for people depending on their lifestyle also track the person's fatigue or injury to give them advice

## Backend

Sport IQ runs on Firebase: Authentication for accounts, Firestore for synced data, and Firebase AI Logic (Gemini Developer API) for the AI coach and translation. To turn on the AI coach, open the Firebase console, go to AI Services > AI Logic, click "Get started" and choose the Gemini Developer API. Without it, the coach answers with built-in offline guidance.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
