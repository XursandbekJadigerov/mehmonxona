package com.example.mehmonxona

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

private const val MANZIL = "https://mehmonxona.mehmonxona.workers.dev"
private val FON = 0xFF0D1424.toInt()

class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private lateinit var internetYoq: LinearLayout
    private var yuklashXatosi = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(Color.TRANSPARENT)
        )
        super.onCreate(savedInstanceState)

        web = WebView(this)
        web.setBackgroundColor(FON)
        internetYoq = internetYoqSahifasi()

        val ildiz = FrameLayout(this)
        ildiz.setBackgroundColor(FON)
        ildiz.addView(web, FrameLayout.LayoutParams(-1, -1))
        ildiz.addView(internetYoq, FrameLayout.LayoutParams(-1, -1))
        setContentView(ildiz)

        // Tizim panellari va klaviatura sahifani yopib qo'ymasligi uchun
        ViewCompat.setOnApplyWindowInsetsListener(ildiz) { v, insets ->
            val b = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime()
            )
            v.setPadding(b.left, b.top, b.right, b.bottom)
            WindowInsetsCompat.CONSUMED
        }

        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true // login belgisi (localStorage) saqlanadi
        web.webViewClient = object : WebViewClient() {
            // t.me havolalari Telegram ilovasida ochiladi
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val host = request.url.host ?: return false
                if (host == "t.me" || host == "telegram.me") {
                    startActivity(Intent(Intent.ACTION_VIEW, request.url))
                    return true
                }
                return false
            }

            override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) {
                yuklashXatosi = false
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                // faqat asosiy sahifa ochilmasa; bitta rasm yuklanmasa emas
                if (request.isForMainFrame) {
                    yuklashXatosi = true
                    internetYoq.visibility = View.VISIBLE
                }
            }

            override fun onPageFinished(view: WebView, url: String?) {
                if (!yuklashXatosi) internetYoq.visibility = View.GONE
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (internetYoq.visibility != View.VISIBLE && web.canGoBack()) {
                    web.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) {
            web.loadUrl(MANZIL)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    private fun internetYoqSahifasi(): LinearLayout {
        val chet = (32 * resources.displayMetrics.density).toInt()

        val sarlavha = TextView(this).apply {
            text = "Internet yo'q"
            textSize = 24f
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
        }
        val izoh = TextView(this).apply {
            text = "Aloqani tekshirib, qayta urinib ko'ring."
            textSize = 16f
            setTextColor(Color.LTGRAY)
            gravity = Gravity.CENTER
            setPadding(0, chet / 4, 0, chet / 2)
        }
        val tugma = Button(this).apply {
            text = "Qayta urinish"
            setOnClickListener {
                if (web.url == null || web.url == "about:blank") web.loadUrl(MANZIL) else web.reload()
            }
        }

        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(chet, chet, chet, chet)
            setBackgroundColor(FON)
            isClickable = true // ostidagi sahifaga bosilib ketmasin
            visibility = View.GONE
            addView(sarlavha)
            addView(izoh)
            addView(tugma, LinearLayout.LayoutParams(-2, -2))
        }
    }
}