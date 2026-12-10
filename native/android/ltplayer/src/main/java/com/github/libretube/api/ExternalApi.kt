package com.github.libretube.api

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.JsonArray
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody

const val USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.3"
private const val GOOGLE_API_KEY = "AIzaSyDyT5W0Jh49F30Pqqtyfdf7pDLFKLJoAnw"

/** Shim of LibreTube's Retrofit ExternalApi: only the botguard request (used for PoTokens). */
object ExternalApiShim {
    private val client = OkHttpClient()
    suspend fun botguardRequest(url: String, jsonPayload: List<String>): JsonElement = withContext(Dispatchers.IO) {
        val body = JsonArray(jsonPayload.map { JsonPrimitive(it) }).toString()
            .toRequestBody("application/json+protobuf".toMediaType())
        val req = Request.Builder().url(url).post(body)
            .header("User-Agent", USER_AGENT)
            .header("Accept", "application/json")
            .header("Content-Type", "application/json+protobuf")
            .header("x-goog-api-key", GOOGLE_API_KEY)
            .header("x-user-agent", "grpc-web-javascript/0.1")
            .build()
        client.newCall(req).execute().use { Json.parseToJsonElement(it.body.string()) }
    }
}

object RetrofitInstance { val externalApi = ExternalApiShim }
