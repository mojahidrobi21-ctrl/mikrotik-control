package com.mojahid.mikrotikcontrol;
import android.app.Activity;import android.content.*;import android.net.Uri;import android.os.*;import android.provider.Settings;import android.webkit.*;
import java.io.*;import java.net.*;import android.net.*;import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;import android.security.keystore.*;import android.util.Base64;import javax.crypto.*;import javax.crypto.spec.*;import java.security.KeyStore;
/** MikroTik Control: WebView UI + native HTTP bridge to the router REST API.
    Password entered only in app, sent only to the router address typed. */
public class MainActivity extends Activity{
 private WebView web;private final ExecutorService pool=Executors.newFixedThreadPool(12);private final ExecutorService updatePool=Executors.newSingleThreadExecutor();private final java.util.concurrent.atomic.AtomicBoolean updating=new java.util.concurrent.atomic.AtomicBoolean(false);
 protected void onCreate(Bundle b){super.onCreate(b);web=new WebView(this);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setCacheMode(WebSettings.LOAD_NO_CACHE);web.clearCache(true);
  web.setWebViewClient(new WebViewClient());web.addJavascriptInterface(new Bridge(),"Bridge");
  setContentView(web);web.loadUrl("file:///android_asset/index.html");}
 public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
 public class Bridge{
  @JavascriptInterface public String appVersionName(){try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}catch(Exception e){return "";}}
  @JavascriptInterface public int appVersionCode(){try{return getPackageManager().getPackageInfo(getPackageName(),0).versionCode;}catch(Exception e){return 9;}}
  @JavascriptInterface public void request(final String cb,final String method,final String url,final String auth,final String body){
   pool.execute(()->{int status=0;String text="";
    try{/* Local router must go via WiFi even when hotspot has no
       internet (Android would otherwise switch to mobile data and
       10.10.10.1 would time out / details stay --). Update download
       keeps the default network, so it can still use mobile data. */
     HttpURLConnection c=null;
     try{ConnectivityManager cm=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);
      if(cm!=null)for(Network n:cm.getAllNetworks()){NetworkCapabilities cap=cm.getNetworkCapabilities(n);
       if(cap!=null&&cap.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)){c=(HttpURLConnection)n.openConnection(new URL(url));break;}}}catch(Exception e){}
     if(c==null)c=(HttpURLConnection)new URL(url).openConnection();
     c.setRequestProperty("Connection","keep-alive");
     c.setRequestMethod(method);c.setConnectTimeout(6000);c.setReadTimeout(9000);
     if(auth!=null&&!auth.isEmpty())c.setRequestProperty("Authorization",auth);
     if(body!=null&&!body.isEmpty()){c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");
      try(OutputStream o=c.getOutputStream()){o.write(body.getBytes(StandardCharsets.UTF_8));}}
     status=c.getResponseCode();
     InputStream in=status>=400?c.getErrorStream():c.getInputStream();
     if(in!=null){ByteArrayOutputStream buf=new ByteArrayOutputStream();byte[] t=new byte[8192];int n;
      while((n=in.read(t))>0)buf.write(t,0,n);text=new String(buf.toByteArray(),StandardCharsets.UTF_8);}
    }catch(Exception e){status=0;text=String.valueOf(e.getMessage());}
    final int st=status;final String tx=text;
    runOnUiThread(()->web.evaluateJavascript(cb+"("+st+","+org.json.JSONObject.quote(tx)+")",null));});}

  private javax.crypto.SecretKey secretKey()throws Exception{
   KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
   if(!ks.containsAlias("mc-profiles")){
     KeyGenerator g=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
     g.init(new KeyGenParameterSpec.Builder("mc-profiles",KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
       .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
     return g.generateKey();}
   return ((KeyStore.SecretKeyEntry)ks.getEntry("mc-profiles",null)).getSecretKey();}
  @JavascriptInterface public void saveSecret(final String key,final String value){
   try{Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,secretKey());
    String stored=Base64.encodeToString(c.getIV(),Base64.NO_WRAP)+":"+Base64.encodeToString(c.doFinal(value.getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP);
    getSharedPreferences("mc",MODE_PRIVATE).edit().putString(key,stored).apply();}catch(Exception e){}}
  @JavascriptInterface public void loadSecret(final String key,final String cb){
   String out="";try{String stored=getSharedPreferences("mc",MODE_PRIVATE).getString(key,"");
    if(stored!=null&&stored.contains(":")){String[] parts=stored.split(":",2);
     Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
     c.init(Cipher.DECRYPT_MODE,secretKey(),new GCMParameterSpec(128,Base64.decode(parts[0],Base64.NO_WRAP)));
     out=new String(c.doFinal(Base64.decode(parts[1],Base64.NO_WRAP)),StandardCharsets.UTF_8);}}catch(Exception e){}
   final String fo=out;runOnUiThread(()->web.evaluateJavascript(cb+"("+org.json.JSONObject.quote(fo)+")",null));}
  @JavascriptInterface public void downloadUpdate(final String url,final int expectedCode,final String expectedSha,final long expectedSize){
   if(!updating.compareAndSet(false,true)){runOnUiThread(()->web.evaluateJavascript("onUpdateError('Update ইতিমধ্যে চলছে, অপেক্ষা করো')",null));return;}
   updatePool.execute(()->{HttpURLConnection c=null;try{
     if(Build.VERSION.SDK_INT>=26&&!getPackageManager().canRequestPackageInstalls()){
       runOnUiThread(()->{try{startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+getPackageName())));}catch(Exception e){}
         web.evaluateJavascript("onUpdateError('Install permission দাও, তারপর আবার Update চাপ দাও')",null);});return;}
     java.io.File dir=new java.io.File(getExternalFilesDir(null),"updates");dir.mkdirs();
     java.io.File out=new java.io.File(dir,"OpenWRTControl-v"+expectedCode+"-"+System.currentTimeMillis()+".apk");
     c=(HttpURLConnection)new URL(url).openConnection();
     c.setConnectTimeout(8000);c.setReadTimeout(15000);c.setInstanceFollowRedirects(true);
     c.setRequestProperty("Accept-Encoding","identity");c.setRequestProperty("User-Agent","OpenWRTControl-Update");
     int status=c.getResponseCode();if(status<200||status>=300)throw new Exception("Download server "+status+" দিয়েছে, আবার চেষ্টা করো");
     int total=c.getContentLength();long done=0;long lastReport=0;
     ByteArrayOutputStream buf=new ByteArrayOutputStream();
     try(InputStream in=c.getInputStream()){
       byte[] t=new byte[16384];int n;while((n=in.read(t))>0){buf.write(t,0,n);done+=n;
         long now=System.currentTimeMillis();
         if(now-lastReport>=250||done==total){lastReport=now;final long fd=done;final int ft=total;
           runOnUiThread(()->web.evaluateJavascript("onUpdateBytes("+fd+","+ft+")",null));}}}
     if(total>0&&done<total)throw new Exception("Download অসম্পূর্ণ, আবার চেষ্টা করো");
     byte[] data=buf.toByteArray();
     if(url.contains(".b64"))data=Base64.decode(new String(data,StandardCharsets.UTF_8).replaceAll("\\s",""),Base64.NO_WRAP);
     if(expectedSize>0&&data.length!=expectedSize)throw new Exception("Update file size মিলছে না, আবার চেষ্টা করো");
     if(expectedSha!=null&&!expectedSha.isEmpty()){java.security.MessageDigest md=java.security.MessageDigest.getInstance("SHA-256");byte[] h=md.digest(data);StringBuilder sb=new StringBuilder();for(byte bb:h)sb.append(String.format("%02x",bb));if(!sb.toString().equalsIgnoreCase(expectedSha))throw new Exception("Update file যাচাই মিলছে না, আবার চেষ্টা করো");}
     try(FileOutputStream fos=new FileOutputStream(out)){fos.write(data);fos.getFD().sync();}
     android.content.pm.PackageInfo pi=getPackageManager().getPackageArchiveInfo(out.getAbsolutePath(),0);
     if(pi==null||!getPackageName().equals(pi.packageName)||pi.versionCode<=appVersionCode()||(expectedCode>0&&pi.versionCode!=expectedCode)){out.delete();throw new Exception("নতুন version নয়, update বন্ধ করা হয়েছে");}
     Uri uri=Uri.parse("content://com.mojahid.mikrotikcontrol.apkprovider/"+out.getName());
     Intent i=new Intent(Intent.ACTION_VIEW);i.setDataAndType(uri,"application/vnd.android.package-archive");
     i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_ACTIVITY_NEW_TASK);
     runOnUiThread(()->{web.evaluateJavascript("onUpdateProgress(100)",null);try{grantUriPermission("com.android.packageinstaller",uri,Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(Exception e){}try{grantUriPermission("com.google.android.packageinstaller",uri,Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(Exception e){}startActivity(i);});
    }catch(Exception e){String msg=String.valueOf(e.getMessage());
     if(e instanceof java.net.SocketTimeoutException)msg="internet slow — download দেরি হচ্ছে, আবার চেষ্টা করো";
     final String fm=msg;
     runOnUiThread(()->web.evaluateJavascript("onUpdateError("+org.json.JSONObject.quote(fm)+")",null));}
    finally{if(c!=null)c.disconnect();updating.set(false);}});}
 }
}
