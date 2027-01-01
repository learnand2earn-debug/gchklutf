package com.ninianimenox.app;

import android.accounts.AccountManager;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;

@CapacitorPlugin(name = "GoogleAuth")
public class GoogleAuthPlugin extends Plugin {

    private static final String PREFS_NAME = "ninianimenox_google_auth";
    private static final String KEY_EMAIL = "email";
    private static final String KEY_NAME = "name";
    private static final String KEY_PHOTO = "photoUrl";
    private static final String KEY_PROVIDER = "provider";

    private GoogleSignInClient googleSignInClient;

    private String getWebClientId() {
        int resId = getContext().getResources().getIdentifier(
            "google_web_client_id",
            "string",
            getContext().getPackageName()
        );
        if (resId == 0) return "";
        String val = getContext().getString(resId);
        return val != null ? val.trim() : "";
    }

    private boolean isGooglePlayServicesAvailable() {
        try {
            int status = GoogleApiAvailability.getInstance()
                .isGooglePlayServicesAvailable(getContext());
            return status == ConnectionResult.SUCCESS;
        } catch (Exception e) {
            return false;
        }
    }

    @PluginMethod
    public void getSignedInUser(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String email = prefs.getString(KEY_EMAIL, "");
        if (email != null && !email.isEmpty()) {
            JSObject ret = new JSObject();
            ret.put("signedIn", true);
            ret.put("email", email);
            ret.put("name", prefs.getString(KEY_NAME, deriveName(email)));
            ret.put("photoUrl", prefs.getString(KEY_PHOTO, ""));
            ret.put("provider", prefs.getString(KEY_PROVIDER, "android-gmail"));
            call.resolve(ret);
            return;
        }

        // Also check GoogleSignIn last signed-in account if OAuth was previously used
        try {
            GoogleSignInAccount acct = GoogleSignIn.getLastSignedInAccount(getContext());
            if (acct != null && acct.getEmail() != null && !acct.getEmail().isEmpty()) {
                String name = acct.getDisplayName() != null ? acct.getDisplayName() : deriveName(acct.getEmail());
                String photo = acct.getPhotoUrl() != null ? acct.getPhotoUrl().toString() : "";
                persistUser(acct.getEmail(), name, photo, "google-oauth");
                JSObject ret = new JSObject();
                ret.put("signedIn", true);
                ret.put("email", acct.getEmail());
                ret.put("name", name);
                ret.put("photoUrl", photo);
                ret.put("provider", "google-oauth");
                call.resolve(ret);
                return;
            }
        } catch (Exception ignored) {}

        JSObject ret = new JSObject();
        ret.put("signedIn", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        String webClientId = getWebClientId();

        // 1. If a Google Cloud Web Client ID is configured & Play Services is available, use full Google OAuth
        if (!webClientId.isEmpty() && isGooglePlayServicesAvailable()) {
            try {
                GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                    .requestEmail()
                    .requestProfile()
                    .requestIdToken(webClientId)
                    .build();
                googleSignInClient = GoogleSignIn.getClient(getActivity(), gso);
                Intent signInIntent = googleSignInClient.getSignInIntent();
                startActivityForResult(call, signInIntent, "handleGoogleOAuthResult");
                return;
            } catch (Exception ignored) {
                // Fall through to native Android Google Account Picker
            }
        }

        // 2. Native Android System Google Account Picker (works on every Android device immediately)
        launchAndroidGmailPicker(call);
    }

    private void launchAndroidGmailPicker(PluginCall call) {
        try {
            Intent pickerIntent = AccountManager.newChooseAccountIntent(
                null,
                null,
                new String[]{"com.google"},
                "Choose your Gmail account for NiniAnimeNox",
                null,
                null,
                null
            );
            startActivityForResult(call, pickerIntent, "handleGmailPickerResult");
        } catch (Exception e) {
            call.reject("Could not launch Android Google Account Picker: " + e.getMessage());
        }
    }

    @ActivityCallback
    private void handleGoogleOAuthResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        try {
            Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(result.getData());
            GoogleSignInAccount acct = task.getResult(ApiException.class);
            if (acct != null && acct.getEmail() != null && !acct.getEmail().isEmpty()) {
                String email = acct.getEmail();
                String name = acct.getDisplayName() != null ? acct.getDisplayName() : deriveName(email);
                String photo = acct.getPhotoUrl() != null ? acct.getPhotoUrl().toString() : "";
                persistUser(email, name, photo, "google-oauth");
                JSObject ret = new JSObject();
                ret.put("email", email);
                ret.put("name", name);
                ret.put("photoUrl", photo);
                ret.put("provider", "google-oauth");
                call.resolve(ret);
                return;
            }
        } catch (ApiException e) {
            // If OAuth fails due to unconfigured SHA-1/client, fall back seamlessly to Android Gmail picker
            if (e.getStatusCode() == 10 || e.getStatusCode() == 12500) {
                launchAndroidGmailPicker(call);
                return;
            }
            if (e.getStatusCode() == 12501) {
                call.reject("Sign-in cancelled");
                return;
            }
        } catch (Exception ignored) {}

        launchAndroidGmailPicker(call);
    }

    @ActivityCallback
    private void handleGmailPickerResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            String email = result.getData().getStringExtra(AccountManager.KEY_ACCOUNT_NAME);
            if (email != null && !email.trim().isEmpty()) {
                email = email.trim();
                String name = deriveName(email);
                persistUser(email, name, "", "android-gmail");
                JSObject ret = new JSObject();
                ret.put("email", email);
                ret.put("name", name);
                ret.put("photoUrl", "");
                ret.put("provider", "android-gmail");
                call.resolve(ret);
                return;
            }
        }
        call.reject("Sign-in cancelled");
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().clear().apply();
        if (googleSignInClient != null) {
            try {
                googleSignInClient.signOut();
            } catch (Exception ignored) {}
        }
        call.resolve();
    }

    private void persistUser(String email, String name, String photoUrl, String provider) {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putString(KEY_EMAIL, email)
            .putString(KEY_NAME, name)
            .putString(KEY_PHOTO, photoUrl)
            .putString(KEY_PROVIDER, provider)
            .apply();
    }

    private String deriveName(String email) {
        if (email == null || !email.contains("@")) return "Anime Fan";
        String local = email.substring(0, email.indexOf('@')).replaceAll("[._-]+", " ").trim();
        if (local.isEmpty()) return "Anime Fan";
        String[] parts = local.split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (String p : parts) {
            if (!p.isEmpty()) {
                if (sb.length() > 0) sb.append(' ');
                sb.append(Character.toUpperCase(p.charAt(0)));
                if (p.length() > 1) sb.append(p.substring(1));
            }
        }
        return sb.toString();
    }
}
