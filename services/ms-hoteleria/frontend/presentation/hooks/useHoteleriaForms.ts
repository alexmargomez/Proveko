import { useState, useMemo, type FormEvent } from 'react';
import { formatCop } from '@platform/ui-sdk';
import type { HoteleriaActions } from '../../application/actions';
import type { GuestOption, GuestProfileType, HotelRoom } from '../../domain/models';

interface UseHoteleriaFormsParams {
  readonly actions: HoteleriaActions;
  readonly availableRooms: readonly HotelRoom[];
  readonly customers: readonly GuestOption[];
  readonly hasCustomerDirectory: boolean;
  readonly run: <T>(fn: () => Promise<T>) => Promise<T | undefined>;
  readonly toast: (msg: string) => void;
  readonly reload: () => Promise<void>;
}

export function useHoteleriaForms({
  actions,
  availableRooms,
  customers,
  hasCustomerDirectory,
  run,
  toast,
  reload,
}: UseHoteleriaFormsParams) {
  const [checkInStudioOpen, setCheckInStudioOpen] = useState(false);
  const [roomStudioOpen, setRoomStudioOpen] = useState(false);
  const [showNewRoomModal, setShowNewRoomModal] = useState(false);

  const [guestProfileType, setGuestProfileType] = useState<GuestProfileType>('ejecutivo');
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [useManualGuest, setUseManualGuest] = useState(false);
  const [selectedGuestId, setSelectedGuestId] = useState('');
  const [manualGuestName, setManualGuestName] = useState('');
  const [manualGuestDoc, setManualGuestDoc] = useState('');
  const [nights, setNights] = useState('1');
  const [companionsCount, setCompanionsCount] = useState('2');
  const [corporateCompanyRef, setCorporateCompanyRef] = useState('');

  const [roomNumber, setRoomNumber] = useState('');
  const [roomType, setRoomType] = useState('Suite Ejecutiva Doble');
  const [floor, setFloor] = useState('Piso 2');
  const [nightlyRate, setNightlyRate] = useState('185000');

  const [chargeModalRoom, setChargeModalRoom] = useState<HotelRoom | null>(null);
  const [chargeConcept, setChargeConcept] = useState('Consumo Restaurante / Minibar');
  const [chargeAmount, setChargeAmount] = useState('25000');

  const effectiveManualMode = useManualGuest || !hasCustomerDirectory;

  const activeStudioRoom = useMemo(
    () => availableRooms.find((r) => r.id === selectedRoomId) || null,
    [availableRooms, selectedRoomId]
  );

  const estimatedCheckInSubtotal =
    (activeStudioRoom?.nightlyRate || 0) * Math.max(1, Number(nights || 1));

  const syncSelections = (avail: readonly HotelRoom[], cList: readonly GuestOption[]) => {
    setSelectedRoomId((prev) => {
      if (prev && avail.some((rm) => rm.id === prev)) return prev;
      return avail.length > 0 ? avail[0].id : '';
    });
    setSelectedGuestId((prev) => {
      if (prev && cList.some((c) => c.id === prev)) return prev;
      return cList.length > 0 ? cList[0].id : '';
    });
  };

  const openCheckInStudio = (preselectedRoomId?: string) => {
    if (preselectedRoomId) {
      setSelectedRoomId(preselectedRoomId);
    } else if (!selectedRoomId && availableRooms.length > 0) {
      setSelectedRoomId(availableRooms[0].id);
    }
    setCheckInStudioOpen(true);
  };

  const openChargeModal = (rm: HotelRoom) => {
    setChargeConcept('Consumo Restaurante / Minibar');
    setChargeAmount('25000');
    setChargeModalRoom(rm);
  };

  const handleGuestProfileChange = (key: string) => {
    const next = key as GuestProfileType;
    setGuestProfileType(next);
    if (next === 'ejecutivo') {
      setNights('1');
    } else if (next === 'familiar') {
      if (Number(nights || 1) < 2) setNights('3');
    } else if (next === 'corporativo') {
      if (hasCustomerDirectory) setUseManualGuest(false);
    }
  };

  const handleCheckIn = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      try {
        const result = await actions.submitCheckIn({
          selectedRoomId,
          nights,
          effectiveManualMode,
          guestProfileType,
          manualGuestName,
          manualGuestDoc,
          corporateCompanyRef,
          selectedGuestId,
          customers,
        });
        if (!result.ok) {
          toast(result.error);
          return;
        }
        toast('Check-In hotelero registrado exitosamente');
        setManualGuestName('');
        setManualGuestDoc('');
        setCorporateCompanyRef('');
        setNights('1');
        setCheckInStudioOpen(false);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible registrar el Check-In');
      }
    });
  };

  const submitCreateRoom = (origin: 'modal' | 'studio') => (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      try {
        const result = await actions.registerRoom({
          roomNumber,
          roomType,
          floor,
          nightlyRate,
        });
        if (!result.ok) {
          toast(result.error);
          return;
        }
        toast(`Habitación registrada: ${result.room.roomNumber}`);
        setRoomNumber('');
        if (origin === 'modal') {
          setShowNewRoomModal(false);
        } else {
          setRoomStudioOpen(false);
        }
        await reload();
        if (result.room.status === 'Disponible') {
          setSelectedRoomId(result.room.id);
        }
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Error al registrar la habitación');
      }
    });
  };

  const handleSubmitExtraCharge = (e: FormEvent) => {
    e.preventDefault();
    if (!chargeModalRoom) return;
    const targetRoom = chargeModalRoom;
    void run(async () => {
      try {
        const result = await actions.addRoomExtraCharge(targetRoom.id, {
          concept: chargeConcept,
          amount: chargeAmount,
        });
        if (!result.ok) {
          toast(result.error);
          return;
        }
        toast(`Cargo de ${formatCop(result.amount)} registrado en ${targetRoom.roomNumber}`);
        setChargeModalRoom(null);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Error al cargar consumo a la habitación');
      }
    });
  };

  return {
    checkInStudioOpen,
    setCheckInStudioOpen,
    roomStudioOpen,
    setRoomStudioOpen,
    showNewRoomModal,
    setShowNewRoomModal,
    guestProfileType,
    selectedRoomId,
    setSelectedRoomId,
    setUseManualGuest,
    selectedGuestId,
    setSelectedGuestId,
    manualGuestName,
    setManualGuestName,
    manualGuestDoc,
    setManualGuestDoc,
    nights,
    setNights,
    companionsCount,
    setCompanionsCount,
    corporateCompanyRef,
    setCorporateCompanyRef,
    roomNumber,
    setRoomNumber,
    roomType,
    setRoomType,
    floor,
    setFloor,
    nightlyRate,
    setNightlyRate,
    chargeModalRoom,
    setChargeModalRoom,
    chargeConcept,
    setChargeConcept,
    chargeAmount,
    setChargeAmount,
    effectiveManualMode,
    activeStudioRoom,
    estimatedCheckInSubtotal,
    syncSelections,
    openCheckInStudio,
    openChargeModal,
    handleGuestProfileChange,
    handleCheckIn,
    submitCreateRoom,
    handleSubmitExtraCharge,
  };
}
