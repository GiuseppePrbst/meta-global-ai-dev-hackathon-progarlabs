package com.progarlabs.treeclassifier

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.nio.FloatBuffer

/** Cómo espera la foto el modelo; viaja desde JS junto con los umbrales (model.json). */
class Preprocessing : Record {
  @Field val size: Int = 0
  @Field val mean: List<Float> = emptyList()
  @Field val std: List<Float> = emptyList()
}

/**
 * Clasificador de árboles que corre en el teléfono con ONNX Runtime. Recibe la dirección de una foto
 * local y devuelve las salidas crudas del modelo; decidir si alcanzan para sugerir una especie es de JS
 * (src/features/identify/local-identifier.ts). No usa la red ni guarda la foto.
 */
class TreeClassifierModule : Module() {
  private val context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val environment by lazy { OrtEnvironment.getEnvironment() }

  // Se carga con la primera foto y queda en memoria: abrir el modelo es lo más lento.
  private val sessionDelegate = lazy {
    val model = context.assets.open(MODEL_ASSET).use { it.readBytes() }
    environment.createSession(model, OrtSession.SessionOptions())
  }

  override fun definition() = ModuleDefinition {
    Name("TreeClassifier")

    AsyncFunction("classify") { uri: String, preprocessing: Preprocessing ->
      val pixels = PhotoTensor.read(context, uri, preprocessing)
        ?: throw CodedException("ERR_UNREADABLE_PHOTO", "No se pudo leer la foto", null)
      val side = preprocessing.size.toLong()
      val session = sessionDelegate.value
      OnnxTensor.createTensor(environment, FloatBuffer.wrap(pixels), longArrayOf(1, 3, side, side)).use { input ->
        session.run(mapOf(session.inputNames.first() to input)).use { outputs ->
          @Suppress("UNCHECKED_CAST")
          (outputs[0].value as Array<FloatArray>)[0].toList()
        }
      }
    }

    OnDestroy {
      if (sessionDelegate.isInitialized()) sessionDelegate.value.close()
    }
  }

  private companion object {
    const val MODEL_ASSET = "tree-classifier.onnx"
  }
}
