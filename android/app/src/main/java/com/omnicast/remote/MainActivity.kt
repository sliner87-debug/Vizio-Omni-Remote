package com.omnicast.remote

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.speech.RecognizerIntent
import android.view.HapticFeedbackConstants
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

data class RemoteButtonSpec(
    val id: String,
    val label: String,
    val actionKey: String,
    val isAccent: Boolean = false,
    val isDanger: Boolean = false
)

data class TvMacro(
    val id: String,
    val name: String,
    val steps: List<Pair<String, String>>
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            OmniCastAndroidApp()
        }
    }
}

@Composable
fun OmniCastAndroidApp() {
    val view = LocalView.current
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    val prefs = remember { context.getSharedPreferences("omnicast_55s4v1_prefs", Context.MODE_PRIVATE) }
    val hasIrBlaster = remember { VizioIrBlaster.hasIrEmitter(context) }

    var selectedTab by remember { mutableIntStateOf(0) }
    var tvIp by remember { mutableStateOf(prefs.getString("tv_ip", "192.168.1.114") ?: "192.168.1.114") }
    var tvPort by remember { mutableIntStateOf(prefs.getInt("tv_port", 7345)) }
    var authToken by remember { mutableStateOf(prefs.getString("vizio_auth_token", "") ?: "") }
    var preferIr by remember { mutableStateOf(false) }

    var activeCodeBank by remember { mutableStateOf(OnnTvDatabase.codeBanks.first()) }
    var statusText by remember {
        mutableStateOf(
            if (authToken.isNotBlank()) "Paired · Onn. 55S4V1 (W4K55M-1030)"
            else "Preprogrammed · Onn. 55S4V1 (Code 1758)"
        )
    }
    var isEditLayout by remember { mutableStateOf(false) }

    // Pairing flow state
    var pendingChallenge by remember { mutableStateOf<VizioPairingChallenge?>(null) }
    var pinInput by remember { mutableStateOf("") }
    var pairingFeedback by remember { mutableStateOf<String?>(null) }
    var isPairingBusy by remember { mutableStateOf(false) }

    var customButtons by remember {
        mutableStateOf(
            listOf(
                RemoteButtonSpec("pwr", "Power", "Power", isDanger = true),
                RemoteButtonSpec("input", "Input", "InputCycle"),
                RemoteButtonSpec("home", "Vizio Home", "Home", isAccent = true),
                RemoteButtonSpec("mute", "Mute", "VolumeMute"),
                RemoteButtonSpec("vol_dn", "Vol -", "VolumeDown"),
                RemoteButtonSpec("vol_up", "Vol +", "VolumeUp"),
                RemoteButtonSpec("ch_dn", "CH -", "ChannelDown"),
                RemoteButtonSpec("ch_up", "CH +", "ChannelUp"),
                RemoteButtonSpec("back", "Back", "Back"),
                RemoteButtonSpec("menu", "Menu", "Info"),
                RemoteButtonSpec("play", "Play / Pause", "Play"),
                RemoteButtonSpec("cc", "Captions (CC)", "ClosedCaptions"),
                RemoteButtonSpec("pic", "Dolby Picture", "PictureMode"),
                RemoteButtonSpec("dts", "DTS:X Audio", "AudioMode"),
                RemoteButtonSpec("wf", "WatchFree+", "AppWatchFree", isAccent = true),
                RemoteButtonSpec("netflix", "Netflix", "AppNetflix"),
                RemoteButtonSpec("youtube", "YouTube", "AppYouTube"),
                RemoteButtonSpec("prime", "Prime Video", "AppPrime"),
                RemoteButtonSpec("disney", "Disney+", "AppDisney"),
                RemoteButtonSpec("hulu", "Hulu", "AppHulu")
            )
        )
    }

    val macros = remember {
        mutableStateListOf(
            TvMacro("m1", "Movie Night (Netflix)", listOf("Power On" to "PowerOn", "Picture Mode" to "PictureMode", "Netflix" to "AppNetflix")),
            TvMacro("m2", "WatchFree+ Live TV", listOf("Power On" to "PowerOn", "WatchFree+" to "AppWatchFree")),
            TvMacro("m3", "Console Gaming", listOf("Power On" to "PowerOn", "Switch Input" to "InputCycle", "Picture Mode" to "PictureMode")),
            TvMacro("m4", "Bedtime All Off", listOf("Mute" to "VolumeMute", "Power Off" to "PowerOff"))
        )
    }

    fun saveTvConfig(newIp: String, newPort: Int, newToken: String = authToken) {
        tvIp = newIp
        tvPort = newPort
        authToken = newToken
        prefs.edit()
            .putString("tv_ip", newIp)
            .putInt("tv_port", newPort)
            .putString("vizio_auth_token", newToken)
            .apply()
    }

    fun dispatchKey(label: String, actionKey: String) {
        view.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP)
        if (preferIr && hasIrBlaster) {
            val irOk = VizioIrBlaster.transmitAction(context, actionKey)
            statusText = if (irOk) "IR Sent $label · 0x20DF" else "IR code unavailable for $label"
            return
        }
        statusText = "Sending $label → $tvIp:$tvPort..."
        scope.launch {
            val ok = WifiTvController.sendCommand(tvIp, tvPort, actionKey, authToken.ifBlank { null })
            statusText = when {
                ok -> "Sent $label · 55S4V1 OK"
                hasIrBlaster && VizioIrBlaster.transmitAction(context, actionKey) ->
                    "Wi-Fi timeout — Sent $label via IR Blaster"
                tvPort in setOf(7345, 9000) && authToken.isBlank() ->
                    "Open Devices tab to pair 4-digit TV PIN first"
                else -> "No response from $tvIp:$tvPort"
            }
        }
    }

    val voiceLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val spoken = result.data
            ?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
            ?.firstOrNull()
        if (!spoken.isNullOrBlank()) {
            val mapped = WifiTvController.parseVoiceCommand(spoken)
            if (mapped.isNotEmpty()) {
                statusText = "Voice \"$spoken\" → ${mapped.joinToString()}"
                mapped.forEach { key -> dispatchKey("Voice", key) }
            } else {
                statusText = "Voice \"$spoken\" not matched"
            }
        }
    }

    val micPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_PROMPT, "Speak TV Command (e.g. Open WatchFree, Volume up)")
            }
            voiceLauncher.launch(intent)
        }
    }

    val bgDark = Color(0xFF0B0D10)
    val surfaceDark = Color(0xFF13161B)
    val keyDark = Color(0xFF1B2028)
    val accentOrange = Color(0xFFF97316)

    Scaffold(
        containerColor = bgDark,
        bottomBar = {
            NavigationBar(containerColor = surfaceDark) {
                NavigationBarItem(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0 },
                    icon = { Icon(Icons.Default.SettingsRemote, contentDescription = "Remote") },
                    label = { Text("Remote") }
                )
                NavigationBarItem(
                    selected = selectedTab == 1,
                    onClick = { selectedTab = 1 },
                    icon = { Icon(Icons.Default.List, contentDescription = "Codes") },
                    label = { Text("Codes") }
                )
                NavigationBarItem(
                    selected = selectedTab == 2,
                    onClick = { selectedTab = 2 },
                    icon = { Icon(Icons.Default.Wifi, contentDescription = "Pair TV") },
                    label = { Text("Pair TV") }
                )
                NavigationBarItem(
                    selected = selectedTab == 3,
                    onClick = { selectedTab = 3 },
                    icon = { Icon(Icons.Default.Bolt, contentDescription = "Macros") },
                    label = { Text("Macros") }
                )
            }
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(16.dp)
        ) {
            // Top Header Summary
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Onn. VIZIO 55S4V1",
                        color = Color.White,
                        fontSize = 19.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "$tvIp:$tvPort · $statusText",
                        color = Color(0xFF94A3B8),
                        fontSize = 11.sp,
                        fontFamily = FontFamily.Monospace
                    )
                }

                IconButton(
                    onClick = {
                        val hasPerm = ContextCompat.checkSelfPermission(
                            context,
                            Manifest.permission.RECORD_AUDIO
                        ) == PackageManager.PERMISSION_GRANTED
                        if (hasPerm) {
                            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                            }
                            voiceLauncher.launch(intent)
                        } else {
                            micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                        }
                    },
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(accentOrange)
                ) {
                    Icon(Icons.Default.Mic, contentDescription = "Voice Command", tint = Color.White)
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            when (selectedTab) {
                0 -> {
                    // Remote Control Tab with D-Pad & Customizable Button Grid
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = if (hasIrBlaster && preferIr) "Mode: Infrared (0x20DF)" else "W4K55M-1030 · SmartCast",
                            color = Color(0xFFCBD5E1),
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium
                        )
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            if (hasIrBlaster) {
                                TextButton(onClick = { preferIr = !preferIr }) {
                                    Text(if (preferIr) "Use Wi-Fi" else "Use IR", color = Color(0xFF38BDF8))
                                }
                            }
                            TextButton(onClick = { isEditLayout = !isEditLayout }) {
                                Text(if (isEditLayout) "Done" else "Customize", color = accentOrange)
                            }
                        }
                    }

                    // Tactile D-Pad Ring
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 6.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Box(
                            modifier = Modifier
                                .size(188.dp)
                                .clip(CircleShape)
                                .background(surfaceDark)
                                .border(1.dp, Color(0xFF27272A), CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            IconButton(
                                onClick = { dispatchKey("Up", "Up") },
                                modifier = Modifier.align(Alignment.TopCenter).padding(top = 6.dp)
                            ) {
                                Icon(Icons.Default.KeyboardArrowUp, "Up", tint = Color.White)
                            }
                            IconButton(
                                onClick = { dispatchKey("Down", "Down") },
                                modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = 6.dp)
                            ) {
                                Icon(Icons.Default.KeyboardArrowDown, "Down", tint = Color.White)
                            }
                            IconButton(
                                onClick = { dispatchKey("Left", "Left") },
                                modifier = Modifier.align(Alignment.CenterStart).padding(start = 6.dp)
                            ) {
                                Icon(Icons.Default.KeyboardArrowLeft, "Left", tint = Color.White)
                            }
                            IconButton(
                                onClick = { dispatchKey("Right", "Right") },
                                modifier = Modifier.align(Alignment.CenterEnd).padding(end = 6.dp)
                            ) {
                                Icon(Icons.Default.KeyboardArrowRight, "Right", tint = Color.White)
                            }
                            Box(
                                modifier = Modifier
                                    .size(70.dp)
                                    .clip(CircleShape)
                                    .background(accentOrange)
                                    .clickable { dispatchKey("OK", "Select") },
                                contentAlignment = Alignment.Center
                            ) {
                                Text("OK", color = Color.White, fontWeight = FontWeight.Bold)
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(10.dp))

                    // Customizable Button Rows (2 columns)
                    LazyColumn(
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        val rows = customButtons.chunked(2)
                        items(rows) { pair ->
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                pair.forEach { btn ->
                                    val bg = when {
                                        btn.isDanger -> Color(0xFF451A1A)
                                        btn.isAccent -> accentOrange
                                        else -> keyDark
                                    }
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(48.dp)
                                            .clip(RoundedCornerShape(12.dp))
                                            .background(bg)
                                            .clickable {
                                                if (isEditLayout) {
                                                    customButtons = customButtons.filterNot { it.id == btn.id }
                                                } else {
                                                    dispatchKey(btn.label, btn.actionKey)
                                                }
                                            },
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = if (isEditLayout) "Remove ${btn.label}" else btn.label,
                                            color = Color.White,
                                            fontSize = 13.sp,
                                            fontWeight = FontWeight.SemiBold
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                1 -> {
                    // Preprogrammed Onn Brand & Vizio OS Smart TV Code Banks
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        items(OnnTvDatabase.codeBanks) { bank ->
                            val isBound = bank.id == activeCodeBank.id
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(surfaceDark)
                                    .border(
                                        1.dp,
                                        if (isBound) accentOrange else Color(0xFF27272A),
                                        RoundedCornerShape(14.dp)
                                    )
                                    .clickable {
                                        activeCodeBank = bank
                                        saveTvConfig(tvIp, bank.defaultPort)
                                        statusText = "Bound ${bank.name}"
                                    }
                                    .padding(14.dp)
                            ) {
                                Text(bank.name, color = Color.White, fontWeight = FontWeight.SemiBold)
                                Text(
                                    text = "4-Digit: ${bank.fourDigitCodes.joinToString()} · 5-Digit: ${bank.fiveDigitCodes.first()}",
                                    color = Color(0xFF94A3B8),
                                    fontSize = 12.sp,
                                    fontFamily = FontFamily.Monospace
                                )
                                Text(
                                    text = "${bank.protocol} · Header ${bank.necHeader}",
                                    color = Color(0xFF64748B),
                                    fontSize = 11.sp
                                )
                            }
                        }
                    }
                }

                2 -> {
                    // Wi-Fi Discovery + 2-Step Vizio SmartCast 4-Digit PIN Pairing
                    var discovered by remember { mutableStateOf<List<DiscoveredWifiTv>>(emptyList()) }
                    var isScanning by remember { mutableStateOf(false) }

                    LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        item {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(surfaceDark)
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Text(
                                    text = "Pair Onn. 55S4V1 (W4K55M-1030)",
                                    color = Color.White,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 15.sp
                                )
                                Text(
                                    text = "Connect your phone to the same Wi-Fi network, scan or enter your TV IP, then tap Request TV PIN.",
                                    color = Color(0xFF94A3B8),
                                    fontSize = 12.sp
                                )
                                OutlinedTextField(
                                    value = tvIp,
                                    onValueChange = { saveTvConfig(it.trim(), tvPort) },
                                    label = { Text("TV Wi-Fi IP Address") },
                                    singleLine = true,
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = {
                                            isScanning = true
                                            pairingFeedback = "Scanning Wi-Fi (_viziocast._tcp. & SSDP)..."
                                            scope.launch {
                                                discovered = WifiTvController.discoverLocalTvs(context)
                                                isScanning = false
                                                pairingFeedback = if (discovered.isNotEmpty()) {
                                                    "Found ${discovered.size} TV(s) on local Wi-Fi. Tap one below."
                                                } else {
                                                    "No mDNS response yet. Find your TV IP in TV Menu → System → System Information."
                                                }
                                            }
                                        },
                                        enabled = !isScanning,
                                        colors = ButtonDefaults.buttonColors(containerColor = keyDark),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Text(if (isScanning) "Scanning..." else "Scan Wi-Fi")
                                    }
                                    Button(
                                        onClick = {
                                            isPairingBusy = true
                                            pairingFeedback = "Requesting 4-digit PIN on TV screen..."
                                            scope.launch {
                                                val res = WifiTvController.startVizioPairing(tvIp, 7345)
                                                isPairingBusy = false
                                                if (res.ok) {
                                                    pendingChallenge = res
                                                    pinInput = ""
                                                    pairingFeedback = "Enter the 4-digit PIN shown on your Onn. 55S4V1 screen:"
                                                } else {
                                                    pairingFeedback = res.error
                                                }
                                            }
                                        },
                                        enabled = !isPairingBusy,
                                        colors = ButtonDefaults.buttonColors(containerColor = accentOrange),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Text(if (isPairingBusy) "Pairing..." else "Request TV PIN")
                                    }
                                }

                                val challenge = pendingChallenge
                                if (challenge != null) {
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        OutlinedTextField(
                                            value = pinInput,
                                            onValueChange = { pinInput = it.filter(Char::isDigit).take(4) },
                                            label = { Text("4-Digit TV PIN") },
                                            singleLine = true,
                                            modifier = Modifier.weight(1f)
                                        )
                                        Button(
                                            onClick = {
                                                isPairingBusy = true
                                                scope.launch {
                                                    val done = WifiTvController.completeVizioPairing(
                                                        ip = tvIp,
                                                        port = 7345,
                                                        deviceId = challenge.deviceId,
                                                        pairingReqToken = challenge.pairingReqToken,
                                                        challengeType = challenge.challengeType,
                                                        pin = pinInput
                                                    )
                                                    isPairingBusy = false
                                                    if (done.ok && !done.authToken.isNullOrBlank()) {
                                                        saveTvConfig(tvIp, 7345, done.authToken)
                                                        pendingChallenge = null
                                                        pinInput = ""
                                                        pairingFeedback = "Paired! Switching to remote..."
                                                        statusText = "Paired · Onn. 55S4V1 (W4K55M-1030)"
                                                        selectedTab = 0
                                                    } else {
                                                        pairingFeedback = done.error
                                                    }
                                                }
                                            },
                                            enabled = pinInput.length == 4 && !isPairingBusy,
                                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF10B981))
                                        ) {
                                            Text("Confirm")
                                        }
                                    }
                                }

                                if (!pairingFeedback.isNullOrBlank()) {
                                    Text(
                                        text = pairingFeedback!!,
                                        color = Color(0xFFFDBA74),
                                        fontSize = 12.sp
                                    )
                                }

                                if (authToken.isNotBlank()) {
                                    Text(
                                        text = "SmartCast Auth Token saved on this phone for $tvIp:7345",
                                        color = Color(0xFF34D399),
                                        fontSize = 11.sp,
                                        fontFamily = FontFamily.Monospace
                                    )
                                }
                            }
                        }

                        items(discovered) { dev ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(surfaceDark)
                                    .clickable {
                                        saveTvConfig(dev.ip, dev.port)
                                        pairingFeedback = "Selected ${dev.name} (${dev.ip}:${dev.port}). Tap Request TV PIN to pair."
                                    }
                                    .padding(14.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column {
                                    Text(dev.name, color = Color.White, fontWeight = FontWeight.Medium)
                                    Text(
                                        text = "${dev.ip}:${dev.port}",
                                        color = Color(0xFF94A3B8),
                                        fontSize = 12.sp,
                                        fontFamily = FontFamily.Monospace
                                    )
                                }
                                Text("Select", color = accentOrange, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }

                else -> {
                    // Macro Automation Runner
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        items(macros) { macro ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(surfaceDark)
                                    .padding(14.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(macro.name, color = Color.White, fontWeight = FontWeight.SemiBold)
                                    Text(
                                        text = macro.steps.joinToString(" → ") { it.first },
                                        color = Color(0xFF94A3B8),
                                        fontSize = 12.sp
                                    )
                                }
                                Button(
                                    onClick = {
                                        scope.launch {
                                            macro.steps.forEach { (stepLabel, key) ->
                                                dispatchKey(stepLabel, key)
                                                delay(450)
                                            }
                                        }
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = accentOrange)
                                ) {
                                    Text("Run")
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
