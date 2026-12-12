package riemannsketchpad.model

import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

class ViewStateTest {

    @Test
    fun `setting the same view does not set the flag`() {
        val v = ViewState()
        v.set(0.0, 0.0)
        assertFalse(v.changed)
        v.set(10.0, 5.0)
        v.markSaved()
        v.set(10.0, 5.0)
        assertFalse(v.changed)
    }

    @Test
    fun `changing azimuth or elevation sets the flag and markSaved clears it`() {
        val v = ViewState()
        v.set(10.0, 0.0)
        assertTrue(v.changed)
        v.markSaved()
        assertFalse(v.changed)
        v.set(10.0, 1.0)
        assertTrue(v.changed)
        v.markSaved()
        assertFalse(v.changed)
    }
}
