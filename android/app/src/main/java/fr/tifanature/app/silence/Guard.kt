package fr.tifanature.app.silence

/** Petit journal technique (visible avec les outils Android), jamais affiché à l'utilisatrice. */
object Guard {
    @JvmStatic fun log(m: String) { android.util.Log.i("TifaSilence", m) }
}
