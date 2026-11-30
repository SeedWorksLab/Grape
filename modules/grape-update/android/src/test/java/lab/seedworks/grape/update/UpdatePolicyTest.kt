package lab.seedworks.grape.update

import org.junit.Assert.*
import org.junit.Test

class UpdatePolicyTest {
  @Test fun onlyOfficialVersionedApks() {
    val url = "https://github.com/SeedWorksLab/Grape/releases/download/v1.2.0/Grape.apk"
    assertTrue(UpdatePolicy.officialApk(url, "1.2.0"))
    for (bad in listOf(
      url.replace("Grape/releases", "Banana/releases"), url.replace("https:", "http:"),
      url.replace("github.com/", "github.com:443/"), "$url?redirect=evil", "$url#x",
      url.replace("Grape.apk", "../Grape.apk"), url.replace("Grape.apk", "%47rape.apk"),
      url.replace("github.com", "evil.example")
    )) assertFalse(bad, UpdatePolicy.officialApk(bad, "1.2.0"))
    assertFalse(UpdatePolicy.officialApk(url, "1.3.0"))
    assertFalse(UpdatePolicy.officialApk(url, "1.2.0-preview"))
  }

  @Test fun newerSamePackageAndSameNonemptySignerSetRequired() {
    fun allowed(pkg: String?, version: Long, signers: Set<String>) =
      UpdatePolicy.compatible(pkg, "lab.seedworks.grape", version, 2, signers, setOf("trusted"))
    assertTrue(allowed("lab.seedworks.grape", 3, setOf("trusted")))
    assertFalse(allowed("lab.seedworks.banana", 3, setOf("trusted")))
    assertFalse(allowed(null, 3, setOf("trusted")))
    assertFalse(allowed("lab.seedworks.grape", 2, setOf("trusted")))
    assertFalse(allowed("lab.seedworks.grape", 1, setOf("trusted")))
    assertFalse(allowed("lab.seedworks.grape", 3, setOf("attacker")))
    assertFalse(allowed("lab.seedworks.grape", 3, emptySet()))
    assertFalse(allowed("lab.seedworks.grape", 3, setOf("trusted", "attacker")))
  }
}
