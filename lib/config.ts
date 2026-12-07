export const RSVP_DEADLINE_ISO =
  process.env.NEXT_PUBLIC_RSVP_DEADLINE_ISO?.trim() ||
  "2026-12-10T23:59:59-03:00";

export const GSCRIPT_URL = process.env.NEXT_PUBLIC_GSCRIPT_URL?.trim() ?? "";

export const FAMILIES = [
  {
    id: "familia-herci",
    label: "Família Herci",
    sheetValue: "[Família Herci - #FFFF00]",
    color: "#FFFF00",
  },
  {
    id: "familia-eder",
    label: "Família Éder",
    sheetValue: "[Família Éder - #00FF00]",
    color: "#00FF00",
  },
  {
    id: "familia-ricardo",
    label: "Família Ricardo",
    sheetValue: "[Família Ricardo - #FCE5CD]",
    color: "#FCE5CD",
  },
  {
    id: "familia-fernanda",
    label: "Família Fernanda",
    sheetValue: "[Família Fernanda - #6AA84F]",
    color: "#6AA84F",
  },
  {
    id: "familia-klinsmann",
    label: "Família Klinsmann",
    sheetValue: "[Família Klinsmann - #FFD966]",
    color: "#FFD966",
  },
  {
    id: "familia-marcos",
    label: "Família Marcos",
    sheetValue: "[Família Marcos - #B7B7B7]",
    color: "#B7B7B7",
  },
  {
    id: "familia-fernando-lavanda",
    label: "Família Fernando (lavanda)",
    sheetValue: "[Família Fernando - lavanda - #D9D2E9]",
    color: "#D9D2E9",
  },
  {
    id: "familia-daniele",
    label: "Família Daniele",
    sheetValue: "[Família Daniele - #FF9900]",
    color: "#FF9900",
  },
  {
    id: "familia-suzana",
    label: "Família Suzana",
    sheetValue: "[Família Suzana - #FF0000]",
    color: "#FF0000",
  },
  {
    id: "familia-fabio",
    label: "Família Fábio",
    sheetValue: "[Família Fábio - #FFFF00]",
    color: "#FFFF00",
  },
  {
    id: "familia-ludovico",
    label: "Família Ludovico",
    sheetValue: "[Família Ludovico - #D9EAD3]",
    color: "#D9EAD3",
  },
  {
    id: "familia-anderson",
    label: "Família Anderson",
    sheetValue: "[Família Anderson - #F6B26B]",
    color: "#F6B26B",
  },
  {
    id: "familia-alisson",
    label: "Família Alisson",
    sheetValue: "[Família Alisson - #D5A6BD]",
    color: "#D5A6BD",
  },
  {
    id: "familia-emilia",
    label: "Família Emilia",
    sheetValue: "[Família Emilia - #D9D9D9]",
    color: "#D9D9D9",
  },
  {
    id: "familia-rita",
    label: "Família Rita",
    sheetValue: "[Família Rita - #00FFFF]",
    color: "#00FFFF",
  },
  {
    id: "familia-heribert",
    label: "Família Heribert",
    sheetValue: "[Família Heribert - #A2C4C9]",
    color: "#A2C4C9",
  },
  {
    id: "familia-teresinha",
    label: "Família Teresinha",
    sheetValue: "[Família Teresinha - #FBBC04]",
    color: "#FBBC04",
  },
  {
    id: "familia-elena",
    label: "Família Elena",
    sheetValue: "[Família Elena - #FFF2CC]",
    color: "#FFF2CC",
  },
  {
    id: "familia-paulo",
    label: "Família Paulo",
    sheetValue: "[Família Paulo - #B7B7B7]",
    color: "#B7B7B7",
  },
  {
    id: "familia-fernando-amarelo",
    label: "Família Fernando (amarelo)",
    sheetValue: "[Família Fernando - amarelo - #FFFF00]",
    color: "#FFFF00",
  },
] as const;
