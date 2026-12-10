package com.github.libretube

import android.app.Application
import android.content.Context

/** Shim: the LibreTube player code only needs an application context. */
object LibreTubeApp {
    lateinit var instance: Context
    fun init(context: Context) { instance = context.applicationContext }
}
