export enum DealStage {
  QUALIFICATION = "QUALIFICATION",
  DISCOVERY = "DISCOVERY",
  PROPOSAL = "PROPOSAL",
  NEGOTIATION = "NEGOTIATION",
  WON = "WON",
  LOST = "LOST",
}

export const CLOSED_DEAL_STAGES: readonly DealStage[] = [
  DealStage.WON,
  DealStage.LOST,
];

export const DEAL_STAGE_TRANSITIONS: Record<
  DealStage,
  readonly DealStage[]
> = {
  [DealStage.QUALIFICATION]: [
    DealStage.DISCOVERY,
    DealStage.LOST,
  ],

  [DealStage.DISCOVERY]: [
    DealStage.QUALIFICATION,
    DealStage.PROPOSAL,
    DealStage.LOST,
  ],

  [DealStage.PROPOSAL]: [
    DealStage.DISCOVERY,
    DealStage.NEGOTIATION,
    DealStage.LOST,
  ],

  [DealStage.NEGOTIATION]: [
    DealStage.PROPOSAL,
    DealStage.WON,
    DealStage.LOST,
  ],

  [DealStage.WON]: [],

  [DealStage.LOST]: [],
};