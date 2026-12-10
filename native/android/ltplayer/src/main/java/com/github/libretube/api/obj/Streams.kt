package com.github.libretube.api.obj

/** Trimmed copy of LibreTube's Streams: only what the player needs. */
data class Streams(
    var title: String,
    val hls: String? = null,
    val dash: String? = null,
    val duration: Long,
    val audioStreams: List<PipedStream> = emptyList(),
    val videoStreams: List<PipedStream> = emptyList(),
    val subtitles: List<Subtitle> = emptyList(),
    val livestream: Boolean = false,
    val serverAbrStreamingUrl: String? = null,
    val videoPlaybackUstreamerConfig: String? = null
) {
    val isLive get() = livestream || duration <= 0
}
