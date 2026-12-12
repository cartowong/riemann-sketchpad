package riemannsketchpad.export

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotEquals
import org.junit.jupiter.api.Test
import riemannsketchpad.geometry.SphericalUtils
import riemannsketchpad.persistence.DiagramSerializer
import java.io.File
import java.util.Locale

class HeadlessExportViewTest {

    private fun svg(case: ExportCase, viewMatrix: DoubleArray, name: String): String {
        val out = File("build/snapshot-actual/$name.svg").also { it.parentFile.mkdirs() }
        ExportRenderer.exportSvg(
            out, case.manager, viewMatrix, case.displayScale, case.centerX, case.centerY,
            case.width, case.height, case.transparent, case.includeGrid, case.includeBackFace
        )
        return out.readText()
    }

    @Test
    fun `headless export uses the saved view`() {
        Locale.setDefault(Locale.US)
        val case = ExportTestDiagrams.cases().first()
        val json = DiagramSerializer.serialize(case.manager, 35.0, -20.0)

        val (manager, viewMatrix) = HeadlessExportApp.loadForExport(json)
        val loaded = case.copy(manager = manager)
        val actual = svg(loaded, viewMatrix, "headless-saved-view")

        val expected = svg(loaded, SphericalUtils.viewMatrix(35.0, -20.0), "headless-expected-view")
        val atDefault = svg(loaded, SphericalUtils.viewMatrix(0.0, 0.0), "headless-default-view")
        assertEquals(expected, actual)
        assertNotEquals(atDefault, actual)
    }
}
