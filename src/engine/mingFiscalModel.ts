/** Fiscal figures are 万两. This module intentionally contains no WorldTruth. */
export const ANNUAL_GROSS_TAX_WAN = 1650;
export const QUARTERLY_GROSS_TAX_WAN = 412.5;
export const TAICANG_ANNUAL_REVENUE_WAN = 780;
export const TAICANG_QUARTERLY_REVENUE_WAN = 195;
export const RIGID_ANNUAL_EXPENSE_WAN = 1220;
export const RIGID_QUARTERLY_EXPENSE_WAN = 305;
export const MONTHLY_REVENUE_WAN = 65;
/** Rounded operating cash-flow, deliberately making the 183 reserve last exactly 150 days. */
export const MONTHLY_OPERATING_EXPENSE_WAN = 101.6;
export const GHOST_SOLDIER_RATIO = .30;
export const CLAN_STIPENDS_WAN = 65;

export interface FiscalState { taicangSilver:number; neitangSilver:number; arrearsWan:number; totalArrears:number; ningyuanArrearsWan:number; ghostSoldierRatio:number; stipendPressure:number; stability:number; jiangnanCadastreBonus:number; maritimeTradeBonus:number; clanStipendsWan:number; quarter:number; day:number; arrearsStagnantQuarters:number; bankrupt:boolean; }
export interface FiscalReforms { cutClanStipends?:{daysRemaining:number;enacted?:boolean}; purgeGhostSoldiers?:boolean; jiangnanCadastre?:boolean; maritimeTrade?:boolean; }
export interface QuarterFiscalReport { state:FiscalState; revenueWan:number; expenditureWan:number; netWan:number; ghostWasteWan:number; paidFromNeitangWan:number; newArrearsWan:number; reformEvents:string[]; }
const round=(n:number)=>Math.round(n*1000)/1000;
export function createMingFiscalState():FiscalState { return {taicangSilver:95,neitangSilver:88,arrearsWan:0,totalArrears:0,ningyuanArrearsWan:45,ghostSoldierRatio:GHOST_SOLDIER_RATIO,stipendPressure:0,stability:50,jiangnanCadastreBonus:0,maritimeTradeBonus:0,clanStipendsWan:CLAN_STIPENDS_WAN,quarter:0,day:0,arrearsStagnantQuarters:0,bankrupt:false}; }
export function beginCutClanStipends(state:FiscalState):FiscalReforms { state.stability-=10; return {cutClanStipends:{daysRemaining:45}}; }
/** Reform clocks only; cash settlement is owned by advanceFiscalLedgerDays / quarter books. */
export function advanceFiscalDays(state:FiscalState,reforms:FiscalReforms,days:number):string[] { const events:string[]=[];const order=reforms.cutClanStipends;if(order&&!order.enacted){order.daysRemaining-=days;if(order.daysRemaining<=0){order.enacted=true;state.clanStipendsWan=45;state.taicangSilver=round(state.taicangSilver+45);events.push('clan_stipends_cut');}}if(reforms.purgeGhostSoldiers)state.ghostSoldierRatio=Math.min(state.ghostSoldierRatio,.02);if(reforms.jiangnanCadastre)state.jiangnanCadastreBonus=Math.max(state.jiangnanCadastreBonus,37.5);if(reforms.maritimeTrade)state.maritimeTradeBonus=Math.max(state.maritimeTradeBonus,30);return events; }
function addArrears(state:FiscalState,amount:number){state.arrearsWan=round(state.arrearsWan+amount);state.totalArrears=state.arrearsWan;}
export function drawNeitang(state:FiscalState,requestedWan:number):number { const paid=Math.min(Math.max(0,requestedWan),state.neitangSilver);if(paid){state.neitangSilver=round(state.neitangSilver-paid);state.stipendPressure=round(state.stipendPressure+10);}return paid; }
export function postTaicang(state:FiscalState,deltaWan:number):void { state.taicangSilver=round(state.taicangSilver+deltaWan);if(state.taicangSilver<0){const short=-state.taicangSilver;state.taicangSilver=0;addArrears(state,short-drawNeitang(state,short));} }
export function receiveConfiscationConvoy(state:FiscalState,batchWan=65):void { state.taicangSilver=round(state.taicangSilver+batchWan); }
/** The opening 150-day hourglass: 65 income and 101.6 outlay per 30-day month. */
export function advanceFiscalLedgerDays(state:FiscalState,days:number):void { for(let i=0;i<Math.max(0,Math.floor(days));i+=1){state.day+=1;postTaicang(state,(MONTHLY_REVENUE_WAN-MONTHLY_OPERATING_EXPENSE_WAN)/30);} }
export function militaryQuarterlyExpense(state:FiscalState,marchingTroops=0):{baseWan:number;ghostWasteWan:number;totalWan:number} { const baseWan=260;const ghostWasteWan=round(135*state.ghostSoldierRatio);const marching=Math.max(0,marchingTroops)/10000*2.2;return {baseWan,ghostWasteWan,totalWan:round(baseWan+45+marching)}; }
export function deployArmy(state:FiscalState,troops:number):{musterCostWan:number;moralePenalty:number}{const cost=round(Math.max(0,troops)/10000*2.2);postTaicang(state,-cost);return {musterCostWan:cost,moralePenalty:state.arrearsWan>0?25:0};}
export function grainPurchasePrice(baseWan:number,localGrainDays:number,sourceGrainDays=0,huguangAutumnWindow=false):number {if(huguangAutumnWindow)return round(baseWan*.5);if(sourceGrainDays>60)return baseWan;return localGrainDays<15?round(baseWan*2.5):baseWan;}
export function settleQuarterBooks(state:FiscalState):QuarterFiscalReport { const revenueWan=round(TAICANG_QUARTERLY_REVENUE_WAN+state.jiangnanCadastreBonus+state.maritimeTradeBonus-(CLAN_STIPENDS_WAN-state.clanStipendsWan));const expense=militaryQuarterlyExpense(state);const expenditureWan=expense.totalWan;const before=state.totalArrears;postTaicang(state,revenueWan-expenditureWan);state.quarter+=1;if(state.totalArrears>=240&&state.totalArrears>=before)state.arrearsStagnantQuarters+=1;else if(state.totalArrears<before)state.arrearsStagnantQuarters=0;if(state.totalArrears>=240&&state.arrearsStagnantQuarters>=1)state.bankrupt=true;return {state,revenueWan,expenditureWan,netWan:round(revenueWan-expenditureWan),ghostWasteWan:expense.ghostWasteWan,paidFromNeitangWan:0,newArrearsWan:round(state.totalArrears-before),reformEvents:[]}; }
export function settleQuarterFiscal(state:FiscalState,reforms:FiscalReforms={}):QuarterFiscalReport {const reformEvents=advanceFiscalDays(state,reforms,90);return {...settleQuarterBooks(state),reformEvents};}
export function projectTwoQuarters(state=createMingFiscalState(),reforms:FiscalReforms={}):QuarterFiscalReport[]{return [settleQuarterFiscal(state,reforms),settleQuarterFiscal(state,reforms)];}
export function projectTwoYears(state=createMingFiscalState(),reforms:FiscalReforms={}):QuarterFiscalReport[]{return Array.from({length:8},()=>settleQuarterFiscal(state,reforms));}
