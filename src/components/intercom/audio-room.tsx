"use client";

import {
  LiveKitRoom, RoomAudioRenderer, useAudioPlayback, useConnectionQualityIndicator, useConnectionState,
  useLocalParticipant, useMediaDeviceSelect, useRemoteParticipants, useRoomContext, useTrackToggle,
} from "@livekit/components-react";
import { ConnectionQuality, ConnectionState, Track } from "livekit-client";
import { Mic, MicOff, Volume2 } from "lucide-react";
import { useState } from "react";

import type { IntercomCredentials } from "@/lib/intercom/types";

const qualityText = {
  [ConnectionQuality.Excellent]: "Excelente",
  [ConnectionQuality.Good]: "Buena",
  [ConnectionQuality.Poor]: "Baja",
  [ConnectionQuality.Lost]: "Perdida",
  [ConnectionQuality.Unknown]: "Sin medir",
};

const control = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 font-semibold text-white";

export function audioStatus(state: ConnectionState, hasPeer: boolean) {
  if (state === ConnectionState.Reconnecting || state === ConnectionState.SignalReconnecting) return "Reconectando audio…";
  if (state === ConnectionState.Connecting) return "Conectando audio…";
  if (state === ConnectionState.Connected) return hasPeer ? "Audio conectado" : "Esperando a la otra persona…";
  return "Audio desconectado";
}

function AudioOutput() {
  const [error, setError] = useState(false);
  const { devices, activeDeviceId, setActiveMediaDevice } = useMediaDeviceSelect({
    kind: "audiooutput",
    onError: () => setError(true),
  });
  const outputs = devices.filter((device) => device.deviceId);
  const media = navigator.mediaDevices as (MediaDevices & { selectAudioOutput?: () => Promise<MediaDeviceInfo> }) | undefined;
  if (!outputs.length && !media?.selectAudioOutput && !error) return null;
  return <div className="space-y-2">
    {outputs.length > 0 ? <label className="flex flex-wrap items-center justify-center gap-2 text-sm">
      <Volume2 aria-hidden="true" size={18} /> Salida de audio
      <select className="min-h-11 max-w-full rounded-lg bg-slate-800 px-2" value={activeDeviceId || "default"}
        onChange={(event) => {
          setError(false);
          void setActiveMediaDevice(event.target.value).catch(() => setError(true));
        }}>
        {!outputs.some((device) => device.deviceId === "default") && <option value="default">Predeterminada</option>}
        {outputs.map((device, index) =>
          <option key={device.deviceId} value={device.deviceId}>{device.label || "Salida " + (index + 1)}</option>)}
      </select>
    </label> : null}
    {media?.selectAudioOutput ? <button type="button" className={control} onClick={() => {
      setError(false);
      void media.selectAudioOutput?.().then((device) => setActiveMediaDevice(device.deviceId)).catch(() => setError(true));
    }}>Elegir salida de audio</button> : null}
    {error ? <p role="alert" className="mt-2 text-sm text-amber-200">Usa los controles del dispositivo para cambiar la salida.</p> : null}
  </div>;
}

function AudioControls() {
  const room = useRoomContext();
  const connection = useConnectionState(room);
  const peers = useRemoteParticipants();
  const { localParticipant } = useLocalParticipant();
  const { quality } = useConnectionQualityIndicator({ participant: localParticipant });
  const { canPlayAudio, startAudio } = useAudioPlayback(room);
  const [error, setError] = useState("");
  const microphone = useTrackToggle({
    source: Track.Source.Microphone,
    onDeviceError: () => setError("No se pudo activar el micrófono. Revisa el permiso del navegador."),
  });

  return <div className="space-y-4">
    <p role="status">{audioStatus(connection, peers.length > 0)}</p>
    {connection === ConnectionState.Connected ? <>
      <p className="text-sm text-slate-300">Calidad de conexión · {qualityText[quality]}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button {...microphone.buttonProps} type="button" className={control} aria-pressed={microphone.enabled}
          disabled={microphone.pending}
          onClick={() => {
            setError("");
            void microphone.toggle().catch(() => setError("No se pudo cambiar el micrófono."));
          }}>
          {microphone.enabled ? <Mic aria-hidden="true" size={18} /> : <MicOff aria-hidden="true" size={18} />}
          {microphone.enabled ? "Silenciar micrófono" : "Activar micrófono"}
        </button>
        {!canPlayAudio ? <button type="button" className={control} onClick={() => {
          setError("");
          void startAudio().catch(() => setError("No se pudo iniciar la reproducción."));
        }}>Escuchar audio</button> : null}
      </div>
      {typeof HTMLMediaElement !== "undefined" && "setSinkId" in HTMLMediaElement.prototype ? <AudioOutput /> : null}
    </> : null}
    {error ? <p className="text-sm text-amber-200" role="alert">{error}</p> : null}
  </div>;
}

export default function IntercomAudioRoom({ credentials, onLost }: {
  credentials: IntercomCredentials;
  onLost: () => void;
}) {
  return <LiveKitRoom token={credentials.token} serverUrl={credentials.serverUrl} audio={false} video={false}
    screen={false} onDisconnected={onLost} onError={onLost}>
    <RoomAudioRenderer />
    <AudioControls />
  </LiveKitRoom>;
}
