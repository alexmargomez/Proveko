import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type {
  AddExtraChargeInput,
  CheckInInput,
  CreateRoomInput,
  HotelLookups,
  HotelRoom,
  HotelSnapshot,
} from '../domain/models';
import type { HoteleriaRepository } from '../domain/ports';
import {
  mapHotelLookups,
  mapHotelRoom,
  mapHotelSnapshot,
  type RawHotelLookupsDto,
  type RawHotelRoomDto,
  type RawHotelStateDto,
} from './mappers';

const HOTELERIA_API_PREFIX = '/api/v1/hoteleria';

interface RoomResponseDto {
  readonly ok?: boolean;
  readonly room?: RawHotelRoomDto;
}

export const createHttpHoteleriaRepository = (
  baseTransport: HttpTransport
): HoteleriaRepository => {
  const scoped = createScopedTransport(baseTransport, HOTELERIA_API_PREFIX);

  return {
    async fetchState(): Promise<HotelSnapshot> {
      const data = await scoped.apiGet<RawHotelStateDto>('/rooms');
      return mapHotelSnapshot(data || {});
    },

    async fetchLookups(): Promise<HotelLookups> {
      const data = await scoped.apiGet<RawHotelLookupsDto>('/lookups');
      return mapHotelLookups(data || {});
    },

    async createRoom(input: CreateRoomInput): Promise<HotelRoom> {
      const data = await scoped.apiPost<RoomResponseDto>('/rooms', input);
      return mapHotelRoom(data?.room || {});
    },

    async checkIn(input: CheckInInput): Promise<HotelRoom | null> {
      const data = await scoped.apiPost<RoomResponseDto>('/checkin', input);
      return data?.room ? mapHotelRoom(data.room) : null;
    },

    async addExtraCharge(roomId: string, input: AddExtraChargeInput): Promise<HotelRoom | null> {
      const data = await scoped.apiPost<RoomResponseDto>(
        `/rooms/${encodeURIComponent(roomId)}/extra`,
        input
      );
      return data?.room ? mapHotelRoom(data.room) : null;
    },
  };
};
