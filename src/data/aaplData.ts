export type Timeframe = "1D" | "5D" | "1M" | "6M" | "YTD" | "1Y" | "5Y" | "MAX";

export interface ChartPoint {
  time: string;
  price: number;
  afterHours?: boolean;
}

export const AAPL_QUOTE = {
  name: "Apple Inc.",
  symbol: "AAPL",
  exchange: "NASDAQ",
  closePrice: 351.19,
  closeChange: -2.81,
  closeChangePct: -0.79,
  closeTimeLabel: "À la clôture : 1 déc., 16:00:01 UTC−5",
  afterHoursPrice: 352.07,
  afterHoursChange: 0.88,
  afterHoursChangePct: 0.25,
  afterHoursTimeLabel: "Après la clôture : 1 déc., 18:44:46 UTC−5",
  prevClose: 354.0,
};

export const TABS = [
  "Aperçu",
  "Données financières",
  "Bénéfices",
  "Détenteurs",
  "Prédictions",
  "Données historiques",
  "Analyse",
] as const;

export type TabName = (typeof TABS)[number];

export const KEY_METRICS = [
  { label: "PER prévisionnel", value: "37,86" },
  { label: "Capitalisation boursière", value: "5,10 Bn $US" },
  { label: "Ouverture", value: "350,94 $US" },
  { label: "PER historique", value: "39,15" },
  { label: "Fourchette du jour", value: "348,45 $US-351,72 $US" },
  { label: "Rendement du dividende", value: "0,30 %" },
  { label: "Plage sur 52 semaines", value: "243,42 $US-360,83 $US" },
  { label: "BPA", value: "8,73 $US" },
  { label: "Volume", value: "37,27 M" },
];

export const CHART_DATA: Record<Timeframe, { prevClose: number; points: ChartPoint[] }> = {
  "1D": {
    prevClose: 354.0,
    points: [
      { time: "09:30", price: 350.94 },
      { time: "10:00", price: 349.82 },
      { time: "10:30", price: 348.75 },
      { time: "11:00", price: 348.45 },
      { time: "11:30", price: 349.6 },
      { time: "12:00", price: 350.25 },
      { time: "12:30", price: 350.8 },
      { time: "13:00", price: 351.42 },
      { time: "13:30", price: 351.72 },
      { time: "14:00", price: 351.1 },
      { time: "14:30", price: 350.65 },
      { time: "15:00", price: 350.98 },
      { time: "15:30", price: 351.34 },
      { time: "16:00", price: 351.19 },
      { time: "16:30", price: 351.45, afterHours: true },
      { time: "17:00", price: 351.72, afterHours: true },
      { time: "17:30", price: 351.6, afterHours: true },
      { time: "18:00", price: 351.92, afterHours: true },
      { time: "18:44", price: 352.07, afterHours: true },
    ],
  },
  "5D": {
    prevClose: 354.07,
    points: [
      { time: "24 nov.", price: 354.07 },
      { time: "25 nov.", price: 355.58 },
      { time: "27 nov.", price: 358.54 },
      { time: "30 nov.", price: 354.0 },
      { time: "1 déc.", price: 351.19 },
    ],
  },
  "1M": {
    prevClose: 338.32,
    points: [
      { time: "2 nov.", price: 338.32 },
      { time: "4 nov.", price: 349.51 },
      { time: "6 nov.", price: 342.37 },
      { time: "9 nov.", price: 350.69 },
      { time: "11 nov.", price: 355.63 },
      { time: "16 nov.", price: 352.78 },
      { time: "20 nov.", price: 342.56 },
      { time: "24 nov.", price: 354.07 },
      { time: "27 nov.", price: 358.54 },
      { time: "1 déc.", price: 351.19 },
    ],
  },
  "6M": {
    prevClose: 286.4,
    points: [
      { time: "Juin", price: 286.4 },
      { time: "Juil.", price: 298.1 },
      { time: "Août", price: 312.8 },
      { time: "Sept.", price: 325.4 },
      { time: "Oct.", price: 334.9 },
      { time: "Nov.", price: 358.54 },
      { time: "Déc.", price: 351.19 },
    ],
  },
  YTD: {
    prevClose: 256.8,
    points: [
      { time: "Janv.", price: 256.8 },
      { time: "Mars", price: 248.2 },
      { time: "Mai", price: 274.5 },
      { time: "Juil.", price: 298.1 },
      { time: "Sept.", price: 325.4 },
      { time: "Nov.", price: 358.54 },
      { time: "Déc.", price: 351.19 },
    ],
  },
  "1Y": {
    prevClose: 245.9,
    points: [
      { time: "Déc. 25", price: 245.9 },
      { time: "Fév. 26", price: 252.4 },
      { time: "Avr. 26", price: 243.42 },
      { time: "Juin 26", price: 286.4 },
      { time: "Août 26", price: 312.8 },
      { time: "Oct. 26", price: 334.9 },
      { time: "Déc. 26", price: 351.19 },
    ],
  },
  "5Y": {
    prevClose: 165.3,
    points: [
      { time: "2022", price: 165.3 },
      { time: "2023", price: 192.5 },
      { time: "2024", price: 229.8 },
      { time: "2025", price: 254.2 },
      { time: "2026", price: 351.19 },
    ],
  },
  MAX: {
    prevClose: 0.13,
    points: [
      { time: "1990", price: 0.35 },
      { time: "2000", price: 0.92 },
      { time: "2010", price: 11.5 },
      { time: "2015", price: 28.4 },
      { time: "2020", price: 132.7 },
      { time: "2023", price: 192.5 },
      { time: "2026", price: 351.19 },
    ],
  },
};

export interface NotableMovement {
  date: string;
  timeNote?: string;
  badge?: string;
  price: string;
  changePct: string;
  isPositive: boolean;
  afterHoursPrice?: string;
  afterHoursPct?: string;
  afterHoursPositive?: boolean;
  summary: string;
  sources: number;
}

export const NOTABLE_MOVEMENTS: NotableMovement[] = [
  {
    date: "1 déc.",
    badge: "Après la clôture",
    timeNote: "18:34 heure : New York",
    price: "351,19 $US",
    changePct: "-0,79 % à la clôture",
    isPositive: false,
    afterHoursPrice: "352,07 $US",
    afterHoursPct: "+0,25 % Après la clôture",
    afterHoursPositive: true,
    summary:
      "Apple shares closed lower and were roughly flat to slightly higher after hours, lagging a tech-led market rally as investors rotated back into AI and chip names.",
    sources: 7,
  },
  {
    date: "30 nov.",
    price: "354,00 $US",
    changePct: "-1,27 %",
    isPositive: false,
    summary:
      "Apple announced a wide set of Siri AI news partnerships (AP, CNN, BBC, The Washington Post and others) and a new (RED) product collection, but shares closed lower.",
    sources: 7,
  },
  {
    date: "27 nov.",
    price: "358,54 $US",
    changePct: "+0,83 %",
    isPositive: true,
    summary:
      "Apple shares closed higher in a shortened Black Friday session as a broad tech rebound lifted the market, with the stock holding near its 52-week high of $360.83.",
    sources: 5,
  },
  {
    date: "25 nov.",
    price: "355,58 $US",
    changePct: "+0,43 %",
    isPositive: true,
    summary:
      "Apple Inc. shares closed slightly higher, holding up as a perceived haven during another volatile AI-driven tech sell-off. Chip and AI names led the Nasdaq down.",
    sources: 5,
  },
  {
    date: "24 nov.",
    price: "354,07 $US",
    changePct: "+1,43 %",
    isPositive: true,
    summary:
      "Apple Inc. shares closed higher as investors treated the stock as a relative haven while AI-linked names sold off, with the Nasdaq down about 1.5%.",
    sources: 5,
  },
  {
    date: "23 nov.",
    price: "349,08 $US",
    changePct: "+1,90 %",
    isPositive: true,
    summary:
      "Apple shares closed higher in a sharp market-wide rebound after Nvidia reinstated Jensen Huang as CEO, but Apple lagged the tech sector's surge.",
    sources: 6,
  },
  {
    date: "20 nov.",
    price: "342,56 $US",
    changePct: "-1,90 %",
    isPositive: false,
    summary:
      "Apple Inc. shares fell 1.90% to close at $342.56, a smaller drop than the broader tech rout. The Nasdaq Composite plunged 5.3% and the S&P 500 fell 3.7%.",
    sources: 6,
  },
  {
    date: "19 nov.",
    price: "349,21 $US",
    changePct: "-0,92 %",
    isPositive: false,
    summary:
      "Apple Inc. shares closed lower in a broad market selloff on Anthropic's debut day. Investors weighed a stretched valuation (roughly 37-39x forward earnings).",
    sources: 6,
  },
];

export const NEWS_AND_ANALYSIS = [
  {
    title: "Rising AI App Adoption Drives High-Margin Services Growth for Apple (AAPL)",
    source: "Yahoo! Finance Singapore",
    time: "il y a 5 heures",
  },
  {
    title: "Insider Alert: Apple COO Sabih Khan Dumps Nearly $39 Million in Stock",
    source: "Yahoo",
    time: "il y a 8 heures",
  },
  {
    title: "Apple (AAPL) Expands OpenAI Lawsuit, Alleges 481 Trade Secrets Were Stolen",
    source: "markets.businessinsider.com",
    time: "il y a 8 heures",
  },
  {
    title: "Apple claims in court filing that OpenAI stole 481 trade secrets",
    source: "Engadget",
    time: "il y a 13 heures",
  },
];

export const LATEST_NEWS = [
  {
    source: "MT Newswires",
    time: "il y a 1 heure",
    title: "Newsmax Partners With Apple to Bring News Reporting to Siri AI",
  },
  {
    source: "Benzinga",
    time: "il y a 1 heure",
    title: "'Apple explores selling its products through AI chatbots'- Axios",
  },
  {
    source: "MT Newswires",
    time: "il y a 14 heures",
    title: "Market Chatter: Apple Alleges OpenAI Stole at Least 481 Trade Secrets",
  },
  {
    source: "Benzinga",
    time: "il y a 16 heures",
    title: "Reported Earlier, 'Apple Alleges OpenAI Stole 481 Secrets, Calls Out Hardware Chief' - Bloomberg",
  },
  {
    source: "Benzinga",
    time: "il y a 1 jour",
    title: "EXCLUSIVE: Ryan Detrick Picks Favorite Magnificent Seven Stock for 2027 – ‘Become More of a Defensive Play’",
  },
  {
    source: "Benzinga",
    time: "il y a 1 jour",
    title: "'Government Malware Was Just Sitting on the Apple App Store for Months' - 404 Media",
  },
  {
    source: "MT Newswires",
    time: "il y a 1 jour",
    title: "Apple, Postmedia Launching News Content Partnership for Siri AI",
  },
  {
    source: "MT Newswires",
    time: "il y a 1 jour",
    title: "Apple Adds Global News Publishers to Siri AI",
  },
];

export const KEY_ISSUES = [
  {
    title: "Valuation and upside after the rally",
    bull: "The stock still offers meaningful upside, with a 12-month target of $407.77 implying roughly 15% gains. Buy ratings account for about 56% of analysts, supported by strong technical momentum.",
    bullSources: 3,
    bear: "Shares at $354 already trade above the $347.36 mean target, implying roughly 2% downside. A forward P/E of 33.5 and a trailing P/E near 39 leave little margin for error.",
    bearSources: 3,
  },
  {
    title: "Earnings growth trajectory and estimate revisions",
    bull: "Apple beat Q4 expectations with $114.5B revenue and $2.10 EPS under CEO John Ternus, showing resilient Services expansion.",
    bullSources: 4,
    bear: "Consensus EPS growth decelerates into FY27 as hardware replacement cycles normalize across developed markets.",
    bearSources: 3,
  },
  {
    title: "Margin pressure from component costs and slowing services",
    bull: "High-margin Services and AI app ecosystem adoption continue to cushion hardware gross margins above 45%.",
    bullSources: 3,
    bear: "December-quarter gross margin guidance of 45%–46% came in slightly below Street expectations (~46.5%) amid memory cost inflation.",
    bearSources: 4,
  },
];

export const COMPANY_PROFILE = {
  fields: [
    { label: "Symbole", value: "AAPL" },
    { label: "Date d’introduction en bourse", value: "12 déc. 1980" },
    { label: "PDG", value: "John Ternus" },
    { label: "Employés à temps plein", value: "167 k" },
    { label: "Secteur", value: "Technology" },
    { label: "Industrie", value: "Consumer Electronics" },
    { label: "Pays", value: "États-Unis" },
    { label: "Bourse", value: "NASDAQ Global Select" },
  ],
  description:
    "Apple Inc. (NASDAQ: AAPL), headquartered in Cupertino, California and led by CEO John Ternus (who succeeded Tim Cook in September 2026), designs and sells premium consumer electronics, software, and digital services worldwide, including iPhone, Mac, iPad, wearables, and Apple Intelligence.",
};

export const ANALYST_CONSENSUS = {
  rating: "Acheter",
  totalAnalysts: 28,
  bearish: 3,
  neutral: 7,
  bullish: 18,
  low: 250,
  mean: 344.32,
  current: 351.19,
  high: 425,
};

export const EARNINGS_HISTORY = [
  { quarter: "Q2 '23", est: 1.43, actual: 1.52, status: "beat" as const },
  { quarter: "Q1 '24", est: 2.1, actual: 2.18, status: "beat" as const },
  { quarter: "Q4 '24", est: 1.6, actual: 1.64, status: "beat" as const },
  { quarter: "Q3 '25", est: 1.85, actual: 1.94, status: "beat" as const },
  { quarter: "Q2 '26", est: 1.99, actual: 2.1, status: "beat" as const },
  { quarter: "Q1 '27", est: 2.58, actual: null, status: "est" as const },
];

export const PREDICTION_MARKETS = [
  {
    question: "Apple’s Market Cap end of 2026?",
    volume: "51 k $US vol.",
    extra: "+4 sur Polymarket",
    outcomes: [
      { label: "$5.00-$5.50T", prob: "51,0 %", delta: "+3,0 %", up: true },
      { label: "$4.50-$5.00T", prob: "28,0 %", delta: "-6,0 %", up: false },
      { label: "$5.50-$6.00T", prob: "14,0 %", delta: "0,0 %", up: null },
    ],
  },
  {
    question: "What will Apple (AAPL) hit Week of November 30 2026?",
    volume: "7,8 k $US vol.",
    extra: "+7 sur Polymarket",
    outcomes: [
      { label: "↓ $348", prob: "58,0 %", delta: "+6,5 %", up: true },
      { label: "↓ $344", prob: "31,0 %", delta: "+3,5 %", up: true },
      { label: "↑ $360", prob: "30,0 %", delta: "-21,0 %", up: false },
    ],
  },
  {
    question: "Supreme Court sides with Apple in Epic Games appeal?",
    volume: "5,3 k $US vol.",
    extra: "Polymarket",
    outcomes: [
      { label: "Yes", prob: "80,0 %", delta: "+2,5 %", up: true },
      { label: "No", prob: "20,0 %", delta: "-2,5 %", up: false },
    ],
  },
];

export const PEERS = [
  { name: "Microsoft Corporation", symbol: "MSFT", exchange: "NASDAQ", price: "475,46 $US", change: "-2,41 %", positive: false },
  { name: "Alphabet Inc.", symbol: "GOOGL", exchange: "NASDAQ", price: "299,98 $US", change: "+1,63 %", positive: true },
  { name: "Amazon.com, Inc.", symbol: "AMZN", exchange: "NASDAQ", price: "262,48 $US", change: "+1,45 %", positive: true },
  { name: "Meta Platforms, Inc.", symbol: "META", exchange: "NASDAQ", price: "647,97 $US", change: "+2,29 %", positive: true },
];
