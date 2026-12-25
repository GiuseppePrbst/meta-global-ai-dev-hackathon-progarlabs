package com.progarlabs.treeclassifier

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
import java.io.InputStream
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Convierte una foto en la entrada del modelo: derecha, recortada al centro, reducida y normalizada. */
internal object PhotoTensor {
  /** Valores en orden canal, fila, columna; `null` si la foto no se puede leer. */
  fun read(context: Context, uri: String, preprocessing: Preprocessing): FloatArray? {
    val parsed = Uri.parse(uri)
    fun <T> open(read: (InputStream) -> T): T? = context.contentResolver.openInputStream(parsed)?.use(read)

    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    open { BitmapFactory.decodeStream(it, null, bounds) }
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null

    val size = preprocessing.size
    // Se decodifica a la menor escala que aún deja el doble del tamaño final: ahorra memoria.
    val options = BitmapFactory.Options().apply {
      inSampleSize = max(1, Integer.highestOneBit(min(bounds.outWidth, bounds.outHeight) / (2 * size)))
      inPreferredConfig = Bitmap.Config.ARGB_8888
    }
    val decoded = open { BitmapFactory.decodeStream(it, null, options) } ?: return null
    val rotation = open { ExifInterface(it).rotationDegrees } ?: 0
    return normalize(centerSquare(decoded, rotation, size), preprocessing)
  }

  private fun centerSquare(source: Bitmap, rotation: Int, size: Int): Bitmap {
    val side = min(source.width, source.height)
    val upright = Matrix().apply { postRotate(rotation.toFloat()) }
    var square = Bitmap.createBitmap(source, (source.width - side) / 2, (source.height - side) / 2, side, side, upright, true)
    // A mitades, para promediar todos los píxeles: un solo salto grande dejaría dientes de sierra.
    while (square.width >= 2 * size) {
      val half = (square.width / 2f).roundToInt()
      square = Bitmap.createScaledBitmap(square, half, half, true)
    }
    return Bitmap.createScaledBitmap(square, size, size, true)
  }

  private fun normalize(bitmap: Bitmap, preprocessing: Preprocessing): FloatArray {
    val size = preprocessing.size
    val count = size * size
    val argb = IntArray(count)
    bitmap.getPixels(argb, 0, size, 0, 0, size, size)
    val values = FloatArray(3 * count)
    for (channel in 0 until 3) {
      val shift = 16 - 8 * channel
      val mean = preprocessing.mean[channel]
      val std = preprocessing.std[channel]
      for (i in 0 until count) {
        values[channel * count + i] = (((argb[i] shr shift) and 0xFF) / 255f - mean) / std
      }
    }
    return values
  }
}
