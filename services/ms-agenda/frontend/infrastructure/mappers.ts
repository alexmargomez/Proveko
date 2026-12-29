import {
  DEFAULT_NEXT_CODE,
  DEFAULT_NEXT_RESOURCE_CODE,
  type AgendaLookups,
  type AgendaState,
  type Appointment,
  type ExternalCustomerItem,
  type ProfResource,
} from '../domain/models';

export interface AgendaAllDto {
  readonly ok?: boolean;
  readonly nextCode?: string;
  readonly nextResourceCode?: string;
  readonly resources?: ProfResource[];
  readonly appointments?: Appointment[];
}

export interface AgendaLookupsDto {
  readonly ok?: boolean;
  readonly customers?: ExternalCustomerItem[];
}

export interface CreateResourceResponseDto {
  readonly ok?: boolean;
  readonly resource?: ProfResource;
}

export function mapAgendaAllDto(dto: AgendaAllDto): AgendaState {
  return {
    nextCode: dto.nextCode || DEFAULT_NEXT_CODE,
    nextResourceCode: dto.nextResourceCode || DEFAULT_NEXT_RESOURCE_CODE,
    resources: Array.isArray(dto.resources) ? dto.resources : [],
    appointments: Array.isArray(dto.appointments) ? dto.appointments : [],
  };
}

export function mapAgendaLookupsDto(dto: AgendaLookupsDto): AgendaLookups {
  return {
    customers: Array.isArray(dto.customers) ? dto.customers : [],
  };
}
