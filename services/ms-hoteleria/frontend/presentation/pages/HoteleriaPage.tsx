import React from 'react';
import type { HoteleriaActions } from '../../application/actions';
import { NewRoomModal } from '../components/NewRoomModal';
import { RatesSection } from '../components/RatesSection';
import { ReceptionSection } from '../components/ReceptionSection';
import { StayExpedienteModal } from '../components/StayExpedienteModal';
import { StayHistorySection } from '../components/StayHistorySection';
import { useHoteleriaWorkspace } from '../hooks/useHoteleriaWorkspace';

export interface HoteleriaPageProps {
  readonly actions: HoteleriaActions;
}

export const HoteleriaPage: React.FC<HoteleriaPageProps> = ({ actions }) => {
  const ws = useHoteleriaWorkspace(actions);
  const { forms } = ws;

  return (
    <div className="pk-stack">
      {ws.currentTab === 'recepcion_habitaciones' && <ReceptionSection ws={ws} />}
      {ws.currentTab === 'tarifas_temporadas' && <RatesSection ws={ws} />}
      {ws.currentTab === 'historial_estadias' && <StayHistorySection ws={ws} />}

      <StayExpedienteModal
        record={ws.selectedStayRecord}
        onClose={() => ws.setSelectedStayRecord(null)}
      />

      <NewRoomModal
        open={forms.showNewRoomModal}
        busy={ws.busy}
        roomNumber={forms.roomNumber}
        roomType={forms.roomType}
        floor={forms.floor}
        nightlyRate={forms.nightlyRate}
        onRoomNumberChange={forms.setRoomNumber}
        onRoomTypeChange={forms.setRoomType}
        onFloorChange={forms.setFloor}
        onNightlyRateChange={forms.setNightlyRate}
        onClose={() => forms.setShowNewRoomModal(false)}
        onSubmit={forms.submitCreateRoom('modal')}
      />
    </div>
  );
};
