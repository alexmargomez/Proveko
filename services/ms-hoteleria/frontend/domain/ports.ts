import type {
  AddExtraChargeInput,
  CheckInInput,
  CreateRoomInput,
  HotelLookups,
  HotelRoom,
  HotelSnapshot,
} from './models';

export interface HoteleriaRepository {
  fetchState(): Promise<HotelSnapshot>;
  fetchLookups(): Promise<HotelLookups>;
  createRoom(input: CreateRoomInput): Promise<HotelRoom>;
  checkIn(input: CheckInInput): Promise<HotelRoom | null>;
  addExtraCharge(roomId: string, input: AddExtraChargeInput): Promise<HotelRoom | null>;
}
