export interface VideoSeriesEpisode {
  id: string;
  episodeNumber: number;
  code: string;
  title: string;
  hindiTitle: string;
  englishTitle: string;
  description: string;
  keyTakeaway: string;
  approvalNote: string;
  isRecordedFinal: boolean;
  filePath: string;
  durationSeconds: number;
  lessonId: string;
  thumbnailKey: string;
  minWatchPercent: number;
}

export const EPACK_VIDEO_SERIES: VideoSeriesEpisode[] = [
  {
    id: "vid_ep01",
    episodeNumber: 1,
    code: "EP01",
    title: "EP01: EPS क्या है? — What Is EPS? (Raw Beads, Pentane & Foam)",
    hindiTitle: "EPS क्या है?",
    englishTitle: "What Is EPS? (Polystyrene, Raw Beads, Pentane & Foam)",
    description:
      "Sharma-ji & Priya introduce Expandable Polystyrene (EPS), polymerisation of styrene, pentane blowing agent, how EPACK makes raw beads, and the three converter stages: pre-expansion, conditioning, and moulding.",
    keyTakeaway:
      "ई-पी-एस कच्चे बीड्स के रूप में शुरू होता है, स्टीम से फूलता है, और मोल्ड में जुड़कर हल्का फोम प्रोडक्ट बनता है।",
    approvalNote: "Recorded Version (v03)",
    isRecordedFinal: true,
    filePath: "storage/videos/series/EPACK_EP01_Cartoon_v03.mp4",
    durationSeconds: 186,
    lessonId: "les_level01_1",
    thumbnailKey: "eps_beads",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep02",
    episodeNumber: 2,
    code: "EP02",
    title: "EP02: कच्चे EPS बीड्स छोटे-बड़े क्यों होते हैं? — Why Raw Beads Vary in Size",
    hindiTitle: "कच्चे EPS बीड्स छोटे-बड़े क्यों होते हैं?",
    englishTitle: "Why Raw EPS Beads Vary in Size (Diameter in mm vs Density)",
    description:
      "Explains why suspension polymerisation naturally forms a range of raw bead diameters (measured in mm), why size variation is normal within grade ranges, and why bead size is distinct from density.",
    keyTakeaway:
      "बीड साइज़ कच्चे दाने का आकार है, जिसे मिलीमीटर में समझते हैं। सही साइज़ चुनने के लिए तैयार प्रोडक्ट की शेप और ग्राहक की प्रोसेसिंग जानना ज़रूरी है।",
    approvalNote: "Recorded Version (v03)",
    isRecordedFinal: true,
    filePath: "storage/videos/series/EPACK_EP02_Cartoon_v03.mp4",
    durationSeconds: 242,
    lessonId: "les_level01_2",
    thumbnailKey: "raw_material",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep03",
    episodeNumber: 3,
    code: "EP03",
    title: "EP03: स्क्रीनिंग और बीड-साइज़ डिस्ट्रीब्यूशन — Screening & Bead-Size Distribution",
    hindiTitle: "स्क्रीनिंग और बीड-साइज़ डिस्ट्रीब्यूशन क्या हैं?",
    englishTitle: "Screening & Bead-Size Distribution (Oversize, On-Size, Undersize)",
    description:
      "Walks through vibrating multi-deck mesh screening (sieve separation without changing bead size), oversize/on-size/undersize fractions, and lab sieve distribution analysis.",
    keyTakeaway:
      "स्क्रीनिंग बीड्स को उनके आकार के हिसाब से अलग करती है, आकार बदलती नहीं। बीड-साइज़ डिस्ट्रीब्यूशन बताता है कि सैंपल का कितना हिस्सा किस साइज़ रेंज में है।",
    approvalNote: "Draft — Pending EPACK Technical Review",
    isRecordedFinal: false,
    filePath: "storage/videos/series/EPACK_EP03_Cartoon_v03.mp4",
    durationSeconds: 205,
    lessonId: "les_level05_2",
    thumbnailKey: "sieving_unit",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep04",
    episodeNumber: 4,
    code: "EP04",
    title: "EP04: 221/321/422/522 जैसे ग्रेड कैसे पढ़ें? — How to Read EPACK Grade Codes",
    hindiTitle: "221/321/422/522 जैसे ग्रेड कैसे पढ़ें?",
    englishTitle: "How to Read EPACK Grade Codes & Approved Technical Datasheets",
    description:
      "Teaches how to treat grade codes (221, 321, 422, 522) as product identifiers rather than guessed digit formulas, and why every grade decision must start with its current approved datasheet.",
    keyTakeaway:
      "ग्रेड कोड प्रोडक्ट की पहचान है, उसकी पूरी स्पेसिफिकेशन नहीं। किसी भी ग्रेड को उसके नंबर से नहीं, उसकी मंज़ूर डेटाशीट से समझो।",
    approvalNote: "Draft — Pending EPACK Technical Review (TDS Validation Required)",
    isRecordedFinal: false,
    filePath: "storage/videos/series/EPACK_EP04_Cartoon_v04.mp4",
    durationSeconds: 245,
    lessonId: "les_level02_1",
    thumbnailKey: "raw_material",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep05",
    episodeNumber: 5,
    code: "EP05",
    title: "EP05: डेंसिटी क्या है? — What Is Density? (g/L, Bulk vs Moulded)",
    hindiTitle: "डेंसिटी क्या है?",
    englishTitle: "What Is Density? (g/L = kg/m³, Raw vs Bulk vs Moulded Foam)",
    description:
      "Uses the 1-litre sand vs cotton analogy to explain mass per volume, g/L vs kg/m³ equivalence, and the critical difference between raw bead, expanded bulk, and moulded product density.",
    keyTakeaway:
      "डेंसिटी बताती है कि तय वॉल्यूम में कितना वज़न है। ई-पी-एस में हर डेंसिटी के साथ यह ज़रूर बताओ कि वह किस चरण की है और यूनिट क्या है।",
    approvalNote: "Draft — Pending EPACK Technical Review",
    isRecordedFinal: false,
    filePath: "storage/videos/series/EPACK_EP05_Cartoon_v03.mp4",
    durationSeconds: 209,
    lessonId: "les_level02_3",
    thumbnailKey: "pre_expanded",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep06",
    episodeNumber: 6,
    code: "EP06",
    title: "EP06: बीड साइज़ और डेंसिटी में क्या संबंध है? — Bead Size vs Density",
    hindiTitle: "बीड साइज़ और डेंसिटी में क्या संबंध है?",
    englishTitle: "Relationship Between Bead Size (mm) and Density (g/L)",
    description:
      "Debunks the myth that larger raw beads automatically yield lighter foam; explains that density is governed primarily by expansion ratio while bead size affects mould fill, surface finish, and fusion.",
    keyTakeaway:
      "बीड साइज़ और डेंसिटी दो अलग बातें हैं। बड़ा कच्चा बीड अपने आप हल्का प्रोडक्ट नहीं देता—डेंसिटी इस पर निर्भर करती है कि बीड्स कितना फुलाए गए।",
    approvalNote: "Draft — Pending EPACK Technical Review",
    isRecordedFinal: false,
    filePath: "storage/videos/series/EPACK_EP06_Cartoon_v02.mp4",
    durationSeconds: 206,
    lessonId: "les_level02_2",
    thumbnailKey: "eps_clusters",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep07",
    episodeNumber: 7,
    code: "EP07",
    title: "EP07: छोटे, मध्यम और बड़े बीड्स के उपयोग — Uses of Small, Medium & Large Beads",
    hindiTitle: "छोटे, मध्यम और बड़े बीड्स के उपयोग",
    englishTitle: "Typical Uses of Small, Medium & Large EPS Beads",
    description:
      "Explains general selection trends using the marbles vs sand analogy: fine beads for thin walls and sharp details, medium beads for appliance inserts and boxes, and coarse beads for thick blocks.",
    keyTakeaway:
      "छोटे बीड्स पतली और बारीक चीज़ों के लिए, मध्यम बीड्स आम मोल्डेड प्रोडक्ट्स के लिए, और बड़े बीड्स बड़े ब्लॉक्स के लिए—पर आखिरी फैसला डेटाशीट और ट्रायल से होता है।",
    approvalNote: "Draft — Pending EPACK Technical Review",
    isRecordedFinal: false,
    filePath: "storage/videos/series/EPACK_EP07_Cartoon_v02.mp4",
    durationSeconds: 202,
    lessonId: "les_level01_3",
    thumbnailKey: "eps_applications",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep08",
    episodeNumber: 8,
    code: "EP08",
    title: "EP08: BP क्या है? — BP Product Family (Fast Cycle, High Expansion EPS)",
    hindiTitle: "BP क्या है?",
    englishTitle: "What Is BP? (EPACK Fast Cycle, High Expansion EPS Family)",
    description:
      "Clarifies the BP prefix as an EPACK product family targeting faster moulding cycles and high expansion, and stresses verifying real cycle times via datasheets and customer plant trials.",
    keyTakeaway:
      "बी-पी ई-पैक की एक प्रोडक्ट फैमिली है (फास्ट साइकिल, हाई एक्सपैंशन ई-पी-एस)। किसी भी बी-पी ग्रेड को सिर्फ नाम से नहीं, उसकी डेटाशीट और ट्रायल से समझो।",
    approvalNote: "Draft — Pending EPACK Technical Review (Confirm BP Definition TR-13)",
    isRecordedFinal: false,
    filePath: "storage/videos/series/EPACK_EP08_Cartoon_v02.mp4",
    durationSeconds: 241,
    lessonId: "les_level08_1",
    thumbnailKey: "eps_applications",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep09",
    episodeNumber: 9,
    code: "EP09",
    title: "EP09: FR क्या है? — Flame Retardant (FR) EPS (Not Fireproof)",
    hindiTitle: "FR क्या है?",
    englishTitle: "What Is FR? (Flame Retardant EPS — Never Say Fireproof)",
    description:
      "Explains EPACK's F / FR (Flame Retardant) product family, why FR NEVER means fireproof, how fire performance depends on thickness/density/installation/standards, and how to compare BP vs FR.",
    keyTakeaway:
      "एफ-आर यानी फ्लेम रिटार्डेंट, फायरप्रूफ नहीं। किसी एफ-आर प्रोडक्ट की फायर परफॉर्मेंस उसकी डेटाशीट, फायर-टेस्ट रिपोर्ट और लागू नियमों से ही समझी जाती है।",
    approvalNote: "Draft — Pending EPACK Technical Review",
    isRecordedFinal: false,
    filePath: "storage/videos/series/EPACK_EP09_Cartoon_v02.mp4",
    durationSeconds: 211,
    lessonId: "les_level03_3",
    thumbnailKey: "cellular_structure",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep10",
    episodeNumber: 10,
    code: "EP10",
    title: "EP10: White और Grey EPS — White vs Graphite/Grey EPS & Thermal Conductivity (λ)",
    hindiTitle: "White और Grey EPS",
    englishTitle: "White vs Grey (Graphite) EPS & Thermal Conductivity (λ-Value)",
    description:
      "Explains the three heat-transfer paths in closed-cell EPS (polymer walls, trapped air, infrared radiation), how graphite particles attenuate radiative heat transfer, and why colour alone never indicates FR.",
    keyTakeaway:
      "ग्रे ई-पी-एस में आमतौर पर ग्रेफाइट होता है जिसका मकसद इंसुलेशन बेहतर करना है। लेकिन किसी प्रोडक्ट को रंग से नहीं, उसकी डेटाशीट और लैम्डा जैसे मंज़ूर डेटा से समझो।",
    approvalNote: "Draft — Pending EPACK Technical Review",
    isRecordedFinal: false,
    filePath: "storage/videos/series/EPACK_EP10_Cartoon_v02.mp4",
    durationSeconds: 205,
    lessonId: "les_level03_1",
    thumbnailKey: "cellular_structure",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep11",
    episodeNumber: 11,
    code: "EP11",
    title: "EP11: प्री-एक्सपैंशन, कंडीशनिंग और मोल्डिंग — Pre-Expansion, Conditioning & Moulding",
    hindiTitle: "प्री-एक्सपैंशन, कंडीशनिंग और मोल्डिंग",
    englishTitle: "Customer Plant Conversion: Pre-Expansion, Conditioning & Moulding",
    description:
      "Details the three downstream converter processing stages: steam pre-expansion (where density is largely set), ventilated silo conditioning (pressure equalisation), and shape/block moulding with bead fusion check.",
    keyTakeaway:
      "कच्चे बीड्स प्री-एक्सपैंशन में फूलते हैं, कंडीशनिंग में स्थिर होते हैं, और मोल्डिंग में जुड़कर तैयार प्रोडक्ट बनते हैं। प्रोडक्ट की डेंसिटी काफी हद तक पहले चरण में तय होती है।",
    approvalNote: "Draft — Pending EPACK Technical Review",
    isRecordedFinal: false,
    filePath: "storage/videos/series/EPACK_EP11_Cartoon_v02.mp4",
    durationSeconds: 309,
    lessonId: "les_level03_2",
    thumbnailKey: "moulded_eps",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep12",
    episodeNumber: 12,
    code: "EP12",
    title: "EP12: पैकेजिंग, कोल्ड चेन और इंसुलेशन — Packaging, Cold Chain & Insulation",
    hindiTitle: "पैकेजिंग, कोल्ड चेन और इंसुलेशन",
    englishTitle: "Application Needs: Protective Packaging, Cold Chain & Building Insulation",
    description:
      "Compares what each major EPS market requires: shock-absorbing geometry & fusion in appliance packaging, full thermal box + coolant systems in cold chain, and λ-value, thickness & fire compliance in insulation.",
    keyTakeaway:
      "ई-पी-एस हल्का होता है, झटके सोखने में मदद करता है और गर्मी के आने-जाने को धीमा करता है, लेकिन असली परफॉर्मेंस पूरे डिज़ाइन और सही ग्रेड पर निर्भर करती है।",
    approvalNote: "Draft — Pending EPACK Technical Review",
    isRecordedFinal: false,
    filePath: "storage/videos/series/EPACK_EP12_Cartoon_v02.mp4",
    durationSeconds: 233,
    lessonId: "les_level08_1",
    thumbnailKey: "eps_applications",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep13",
    episodeNumber: 13,
    code: "EP13",
    title: "EP13: ग्राहक की ज़रूरत और ग्रेड का चुनाव — Customer Needs & 6-Step Grade Selection",
    hindiTitle: "ग्राहक की ज़रूरत और ग्रेड का चुनाव",
    englishTitle: "6-Step Framework for Selecting the Right EPS Grade for a Customer",
    description:
      "Covers the structured 6-step customer grade selection workflow: 1) Application, 2) Technical Requirements, 3) Approved Datasheet Matching, 4) Customer Machine/Mould Review, 5) Plant Trial, and 6) Documented Approval.",
    keyTakeaway:
      "सही ग्रेड का चुनाव ग्राहक के प्रोडक्ट से शुरू होता है—उपयोग, ज़रूरतें, डेटाशीट, प्रोसेसिंग, ट्रायल और फिर मंज़ूरी।",
    approvalNote: "Draft — Pending EPACK Technical Review",
    isRecordedFinal: false,
    filePath: "storage/videos/series/EPACK_EP13_Cartoon_v02.mp4",
    durationSeconds: 185,
    lessonId: "les_level09_1",
    thumbnailKey: "moulded_eps",
    minWatchPercent: 70,
  },
  {
    id: "vid_ep14",
    episodeNumber: 14,
    code: "EP14",
    title: "EP14: शुरुआती लोगों के लिए क्वालिटी रिपोर्ट — Reading a Quality Report (CoA)",
    hindiTitle: "शुरुआती लोगों के लिए क्वालिटी रिपोर्ट",
    englishTitle: "How to Read a Certificate of Analysis (CoA) & Quality Report",
    description:
      "Explains Certificate of Analysis (CoA) structure: product/grade/batch traceability matching bag labels, test method, unit, specification limits vs actual results (sieve, bulk density, moisture, pentane), and QC approval sign-off.",
    keyTakeaway:
      "रिपोर्ट पढ़ते समय पहले पहचान मिलाओ—प्रोडक्ट, ग्रेड और बैच नंबर। फिर हर लाइन में रिज़ल्ट को उसकी यूनिट और स्पेसिफिकेशन से मिलाओ, और अप्रूवल देखो।",
    approvalNote: "Draft — Pending EPACK QC/Technical Review (Illustrative CoA Example)",
    isRecordedFinal: false,
    filePath: "storage/videos/series/EPACK_EP14_Cartoon_v02.mp4",
    durationSeconds: 294,
    lessonId: "les_level06_1",
    thumbnailKey: "quality_inspection",
    minWatchPercent: 70,
  },
];

export const EPACK_VIDEO_BY_ID = new Map(EPACK_VIDEO_SERIES.map((ep) => [ep.id, ep]));
