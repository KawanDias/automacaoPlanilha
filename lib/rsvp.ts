export type AttendanceStatus = "Confirmado" | "Não poderei comparecer";
export type ParticipantType = "Adulto" | "Criança";

export interface Participant {
  id: string;
  nome: string;
  tipo: ParticipantType;
  idade: string;
  status: AttendanceStatus | "";
}

export interface RsvpParticipantPayload {
  nome: string;
  tipo: ParticipantType;
  idade: number | "";
  status: AttendanceStatus;
}

export interface RsvpPayload {
  nomes: string[];
  participantes: RsvpParticipantPayload[];
  familiaCor: string;
  status: AttendanceStatus | "Parcial";
  observacoes: string;
  timestamp: string;
}

export function isFullName(value: string): boolean {
  return value.trim().split(/\s+/).filter(Boolean).length >= 2;
}

export function getFamilyStatus(
  participants: RsvpParticipantPayload[],
): RsvpPayload["status"] {
  const firstStatus = participants[0]?.status;
  return participants.every((participant) => participant.status === firstStatus)
    ? firstStatus ?? "Não poderei comparecer"
    : "Parcial";
}

export function validateDeadline(value: string): number | null {
  if (!value) {
    return null;
  }
  const deadline = Date.parse(value);
  return Number.isNaN(deadline) ? null : deadline;
}
