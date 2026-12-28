package com.mojahid.mikrotikcontrol;
import android.content.*;import android.database.Cursor;import android.net.Uri;
import android.os.ParcelFileDescriptor;import java.io.*;
/** Serves the downloaded update APK to the system installer. */
public class ApkProvider extends ContentProvider{
 public boolean onCreate(){return true;}
 public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException{
  java.io.File dir=new java.io.File(getContext().getExternalFilesDir(null),"updates");
  java.io.File f=new java.io.File(dir,uri.getLastPathSegment());
  if(!f.exists())throw new FileNotFoundException(uri.toString());
  return ParcelFileDescriptor.open(f,ParcelFileDescriptor.MODE_READ_ONLY);}
 public String getType(Uri uri){return "application/vnd.android.package-archive";}
 public Cursor query(Uri u,String[] p,String s,String[] a,String o){
  java.io.File dir=new java.io.File(getContext().getExternalFilesDir(null),"updates");
  java.io.File f=new java.io.File(dir,u.getLastPathSegment());
  android.database.MatrixCursor c=new android.database.MatrixCursor(new String[]{android.provider.OpenableColumns.DISPLAY_NAME,android.provider.OpenableColumns.SIZE});
  if(f.exists())c.addRow(new Object[]{f.getName(),f.length()});return c;}
 public Uri insert(Uri u,ContentValues v){return null;}
 public int delete(Uri u,String s,String[] a){return 0;}
 public int update(Uri u,ContentValues v,String s,String[] a){return 0;}
}
