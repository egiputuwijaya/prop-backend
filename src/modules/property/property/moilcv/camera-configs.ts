/**
 * Camera calibration registry — auto-loaded dari camera-parameters.json.
 *
 * JSON sumber: D:/Merchanthub/camera_parameters.json
 * File ini di-mirror di backend untuk runtime import.
 */

import cameraParametersJson from './camera-parameters.json';

export type CameraConfig = {
  name: string;
  cameraFov: number;
  cswidth: number;
  csheight: number;
  Icx: number;
  Icy: number;
  Ratio: number;
  ImWidth: number;
  ImHeight: number;
  calibRatio: number;
  Para0: number;
  Para1: number;
  Para2: number;
  Para3: number;
  Para4: number;
  Para5: number;
};

type JsonEntry = {
  cameraName: string;
  cameraFov?: number;
  cameraSensorWidth: number;
  cameraSensorHeight: number;
  iCx: number;
  iCy: number;
  ratio: number;
  imageWidth: number;
  imageHeight: number;
  calibrationRatio: number;
  parameter0: number;
  parameter1: number;
  parameter2: number;
  parameter3: number;
  parameter4: number;
  parameter5: number;
};

function mapEntry(name: string, e: JsonEntry): CameraConfig {
  return {
    name,
    // Kalau cameraFov hilang/0, default 180 sebagai fallback aman
    cameraFov: e.cameraFov && e.cameraFov > 0 ? e.cameraFov : 180,
    cswidth: e.cameraSensorWidth,
    csheight: e.cameraSensorHeight,
    Icx: e.iCx,
    Icy: e.iCy,
    Ratio: e.ratio,
    ImWidth: e.imageWidth,
    ImHeight: e.imageHeight,
    calibRatio: e.calibrationRatio,
    Para0: e.parameter0,
    Para1: e.parameter1,
    Para2: e.parameter2,
    Para3: e.parameter3,
    Para4: e.parameter4,
    Para5: e.parameter5,
  };
}

export const cameraConfigurations: Record<string, CameraConfig> =
  Object.fromEntries(
    Object.entries(cameraParametersJson as Record<string, JsonEntry>).map(
      ([name, entry]) => [name, mapEntry(name, entry)],
    ),
  );

export function getCameraConfig(name: string): CameraConfig | null {
  return cameraConfigurations[name] || null;
}

export function listCameraConfigs(): string[] {
  return Object.keys(cameraConfigurations).sort();
}

/** Lightweight info untuk frontend dropdown — cuma name + fov */
export type CameraOption = {
  value: string;
  fov: number;
};

export function listCameraOptions(): CameraOption[] {
  return Object.entries(cameraConfigurations)
    .map(([key, cfg]) => ({
      value: key,
      fov: cfg.cameraFov > 0 ? cfg.cameraFov : 180,
    }))
    .sort((a, b) => a.value.localeCompare(b.value));
}
