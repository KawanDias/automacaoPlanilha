"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  FAMILIES,
  GSCRIPT_URL,
  RSVP_DEADLINE_ISO,
} from "@/lib/config";
import {
  AttendanceStatus,
  Participant,
  RsvpParticipantPayload,
  RsvpPayload,
  getFamilyStatus,
  isFullName,
  validateDeadline,
} from "@/lib/rsvp";

const statuses: AttendanceStatus[] = ["Confirmado", "Não poderei comparecer"];

function makeParticipant(): Participant {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    nome: "",
    tipo: "Adulto",
    idade: "",
    status: "",
  };
}

function formatRemaining(milliseconds: number): string {
  if (milliseconds <= 0) return "Prazo encerrado";
  const totalMinutes = Math.floor(milliseconds / 60_000);
  const days = Math.floor(totalMinutes / 1_440);
  const hours = Math.floor((totalMinutes % 1_440) / 60);
  const minutes = totalMinutes % 60;
  return days > 0
    ? `${days}d ${hours}h restantes`
    : `${hours}h ${minutes}min restantes`;
}

export default function Home() {
  const [familyId, setFamilyId] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([
    makeParticipant(),
  ]);
  const [observacoes, setObservacoes] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackKind, setFeedbackKind] = useState<"success" | "error" | "">(
    "",
  );
  const configuredDeadline = RSVP_DEADLINE_ISO
    ? validateDeadline(RSVP_DEADLINE_ISO)
    : null;
  const deadlineError =
    RSVP_DEADLINE_ISO && configuredDeadline === null
      ? "A data limite configurada é inválida. Revise NEXT_PUBLIC_RSVP_DEADLINE_ISO."
      : "";
  const deadline = configuredDeadline;

  useEffect(() => {
    if (deadline === null) return;
    const updateRemaining = () => setRemaining(deadline - Date.now());
    updateRemaining();
    const intervalId = window.setInterval(updateRemaining, 10_000);
    return () => window.clearInterval(intervalId);
  }, [deadline]);

  const selectedFamily = FAMILIES.find((family) => family.id === familyId);
  const isExpired = remaining !== null && remaining <= 0;
  const enteredNames = participants
    .map((person) =>
      person.nome.trim().replace(/\s+/g, " ").toLocaleLowerCase(),
    )
    .filter(Boolean);
  const allNamesUnique = new Set(enteredNames).size === enteredNames.length;
  const allParticipantsValid = useMemo(
    () =>
      participants.length > 0 &&
      participants.every((person) => {
        const validName = isFullName(person.nome);
        const validStatus = statuses.includes(person.status as AttendanceStatus);
        const validAge =
          person.tipo !== "Criança" ||
          (person.idade !== "" &&
            Number.isInteger(Number(person.idade)) &&
            Number(person.idade) >= 0 &&
            Number(person.idade) <= 17);
        return validName && validStatus && validAge;
      }),
    [participants],
  );
  const formReady =
    Boolean(familyId) &&
    allParticipantsValid &&
    allNamesUnique &&
    deadline !== null &&
    !deadlineError &&
    !isExpired;
  const canSubmit = formReady && Boolean(GSCRIPT_URL) && !submitting && !submitted;

  function updateParticipant(
    id: string,
    updates: Partial<Omit<Participant, "id">>,
  ) {
    setParticipants((current) =>
      current.map((participant) =>
        participant.id === id ? { ...participant, ...updates } : participant,
      ),
    );
  }

  function addParticipant() {
    setParticipants((current) => [...current, makeParticipant()]);
  }

  function removeParticipant(id: string) {
    setParticipants((current) =>
      current.length > 1
        ? current.filter((participant) => participant.id !== id)
        : current,
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (deadline === null || Date.now() >= deadline) {
      if (deadline !== null) {
        setRemaining(deadline - Date.now());
      }
      setFeedback("O prazo de confirmação foi encerrado.");
      setFeedbackKind("error");
      return;
    }
    if (!formReady) {
      setFeedback("Confira os campos obrigatórios antes de continuar.");
      setFeedbackKind("error");
      return;
    }
    if (!GSCRIPT_URL) {
      setFeedback(
        "A integração ainda não está configurada. Defina NEXT_PUBLIC_GSCRIPT_URL.",
      );
      setFeedbackKind("error");
      return;
    }

    const people: RsvpParticipantPayload[] = participants.map((person) => ({
      nome: person.nome.trim().replace(/\s+/g, " "),
      tipo: person.tipo,
      idade: person.tipo === "Criança" ? Number(person.idade) : "",
      status: person.status as AttendanceStatus,
    }));
    const payload: RsvpPayload = {
      nomes: people.map((person) => person.nome),
      participantes: people,
      familiaCor: selectedFamily?.sheetValue ?? "",
      status: getFamilyStatus(people),
      observacoes: observacoes.trim(),
      timestamp: new Date().toISOString(),
    };

    setSubmitting(true);
    setFeedback("");
    setFeedbackKind("");
    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      let result: { ok?: boolean; message?: string };
      try {
        result = await response.json();
      } catch {
        throw new Error("O servidor retornou uma resposta inválida.");
      }
      if (!response.ok || !result.ok) {
        throw new Error(
          result.message ||
            `Não foi possível registrar a resposta (HTTP ${response.status}).`,
        );
      }
      setSubmitted(true);
      setFeedback("Presença registrada. Obrigado por responder!");
      setFeedbackKind("success");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erro inesperado ao enviar.";
      setFeedback(
        `Não foi possível enviar sua resposta. ${message} Verifique sua conexão e tente novamente.`,
      );
      setFeedbackKind("error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <header className="mb-7 text-center sm:mb-9">
          <p className="floral-mark mb-3 text-xs font-semibold uppercase">
            Com carinho, convidamos você
          </p>
          <h1 className="font-display text-5xl font-medium leading-none text-ink sm:text-6xl">
            Confirme sua presença
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-[#70786f] sm:text-base">
            Estamos felizes em celebrar esse momento com você. Conte para nós
            quem poderá estar presente.
          </p>
        </header>

        <section className="overflow-hidden rounded-[1.7rem] border border-[#e8e4da] bg-paper shadow-[0_20px_70px_rgba(54,63,53,0.08)]">
          <div className="border-b border-[#e9e5dc] bg-[#f7f5ef] px-5 py-5 sm:px-9">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e6ebe3] text-xs font-semibold text-sage">
                10/12
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">Prazo para responder</p>
                <p className="mt-1 text-sm leading-5 text-[#747a70]">
                  {deadlineError ||
                    (remaining === null
                      ? "Verificando o prazo…"
                      : isExpired
                        ? "O período para confirmação foi encerrado."
                        : `Responda até ${new Date(deadline as number).toLocaleString(
                            "pt-BR",
                            { timeZone: "America/Sao_Paulo" },
                          )}.`)}
                </p>
              </div>
              {remaining !== null && !isExpired && (
                <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-medium text-sage">
                  {formatRemaining(remaining)}
                </span>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8 px-5 py-7 sm:px-9 sm:py-9">
            <section aria-labelledby="family-heading">
              <div className="mb-4 flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e8ede7] text-xs font-semibold text-sage">
                  1
                </span>
                <div>
                  <h2 id="family-heading" className="font-display text-2xl text-ink">
                    Qual é o seu grupo?
                  </h2>
                  <p className="mt-1 text-sm text-[#7b8077]">
                    Selecione a família identificada no convite.
                  </p>
                </div>
              </div>
              <label className="sr-only" htmlFor="family">
                Família ou grupo
              </label>
              <div className="relative">
                <select
                  id="family"
                  className="field appearance-none pr-10"
                  value={familyId}
                  onChange={(event) => setFamilyId(event.target.value)}
                  disabled={submitted}
                  required
                >
                  <option value="">Selecione sua família/grupo</option>
                  {FAMILIES.map((family) => (
                    <option key={family.id} value={family.id}>
                      {family.label}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#7d847b]">
                  ▾
                </span>
              </div>
              {selectedFamily && (
                <div className="mt-3 flex items-center gap-2 text-sm text-[#687267]">
                  <span
                    className="h-3 w-3 rounded-full ring-2 ring-white shadow-sm"
                    style={{ backgroundColor: selectedFamily.color }}
                    aria-hidden="true"
                  />
                  Família selecionada: <strong>{selectedFamily.label}</strong>
                </div>
              )}
            </section>

            <section aria-labelledby="guests-heading">
              <div className="mb-4 flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e8ede7] text-xs font-semibold text-sage">
                  2
                </span>
                <div>
                  <h2 id="guests-heading" className="font-display text-2xl text-ink">
                    Quem estará com você?
                  </h2>
                  <p className="mt-1 text-sm leading-5 text-[#7b8077]">
                    Informe o nome completo e a resposta individual de cada
                    pessoa do convite.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {participants.map((person, index) => {
                  const nameIsInvalid =
                    person.nome.length > 0 && !isFullName(person.nome);
                  const ageIsInvalid =
                    person.tipo === "Criança" &&
                    person.idade !== "" &&
                    (!Number.isInteger(Number(person.idade)) ||
                      Number(person.idade) < 0 ||
                      Number(person.idade) > 17);
                  return (
                    <fieldset
                      key={person.id}
                      className="rounded-2xl border border-[#e8e5dd] bg-white p-4 sm:p-5"
                    >
                      <legend className="sr-only">Convidado {index + 1}</legend>
                      <div className="mb-4 flex items-center justify-between">
                        <p className="text-sm font-semibold text-ink">
                          {index === 0 ? "Você / responsável" : `Acompanhante ${index}`}
                        </p>
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => removeParticipant(person.id)}
                            disabled={submitted}
                            className="text-xs font-medium text-[#8b675c] hover:text-[#684b43] disabled:opacity-50"
                            aria-label={`Remover acompanhante ${index}`}
                          >
                            Remover
                          </button>
                        )}
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`name-${person.id}`}
                            className="mb-1.5 block text-xs font-semibold text-[#59645b]"
                          >
                            Nome completo <span className="text-[#a16a54]">*</span>
                          </label>
                          <input
                            id={`name-${person.id}`}
                            className="field"
                            value={person.nome}
                            onChange={(event) =>
                              updateParticipant(person.id, { nome: event.target.value })
                            }
                            placeholder="Nome e sobrenome"
                            autoComplete="name"
                            disabled={submitted}
                            required
                          />
                          {nameIsInvalid && (
                            <p className="mt-1.5 text-xs text-[#9b5b4b]">
                              Informe nome e sobrenome.
                            </p>
                          )}
                        </div>
                        <div>
                          <label
                            htmlFor={`type-${person.id}`}
                            className="mb-1.5 block text-xs font-semibold text-[#59645b]"
                          >
                            Faixa etária
                          </label>
                          <select
                            id={`type-${person.id}`}
                            className="field"
                            value={person.tipo}
                            onChange={(event) =>
                              updateParticipant(person.id, {
                                tipo: event.target.value as Participant["tipo"],
                                idade: event.target.value === "Criança" ? person.idade : "",
                              })
                            }
                            disabled={submitted}
                          >
                            <option>Adulto</option>
                            <option>Criança</option>
                          </select>
                        </div>
                        {person.tipo === "Criança" && (
                          <div>
                            <label
                              htmlFor={`age-${person.id}`}
                              className="mb-1.5 block text-xs font-semibold text-[#59645b]"
                            >
                              Idade da criança <span className="text-[#a16a54">*</span>
                            </label>
                            <input
                              id={`age-${person.id}`}
                              className="field"
                              type="number"
                              min="0"
                              max="17"
                              step="1"
                              inputMode="numeric"
                              value={person.idade}
                              onChange={(event) =>
                                updateParticipant(person.id, { idade: event.target.value })
                              }
                              placeholder="Idade"
                              disabled={submitted}
                              required
                            />
                            {ageIsInvalid && (
                              <p className="mt-1.5 text-xs text-[#9b5b4b]">
                                Informe uma idade entre 0 e 17 anos.
                              </p>
                            )}
                          </div>
                        )}
                        <div className="sm:col-span-2">
                          <span className="mb-2 block text-xs font-semibold text-[#59645b]">
                            Confirmação individual{" "}
                            <span className="text-[#a16a54]">*</span>
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            {statuses.map((status) => {
                              const selected = person.status === status;
                              return (
                                <button
                                  key={status}
                                  type="button"
                                  onClick={() => updateParticipant(person.id, { status })}
                                  disabled={submitted}
                                  aria-pressed={selected}
                                  className={`min-h-[48px] rounded-xl border px-3 py-2 text-left text-xs font-medium transition sm:text-sm ${
                                    selected
                                      ? "border-sage bg-[#edf2eb] text-[#425b49] ring-1 ring-sage"
                                      : "border-[#e2e2da] bg-white text-[#666e66] hover:border-[#9aaa9a]"
                                  }`}
                                >
                                  <span className="mr-1.5" aria-hidden="true">
                                    {selected ? "✓" : "○"}
                                  </span>
                                  {status}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </fieldset>
                  );
                })}
              </div>

              {!allNamesUnique && (
                <p className="mt-3 text-xs text-[#9b5b4b]" role="alert">
                  Cada participante precisa ter um nome diferente.
                </p>
              )}
              <button
                type="button"
                onClick={addParticipant}
                disabled={submitted}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#d8dfd6] px-4 py-2.5 text-sm font-semibold text-sage transition hover:bg-[#eff3ed] disabled:opacity-50"
              >
                <span className="text-lg leading-none" aria-hidden="true">+</span>
                Adicionar acompanhante
              </button>
            </section>

            <section aria-labelledby="notes-heading">
              <div className="mb-4 flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e8ede7] text-xs font-semibold text-sage">
                  3
                </span>
                <div>
                  <h2 id="notes-heading" className="font-display text-2xl text-ink">
                    Alguma observação?
                  </h2>
                  <p className="mt-1 text-sm text-[#7b8077]">
                    Opcional: restrições alimentares ou um telefone para contato.
                  </p>
                </div>
              </div>
              <label className="sr-only" htmlFor="notes">
                Observações
              </label>
              <textarea
                id="notes"
                className="field min-h-28 resize-y"
                value={observacoes}
                onChange={(event) => setObservacoes(event.target.value)}
                placeholder="Escreva aqui, se desejar…"
                maxLength={1000}
                disabled={submitted}
              />
            </section>

            <div className="border-t border-[#e9e5dc] pt-6">
              {isExpired && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-[#ead8cf] bg-[#fff7f2] px-4 py-3 text-sm text-[#865b49]"
                >
                  O prazo de confirmação terminou. O envio está indisponível.
                </div>
              )}
              {deadlineError && (
                <div role="alert" className="mb-4 text-sm text-[#9b5b4b]">
                  {deadlineError}
                </div>
              )}
              {!GSCRIPT_URL && (
                <div
                  role="status"
                  className="mb-4 rounded-xl bg-[#f6f1e8] px-4 py-3 text-sm text-[#806b4e]"
                >
                  Integração pendente: configure a URL do Apps Script antes de
                  publicar.
                </div>
              )}
              {feedback && (
                <div
                  role={feedbackKind === "error" ? "alert" : "status"}
                  className={`mb-4 rounded-xl px-4 py-3 text-sm leading-5 ${
                    feedbackKind === "success"
                      ? "border border-[#d7e5d7] bg-[#eff6ee] text-[#48644c]"
                      : "border border-[#ead8cf] bg-[#fff7f2] text-[#865b49]"
                  }`}
                >
                  {feedback}
                </div>
              )}
              {formReady && !submitted && (
                <p className="mb-3 text-center text-xs font-medium text-sage">
                  ✓ Tudo preenchido — sua confirmação já pode ser enviada.
                </p>
              )}
              <button
                type="submit"
                disabled={!canSubmit}
                className="flex min-h-14 w-full items-center justify-center rounded-full bg-[#526c58] px-6 text-sm font-semibold tracking-wide text-white transition hover:bg-[#425a48] focus:outline-none focus:ring-4 focus:ring-[#526c58]/20 disabled:cursor-not-allowed disabled:bg-[#aab2a8] disabled:text-white/90"
              >
                {submitting
                  ? "Enviando confirmação…"
                  : submitted
                    ? "Resposta registrada"
                    : isExpired
                      ? "Prazo encerrado"
                      : "Confirmar presença"}
              </button>
              <p className="mt-3 text-center text-xs leading-5 text-[#868a81]">
                Você pode confirmar ou recusar a presença de cada pessoa
                individualmente.
              </p>
            </div>
          </form>
        </section>
        <footer className="py-6 text-center text-xs text-[#8a8b81]">
          Feito com carinho para celebrar juntos
        </footer>
      </div>
    </main>
  );
}
