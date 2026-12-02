package lab.seedworks.grape.update

import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Environment
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeout
import java.io.File
import java.security.MessageDigest
import java.util.concurrent.atomic.AtomicBoolean

class GrapeUpdateModule : Module() {
  private val busy = AtomicBoolean(false)

  @Suppress("DEPRECATION")
  private fun signers(info: PackageInfo): Set<String> {
    val signatures = if (Build.VERSION.SDK_INT >= 28) info.signingInfo?.apkContentsSigners else info.signatures
    return signatures?.map { signature ->
      MessageDigest.getInstance("SHA-256").digest(signature.toByteArray())
        .joinToString("") { "%02x".format(it) }
    }?.toSet() ?: emptySet()
  }

  @Suppress("DEPRECATION")
  private fun versionCode(info: PackageInfo): Long =
    if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()

  override fun definition() = ModuleDefinition {
    Name("GrapeUpdate")
    Constant("supportedAbis") { android.os.Build.SUPPORTED_ABIS.toList() }

    AsyncFunction("downloadAndInstall") Coroutine { url: String, version: String ->
      check(busy.compareAndSet(false, true)) { "An update is already downloading." }
      var downloadId: Long? = null
      var manager: DownloadManager? = null
      var file: File? = null
      var installerOpened = false
      try {
        val context = appContext.reactContext ?: error("Grape is not running.")
        require(UpdatePolicy.officialApk(url, version)) { "Only official Grape APKs are allowed." }
        if (Build.VERSION.SDK_INT >= 26 && !context.packageManager.canRequestPackageInstalls()) {
          withContext(Dispatchers.Main) {
            context.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
              Uri.parse("package:${context.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
          }
          error("E_INSTALL_PERMISSION: Allow Grape to install updates, then try again.")
        }
        val downloads = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        manager = downloads
        // Only this app's update files are touched, never databases or other apps.
        val directory = context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
          ?: error("Download storage unavailable.")
        directory.listFiles()?.filter { it.name.matches(Regex("grape-update-[0-9]+\\.apk")) }
          ?.forEach { it.delete() }
        val fileName = "grape-update-${System.currentTimeMillis()}.apk"
        val target = File(directory, fileName)
        file = target
        val request = DownloadManager.Request(Uri.parse(url))
          .setTitle("Grape $version")
          .setDescription("Grape update")
          .setMimeType("application/vnd.android.package-archive")
          .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
          .setDestinationInExternalFilesDir(context, Environment.DIRECTORY_DOWNLOADS, fileName)
        val contentUri = withContext(Dispatchers.IO) {
          withTimeout(10 * 60 * 1000L) {
            val id = downloads.enqueue(request)
            downloadId = id
            var completed = false
            while (!completed) {
              downloads.query(DownloadManager.Query().setFilterById(id)).use { cursor ->
                check(cursor.moveToFirst()) { "Download cancelled." }
                val bytes = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
                val size = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES))
                check(bytes <= 300L * 1024 * 1024 && size <= 300L * 1024 * 1024) { "APK too large." }
                when (cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))) {
                  DownloadManager.STATUS_SUCCESSFUL -> completed = true
                  DownloadManager.STATUS_FAILED -> error("APK download failed.")
                }
              }
              if (!completed) delay(500)
            }
            val pm = context.packageManager
            @Suppress("DEPRECATION")
            val flags = if (Build.VERSION.SDK_INT >= 28) PackageManager.GET_SIGNING_CERTIFICATES else PackageManager.GET_SIGNATURES
            val archive = pm.getPackageArchiveInfo(target.absolutePath, flags)
              ?: error("Invalid APK.")
            val installed = pm.getPackageInfo(context.packageName, flags)
            check(UpdatePolicy.compatible(
              archive.packageName, context.packageName, versionCode(archive), versionCode(installed),
              signers(archive), signers(installed)
            )) { "APK package, version or signing certificate does not match." }
            check(archive.versionName == version) { "APK version does not match the release." }
            downloads.getUriForDownloadedFile(id) ?: error("APK could not be opened.")
          }
        }
        withContext(Dispatchers.Main) {
          context.startActivity(Intent(Intent.ACTION_VIEW)
            .setDataAndType(contentUri, "application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
        }
        installerOpened = true
      } finally {
        if (!installerOpened) {
          downloadId?.let { manager?.remove(it) }
          file?.delete()
        }
        busy.set(false)
      }
    }
  }
}
