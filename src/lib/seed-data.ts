// Curated Educational Seed Data for UPSC CSE Aspirants
// Provides pre-validated, syllabus-mapped articles demonstrating the 9-section study template.
// Clearly flagged with isSample = true / curated_sample status.

import { Article } from './types';
import { getCurrentIndiaDateString, formatToIstDateTime } from './date-utils';
import { saveArticle, getDb } from './db';
import { QUESTION_BANK_RECORDS } from './pyq-bank';

export function initializeCuratedSeedData() {
  const db = getDb();
  const existingCount = db.prepare('SELECT COUNT(*) as count FROM articles').get() as { count: number };
  if (existingCount.count > 0) {
    return; // Already initialized
  }

  const today = getCurrentIndiaDateString(); // e.g. 2026-11-22
  // Also create a previous day edition for browsing
  const [y, m, d] = today.split('-').map(Number);
  const yesterdayDate = new Date(Date.UTC(y, m - 1, d - 1));
  const yesterday = yesterdayDate.toISOString().split('T')[0];

  const articles: Article[] = [
    // Story 1: Inter-State Water Disputes & Tribunal Framework (Polity & Governance / Federalism)
    {
      id: 'art-polity-water-tribunal',
      title: 'Supreme Court Clarifies Tribunal Jurisdiction Over Inter-State Water Sharing Under Article 262',
      canonicalUrl: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2098471',
      publisher: 'Press Information Bureau / Supreme Court Registry',
      publishedAtUtc: `${today}T04:30:00.000Z`,
      publishedAtIstFormatted: formatToIstDateTime(`${today}T04:30:00.000Z`),
      ingestedAtUtc: `${today}T05:00:00.000Z`,
      excerpt: 'A constitutional bench ruled on the limits of judicial intervention under Article 136 regarding decisions rendered by Inter-State River Water Dispute Tribunals.',
      language: 'en',
      editionDateIndia: today,
      isSample: true,
      sources: [
        {
          sourceId: 'src-pib',
          sourceName: 'Press Information Bureau (PIB)',
          sourceType: 'official_primary',
          canonicalUrl: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2098471',
          publishedAtUtc: `${today}T04:30:00.000Z`,
          isPrimary: true
        },
        {
          sourceId: 'src-hindu',
          sourceName: 'The Hindu',
          sourceType: 'reputable_journalism',
          canonicalUrl: 'https://www.thehindu.com/news/national/sc-inter-state-water-tribunal-clarification/article69841.ece',
          publishedAtUtc: `${today}T05:15:00.000Z`,
          isPrimary: false
        }
      ],
      classification: {
        id: 'c-art-polity-water-tribunal',
        articleId: 'art-polity-water-tribunal',
        primarySubject: 'Polity & Governance',
        secondarySubjects: ['Geography'],
        topic: 'Inter-State River Water Disputes and Constitutional Adjudication',
        subtopic: 'Article 262, Inter-State River Water Disputes Act 1956, and Apex Court Jurisdiction',
        stage: 'Prelims & Mains',
        paper: 'GS II',
        syllabusCodes: ['GS2-FEDERAL-RELATIONS', 'GS2-JUDICIARY'],
        officialSyllabusPhrase: 'Functions and responsibilities of the Union and the States, issues and challenges pertaining to the federal structure, dispute redressal mechanisms.',
        syllabusConnectionExplanation: 'Directly concerns Article 262 of the Constitution, statutory tribunals, and the interplay between specialized dispute tribunals and judicial review under Article 136.',
        importanceScore: 5,
        importanceReason: 'Landmark constitutional clarification on federal conflict resolution mechanisms with high recurring probability in GS II.',
        tags: ['Article 262', 'Inter-State River Water Disputes Act', 'Federalism', 'Supreme Court', 'Tribunals', 'Cooperative Federalism'],
        confidence: 0.98,
        rationale: 'Involves foundational constitutional provisions, statutory bodies, and inter-state federal mechanisms.'
      },
      studyAnalysis: {
        id: 'sa-art-polity-water-tribunal',
        articleId: 'art-polity-water-tribunal',
        quickBrief: {
          factualSummary: 'The Supreme Court reiterated that while Article 262(2) and Section 11 of the 1956 Act bar courts from adjudicating water sharing once a tribunal is constituted, the Supreme Court retains supervisory jurisdiction under Article 136 to verify arbitrary procedure or fundamental rights violations.',
          whatHappened: 'Clarification by the constitutional bench on appeals against tribunal awards.',
          whoAffected: 'Riparian state governments, tribunal adjudicators, agricultural water users in basin states.',
          whereWhen: 'New Delhi, pronounced for the ongoing daily edition.',
          whyInEdition: 'Resolves lingering procedural ambiguities surrounding river basin disputes and defines the balance of federal dispute adjudication.'
        },
        whyItMatters: {
          underlyingIssue: 'Inter-state river water disputes frequently lead to multi-decade impasses, regional friction, and protracted litigation that hampers water security and cooperative federalism.',
          currentSignificance: 'Provides legal certainty regarding finality of tribunal awards while preserving constitutional remedy against manifest arbitrariness.',
          reportedFactVsAnalysis: 'Fact: The Court upheld the statutory finality of awards under the 1956 Act. Analysis: Experts note this may encourage states to focus on technical tribunal hearings rather than endless appellate delays.',
          uncertaintiesAndContext: 'Context remains whether Parliament will pass the pending Inter-State River Water Disputes (Amendment) Bill establishing a single permanent tribunal.'
        },
        prelimsReady: {
          staticConcepts: [
            'Article 262(1): Parliament may by law provide for the adjudication of any dispute relating to waters of inter-state rivers.',
            'Article 262(2): Parliament may exclude jurisdiction of Supreme Court and other courts in respect of such disputes.',
            'Inter-State River Water Disputes Act, 1956 (IRWD Act) enacted under Article 262.',
            'Entry 17 of State List (Water supply, irrigation, canals) vs Entry 56 of Union List (Regulation and development of inter-state rivers declared by Parliament in public interest).'
          ],
          keyFacts: [
            'Tribunal award once published in the Official Gazette carries the same force as an order of the Supreme Court.',
            'River Boards Act, 1956 was enacted under Entry 56 of Union List, but no river board has ever been established under it.',
            'The President cannot refer an inter-state river water dispute to the Supreme Court under Article 143 advisory jurisdiction if Parliament has excluded it.'
          ],
          institutionsOrLaws: [
            'Inter-State River Water Disputes Act, 1956',
            'Central Water Commission (CWC)',
            'Article 136 (Special Leave to Appeal)'
          ],
          commonConfusions: [
            'Confusion: Does Article 262 bar the Supreme Court completely? Distinction: The statutory bar applies to the merits of water distribution; however, the extraordinary jurisdiction under Article 136 (against miscarriage of justice or violation of natural justice) cannot be constitutionally ousted.'
          ]
        },
        mainsReady: {
          gsPaper: 'GS II',
          syllabusHeading: 'Issues and Challenges Pertaining to the Federal Structure & Dispute Redressal Mechanisms',
          dimensions: [
            {
              dimension: 'Constitutional & Legal',
              points: [
                'Tension between Entry 17 (State List) and Entry 56 (Union List).',
                'Exclusion of original jurisdiction under Article 131 when Article 262 is invoked.',
                'Preservation of basic structure judicial review alongside statutory dispute finality.'
              ]
            },
            {
              dimension: 'Federal & Political',
              points: [
                'Electoral pressures in riparian states often inhibit negotiated political settlements.',
                'Need for institutionalized cooperative mechanisms such as the Inter-State Council (Article 263).'
              ]
            },
            {
              dimension: 'Technological & Environmental',
              points: [
                'Climate change and erratic monsoon flows alter hydrological baseline assumptions.',
                'Crucial requirement for real-time telemetry, transparent data sharing, and joint basin management.'
              ]
            }
          ],
          answerFramework: {
            introduction: 'Introduce Article 262 as a sui generis constitutional mechanism designed to insulate inter-state river water disputes from ordinary adversarial judicial litigation.',
            bodyPoints: [
              'Highlight structural shortcomings of ad-hoc tribunals: delays in notification, absence of strict timelines, and politicization of tribunal awards.',
              'Analyze the constitutional balance: why absolute exclusion of the Supreme Court under Article 262(2) coexists with supervisory review under Article 136 and basic structure doctrine.',
              'Examine institutional alternatives: Single permanent dispute tribunal with specialized technical benches and National Water Framework.'
            ],
            practicalWayForward: 'Transition from ad-hoc legal adjudication to integrated river basin management (IRBM) with transparent telemetry and pre-negotiated distress-sharing formulas.',
            conclusion: 'Concluding balance: Sustainable federal water governance requires institutional maturity, combining scientific hydro-meteorological data with the spirit of cooperative federalism.',
            suggestedWordLimit: '250 words',
            suggestedTime: '15 minutes'
          },
          stakeholderImpacts: [
            'Upper Riparian States: Clarified obligations regarding minimum environmental flows and downstream releases.',
            'Lower Riparian States: Ensured enforceable predictability for seasonal agricultural sowing.',
            'Farming Communities: Improved stability in canal release calendars reduces crop failure risk.'
          ],
          practicalWayForward: [
            'Enact the Inter-State River Water Disputes (Amendment) legislation establishing a permanent dispute resolution committee (DRC).',
            'Deploy automated hydrological sensors verified by independent scientific bodies (e.g., CWC/IIT consortium).',
            'Adopt transparent distress-sharing formulas during drought years rather than zero-sum litigation.'
          ]
        },
        essayConnection: {
          broaderTheme: 'Federalism, Common Heritage, and Resource Democracy',
          angles: [
            'Rivers as Lifelines, not Frontiers: Reimagining Water Federalism in India',
            'The Tragedy of Common Resources: Can Cooperative Institutions Transcend Parochial Boundaries?'
          ],
          thesisStatement: 'Sustainable water governance in a subcontinent requires viewing river basins as living ecological commons rather than competing territorial entitlements.',
          dimensions: ['Ecological ethics', 'Inter-generational equity', 'Institutional trust', 'Collaborative federalism']
        },
        quickRevision: {
          coreIssue: 'Supreme Court scope over Inter-State River Water Dispute Tribunals under Article 262 and Article 136.',
          staticLink: 'Standard Reference on Indian Polity, Chapter on Centre-State Relations (Article 262 & Seventh Schedule).',
          prelimsTakeaway: 'Parliament alone enacts law under Art 262; tribunals operate under IRWD Act 1956; award has force of SC decree.',
          mainsAngle: 'Shift from litigious zero-sum dispute awards to institutionalized Integrated River Basin Management with distress formulas.',
          keyCaveat: 'Article 136 cannot review technical hydrological metrics, only procedural fairness and constitutional validity.'
        },
        citations: [
          {
            claim: 'Article 262 empowers Parliament to exclude jurisdiction of Supreme Court in river water disputes.',
            sourceTitle: 'Constitution of India, Article 262',
            sourceUrl: 'https://legislative.gov.in/constitution-of-india'
          },
          {
            claim: 'Tribunal decisions published in the official gazette possess legal finality.',
            sourceTitle: 'Inter-State River Water Disputes Act, 1956 (Section 6)',
            sourceUrl: 'https://pib.gov.in'
          }
        ],
        modelVersion: 'curated-editorial-v1',
        promptVersion: 'syllabus-rubric-v2',
        reviewStatus: 'curated_sample'
      },
      staticBookMappings: [
        {
          id: 'map-water-1',
          articleId: 'art-polity-water-tribunal',
          resourceName: 'Standard Reference on Indian Polity',
          edition: 'Current Comprehensive Curriculum Edition',
          chapterNumber: 14,
          chapterTitle: 'Centre-State Relations',
          topicTitle: 'Inter-State Water Disputes (Article 262 and 1956 Act)',
          verified: false,
          verificationSource: undefined,
          verificationStatusText: 'Sample conceptual link; exact edition/chapter reference needs verification',
          confidence: 'suggested_needs_verification',
          notes: 'Focus on Entry 17 State List vs Entry 56 Union List and the powers of Parliament.'
        }
      ],
      previousQuestions: [
        QUESTION_BANK_RECORDS[0], // Finance Commission (GS2 — pending PDF verification)
        QUESTION_BANK_RECORDS[9]  // UPPSC Inter-State Council (State PSC — pending PDF verification)
      ]
    },

    // Story 2: Monetary Policy & Inflation Targeting Framework (Economy - GS III)
    {
      id: 'art-econ-rbi-mpc-liquidity',
      title: 'RBI Monetary Policy Committee Maintains Status Quo on Benchmark Rates; Emphasizes Last-Mile Disinflation',
      canonicalUrl: 'https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=58912',
      publisher: 'Reserve Bank of India',
      publishedAtUtc: `${today}T06:00:00.000Z`,
      publishedAtIstFormatted: formatToIstDateTime(`${today}T06:00:00.000Z`),
      ingestedAtUtc: `${today}T06:30:00.000Z`,
      excerpt: 'The six-member Monetary Policy Committee voted by majority to retain the repo rate at 6.50% while reiterating its commitment to aligning CPI inflation to the 4% target.',
      language: 'en',
      editionDateIndia: today,
      isSample: true,
      sources: [
        {
          sourceId: 'src-rbi',
          sourceName: 'Reserve Bank of India (RBI)',
          sourceType: 'official_primary',
          canonicalUrl: 'https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=58912',
          publishedAtUtc: `${today}T06:00:00.000Z`,
          isPrimary: true
        },
        {
          sourceId: 'src-ie',
          sourceName: 'The Indian Express (Explained)',
          sourceType: 'reputable_journalism',
          canonicalUrl: 'https://indianexpress.com/article/explained/rbi-monetary-policy-repo-rate-inflation-target-explained/',
          publishedAtUtc: `${today}T07:15:00.000Z`,
          isPrimary: false
        }
      ],
      classification: {
        id: 'c-art-econ-rbi-mpc-liquidity',
        articleId: 'art-econ-rbi-mpc-liquidity',
        primarySubject: 'Economy',
        secondarySubjects: [],
        topic: 'Monetary Policy Framework, Inflation Targeting and Banking Liquidity',
        subtopic: 'RBI Act 1934 Section 45ZB, Repo Rate, Standing Deposit Facility, and Headline vs Core CPI',
        stage: 'Prelims & Mains',
        paper: 'GS III',
        syllabusCodes: ['GS3-ECON-GROWTH'],
        officialSyllabusPhrase: 'Indian Economy and issues relating to planning, mobilization of resources, growth, development and employment.',
        syllabusConnectionExplanation: 'Covers core macroeconomic governance under the statutory Flexible Inflation Targeting framework (FIT) and statutory mandate of the MPC.',
        importanceScore: 4,
        importanceReason: 'High exam relevance across both Prelims (MPC composition/statutory basis) and Mains (growth-inflation trade-off).',
        tags: ['Monetary Policy Committee', 'Repo Rate', 'Inflation Targeting', 'Headline CPI', 'Core Inflation', 'RBI Act 1934'],
        confidence: 0.96,
        rationale: 'Direct alignment with macroeconomics syllabus and central banking institutional mechanisms.'
      },
      studyAnalysis: {
        id: 'sa-art-econ-rbi-mpc-liquidity',
        articleId: 'art-econ-rbi-mpc-liquidity',
        quickBrief: {
          factualSummary: 'The Reserve Bank of India’s Monetary Policy Committee maintained the policy repo rate at 6.50% and kept its stance focused on withdrawal of accommodation, citing volatile food inflation and geopolitical supply chain uncertainties.',
          whatHappened: 'Bi-monthly Monetary Policy Committee resolution announcement.',
          whoAffected: 'Commercial banks, borrowers (EMIs), savers/fixed depositors, debt market investors.',
          whereWhen: 'Mumbai, announced during current policy cycle.',
          whyInEdition: 'Signifies central bank outlook on macroeconomic stability, growth projections (GDP), and retail price movements.'
        },
        whyItMatters: {
          underlyingIssue: 'Balancing the trade-off between sustaining economic momentum and preventing persistent food price spikes from generalizing into broader core inflation.',
          currentSignificance: 'Ensures macroeconomic stability in an era of global currency volatility and uneven post-pandemic recovery.',
          reportedFactVsAnalysis: 'Fact: Repo rate held at 6.50% with 4 out of 6 members voting in favor. Analysis: Economists argue prolonged high rates could temper private capital expenditure in rate-sensitive sectors.',
          uncertaintiesAndContext: 'Impact of erratic rainfall and global oil price shocks on domestic food and energy baskets.'
        },
        prelimsReady: {
          staticConcepts: [
            'Section 45ZB of the RBI Act, 1934 empowers Central Government to constitute the 6-member MPC.',
            'Composition: 3 RBI members (Governor as ex-officio Chairperson, Deputy Governor in charge of monetary policy, one officer nominated by the Board) and 3 external members appointed by Central Government.',
            'Each member has one vote; the Governor holds a casting vote in the event of an equality of votes.',
            'Target: 4% CPI inflation with a tolerance band of +/- 2% (2% to 6%), mandated by the Central Government in consultation with RBI.'
          ],
          keyFacts: [
            'MPC meets at least 4 times a year, with its meeting minutes published on the 14th day after the meeting.',
            'Headline inflation is measured by the Consumer Price Index (Combined) released by the National Statistical Office (NSO).',
            'Core inflation excludes volatile food and fuel components.'
          ],
          institutionsOrLaws: [
            'Reserve Bank of India Act, 1934 (amended in 2016)',
            'Urjit Patel Committee Report (recommended FIT framework)',
            'Standing Deposit Facility (SDF) as floor of liquidity corridor'
          ],
          commonConfusions: [
            'Confusion: Does the Finance Minister head the MPC? Distinction: No, the RBI Governor is ex-officio Chairperson. The Finance Ministry does not participate in rate-setting votes.'
          ]
        },
        mainsReady: {
          gsPaper: 'GS III',
          syllabusHeading: 'Mobilization of Resources, Growth, Development, and Monetary Policy',
          dimensions: [
            {
              dimension: 'Macroeconomic & Monetary',
              points: [
                'Efficacy of inflation targeting when inflation is supply-driven (food and weather shocks).',
                'Monetary transmission mechanism: how swiftly repo changes reflect in bank lending rates (MCLR/EBLR).'
              ]
            },
            {
              dimension: 'Fiscal-Monetary Coordination',
              points: [
                'Complementary role of government supply-side interventions (open market sales of wheat, buffer stocks, import duties) alongside monetary tightening.',
                'Impact of high interest rates on government borrowing costs and sovereign bond yields.'
              ]
            }
          ],
          answerFramework: {
            introduction: 'Define Flexible Inflation Targeting (FIT) adopted under the 2016 amendment to the RBI Act, 1934 as an institutional anchor for price stability and growth.',
            bodyPoints: [
              'Discuss structural constraints of monetary policy in India: high food weightage (~45.8%) in CPI limits monetary efficacy against supply shocks.',
              'Evaluate transmission efficiency: Shift from Base Rate to MCLR to External Benchmark Linked Lending Rate (EBLR).',
              'Examine the growth-inflation trade-off: risks of premature rate cuts versus protracted demand suppression.'
            ],
            practicalWayForward: 'Strengthen supply-side storage and logistics infrastructure, enhance bond market liquidity, and institutionalize coordinated fiscal-monetary alerts.',
            conclusion: 'Conclude that price stability remains the bedrock of sustainable long-term economic growth, requiring monetary vigilance paired with structural supply resilience.',
            suggestedWordLimit: '250 words',
            suggestedTime: '15 minutes'
          },
          stakeholderImpacts: [
            'Retail Borrowers: Steady interest rates prevent sudden increases in home and vehicle loan repayment burdens.',
            'Senior Citizens & Depositors: Positive real interest rates protect savings purchasing power.',
            'MSMEs: High borrowing costs remain a constraint on capacity expansion and working capital.'
          ],
          practicalWayForward: [
            'Deepen corporate bond markets to broaden access to non-bank long-term financing.',
            'Accelerate food processing and cold storage chains to damp seasonal vegetable price volatility.',
            'Improve digital transmission of monetary policy signals through automated interest rate benchmarking.'
          ]
        },
        quickRevision: {
          coreIssue: 'RBI MPC retains benchmark repo rate at 6.50% to anchor inflation expectations.',
          staticLink: 'Foundational Reference on Indian Economy, Section on Macroeconomic Policy & Central Banking.',
          prelimsTakeaway: '6-member committee under RBI Act Sec 45ZB; Governor has casting vote; target 4% +/- 2%.',
          mainsAngle: 'Supply-driven food inflation necessitates structural supply-chain interventions rather than relying solely on demand-dampening rate hikes.',
          keyCaveat: 'RBI does not set retail fuel prices; external geopolitical prices directly leak into domestic transport costs.'
        },
        citations: [
          {
            claim: 'MPC retained repo rate at 6.50% by majority vote.',
            sourceTitle: 'RBI Monetary Policy Resolution',
            sourceUrl: 'https://www.rbi.org.in'
          },
          {
            claim: 'Statutory basis lies under Section 45ZB of RBI Act 1934.',
            sourceTitle: 'RBI Act, 1934',
            sourceUrl: 'https://www.rbi.org.in'
          }
        ],
        modelVersion: 'curated-editorial-v1',
        promptVersion: 'syllabus-rubric-v2',
        reviewStatus: 'curated_sample'
      },
      staticBookMappings: [
        {
          id: 'map-rbi-1',
          articleId: 'art-econ-rbi-mpc-liquidity',
          resourceName: 'Foundational Reference on Indian Economy',
          edition: 'Core Conceptual Framework',
          topicTitle: 'Monetary Policy Framework and Instruments',
          verified: false,
          verificationSource: undefined,
          verificationStatusText: 'Sample conceptual link; exact edition/chapter reference needs verification',
          confidence: 'suggested_needs_verification',
          notes: 'Review qualitative vs quantitative instruments (Repo, CRR, SLR, OMO, SDF).'
        }
      ],
      previousQuestions: [
        QUESTION_BANK_RECORDS[1] // Monetary Policy Committee Prelims 2022 (pending PDF verification)
      ]
    },

    // Story 3: Environment & Climate - Wetlands & Biodiversity (Environment - GS III)
    {
      id: 'art-env-ramsar-wetlands',
      title: 'India Designates Three New Ramsar Sites of International Importance, Expanding Ecological Wetland Network',
      canonicalUrl: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2099120',
      publisher: 'Ministry of Environment, Forest and Climate Change',
      publishedAtUtc: `${today}T08:00:00.000Z`,
      publishedAtIstFormatted: formatToIstDateTime(`${today}T08:00:00.000Z`),
      ingestedAtUtc: `${today}T08:30:00.000Z`,
      excerpt: 'The Ministry announced the addition of three unique ecological sites to the Ramsar List, strengthening conservation safeguards and wetland livelihoods under the Amrit Dharohar initiative.',
      language: 'en',
      editionDateIndia: today,
      isSample: true,
      sources: [
        {
          sourceId: 'src-pib',
          sourceName: 'Press Information Bureau (PIB)',
          sourceType: 'official_primary',
          canonicalUrl: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2099120',
          publishedAtUtc: `${today}T08:00:00.000Z`,
          isPrimary: true
        },
        {
          sourceId: 'src-hindu',
          sourceName: 'The Hindu',
          sourceType: 'reputable_journalism',
          canonicalUrl: 'https://www.thehindu.com/sci-tech/energy-and-environment/india-ramsar-sites-expansion-wetlands/article69899.ece',
          publishedAtUtc: `${today}T08:45:00.000Z`,
          isPrimary: false
        }
      ],
      classification: {
        id: 'c-art-env-ramsar-wetlands',
        articleId: 'art-env-ramsar-wetlands',
        primarySubject: 'Environment & Ecology',
        secondarySubjects: ['Geography'],
        topic: 'Wetland Conservation, Ramsar Convention and Ecological Governance',
        subtopic: 'Ramsar Convention 1971, Montreux Record, Wetlands (Conservation and Management) Rules 2017',
        stage: 'Prelims & Mains',
        paper: 'GS III',
        syllabusCodes: ['GS3-ENV-ECOLOGY'],
        officialSyllabusPhrase: 'Conservation, environmental pollution and degradation, environmental impact assessment.',
        syllabusConnectionExplanation: 'Covers multilateral environmental conventions, domestic regulatory safeguards for wetlands, and biodiversity conservation.',
        importanceScore: 4,
        importanceReason: 'Regular question hotspot in Prelims (specific site locations/criteria) and Mains (wetland ecosystem services and urban encroachment).',
        tags: ['Ramsar Convention', 'Wetlands', 'Amrit Dharohar', 'Montreux Record', 'Biodiversity', 'Ecosystem Services'],
        confidence: 0.95,
        rationale: 'Core theme within UPSC environmental syllabus directly testing conventions and conservation rules.'
      },
      studyAnalysis: {
        id: 'sa-art-env-ramsar-wetlands',
        articleId: 'art-env-ramsar-wetlands',
        quickBrief: {
          factualSummary: 'The Union Ministry of Environment, Forest and Climate Change announced the notification of new Ramsar sites, bringing India’s tally of wetlands of international importance to over 80 sites, the highest in South Asia.',
          whatHappened: 'Accreditation under the Convention on Wetlands (Ramsar, Iran, 1971).',
          whoAffected: 'Local wetland-dependent fishing and farming communities, migratory bird populations, state wetland authorities.',
          whereWhen: 'Designated across multiple biogeographic zones.',
          whyInEdition: 'Demonstrates national adherence to global biodiversity conservation frameworks and decentralized eco-tourism programs.'
        },
        whyItMatters: {
          underlyingIssue: 'Rapid urbanization and real estate reclamation have degraded natural sponge infrastructure, exacerbating urban floods and biodiversity depletion.',
          currentSignificance: 'Mandates legally binding conservation management plans and restricts hazardous industrial discharge in catchment buffer zones.',
          reportedFactVsAnalysis: 'Fact: Sites are recognized under Ramsar criteria for ecological rarity and migratory waterfowl support. Analysis: Environmentalists note notification on paper must be matched by field boundary demarcation and pollution policing.',
          uncertaintiesAndContext: 'Implementation of the Wetlands (Conservation and Management) Rules 2017 relies heavily on state-level wetland authorities, many of which face capacity and funding constraints.'
        },
        prelimsReady: {
          staticConcepts: [
            'Ramsar Convention signed in 1971 in Ramsar, Iran; entered into force in 1975. An intergovernmental treaty for conservation and wise use of wetlands.',
            'Montreux Record: A register of wetland sites on the List of Wetlands of International Importance where changes in ecological character have occurred, are occurring, or are likely to occur as a result of technological developments, pollution or other human interference.',
            'Indian sites currently on Montreux Record: Keoladeo National Park (Rajasthan) and Loktak Lake (Manipur). (Chilika Lake was once on it but removed after successful restoration).',
            'Wetlands (Conservation and Management) Rules, 2017: Prohibits conversion for non-wetland uses, setting up of solid waste dumping, and untreated effluent discharge.'
          ],
          keyFacts: [
            'India has the largest network of Ramsar sites in South Asia.',
            'World Wetlands Day is celebrated annually on February 2.',
            'Tamil Nadu holds the highest number of Ramsar sites in India, followed by Uttar Pradesh.'
          ],
          institutionsOrLaws: [
            'Wetlands (Conservation and Management) Rules, 2017',
            'State Wetland Authorities (SWA)',
            'Central Wetlands Regulatory Authority (superseded by 2017 decentralization)'
          ],
          commonConfusions: [
            'Confusion: Does Ramsar designation prohibit all human activity? Distinction: No! The core principle is \'Wise Use\', which encourages sustainable community livelihood use consistent with maintenance of ecological character.'
          ]
        },
        mainsReady: {
          gsPaper: 'GS III',
          syllabusHeading: 'Conservation, Environmental Pollution & Ecological Sustainability',
          dimensions: [
            {
              dimension: 'Ecological & Hydrological',
              points: [
                'Wetlands act as natural kidneys (filtering contaminants) and sponges (mitigating peak runoff and groundwater replenishment).',
                'Critical breeding habitats for avifauna traversing the Central Asian Flyway (CAF).'
              ]
            },
            {
              dimension: 'Governance & Institutional',
              points: [
                'Decentralization under 2017 Rules delegated power to State Wetland Authorities, leading to varied enforcement across states.',
                'Jurisdictional fragmentation between municipal corporations, revenue departments, and forest departments over waterbodies.'
              ]
            }
          ],
          answerFramework: {
            introduction: 'Define wetlands as dynamic ecotones between terrestrial and aquatic systems and highlight their role as vital carbon sinks and flood buffers.',
            bodyPoints: [
              'Examine threats facing Indian wetlands: catchment encroachment, untreated sewage, invasive species (e.g. Water Hyacinth), and solid waste dumping.',
              'Evaluate policy architecture: strengths of the 2017 decentralized wetland rules versus challenges of non-notified rural and urban peri-wetlands.',
              'Assess community-led conservation models: Amrit Dharohar scheme and integration of traditional water harvesting wisdom (Ahar-Pyne, Eri, Johads).'
            ],
            practicalWayForward: 'Implement mandatory digital geo-tagging, strict buffer zone zoning in urban master plans, and payment for ecosystem services (PES) for local guardian communities.',
            conclusion: 'Conclude that preserving wetlands is indispensable for India\'s climate resilience, transforming waterbodies from real estate targets into protected ecological anchors.',
            suggestedWordLimit: '250 words',
            suggestedTime: '15 minutes'
          },
          stakeholderImpacts: [
            'Artisanal Fishers: Enhanced breeding grounds support long-term fisheries productivity.',
            'Urban Dwellers: Retention of urban wetlands dramatically reduces peak flooding risks during extreme rainfall events.',
            'Municipalities: Lower tertiary water treatment costs due to natural bio-filtration.'
          ],
          practicalWayForward: [
            'Mandate high-resolution GIS boundary mapping and revenue record correction for all water bodies above 2.25 hectares.',
            'Establish dedicated Wetland Health Report Cards published annually by State Wetland Authorities.',
            'Incentivize local citizen and panchayat wetland committees under Mission LiFE.'
          ]
        },
        quickRevision: {
          coreIssue: 'Expansion of Ramsar sites and domestic wetland conservation under 2017 rules.',
          staticLink: 'Standard Ecological Studies Guide, Section on Aquatic Ecosystems & International Conventions.',
          prelimsTakeaway: 'Ramsar 1971; principle of \'wise use\'; Montreux Record includes Loktak & Keoladeo; TN has highest sites.',
          mainsAngle: 'Urban flood vulnerability directly links to encroachment of natural wetland sponge systems; requires multi-departmental spatial planning.',
          keyCaveat: 'International designation does not automatically confer legal protection without state-level notification under domestic 2017 rules.'
        },
        citations: [
          {
            claim: 'India designated new Ramsar sites under Convention on Wetlands.',
            sourceTitle: 'Ministry of Environment, Forest and Climate Change Gazette Notification',
            sourceUrl: 'https://pib.gov.in'
          },
          {
            claim: 'Wetlands Rules 2017 decentralize notification to State Wetland Authorities.',
            sourceTitle: 'Wetlands (Conservation and Management) Rules, 2017',
            sourceUrl: 'https://moef.gov.in'
          }
        ],
        modelVersion: 'curated-editorial-v1',
        promptVersion: 'syllabus-rubric-v2',
        reviewStatus: 'curated_sample'
      },
      staticBookMappings: [
        {
          id: 'map-wetland-1',
          articleId: 'art-env-ramsar-wetlands',
          resourceName: 'Standard Ecological Studies Guide',
          edition: 'Environmental Conservation Series',
          topicTitle: 'Aquatic Ecosystems, Ramsar Convention and Wetlands Management',
          verified: false,
          verificationSource: undefined,
          verificationStatusText: 'Sample conceptual link; exact edition/chapter reference needs verification',
          confidence: 'suggested_needs_verification',
          notes: 'Review criteria for Ramsar recognition and the difference between national parks, sanctuaries, and wetland conservation reserves.'
        }
      ],
      previousQuestions: [
        QUESTION_BANK_RECORDS[3], // Wildlife Protection Act Prelims 2023 (pending PDF verification)
        QUESTION_BANK_RECORDS[8]  // Climate Finance Mains 2022 (pending PDF verification)
      ]
    },

    // Story 4 (Yesterday's Edition): Artificial Intelligence & Governance Framework (S&T / Ethics - GS III & GS IV)
    {
      id: 'art-st-india-ai-mission',
      title: 'Union Cabinet Approves IndiaAI Mission Framework to Deploy Sovereign Compute Capacity and Public LLM Datasets',
      canonicalUrl: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2097890',
      publisher: 'Press Information Bureau / Ministry of Electronics & IT',
      publishedAtUtc: `${yesterday}T07:00:00.000Z`,
      publishedAtIstFormatted: formatToIstDateTime(`${yesterday}T07:00:00.000Z`),
      ingestedAtUtc: `${yesterday}T07:30:00.000Z`,
      excerpt: 'The national mission aims to establish public-private computing infrastructure of over 10,000 GPUs and democratize indigenous artificial intelligence models for public service delivery.',
      language: 'en',
      editionDateIndia: yesterday,
      isSample: true,
      sources: [
        {
          sourceId: 'src-pib',
          sourceName: 'Press Information Bureau (PIB)',
          sourceType: 'official_primary',
          canonicalUrl: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2097890',
          publishedAtUtc: `${yesterday}T07:00:00.000Z`,
          isPrimary: true
        },
        {
          sourceId: 'src-ie',
          sourceName: 'The Indian Express (Explained)',
          sourceType: 'reputable_journalism',
          canonicalUrl: 'https://indianexpress.com/article/explained/explained-sci-tech/indiaai-mission-cabinet-gpu-compute-explained/',
          publishedAtUtc: `${yesterday}T08:15:00.000Z`,
          isPrimary: false
        }
      ],
      classification: {
        id: 'c-art-st-india-ai-mission',
        articleId: 'art-st-india-ai-mission',
        primarySubject: 'Science & Technology',
        secondarySubjects: ['Economy', 'Ethics'],
        topic: 'Indigenous Artificial Intelligence, Compute Sovereignty and Digital Public Infrastructure',
        subtopic: 'National AI Strategy, GPU clusters, ethical data governance and linguistic diversity',
        stage: 'Prelims & Mains',
        paper: 'GS III',
        syllabusCodes: ['GS3-SCIENCE-TECH', 'GS4-ETHICS-HUMAN'],
        officialSyllabusPhrase: 'Science and Technology- developments and their applications and effects in everyday life; indigenization of technology.',
        syllabusConnectionExplanation: 'Involves national technology strategy, public infrastructure investment, and ethical considerations surrounding automated decision systems.',
        importanceScore: 4,
        importanceReason: 'Central to upcoming Mains GS III tech questions and ethical dilemmas regarding digital equity in GS IV.',
        tags: ['IndiaAI Mission', 'GPU Compute', 'Digital Public Infrastructure', 'Bhashini', 'Ethical AI', 'Data Sovereignty'],
        confidence: 0.94,
        rationale: 'Direct manifestation of indigenization of technology in core GS III syllabus.'
      },
      studyAnalysis: {
        id: 'sa-art-st-india-ai-mission',
        articleId: 'art-st-india-ai-mission',
        quickBrief: {
          factualSummary: 'The Government launched the IndiaAI Mission with a multi-year financial outlay to create national AI computing clusters, build localized multilingual foundational models, and foster domestic startup innovation.',
          whatHappened: 'Cabinet approval for IndiaAI sovereign computing architecture.',
          whoAffected: 'AI researchers, academic institutions, tech startups, citizen beneficiaries of multilingual governance tools.',
          whereWhen: 'Approved at New Delhi for the national digital ecosystem.',
          whyInEdition: 'Represents India’s strategic pivot towards compute sovereignty and inclusive AI tools tailored for 22 scheduled languages.'
        },
        whyItMatters: {
          underlyingIssue: 'Global AI model development is heavily monopolized by a handful of tech conglomerates, risking algorithmic bias and linguistic exclusion of Global South perspectives.',
          currentSignificance: 'Ensures Indian startups and researchers have subsidized access to cutting-edge compute without exporting sensitive local data.',
          reportedFactVsAnalysis: 'Fact: Plan includes 10,000+ GPU compute infrastructure subsidized for domestic researchers. Analysis: Success hinges on clean, representative public datasets and chip supply-chain resilience.',
          uncertaintiesAndContext: 'High dependence on foreign semiconductor foundries for GPU hardware procurement.'
        },
        prelimsReady: {
          staticConcepts: [
            'Bhashini (National Language Translation Mission): AI-driven platform for voice and text services in Indian languages.',
            'Digital Public Infrastructure (DPI) approach: Open protocols, interoperable APIs (India Stack: Aadhaar, UPI, DigiLocker).',
            'Supercomputing Mission: National Supercomputing Mission (NSM) steered by MeitY and DST.',
            'Difference between Generative AI (LLMs) and Deterministic Machine Learning algorithms.'
          ],
          keyFacts: [
            'Target compute capacity: Over 10,000 graphics processing units (GPUs) under public-private partnership.',
            'IndiaAI Datasets Platform to curate non-personal data for research.',
            'Responsible AI framework aligns with UNESCO Recommendation on the Ethics of Artificial Intelligence.'
          ],
          institutionsOrLaws: [
            'Digital Personal Data Protection Act, 2023 (DPDP Act)',
            'Ministry of Electronics and Information Technology (MeitY)',
            'NITI Aayog National Strategy for Artificial Intelligence (#AIforAll)'
          ],
          commonConfusions: [
            'Confusion: Does IndiaAI develop closed proprietary models? Distinction: It prioritizes public-benefit, open-access compute and localized foundational models for societal use cases.'
          ]
        },
        mainsReady: {
          gsPaper: 'GS III',
          syllabusHeading: 'Developments in S&T, Indigenization of Technology & Sovereign Capabilities',
          dimensions: [
            {
              dimension: 'Strategic & Technological',
              points: [
                'Compute as a public utility: mitigating the massive capital barrier for domestic startups.',
                'Data sovereignty: preventing extraction of Indian demographic data without reciprocal value retention.'
              ]
            },
            {
              dimension: 'Socio-Ethical (GS IV Link)',
              points: [
                'Bridging the linguistic digital divide: empowering non-English speakers through voice-first conversational interfaces.',
                'Mitigating deepfakes, synthetic misinformation, and automated bias in credit or welfare allocation.'
              ]
            }
          ],
          answerFramework: {
            introduction: 'Define compute sovereignty and frame the IndiaAI Mission as an extension of India\'s successful Digital Public Infrastructure (DPI) philosophy.',
            bodyPoints: [
              'Analyze the democratization of compute: why subsidized GPU access is crucial for indigenous model training.',
              'Evaluate sector-specific impact: precision agriculture alerts, early disease diagnostics in district hospitals, and adaptive vernacular education.',
              'Discuss structural hurdles: high energy/cooling demands of data centers, semiconductor dependency, and talent retention.'
            ],
            practicalWayForward: 'Pair compute subsidies with green energy data centers, strengthen DPDP enforcement, and foster academia-industry joint research.',
            conclusion: 'Conclude that ethical, democratic AI infrastructure can position India as a pioneer in human-centric technology for developing nations.',
            suggestedWordLimit: '250 words',
            suggestedTime: '15 minutes'
          },
          stakeholderImpacts: [
            'Students & Researchers: Free or subsidized computing credits for thesis and academic experimentation.',
            'Rural Citizens: Voice-based access to welfare schemes in local dialects without literacy hurdles.',
            'Industry: Reduced dependency on foreign proprietary cloud infrastructure.'
          ],
          practicalWayForward: [
            'Establish strict auditing standards for training data to eliminate caste, gender, and regional biases.',
            'Co-locate high-performance AI data centers near renewable solar and hydro hubs to minimize carbon footprints.',
            'Incorporate ethics-by-design certifications for any AI model deployed in government service delivery.'
          ]
        },
        essayConnection: {
          broaderTheme: 'Technology, Human Dignity, and Inclusive Development',
          angles: [
            'Technology as an Equalizer or Divider: Steering the Artificial Intelligence Revolution for the Last Mile',
            'Sovereignty in the Digital Age: From Territorial Borders to Algorithmic Autonomy'
          ],
          thesisStatement: 'The true measure of technological advancement lies not in compute supremacy, but in its capacity to expand human freedom and reduce structural inequalities.',
          dimensions: ['Ethics of automation', 'Digital constitutionalism', 'Global South leadership', 'Human-in-the-loop governance']
        },
        quickRevision: {
          coreIssue: 'IndiaAI Mission launched to establish public GPU clusters and sovereign models.',
          staticLink: 'Standard Science & Technology Curriculum, Chapter on Emerging Technologies & Indigenization.',
          prelimsTakeaway: 'MeitY initiative; 10,000+ GPU compute target; Bhashini integration; DPDP Act compliance.',
          mainsAngle: 'Transforming compute into a public utility bridges the entry barrier for domestic innovators while protecting linguistic diversity.',
          keyCaveat: 'Physical GPU hardware remains dependent on global semiconductor foundries until domestic fab capacity matures.'
        },
        citations: [
          {
            claim: 'Cabinet cleared IndiaAI Mission to build 10,000+ GPU infrastructure.',
            sourceTitle: 'Cabinet Committee on Economic Affairs Press Release',
            sourceUrl: 'https://pib.gov.in'
          }
        ],
        modelVersion: 'curated-editorial-v1',
        promptVersion: 'syllabus-rubric-v2',
        reviewStatus: 'curated_sample'
      },
      staticBookMappings: [
        {
          id: 'map-ai-1',
          articleId: 'art-st-india-ai-mission',
          resourceName: 'Foundational Reference on Science & Technology',
          edition: 'Contemporary Technology Modules',
          topicTitle: 'Emerging Technologies: Artificial Intelligence, Quantum, and Indigenization',
          verified: false,
          verificationStatusText: 'Suggested static link; chapter reference needs verification',
          confidence: 'suggested_needs_verification',
          notes: 'Static background on machine learning, neural networks, and public policy frameworks.'
        }
      ],
      previousQuestions: [
        QUESTION_BANK_RECORDS[6] // Mains 2023 GS3 Artificial Intelligence (pending PDF verification)
      ]
    }
  ];

  for (const art of articles) {
    saveArticle(art);
  }
}
