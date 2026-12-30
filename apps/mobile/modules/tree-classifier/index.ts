import { requireOptionalNativeModule } from 'expo';

export type Preprocessing = { size: number; mean: number[]; std: number[] };

type TreeClassifier = {
  /** Salidas crudas del modelo para una foto local, una por clase. */
  classify(uri: string, preprocessing: Preprocessing): Promise<number[]>;
};

/** `null` donde el módulo no está compilado: iOS, web y Expo Go. */
export const treeClassifier = requireOptionalNativeModule<TreeClassifier>('TreeClassifier');
