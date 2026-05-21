import DatasetCollectionWizard from '../dataset/DatasetCollectionWizard';
import UsbConnectionPanel from '../usb/UsbConnectionPanel';

export default function RightControlPanel(props) {
  return (
    <aside className="bg-slate-950/70 p-5 backdrop-blur">
      <div className="space-y-5 overflow-y-auto pr-1">
        <UsbConnectionPanel
          usbDraft={props.usbDraft}
          ports={props.ports}
          status={props.liveSnapshot.device_status}
          onDraftChange={props.onUsbDraftChange}
          onScan={props.onScanPorts}
          onConnect={props.onConnectUsb}
          onDisconnect={props.onDisconnectUsb}
          onCommand={props.onSendUsbCommand}
        />
        <DatasetCollectionWizard
          conditionOptions={props.conditionOptions}
          speedOptions={props.speedOptions}
          draft={props.collectionDraft}
          onDraftChange={props.onCollectionDraftChange}
          onStart={props.onStartCollection}
          onPause={props.onPauseCollection}
          onResume={props.onResumeCollection}
          onStop={props.onStopCollection}
          onDiscard={props.onDiscardCollection}
          activeCollection={props.activeCollection}
          ambientCalibrationDraft={props.ambientCalibrationDraft}
          onAmbientCalibrationDraftChange={props.onAmbientCalibrationDraftChange}
          onStartAmbientCalibration={props.onStartAmbientCalibration}
          onStopAmbientCalibration={props.onStopAmbientCalibration}
          onDiscardAmbientCalibration={props.onDiscardAmbientCalibration}
          activeAmbientCalibration={props.activeAmbientCalibration}
          ambientCalibrationProfile={props.ambientCalibrationProfile}
        />
        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Operator Notes</p>
          <p className="mt-3 text-sm text-slate-200">{props.operatorMessage}</p>
        </section>
      </div>
    </aside>
  );
}
