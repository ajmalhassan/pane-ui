package ui.pane.launcher

import android.app.role.RoleManager
import android.content.Intent
import android.content.pm.LauncherActivityInfo
import android.content.pm.LauncherApps
import android.graphics.Bitmap
import android.graphics.Canvas
import android.net.Uri
import android.provider.Settings
import android.os.Handler
import android.os.Looper
import android.os.Process
import android.os.UserHandle
import android.os.UserManager
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.UUID

class PaneHomeModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext)
  private val launcher by lazy { requireNotNull(context.getSystemService(LauncherApps::class.java)) }
  private val users by lazy { requireNotNull(context.getSystemService(UserManager::class.java)) }
  private val roles by lazy { requireNotNull(context.getSystemService(RoleManager::class.java)) }
  private val main = Handler(Looper.getMainLooper())
  @Volatile private var activities = emptyMap<String, LauncherActivityInfo>()
  private var pending: Promise? = null
  private var observing = false
  private val changed = Runnable { sendEvent("changed") }
  private val timeout = Runnable {
    pending?.reject("ERR_LAUNCH", "Activity did not open", null)
    pending = null
  }

  override fun definition() = ModuleDefinition {
    Name("PaneHome")
    Events("changed", "removed", "home", "role")
    Constant("enabled") { context.packageName == "ui.pane.home" }

    OnStartObserving("changed") {
      observing = runCatching { launcher.registerCallback(callback, main) }.isSuccess
    }
    OnStopObserving("changed") { stopWatching() }
    OnDestroy {
      stopWatching()
      main.removeCallbacksAndMessages(null)
      pending = null
    }

    // Default Expo async queue. No package enumeration or bitmap work on the UI thread.
    AsyncFunction("catalog") { catalog() }
    AsyncFunction("isHome") { roles.isRoleHeld(RoleManager.ROLE_HOME) }
    AsyncFunction("requestHome") {
      if (roles.isRoleAvailable(RoleManager.ROLE_HOME) && !roles.isRoleHeld(RoleManager.ROLE_HOME)) {
        appContext.throwingActivity.startActivityForResult(roles.createRequestRoleIntent(RoleManager.ROLE_HOME), 17)
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("details") { id: String ->
      val entry = requireNotNull(activities[id]) { "App unavailable" }
      launcher.startAppDetailsActivity(entry.componentName, entry.user, null, null)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("settings") { home: Boolean ->
      val action = if (home) Settings.ACTION_HOME_SETTINGS else Settings.ACTION_SETTINGS
      appContext.throwingActivity.startActivity(Intent(action))
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("shortcuts") { id: String ->
      val entry = activities[id]
      if (entry == null || !launcher.hasShortcutHostPermission()) {
        emptyList<Map<String, String>>()
      } else {
        val query = LauncherApps.ShortcutQuery()
          .setPackage(entry.componentName.packageName)
          .setActivity(entry.componentName)
          .setQueryFlags(LauncherApps.ShortcutQuery.FLAG_MATCH_MANIFEST or LauncherApps.ShortcutQuery.FLAG_MATCH_DYNAMIC)
        launcher.getShortcuts(query, entry.user).orEmpty()
          .filter { it.isEnabled && !it.shortLabel.isNullOrBlank() }
          .sortedBy { it.rank }
          .map { mapOf("id" to it.id, "label" to it.shortLabel.toString()) }
      }
    }

    AsyncFunction("launch") { id: String, promise: Promise ->
      open(id, null, promise)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("launchShortcut") { id: String, shortcut: String, promise: Promise ->
      open(id, shortcut, promise)
    }.runOnQueue(Queues.MAIN)

    OnNewIntent { if (it.hasCategory(Intent.CATEGORY_HOME)) sendEvent("home") }
    OnActivityEntersBackground { main.removeCallbacks(timeout) }
    OnActivityEntersForeground {
      main.removeCallbacks(timeout)
      pending?.resolve()
      pending = null
      sendEvent("role", mapOf("held" to roles.isRoleHeld(RoleManager.ROLE_HOME)))
      if (!observing) refresh()
    }
  }

  private fun open(id: String, shortcut: String?, promise: Promise) {
    val entry = activities[id]
    if (entry == null || pending != null || appContext.currentActivity == null) {
      promise.reject("ERR_LAUNCH", "App unavailable", null)
      return
    }
    try {
      if (shortcut == null) {
        launcher.startMainActivity(entry.componentName, entry.user, null, null)
      } else {
        check(launcher.hasShortcutHostPermission())
        launcher.startShortcut(entry.componentName.packageName, shortcut, null, null, entry.user)
      }
      pending = promise
      main.postDelayed(timeout, 5000)
    } catch (error: RuntimeException) {
      promise.reject("ERR_LAUNCH", "App unavailable", error)
      refresh()
    }
  }

  private fun stopWatching() {
    if (observing) launcher.unregisterCallback(callback)
    observing = false
    main.removeCallbacks(changed)
  }

  private fun refresh() {
    main.removeCallbacks(changed)
    main.postDelayed(changed, 180)
  }

  private val callback = object : LauncherApps.Callback() {
    override fun onPackageRemoved(name: String, user: UserHandle) {
      val serial = users.getSerialNumberForUser(user)
      if (serial >= 0) sendEvent("removed", mapOf("prefix" to "$serial:$name/"))
      refresh()
    }
    override fun onPackageChanged(name: String, user: UserHandle) = refresh()
    override fun onPackageAdded(name: String, user: UserHandle) = refresh()
    override fun onPackagesAvailable(names: Array<String>, user: UserHandle, replacing: Boolean) = refresh()
    override fun onPackagesUnavailable(names: Array<String>, user: UserHandle, replacing: Boolean) = refresh()
  }

  @Synchronized private fun catalog(): List<Map<String, Any?>> {
    val next = mutableMapOf<String, LauncherActivityInfo>()
    val rows = mutableListOf<Map<String, Any?>>()
    val directory = File(context.cacheDir, "pane-icons").apply { mkdirs() }
    val keep = mutableSetOf<File>()
    for (user in launcher.profiles) {
      try {
        val serial = users.getSerialNumberForUser(user)
        if (serial < 0 || users.isQuietModeEnabled(user) || !users.isUserUnlocked(user)) continue
        for (info in launcher.getActivityList(null, user)) {
          val pkg = info.componentName.packageName
          if (pkg == context.packageName) continue
          val id = "$serial:${info.componentName.flattenToShortString()}"
          val label = runCatching { info.label.toString() }.getOrDefault(pkg) +
            if (user == Process.myUserHandle()) "" else " · profile $serial"
          val icon = runCatching { iconFile(directory, id, info) }.getOrNull()
          if (icon != null) keep.add(icon)
          next[id] = info
          rows.add(mapOf("id" to id, "label" to label, "device" to true,
            "personal" to (user == Process.myUserHandle()),
            "image" to icon?.let { Uri.fromFile(it).toString() }))
        }
      } catch (_: SecurityException) {
        // A profile can lock between enumeration and getActivityList.
      }
    }
    activities = next
    directory.listFiles()?.filterNot { it in keep }?.forEach { it.delete() }
    return rows
  }

  // The install path changes on updates. Keep profile badges distinct and send
  // only small local file URIs across the boundary, never encoded bitmaps.
  private fun iconFile(directory: File, id: String, info: LauncherActivityInfo): File {
    val density = context.resources.displayMetrics.densityDpi
    val key = "$id:$density:${info.applicationInfo.sourceDir}"
    val file = File(directory, UUID.nameUUIDFromBytes(key.toByteArray()).toString() + ".png")
    if (file.isFile) return file
    val icon = info.getBadgedIcon(density)
    val bitmap = Bitmap.createBitmap(112, 112, Bitmap.Config.ARGB_8888)
    val temp = File.createTempFile("icon", null, directory)
    try {
      icon.setBounds(0, 0, bitmap.width, bitmap.height)
      icon.draw(Canvas(bitmap))
      temp.outputStream().use { check(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }
      check(temp.renameTo(file))
      return file
    } finally {
      temp.delete()
      bitmap.recycle()
    }
  }
}
