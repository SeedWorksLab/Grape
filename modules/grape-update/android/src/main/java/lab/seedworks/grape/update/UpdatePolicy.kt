package lab.seedworks.grape.update

import java.net.URI

internal object UpdatePolicy {
  fun officialApk(url: String, version: String): Boolean {
    if (!version.matches(Regex("(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)"))) return false
    return try {
      val uri = URI(url)
      val path = uri.rawPath ?: return false
      val prefix = "/SeedWorksLab/Grape/releases/download/"
      if (uri.scheme != "https" || uri.host != "github.com" || uri.port != -1 ||
        uri.rawUserInfo != null || uri.rawQuery != null || uri.rawFragment != null || !path.startsWith(prefix)) return false
      val parts = path.removePrefix(prefix).split('/')
      parts.size == 2 && (parts[0] == version || parts[0] == "v$version") &&
        parts[1].matches(Regex("[a-zA-Z0-9._-]+\\.apk", RegexOption.IGNORE_CASE))
    } catch (_: Exception) { false }
  }

  // Exact current-signer equality intentionally rejects key rotations until a
  // separately reviewed signing-lineage policy exists. Never accept an empty set.
  fun compatible(
    packageName: String?, installedPackage: String,
    version: Long, installedVersion: Long,
    signers: Set<String>, installedSigners: Set<String>
  ): Boolean = packageName == installedPackage && installedPackage == "lab.seedworks.grape" &&
    version > installedVersion && signers.isNotEmpty() && signers == installedSigners
}
