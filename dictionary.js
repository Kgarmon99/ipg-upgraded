/**
 * Founders Dictionary — terms & acronyms VCs and founders actually use
 */
const DICTIONARY_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'fundraising', label: 'Fundraising' },
  { id: 'metrics', label: 'Metrics' },
  { id: 'product', label: 'Product' },
  { id: 'growth', label: 'Growth' },
  { id: 'legal', label: 'Legal & Deal' },
  { id: 'people', label: 'People' },
  { id: 'market', label: 'Market' },
];

const FOUNDERS_DICTIONARY = [
  // Fundraising / deal
  { term: 'ARR', expand: 'Annual Recurring Revenue', category: 'metrics', def: 'Subscription revenue normalized to a yearly run rate. The number most SaaS VCs care about.' },
  { term: 'MRR', expand: 'Monthly Recurring Revenue', category: 'metrics', def: 'Subscription revenue recognized each month. ARR ≈ MRR × 12 if churn is stable.' },
  { term: 'ACV', expand: 'Annual Contract Value', category: 'metrics', def: 'Average yearly value of a customer contract, useful for B2B sales motion clarity.' },
  { term: 'TCV', expand: 'Total Contract Value', category: 'metrics', def: 'Full value of a signed contract across its entire term, including multi-year deals.' },
  { term: 'GMV', expand: 'Gross Merchandise Value', category: 'metrics', def: 'Total value of goods/services sold through a marketplace before take rate.' },
  { term: 'Take rate', expand: null, category: 'metrics', def: 'Percentage of GMV a marketplace keeps as revenue.' },
  { term: 'TAM', expand: 'Total Addressable Market', category: 'market', def: 'Everyone who could theoretically buy. Big but often useless alone — pair with SAM/SOM.' },
  { term: 'SAM', expand: 'Serviceable Addressable Market', category: 'market', def: 'The slice of TAM you can realistically serve with your current model/geo.' },
  { term: 'SOM', expand: 'Serviceable Obtainable Market', category: 'market', def: 'The share you can actually win near-term. The honest number in a pitch.' },
  { term: 'Bottom-up TAM', expand: null, category: 'market', def: 'Market size built from # of customers × price, not a top-down “industry report” slide.' },
  { term: 'Seed', expand: null, category: 'fundraising', def: 'Early institutional round after pre-seed/angels. Usually product + early signal, not scale.' },
  { term: 'Pre-seed', expand: null, category: 'fundraising', def: 'Earliest capital — often angels/friends — to get from idea to first product/users.' },
  { term: 'Series A', expand: null, category: 'fundraising', def: 'First major growth round. Usually needs clear product-market fit and a repeatable motion.' },
  { term: 'Series B / C', expand: null, category: 'fundraising', def: 'Later rounds to scale what’s already working: GTM, geo, product lines, team.' },
  { term: 'SAFE', expand: 'Simple Agreement for Future Equity', category: 'legal', def: 'YC-popular fundraising instrument: investor gives cash now for future equity at a conversion event.' },
  { term: 'Convertible note', expand: null, category: 'legal', def: 'Debt that converts to equity later, often with discount/cap. Older cousin of the SAFE.' },
  { term: 'Valuation cap', expand: null, category: 'legal', def: 'Ceiling price for SAFE/note conversion. Protects early investors if the next round is hot.' },
  { term: 'Discount', expand: null, category: 'legal', def: 'Percent off the next-round price when a SAFE/note converts — reward for early risk.' },
  { term: 'Post-money SAFE', expand: null, category: 'legal', def: 'SAFE where ownership is calculated against post-money valuation, making dilution clearer.' },
  { term: 'Priced round', expand: null, category: 'fundraising', def: 'Equity sold at a set price/share and valuation (vs SAFE/note). Creates a board/preferred stock.' },
  { term: 'Pre-money', expand: null, category: 'fundraising', def: 'Company value before new cash goes in.' },
  { term: 'Post-money', expand: null, category: 'fundraising', def: 'Pre-money + new investment. Ownership % is usually discussed post-money.' },
  { term: 'Dilution', expand: null, category: 'fundraising', def: 'Your ownership % shrinking as new shares are issued. Normal — manage it, don’t fear it blindly.' },
  { term: 'Option pool', expand: null, category: 'people', def: 'Equity reserved for employees. Often expanded in a priced round (and that dilution hits founders).' },
  { term: 'Pro rata', expand: null, category: 'legal', def: 'Investor right to maintain ownership % by buying into future rounds.' },
  { term: 'Lead investor', expand: null, category: 'fundraising', def: 'The fund that sets terms, writes the first/biggest check, and often takes a board seat.' },
  { term: 'Party round', expand: null, category: 'fundraising', def: 'Many small checks, no real lead. Fast cash, weaker governance/help — mixed reputation.' },
  { term: 'Term sheet', expand: null, category: 'legal', def: 'Non-binding outline of deal terms before definitive docs. Speed + clarity matter here.' },
  { term: 'Cap table', expand: 'Capitalization table', category: 'legal', def: 'Who owns what: founders, employees, investors, SAFEs, options. Keep it clean.' },
  { term: 'Burn', expand: 'Burn rate', category: 'metrics', def: 'Net cash spent per month. High burn without learning is a red flag.' },
  { term: 'Runway', expand: null, category: 'metrics', def: 'Months until cash hits zero at current burn. Say the number plainly in interviews.' },
  { term: 'Default alive', expand: null, category: 'fundraising', def: 'PG idea: you’ll survive without raising if growth/spend stay on track. Opposite of default dead.' },
  { term: 'Default dead', expand: null, category: 'fundraising', def: 'Without a raise (or drastic change), the company runs out of money.' },
  { term: 'Bridge round', expand: null, category: 'fundraising', def: 'Short financing to reach the next milestone/round. Can signal strength or struggle — context matters.' },
  { term: 'Down round', expand: null, category: 'fundraising', def: 'Raise at a lower valuation than last round. Painful dilution and morale hit.' },
  { term: 'Flat round', expand: null, category: 'fundraising', def: 'Same valuation as last round. Not ideal, not catastrophic.' },
  { term: 'Cram-down', expand: null, category: 'legal', def: 'Harsh down-round terms that heavily dilute prior holders / founders.' },
  { term: 'Liquidation preference', expand: null, category: 'legal', def: 'Investors get paid before common stock in an exit, often 1x non-participating as market standard.' },
  { term: 'Participating preferred', expand: null, category: 'legal', def: 'Investors get preference AND share leftovers — founder-unfriendly if stacked.' },
  { term: 'Board seat', expand: null, category: 'legal', def: 'Formal governance role. Seed may skip it; Series A usually adds investor board member(s).' },
  { term: 'Protective provisions', expand: null, category: 'legal', def: 'Investor veto rights on big actions (new equity, sale, debt, etc.).' },
  { term: 'Drag-along', expand: null, category: 'legal', def: 'Majority can force minority holders to join a sale.' },
  { term: 'Tag-along', expand: null, category: 'legal', def: 'Minority can join a sale on same terms if major holders sell.' },
  { term: 'Secondary', expand: null, category: 'fundraising', def: 'Selling existing shares (founder/employee liquidity) vs primary (cash into the company).' },
  { term: 'Primary', expand: null, category: 'fundraising', def: 'New shares issued; money goes to the company.' },
  { term: 'Dry powder', expand: null, category: 'fundraising', def: 'Uninvested capital a VC fund still has to deploy.' },
  { term: 'Ownership target', expand: null, category: 'fundraising', def: 'Typical % a lead wants (often ~15–25% at Series A). Explains check size vs valuation.' },
  { term: 'Check size', expand: null, category: 'fundraising', def: 'How much a fund usually writes. Match your ask to their lane.' },
  { term: 'Warm intro', expand: null, category: 'fundraising', def: 'Introduction from a trusted mutual. Still the default VC access path.' },
  { term: 'Partner meeting', expand: null, category: 'fundraising', def: 'Full partnership decision forum after you clear an individual partner. High stakes.' },
  { term: 'Memo', expand: 'Investment memo', category: 'fundraising', def: 'Internal write-up a partner uses to sell your deal to the rest of the firm.' },

  // Metrics / unit economics
  { term: 'CAC', expand: 'Customer Acquisition Cost', category: 'metrics', def: 'Fully loaded cost to acquire one customer. Pair with LTV.' },
  { term: 'LTV', expand: 'Lifetime Value', category: 'metrics', def: 'Expected gross profit from a customer over their life. LTV/CAC is the classic ratio.' },
  { term: 'LTV/CAC', expand: null, category: 'metrics', def: 'Payback quality of growth. Rough rule of thumb: >3 is healthy for many SaaS models (context varies).' },
  { term: 'Payback period', expand: null, category: 'metrics', def: 'Months to recover CAC from contribution margin. Shorter = more efficient growth.' },
  { term: 'Churn', expand: null, category: 'metrics', def: 'Customers or revenue lost in a period. Logo churn vs revenue churn are different.' },
  { term: 'NRR', expand: 'Net Revenue Retention', category: 'metrics', def: 'Revenue from existing cohort after expansion, contraction, churn. >100% is magic.' },
  { term: 'GRR', expand: 'Gross Revenue Retention', category: 'metrics', def: 'Retention before expansion credits. Shows how much base you keep.' },
  { term: 'Net adds', expand: null, category: 'metrics', def: 'New customers minus churned customers in a period.' },
  { term: 'Contribution margin', expand: null, category: 'metrics', def: 'Revenue minus variable costs to serve. Critical for marketplace/consumer unit economics.' },
  { term: 'Gross margin', expand: null, category: 'metrics', def: 'Revenue minus COGS. Software is usually high; hardware/services lower.' },
  { term: 'Burn multiple', expand: null, category: 'metrics', def: 'Net burn / net new ARR. Efficiency metric popular in tighter markets.' },
  { term: 'Magic number', expand: null, category: 'metrics', def: 'Sales efficiency heuristic: net new ARR / prior-period S&M spend.' },
  { term: 'Rule of 40', expand: null, category: 'metrics', def: 'Growth % + profit margin % ≥ 40 as a healthy SaaS balance (more late-stage).' },
  { term: 'Cohort', expand: null, category: 'metrics', def: 'Users/customers grouped by start period to track retention/behavior over time.' },
  { term: 'DAU / MAU', expand: 'Daily/Monthly Active Users', category: 'metrics', def: 'Engagement counts. DAU/MAU stickiness ratio matters for consumer/social.' },
  { term: 'WAU', expand: 'Weekly Active Users', category: 'metrics', def: 'Middle engagement grain — useful when daily is noisy.' },
  { term: 'Activation', expand: null, category: 'growth', def: 'Moment a new user first gets value. Fix this before pouring more traffic.' },
  { term: 'Aha moment', expand: null, category: 'growth', def: 'The experience where users “get it.” Closely tied to activation metrics.' },
  { term: 'North star metric', expand: null, category: 'metrics', def: 'Single metric that best captures delivered customer value (not vanity).' },
  { term: 'Vanity metric', expand: null, category: 'metrics', def: 'Looks big, doesn’t predict value/revenue (raw signups, pageviews alone).' },

  // Product / PMF
  { term: 'PMF', expand: 'Product-Market Fit', category: 'product', def: 'When a market pulls the product out of you. Still debated — evidence beats slogans.' },
  { term: 'Sean Ellis test', expand: null, category: 'product', def: 'Survey: “How would you feel if you could no longer use this?” ≥40% “very disappointed” as a PMF signal.' },
  { term: 'MVP', expand: 'Minimum Viable Product', category: 'product', def: 'Smallest product that tests the riskiest assumption with real users.' },
  { term: 'MLP', expand: 'Minimum Lovable Product', category: 'product', def: 'MVP with enough delight/quality that early users care — used when “viable” feels too thin.' },
  { term: 'Wedge', expand: null, category: 'product', def: 'Narrow beachhead use case you win first before expanding the product surface.' },
  { term: 'Beachhead', expand: null, category: 'market', def: 'First narrow market segment you dominate before adjacent expansion.' },
  { term: 'ICP', expand: 'Ideal Customer Profile', category: 'market', def: 'Who you should sell to: firmographics, pains, buying process. Be specific.' },
  { term: 'Persona', expand: null, category: 'market', def: 'Archetype of a user/buyer inside the ICP. Don’t confuse with the whole market.' },
  { term: 'JTBD', expand: 'Jobs To Be Done', category: 'product', def: 'Framework: customers “hire” products to make progress in a situation.' },
  { term: 'Moat', expand: null, category: 'market', def: 'Durable advantage: network effects, brand, data, switching costs, cost structure, regulation.' },
  { term: 'Network effects', expand: null, category: 'market', def: 'Product gets more valuable as more users join (direct, indirect, data, etc.).' },
  { term: 'Switching costs', expand: null, category: 'market', def: 'Pain of leaving you — workflows, data, integrations, relationships.' },
  { term: 'Unbundling', expand: null, category: 'market', def: 'Attacking an incumbent by peeling off one high-value workflow.' },
  { term: 'Bundling', expand: null, category: 'market', def: 'Combining products/features to increase value, retention, or ARPU.' },
  { term: 'Platform', expand: null, category: 'product', def: 'Others build on you. Overused word — only say it if you have developers/partners who depend on you.' },
  { term: 'Horizontal', expand: null, category: 'market', def: 'Serves many industries with a general tool (e.g. generic CRM).' },
  { term: 'Vertical', expand: null, category: 'market', def: 'Deep solution for one industry/workflow. Often easier early distribution.' },
  { term: 'PLG', expand: 'Product-Led Growth', category: 'growth', def: 'Product itself drives acquisition/conversion/expansion (self-serve, freemium, usage-based).' },
  { term: 'SLG', expand: 'Sales-Led Growth', category: 'growth', def: 'Human sales motion is the main engine. Common in high-ACV B2B.' },
  { term: 'GTM', expand: 'Go-To-Market', category: 'growth', def: 'How you reach and convert customers: channels, motion, pricing, messaging.' },
  { term: 'Bottom-up GTM', expand: null, category: 'growth', def: 'Users adopt first, then expand into the org (classic PLG enterprise path).' },
  { term: 'Top-down GTM', expand: null, category: 'growth', def: 'Sell to executives/procurement first, then roll out to users.' },
  { term: 'Design partner', expand: null, category: 'product', def: 'Early customer who co-builds with you in exchange for influence/access — not free consulting forever.' },
  { term: 'Pilot', expand: null, category: 'growth', def: 'Time-boxed paid/unpaid trial with a company. Convert it or it’s theater.' },
  { term: 'LOI', expand: 'Letter of Intent', category: 'legal', def: 'Non-binding (usually) signal a buyer intends to purchase. Soft proof unless cash follows.' },
  { term: 'Design sprint', expand: null, category: 'product', def: 'Time-boxed process to prototype and test an idea quickly (popularized by GV).' },

  // Growth / channels
  { term: 'Virality', expand: null, category: 'growth', def: 'Users bring users. Measure with k-factor; don’t confuse with paid growth.' },
  { term: 'K-factor', expand: null, category: 'growth', def: 'Viral coefficient: invites sent × conversion. >1 can mean exponential growth (rare/sustained).' },
  { term: 'Paid acquisition', expand: null, category: 'growth', def: 'Buying demand (ads). Fine if unit economics work — dangerous if they don’t.' },
  { term: 'Organic', expand: null, category: 'growth', def: 'Non-paid acquisition: SEO, word of mouth, content, community.' },
  { term: 'SEO', expand: 'Search Engine Optimization', category: 'growth', def: 'Ranking in search. Slow compounding channel when it works.' },
  { term: 'Content-led', expand: null, category: 'growth', def: 'Growth via useful content that attracts ICP and builds trust.' },
  { term: 'Community-led', expand: null, category: 'growth', def: 'Growth/retention via community as distribution and product surface.' },
  { term: 'Sales cycle', expand: null, category: 'growth', def: 'Time from first touch to closed-won. Know yours cold.' },
  { term: 'Pipeline', expand: null, category: 'growth', def: 'Active opportunities weighted by stage. Don’t confuse with revenue.' },
  { term: 'SQL', expand: 'Sales Qualified Lead', category: 'growth', def: 'Lead accepted by sales as worth pursuing.' },
  { term: 'MQL', expand: 'Marketing Qualified Lead', category: 'growth', def: 'Lead that met marketing’s scoring threshold — often disputed by sales.' },
  { term: 'Expansion revenue', expand: null, category: 'metrics', def: 'Upsells, seats, usage growth from existing customers. Fuel for NRR.' },
  { term: 'Land and expand', expand: null, category: 'growth', def: 'Start small inside an account, then grow footprint/budget.' },

  // People / org
  { term: 'Founder-market fit', expand: null, category: 'people', def: 'Why *you* win this market: insight, distribution, obsession, unfair access.' },
  { term: 'Technical founder', expand: null, category: 'people', def: 'Can build the product. Still expected in many early YC-style companies.' },
  { term: 'Domain expert', expand: null, category: 'people', def: 'Deep industry knowledge. Powerful when paired with building ability or a strong technical co-founder.' },
  { term: 'Co-founder vesting', expand: null, category: 'legal', def: 'Equity earned over time (often 4 years, 1-year cliff) so someone leaving early doesn’t keep a huge stake.' },
  { term: 'Cliff', expand: null, category: 'legal', def: 'Initial period (often 12 months) before any equity vests.' },
  { term: 'Acceleration', expand: null, category: 'legal', def: 'Vesting speeds up on acquisition (single-trigger vs double-trigger).' },
  { term: 'Advisor shares', expand: null, category: 'people', def: 'Small equity for advice/intros. Use a clear advisor agreement; don’t give away the company.' },
  { term: 'Hiring plan', expand: null, category: 'people', def: 'Who you hire next and why. Partners ask this constantly.' },
  { term: 'Culture', expand: null, category: 'people', def: 'How decisions get made when you’re not in the room. Empty word unless operationalized.' },

  // YC / interview lingo
  { term: 'Batch', expand: null, category: 'fundraising', def: 'A YC cohort (and metaphor for any accelerator class).' },
  { term: 'Demo Day', expand: null, category: 'fundraising', def: 'Showcase where batch companies pitch investors. The milestone, not the business.' },
  { term: 'Office hours', expand: null, category: 'fundraising', def: 'Partner advising sessions. Come with a crisp ask and updates.' },
  { term: 'Launch', expand: null, category: 'growth', def: 'Putting something in users’ hands publicly. Shipping > announcing.' },
  { term: 'Ramen profitable', expand: null, category: 'metrics', def: 'Revenue covers founder living costs — classic early independence milestone.' },
  { term: 'Pivot', expand: null, category: 'product', def: 'Structured change in customer/problem/solution while keeping learning. Not random flailing.' },
  { term: 'Zoom-in pivot', expand: null, category: 'product', def: 'One feature becomes the whole product.' },
  { term: 'Zoom-out pivot', expand: null, category: 'product', def: 'Product becomes one feature of a larger whole.' },
  { term: 'Handshake deal', expand: null, category: 'fundraising', def: 'Verbal commit. Not real until docs/wires. Celebrate carefully.' },
  { term: 'Soft circle', expand: null, category: 'fundraising', def: 'Investors leaning yes but not wired. Useful signal, not closed capital.' },
  { term: 'Hard circle', expand: null, category: 'fundraising', def: 'Committed capital with terms agreed / docs in motion.' },
  { term: 'Allocation', expand: null, category: 'fundraising', def: 'How much of a hot round an investor is allowed to buy. Scarcity signaling.' },
  { term: 'FOMO', expand: 'Fear Of Missing Out', category: 'fundraising', def: 'Social pressure in deals. Real force — don’t build a company only on it.' },
  { term: 'Narrative', expand: null, category: 'fundraising', def: 'Coherent story of insight, why now, why you, why this wins. Needed alongside metrics.' },
  { term: 'Why now', expand: null, category: 'market', def: 'What changed (tech, regulation, behavior, cost) that makes this possible/urgent today.' },
  { term: 'Unfair advantage', expand: null, category: 'market', def: 'Non-generic edge: proprietary data, distribution, expertise, relationships, timing.' },
  { term: 'Contrarian + right', expand: null, category: 'market', def: 'Peter Thiel framing: valuable truths others don’t believe yet.' },
  { term: 'Zero to one', expand: null, category: 'market', def: 'Creating something new vs copying (Thiel). Overquoted — show the actual newness.' },
  { term: 'Blitzscaling', expand: null, category: 'growth', def: 'Prioritizing speed over efficiency in winner-take-most markets. Dangerous outside those markets.' },
  { term: 'Capital efficient', expand: null, category: 'fundraising', def: 'Meaningful progress per dollar burned. Always attractive; especially in tight markets.' },
  { term: 'Path to $100M', expand: null, category: 'market', def: 'Credible story from today’s wedge to large revenue. Partners listen for math + realism.' },
  { term: 'Pricing power', expand: null, category: 'metrics', def: 'Ability to raise prices without losing demand — strong business quality signal.' },
  { term: 'Usage-based pricing', expand: null, category: 'product', def: 'Charge scales with consumption. Aligns revenue with value; forecasting gets harder.' },
  { term: 'Seat-based pricing', expand: null, category: 'product', def: 'Charge per user/seat. Simple; can fight expansion if seats are gated awkwardly.' },
  { term: 'Freemium', expand: null, category: 'growth', def: 'Free tier that converts a subset to paid. Needs clear upgrade pressure.' },
  { term: 'Open core', expand: null, category: 'product', def: 'Open-source core + paid proprietary features/hosting.' },

  // Ops / finance extras
  { term: 'COGS', expand: 'Cost Of Goods Sold', category: 'metrics', def: 'Direct costs to deliver the product. Defines gross margin.' },
  { term: 'Opex', expand: 'Operating Expenses', category: 'metrics', def: 'Running costs beyond COGS: people, rent, marketing, etc.' },
  { term: 'Gross vs net', expand: null, category: 'metrics', def: 'Marketplace ambiguity: are you recognizing GMV (gross) or take rate (net)? Be precise.' },
  { term: 'Deferred revenue', expand: null, category: 'metrics', def: 'Cash collected for service not yet delivered. Common in annual SaaS prepay.' },
  { term: 'GAAP', expand: 'Generally Accepted Accounting Principles', category: 'legal', def: 'Standard accounting rules. Revenue recognition debates live here.' },
  { term: '409A', expand: null, category: 'legal', def: 'US valuation of common stock for option pricing. Needed for compliant grants.' },
  { term: 'ISO / NSO', expand: 'Incentive / Non-qualified Stock Options', category: 'legal', def: 'US option types with different tax treatment for employees.' },
  { term: 'RSU', expand: 'Restricted Stock Unit', category: 'legal', def: 'Promise of shares on vest — more common later-stage than early startups.' },
  { term: 'IP assignment', expand: null, category: 'legal', def: 'Contract making company own work product. Must-have for employees/contractors.' },
  { term: 'Incorporation', expand: null, category: 'legal', def: 'Forming the legal entity. US Delaware C-Corp is the default for VC-backed startups.' },
  { term: 'Delaware C-Corp', expand: null, category: 'legal', def: 'Standard VC-friendly US company structure.' },
  { term: 'Pied Piper clause', expand: null, category: 'legal', def: 'Joke/slang — not a real term. If someone says it, they’re watching Silicon Valley.' },
  { term: 'Scout', expand: null, category: 'fundraising', def: 'Person allocated small checks by a big firm to find early deals.' },
  { term: 'Rolling close', expand: null, category: 'fundraising', def: 'Taking money as commitments come in rather than one big close date.' },
  { term: 'SPV', expand: 'Special Purpose Vehicle', category: 'legal', def: 'Entity created so many small LPs can invest as one line on your cap table.' },
  { term: 'LP', expand: 'Limited Partner', category: 'fundraising', def: 'Investor in a VC fund (endowments, funds-of-funds, wealthy individuals).' },
  { term: 'GP', expand: 'General Partner', category: 'fundraising', def: 'Partner who runs the fund and makes investments.' },
  { term: 'Carry', expand: 'Carried interest', category: 'fundraising', def: 'GP share of fund profits (often ~20%). Aligns partners with big outcomes.' },
  { term: 'Management fee', expand: null, category: 'fundraising', def: 'Annual fee LPs pay the fund to operate (often ~2%).' },
  { term: 'Mark up', expand: null, category: 'fundraising', def: 'Paper increase in a prior investment’s value after a higher later round.' },
  { term: 'Reserve', expand: null, category: 'fundraising', def: 'Capital a fund holds back to follow on in winners.' },
  { term: 'Follow-on', expand: null, category: 'fundraising', def: 'Additional investment in a company a firm already backed.' },
  { term: 'Anti-dilution', expand: null, category: 'legal', def: 'Investor protection in down rounds (weighted average vs full ratchet).' },
  { term: 'Full ratchet', expand: null, category: 'legal', def: 'Harsh anti-dilution resetting prior price to the new lower price. Founder-hostile.' },
  { term: 'M&A', expand: 'Mergers & Acquisitions', category: 'market', def: 'Company sale path. Most “successful” startups exit via M&A, not IPO.' },
  { term: 'IPO', expand: 'Initial Public Offering', category: 'fundraising', def: 'Going public. Rare outcome; still shapes long-term ambition narratives.' },
  { term: 'Acqui-hire', expand: null, category: 'people', def: 'Acquisition primarily for the team, not the product/revenue.' },
  { term: 'Trash', expand: null, category: 'fundraising', def: 'Slang for a pass. Don’t spiral — ask for the real reason if you can.' },
];

function searchDictionary(query, category) {
  const q = (query || '').trim().toLowerCase();
  return FOUNDERS_DICTIONARY.filter((item) => {
    if (category && category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    const hay = [item.term, item.expand || '', item.def, item.category].join(' ').toLowerCase();
    return hay.includes(q);
  }).sort((a, b) => a.term.localeCompare(b.term));
}

/** Stable daily seed so everyone sees the same word for the calendar day */
function daySeed(extra) {
  const today = new Date();
  const seed = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}-${extra || ''}`;
  let n = 0;
  for (let i = 0; i < seed.length; i++) n = (n << 5) - n + seed.charCodeAt(i);
  return Math.abs(n);
}

/** Pick one dictionary term per calendar day */
function getWordOfTheDay() {
  if (!FOUNDERS_DICTIONARY.length) return null;
  const idx = daySeed('wotd') % FOUNDERS_DICTIONARY.length;
  return { ...FOUNDERS_DICTIONARY[idx] };
}
