package riemannsketchpad.persistence

import kotlinx.serialization.json.*
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.DynamicTest
import org.junit.jupiter.api.TestFactory
import riemannsketchpad.geometry.*
import riemannsketchpad.model.GeometricObjectManager
import java.io.File
import kotlin.math.abs

/**
 * Computes every object of each riemann-sketchpad-js fixture with the app's real geometry and
 * compares it with the checked-in golden that the JS library's tests also load. Goldens are
 * compared numerically (tolerance 1e-9) so the result does not depend on the platform.
 * To rewrite them after an intended change, run the tests with UPDATE_GOLDENS=true.
 */
class FixtureGoldenTest {

    companion object {
        private val FIXTURE_DIR = File("riemann-sketchpad-js/fixtures")
        private val GOLDEN_DIR = File(FIXTURE_DIR, "golden")
        private val UPDATE = System.getenv("UPDATE_GOLDENS") == "true"
        private const val TOLERANCE = 1e-9
        private val pretty = Json { prettyPrint = true }
    }

    @TestFactory
    fun `fixtures match goldens`(): List<DynamicTest> {
        val fixtures = FIXTURE_DIR.listFiles { f -> f.extension == "json" }!!.sortedBy { it.name }
        assertTrue(fixtures.isNotEmpty(), "no fixtures found in $FIXTURE_DIR")
        return fixtures.map { fixture ->
            DynamicTest.dynamicTest(fixture.name) {
                val manager = GeometricObjectManager()
                DiagramSerializer.deserialize(fixture.readText(), manager)
                val actual = golden(manager)
                val goldenFile = File(GOLDEN_DIR, fixture.name)
                if (UPDATE) {
                    GOLDEN_DIR.mkdirs()
                    goldenFile.writeText(pretty.encodeToString(JsonElement.serializer(), actual) + "\n")
                }
                assertTrue(goldenFile.exists(), "missing golden ${goldenFile.path}; run with UPDATE_GOLDENS=true")
                assertClose(Json.parseToJsonElement(goldenFile.readText()), actual, fixture.name)
            }
        }
    }

    private fun golden(manager: GeometricObjectManager): JsonElement = buildJsonObject {
        putJsonArray("objects") {
            for (obj in manager.getObjects().values.sortedBy { it.id }) add(goldenObject(obj))
        }
    }

    private fun goldenObject(obj: GeometricObject): JsonObject = buildJsonObject {
        put("id", obj.id)
        put("defined", obj.isDefined)
        val kind = when (obj) {
            is PointLike -> "point"
            is GeodesicLike -> "geodesic"
            is Circle -> "circle"
            is Angle -> "angle"
            is Region -> "region"
            else -> error("unhandled ${obj::class}")
        }
        put("kind", kind)
        if (!obj.isDefined) return@buildJsonObject
        when (obj) {
            is PointLike -> { put("x", obj.x); put("y", obj.y); put("z", obj.z) }
            is GeodesicLike -> {
                put("nx", obj.normalX); put("ny", obj.normalY); put("nz", obj.normalZ)
                put("x1", obj.x1); put("y1", obj.y1); put("z1", obj.z1)
                put("x2", obj.x2); put("y2", obj.y2); put("z2", obj.z2)
            }
            is Circle -> {
                put("cx", obj.centerX); put("cy", obj.centerY); put("cz", obj.centerZ)
                put("radius", obj.sphericalRadius)
            }
            is Angle -> {
                put("vx", obj.vertexX); put("vy", obj.vertexY); put("vz", obj.vertexZ)
                put("ax", obj.tangentAX); put("ay", obj.tangentAY); put("az", obj.tangentAZ)
                put("cx", obj.tangentCX); put("cy", obj.tangentCY); put("cz", obj.tangentCZ)
                put("measure", obj.measureRadians)
            }
            is Region -> {
                putJsonArray("points") {
                    obj.vertices.forEach { (x, y, z) -> addJsonArray { add(x); add(y); add(z) } }
                }
                put("area", obj.measureArea())
            }
            else -> {}
        }
    }

    private fun assertClose(expected: JsonElement, actual: JsonElement, path: String) {
        when {
            expected is JsonObject && actual is JsonObject -> {
                assertEquals(expected.keys, actual.keys, "$path keys")
                expected.forEach { (k, v) -> assertClose(v, actual.getValue(k), "$path.$k") }
            }
            expected is JsonArray && actual is JsonArray -> {
                assertEquals(expected.size, actual.size, "$path size")
                expected.indices.forEach { assertClose(expected[it], actual[it], "$path[$it]") }
            }
            expected is JsonPrimitive && actual is JsonPrimitive && !expected.isString && !actual.isString &&
                expected.booleanOrNull == null -> {
                val e = expected.double
                val a = actual.double
                assertTrue(abs(e - a) <= TOLERANCE, "$path: expected $e but was $a")
            }
            else -> assertEquals(expected, actual, path)
        }
    }
}
