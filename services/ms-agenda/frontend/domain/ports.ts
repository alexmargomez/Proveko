import type {
  AgendaLookups,
  AgendaState,
  CreateAppointmentInput,
  CreateResourceInput,
  ProfResource,
} from './models';

export interface AgendaRepository {
  getAll(): Promise<AgendaState>;
  getLookups(): Promise<AgendaLookups>;
  createResource(input: CreateResourceInput): Promise<ProfResource | null>;
  createAppointment(input: CreateAppointmentInput): Promise<void>;
  deleteAppointment(appointmentId: string): Promise<void>;
}
