import type {
  CheckInDraft,
  CreateRoomDraft,
  ExtraChargeDraft,
  HotelLookups,
  HotelRoom,
  HotelSnapshot,
} from '../domain/models';
import type { HoteleriaRepository } from '../domain/ports';
import {
  validateAndBuildCheckInInput,
  validateAndBuildCreateRoomInput,
  validateAndBuildExtraChargeInput,
} from '../domain/rules';

export interface WorkspaceLoadResult {
  readonly snapshot: HotelSnapshot;
  readonly lookups: HotelLookups;
}

export type CheckInResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: string };

export type CreateRoomResult =
  | { readonly ok: true; readonly room: HotelRoom }
  | { readonly ok: false; readonly error: string };

export type AddExtraChargeResult =
  | { readonly ok: true; readonly amount: number }
  | { readonly ok: false; readonly error: string };

export interface HoteleriaActions {
  loadWorkspace(includeCustomers: boolean): Promise<WorkspaceLoadResult>;
  submitCheckIn(draft: CheckInDraft): Promise<CheckInResult>;
  registerRoom(draft: CreateRoomDraft): Promise<CreateRoomResult>;
  addRoomExtraCharge(roomId: string, draft: ExtraChargeDraft): Promise<AddExtraChargeResult>;
}

const EMPTY_LOOKUPS: HotelLookups = { customers: [] };

export const createHoteleriaActions = (repository: HoteleriaRepository): HoteleriaActions => ({
  async loadWorkspace(includeCustomers: boolean): Promise<WorkspaceLoadResult> {
    const snapshot = await repository.fetchState();
    if (!includeCustomers) {
      return { snapshot, lookups: EMPTY_LOOKUPS };
    }
    try {
      const lookups = await repository.fetchLookups();
      return { snapshot, lookups };
    } catch {
      return { snapshot, lookups: EMPTY_LOOKUPS };
    }
  },

  async submitCheckIn(draft: CheckInDraft): Promise<CheckInResult> {
    const validated = validateAndBuildCheckInInput(draft);
    if (!validated.ok) {
      return validated;
    }
    await repository.checkIn(validated.input);
    return { ok: true };
  },

  async registerRoom(draft: CreateRoomDraft): Promise<CreateRoomResult> {
    const validated = validateAndBuildCreateRoomInput(draft);
    if (!validated.ok) {
      return validated;
    }
    const room = await repository.createRoom(validated.input);
    return { ok: true, room };
  },

  async addRoomExtraCharge(
    roomId: string,
    draft: ExtraChargeDraft
  ): Promise<AddExtraChargeResult> {
    const validated = validateAndBuildExtraChargeInput(draft);
    if (!validated.ok) {
      return validated;
    }
    await repository.addExtraCharge(roomId, validated.input);
    return { ok: true, amount: validated.input.amount };
  },
});
