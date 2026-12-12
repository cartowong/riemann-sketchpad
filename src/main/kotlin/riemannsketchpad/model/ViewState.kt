package riemannsketchpad.model

/** Camera view (degrees) plus a flag that is set only when the view actually changes value. */
class ViewState {
    var azimuth = 0.0
        private set
    var elevation = 0.0
        private set
    var changed = false
        private set

    fun set(azimuth: Double, elevation: Double) {
        if (azimuth == this.azimuth && elevation == this.elevation) return
        this.azimuth = azimuth
        this.elevation = elevation
        changed = true
    }

    fun markSaved() {
        changed = false
    }
}
