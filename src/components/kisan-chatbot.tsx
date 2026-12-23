import { useState, useRef, useEffect, useMemo } from "react";
import {
  MessageSquare,
  Bot,
  Sparkles,
  X,
  Send,
  Volume2,
  VolumeX,
  RotateCcw,
  Copy,
  Check,
  Minimize2,
  Radio,
  TrendingUp,
  MapPin,
  ChevronDown,
  Globe2,
} from "lucide-react";
import {
  COMMODITIES,
  POPULAR_MANDIS,
} from "@/data/mandi-market";
import {
  calculateBaseMandiPrice,
  getCommodityMeta,
  getCleanMandiKey,
} from "@/utils/mandi-engine";

export type SupportedLang = "auto" | "hinglish" | "hindi" | "english";

type ChatMessage = {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: string;
  lang: "hindi" | "hinglish" | "english";
  quickReplies?: string[];
  mandiQuote?: {
    crop: string;
    mandi: string;
    priceKg: number;
    priceQtl: number;
    trend: string;
  };
};

// Detect whether input text is in Hindi (Devanagari), Hinglish, or English
const STRICT_HINGLISH_WORDS = new Set([
  "kya", "kaise", "kaisa", "kaisi", "kahan", "kidhar", "kab", "kitna", "kitni", "kitne",
  "kyun", "kyu", "konsa", "konsi", "konse", "kaun", "kiska", "kiski", "kisko", "kis",
  "hai", "hain", "hoon", "hun", "tha", "thi", "the", "hoga", "hogi", "honge",
  "rahega", "rahegi", "rahenge", "raha", "rahi", "rahe",
  "karo", "kare", "karein", "karna", "karni", "karne", "kar", "karta", "karti", "karte",
  "banaye", "banayein", "banana", "banau", "banao", "bana", "banti", "banta",
  "becho", "bechna", "bechun", "beche", "bechein", "bikega", "bikegi", "bikenge",
  "milega", "milegi", "milenge", "milta", "milti", "milte",
  "batao", "bataiye", "batayein", "batana",
  "chahiye", "chahie", "daalo", "daalna", "daalein",
  "lagana", "lagao", "lagega", "lagegi", "dekho", "dekhna", "dekhein",
  "ka", "ki", "ke", "ko", "se", "par", "pe", "mein", "aur", "ya", "lekin", "magar",
  "toh", "bhi", "nahi", "nhi", "mat",
  "daam", "bhaav", "bhav", "fasal", "kheti", "vyapari", "kharidar",
  "khad", "gobar", "beej", "sinchai", "paani", "pani", "keeda", "keede", "rog", "bimari",
  "dawai", "dawayi", "yojana", "sarkari", "munafa", "nuksan", "faayda", "fayda", "paisa",
  "paise", "rupaye", "rupay",
  "sarson", "sarso", "gehun", "gehu", "tamatar", "aloo", "aalu", "pyaz", "pyaaz",
  "lahsun", "lahsan", "adrak", "dhan", "chawal", "mirch",
  "khet", "gaon",
  "aaj", "kal", "parson", "abhi", "jaldi", "turant", "thoda", "zyada", "jyada", "bahut", "bohot",
  "achha", "achhi", "achhe", "theek", "namaste", "pranam", "bhaiya", "bhai",
  "mujhe", "mera", "meri", "mere", "humara", "humari", "humko", "humein",
  "aapka", "aapki", "aapke", "tumhara", "tumhari", "apna", "apni", "apne",
  "sabse", "waala", "wali", "wale", "wala"
]);

const STRICT_ENGLISH_WORDS = new Set([
  "what", "when", "where", "which", "why", "who", "whom", "whose", "how",
  "is", "are", "am", "was", "were", "been", "being", "have", "has", "had",
  "do", "does", "did", "can", "could", "would", "should", "will", "shall",
  "the", "this", "that", "these", "those", "there", "their", "here",
  "you", "your", "yours", "my", "mine", "our", "ours", "his", "her", "hers", "its",
  "please", "tell", "show", "give", "calculate", "compare", "sell", "buy",
  "price", "cost", "profit", "lot", "create", "market", "today", "tomorrow",
  "about", "with", "from", "into", "between", "through", "after", "before",
  "highest", "best", "good", "better", "need", "want", "help",
  "crop", "crops", "farming", "farmer", "agriculture", "scheme", "government",
  "details", "number", "contact", "order", "status", "digital", "transport"
]);

export function detectInputLanguage(text: string): "hindi" | "hinglish" | "english" {
  if (!text) return "hinglish";

  // If text contains Devanagari Unicode characters (0x0900 - 0x097F)
  if (/[\u0900-\u097F]/.test(text)) {
    return "hindi";
  }

  const tokens = text.toLowerCase().match(/[a-z0-9]+/g) || [];
  let hinglishScore = 0;
  let englishScore = 0;

  for (const token of tokens) {
    if (STRICT_HINGLISH_WORDS.has(token)) hinglishScore++;
    if (STRICT_ENGLISH_WORDS.has(token)) englishScore++;
  }

  if (hinglishScore > 0 && hinglishScore >= englishScore) {
    return "hinglish";
  }
  if (englishScore > hinglishScore) {
    return "english";
  }
  if (hinglishScore > 0) {
    return "hinglish";
  }
  return "english";
}

// Multilingual Prompt Suggestions
const SUGGESTIONS_BY_LANG = {
  hinglish: [
    "📈 Aaj Sarson aur Gehun ka kya rate hai?",
    "🍅 Tamatar kahan bechun jahan jyada profit ho?",
    "📦 KisanMitra par Digital Lot kaise banayein?",
    "🌾 Fasal me khad aur NPK daalne ka sahi time?",
    "🏛️ PM-Kisan aur Fasal Bima Yojana ki jankari",
    "🔒 Buyer ka phone number kab aur kaise milta hai?",
  ],
  hindi: [
    "📈 आज सरसों और गेहूं का क्या भाव है?",
    "🍅 टमाटर कहाँ बेचने पर सबसे ज्यादा मुनाफा मिलेगा?",
    "📦 KisanMitra पर डिजिटल लॉट कैसे बनाएं?",
    "🌾 फसल में खाद और यूरिया डालने का सही समय?",
    "🏛️ PM Kisan और फसल बीमा योजना की जानकारी",
    "🔒 खरीदार का संपर्क नंबर कब और कैसे मिलता है?",
  ],
  english: [
    "📈 What is the live price of Mustard & Wheat today?",
    "🍅 Where should I sell Tomatoes for maximum profit?",
    "📦 How do I create a digital lot on KisanMitra?",
    "🌾 Recommended fertilizer (NPK) schedule for crops?",
    "🏛️ What are the latest PM-Kisan & Fasal Bima schemes?",
    "🔒 How do I get buyer contact details after order?",
  ],
};

// Multilingual AI Agricultural Response Generator
function generateAgroResponse(
  query: string,
  selectedLangMode: SupportedLang,
): {
  text: string;
  lang: "hindi" | "hinglish" | "english";
  quickReplies?: string[];
  mandiQuote?: {
    crop: string;
    mandi: string;
    priceKg: number;
    priceQtl: number;
    trend: string;
  };
} {
  const q = query.toLowerCase().trim();

  // Determine response language
  const targetLang: "hindi" | "hinglish" | "english" =
    selectedLangMode === "auto" ? detectInputLanguage(query) : selectedLangMode;

  // 1. Identify crop if mentioned
  let matchedCropKey: string | null = null;
  for (const [key, meta] of Object.entries(COMMODITIES)) {
    if (
      q.includes(key.toLowerCase()) ||
      q.includes(meta.hindi) ||
      (key === "Mustard" && (q.includes("sarson") || q.includes("sarso") || q.includes("सरसों") || q.includes("mustard"))) ||
      (key === "Tomato" && (q.includes("tamatar") || q.includes("tamator") || q.includes("टमाटर") || q.includes("tomato"))) ||
      (key === "Potato" && (q.includes("aloo") || q.includes("aalu") || q.includes("आलू") || q.includes("potato"))) ||
      (key === "Onion" && (q.includes("pyaaz") || q.includes("pyaz") || q.includes("प्याज़") || q.includes("onion"))) ||
      (key === "Wheat" && (q.includes("gehun") || q.includes("gehu") || q.includes("गेहूं") || q.includes("wheat"))) ||
      (key === "Garlic" && (q.includes("lahsun") || q.includes("lahsan") || q.includes("लहसुन") || q.includes("garlic"))) ||
      (key === "Ginger" && (q.includes("adrak") || q.includes("अदरक") || q.includes("ginger"))) ||
      (key === "Rice" && (q.includes("dhan") || q.includes("chawal") || q.includes("चावल") || q.includes("धान") || q.includes("rice") || q.includes("paddy"))) ||
      (key === "Green Chilli" && (q.includes("mirch") || q.includes("chilli") || q.includes("मिर्च")))
    ) {
      matchedCropKey = key;
      break;
    }
  }

  // 2. Identify place/mandi if mentioned
  let matchedPlace = "Meerut";
  if (q.includes("delhi") || q.includes("azadpur")) matchedPlace = "Delhi";
  else if (q.includes("ghaziabad") || q.includes("sahibabad")) matchedPlace = "Ghaziabad";
  else if (q.includes("hapur")) matchedPlace = "Hapur";
  else if (q.includes("noida")) matchedPlace = "Noida";
  else if (q.includes("varanasi") || q.includes("banaras")) matchedPlace = "Varanasi";
  else if (q.includes("lucknow")) matchedPlace = "Lucknow";
  else if (q.includes("kanpur")) matchedPlace = "Kanpur";
  else if (q.includes("agra")) matchedPlace = "Agra";

  // Check for Mandi Price queries
  if (
    matchedCropKey &&
    (q.includes("bhav") ||
      q.includes("bhaav") ||
      q.includes("rate") ||
      q.includes("price") ||
      q.includes("kimat") ||
      q.includes("kya") ||
      q.includes("what") ||
      q.includes("how much") ||
      q.includes("cost") ||
      q.includes("भाव") ||
      q.includes("रेट"))
  ) {
    const cropMeta = getCommodityMeta(matchedCropKey);
    const livePrice = calculateBaseMandiPrice(matchedCropKey, matchedPlace);
    const qtlPrice = Math.round(livePrice * 100);

    const quote = {
      crop: cropMeta.name,
      mandi: `${matchedPlace} APMC`,
      priceKg: livePrice,
      priceQtl: qtlPrice,
      trend: "Bullish / High Demand",
    };

    if (targetLang === "english") {
      return {
        lang: "english",
        text: `📊 **Live Mandi Price for ${cropMeta.name} (${cropMeta.hindi}):**\n\n• **Mandi:** ${matchedPlace} APMC\n• **Modal Rate:** ₹${livePrice.toFixed(2)} / kg\n• **Per Quintal Rate:** ₹${qtlPrice.toLocaleString("en-IN")} / Quintal (100 kg)\n• **Market Sentiment:** Today's arrival volume is approx ${cropMeta.mandiArrivalQuintals} Quintals with strong buyer demand and steady upward pricing.\n\n💡 *Smart Selling Tip:* If your harvest is above 500 kg, compare prices with Azadpur (Delhi) Mandi to maximize your net earnings after freight.`,
        quickReplies: [
          "Where should I sell for highest profit?",
          "How to create a digital lot?",
          "Compare with nearby mandis",
        ],
        mandiQuote: quote,
      };
    } else if (targetLang === "hinglish") {
      return {
        lang: "hinglish",
        text: `📊 **${cropMeta.name} (${cropMeta.hindi}) ka Live Mandi Rate:**\n\n• **Mandi:** ${matchedPlace} APMC\n• **Per Kg Rate:** ₹${livePrice.toFixed(2)} / kg\n• **Per Quintal Rate:** ₹${qtlPrice.toLocaleString("en-IN")} / Qtl (100 kg)\n• **Market Status:** Aaj mandi me arrival lagbhag ${cropMeta.mandiArrivalQuintals} Quintal rahi hai aur buyers ki demand kafi tezi par hai.\n\n💡 *Kisan Tip:* Agar aapke paas 500 kg se jyada stock hai, toh Azadpur ya Ghaziabad Mandi me rate compare karein, wahan net munafa behtar mil sakta hai.`,
        quickReplies: [
          "Kahan bechun jahan jyada profit ho?",
          "Digital lot kaise banayein?",
          "Transport kharcha kitna aayega?",
        ],
        mandiQuote: quote,
      };
    } else {
      return {
        lang: "hindi",
        text: `📊 **${cropMeta.name} (${cropMeta.hindi}) का ताजा मंडी भाव:**\n\n• **स्थान:** ${matchedPlace} मंडी\n• **प्रति किलो भाव:** ₹${livePrice.toFixed(2)}/kg\n• **प्रति क्विंटल भाव:** ₹${qtlPrice.toLocaleString("en-IN")}/क्विंटल\n• **बाजार स्थिति:** आज मंडी में आवक लगभग ${cropMeta.mandiArrivalQuintals} क्विंटल दर्ज हुई है और खरीदारों की मांग बहुत अच्छी बनी हुई है।\n\n💡 *सुझाव:* अगर आपके पास 500 kg से ज्यादा स्टॉक है, तो आजादपुर और साहिबाबाद मंडी में भी रेट कम्पेयर कर लें।`,
        quickReplies: [
          "कहाँ बेचने पर ज्यादा मुनाफा मिलेगा?",
          "लॉट कैसे बनाएं?",
          "अन्य मंडी का रेट बताएं",
        ],
        mandiQuote: quote,
      };
    }
  }

  // Where to sell / Arbitrage Advice
  if (
    q.includes("kahan bechu") ||
    q.includes("kahan beche") ||
    q.includes("kahan bechun") ||
    q.includes("where to sell") ||
    q.includes("where should i sell") ||
    q.includes("best market") ||
    q.includes("highest profit") ||
    q.includes("profit") ||
    q.includes("मुनाफा")
  ) {
    const crop = matchedCropKey || "Tomato";
    const cropMeta = getCommodityMeta(crop);
    const pLocal = calculateBaseMandiPrice(crop, "Ghaziabad");
    const pAzadpur = calculateBaseMandiPrice(crop, "Delhi");

    if (targetLang === "english") {
      return {
        lang: "english",
        text: `🚜 **Best Selling Channels for ${cropMeta.name} (${cropMeta.hindi}):**\n\n1. **Azadpur Mandi (Delhi):**\n   • Quoted Rate: ~₹${pAzadpur.toFixed(2)}/kg.\n   • Recommendation: Highest consumption market. Highly profitable if your lot size exceeds 500 kg, as higher prices comfortably cover the transport freight.\n\n2. **Local APMC Mandi (Ghaziabad / Meerut):**\n   • Quoted Rate: ~₹${pLocal.toFixed(2)}/kg.\n   • Advantage: Low transport expenses (₹300–500) and immediate same-day transaction.\n\n3. **Direct KisanMitra Digital Lot:**\n   • Post a digital lot on our portal so verified wholesale buyers can order directly from your farm location!`,
        quickReplies: ["How do I create a digital lot?", "Calculate transport cost"],
      };
    } else if (targetLang === "hinglish") {
      return {
        lang: "hinglish",
        text: `🚜 **${cropMeta.name} (${cropMeta.hindi}) bechne ke sabse profitable options:**\n\n1. **Azadpur Mandi (Delhi):**\n   • Rate: ~₹${pAzadpur.toFixed(2)}/kg (Badi mandi hone se rate highest milta hai).\n   • Salah: Agar aapka lot 500 kg se bada hai, toh transport ka kharcha nikal kar bhi yahin sabse jyada Net Profit milega.\n\n2. **Local Mandi (Ghaziabad / Meerut):**\n   • Rate: ~₹${pLocal.toFixed(2)}/kg.\n   • Faayda: Transport kharch kam lagta hai (~₹300-500) aur turant transaction ho jaati hai.\n\n3. **KisanMitra Digital Lot:**\n   • Aap direct website par lot bana sakte hain taaki verified buyers aapke gaon/khet se seedha maal pick kar sakein!`,
        quickReplies: ["Digital lot kaise banayein?", "Transport kharch kitna hoga?"],
      };
    } else {
      return {
        lang: "hindi",
        text: `🚜 **${cropMeta.name} (${cropMeta.hindi}) बेचने के लिए बेहतरीन विकल्प:**\n\n1. **आजादपुर मंडी (दिल्ली):** भाव ~₹${pAzadpur.toFixed(2)}/kg। 500 kg से अधिक माल होने पर ट्रांसपोर्ट खर्च काटकर भी सबसे अधिक शुद्ध मुनाफा यहीं मिलता है।\n2. **गाजियाबाद/मेरठ लोकल मंडी:** भाव ~₹${pLocal.toFixed(2)}/kg। ट्रांसपोर्ट खर्च बहुत कम (~₹300-500) और तुरंत पेमेंट।\n3. **KisanMitra डिजिटल लॉट:** सीधे पोर्टल पर लॉट बनाएं ताकि खरीदार सीधे आपके खेत से माल उठा सकें।`,
        quickReplies: ["डिजिटल लॉट कैसे बनाएं?", "ट्रांसपोर्ट का खर्च कितना लगेगा?"],
      };
    }
  }

  // How to create lot / use platform
  if (
    q.includes("lot") ||
    q.includes("लॉट") ||
    q.includes("kaise beche") ||
    q.includes("how to sell") ||
    q.includes("create lot") ||
    q.includes("order") ||
    q.includes("dashboard")
  ) {
    if (targetLang === "english") {
      return {
        lang: "english",
        text: `📱 **How to Sell Produce on KisanMitra AI:**\n\n1. **Login as Farmer:** Sign in with your registered account.\n2. **Click 'Create Digital Lot':** Enter crop name, harvest quantity (kg), quality grade (Grade A/B), and expected price per kg.\n3. **Buyers View Your Lot:** Active wholesale buyers in your region receive your listing and send order requests.\n4. **Accept the Order:** Upon acceptance, the buyer's real registered phone number, email, and live Google Maps route navigation unlock on your screen!\n5. **Dispatch & Settlement:** Directly coordinate dispatch and securely receive payment upon delivery.`,
        quickReplies: ["Open Create Lot Form", "When is buyer contact unlocked?"],
      };
    } else if (targetLang === "hinglish") {
      return {
        lang: "hinglish",
        text: `📱 **KisanMitra AI par fasal bechne ka aasan tarika:**\n\n1. **Login karein:** Farmer account me sign-in karein.\n2. **'Create Digital Lot' par click karein:** Apni crop (Mustard, Tomato), quantity (kg), quality grade aur expected price bharein.\n3. **Buyers ko lot dikhega:** Nazdeeki verified buyers aapka lot dekh kar order bhejenge.\n4. **Order Accept karein:** Jaise hi aap accept karenge, buyer ka registered phone number, email aur Google Maps route aapki screen par unlock ho jayega!\n5. **Dispatch & Payment:** Buyer ko seedha phone karke delivery coordinate karein aur payment prapt karein.`,
        quickReplies: ["Lot banane ke liye form open karein", "Buyer ka contact kab milta hai?"],
      };
    } else {
      return {
        lang: "hindi",
        text: `📱 **KisanMitra AI पर अपनी फसल बेचने का आसान तरीका:**\n\n1. **लॉगिन करें:** किसान (Farmer) के तौर पर लॉगिन करें।\n2. **'Create Digital Lot' पर क्लिक करें:** अपनी फसल, मात्रा (kg), ग्रेड और मनचाहा भाव भरें।\n3. **खरीदार को दिखेगा:** पास के सभी थोक खरीदार आपका लॉट देख सकेंगे और ऑर्डर भेजेंगे।\n4. **ऑर्डर एक्सेप्ट करें:** ऑर्डर एक्सेप्ट होते ही खरीदार का असली फोन नंबर, ईमेल और गूगल मैप रूट तुरंत आपकी स्क्रीन पर अनलॉक हो जाएगा!\n5. **डिलीवरी और पेमेंट:** खरीदार से सीधा संपर्क करके माल भेजें और भुगतान प्राप्त करें।`,
        quickReplies: ["लॉट बनाने के लिए फॉर्म खोलें", "खरीदार का नंबर कब मिलता है?"],
      };
    }
  }

  // Contact details unlocking query
  if (
    q.includes("contact") ||
    q.includes("number") ||
    q.includes("phone") ||
    q.includes("email") ||
    q.includes("संपर्क") ||
    q.includes("kisko call")
  ) {
    if (targetLang === "english") {
      return {
        lang: "english",
        text: `🔒 **Farmer & Buyer Contact Privacy Policy:**\n\n• For mutual security and spam protection, real registered contact details (Mobile Number, Email, and Delivery Address) are unlocked **only when the order is Accepted**.\n• Once accepted, both parties can immediately view phone numbers, call directly, and use Google Maps turn-by-turn driving directions!`,
        quickReplies: ["How does Google Map route work?", "How to accept an order?"],
      };
    } else if (targetLang === "hinglish") {
      return {
        lang: "hinglish",
        text: `🔒 **Farmer aur Buyer Contact Details Policy:**\n\n• Privacy aur suraksha ke liye Farmer aur Buyer ka registered mobile number aur email sirf tabhi unlock hota hai jab kisan buyer ki request **'Accept'** kar leta hai.\n• Order accept hote hi screen par real contact card aur live Google Maps navigation button show ho jata hai taaki aap direct phone kar sakein!`,
        quickReplies: ["Google Maps route kaise kaam karta hai?", "Digital lot kaise banayein?"],
      };
    } else {
      return {
        lang: "hindi",
        text: `🔒 **खरीदार और किसान का संपर्क विवरण:**\n\n• सुरक्षा के लिए खरीदार और किसान का असली रजिस्टर्ड फोन नंबर, ईमेल और डिलीवरी पता केवल तभी अनलॉक होता है जब किसान खरीदार की रिक्वेस्ट **'Accept'** कर लेता है।\n• ऑर्डर एक्सेप्ट होते ही दोनों को एक-दूसरे की पूरी संपर्क जानकारी और लाइव गूगल मैप नेविगेशन मिल जाता है।`,
        quickReplies: ["गूगल मैप रूट कैसे काम करता है?", "डिजिटल लॉट कैसे बनाएं?"],
      };
    }
  }

  // Fertilizer / NPK / Khad advice
  if (
    q.includes("khad") ||
    q.includes("fertilizer") ||
    q.includes("npk") ||
    q.includes("urea") ||
    q.includes("dap") ||
    q.includes("खाद") ||
    q.includes("यूरिया")
  ) {
    if (targetLang === "english") {
      return {
        lang: "english",
        text: `🌱 **Scientific Fertilizer (NPK) Schedule:**\n\n• **Basal Sowing:** Apply DAP or NPK (12:32:16) along with Potash (MOP) to encourage deep, resilient root growth.\n• **First Irrigation (21–25 days):** Apply top-dressing of Urea (30–35 kg/acre) mixed with Zinc Sulphate.\n• **Flowering & Fruit Setting:** Maintain optimal soil moisture. Spray 0:52:34 or 13:0:45 (1% solution) for superior fruit size, weight, and market luster.\n\n⚠️ *Caution:* Excessive nitrogen (Urea) causes succulent vegetative growth, making crops vulnerable to sucking pests and lodging.`,
        quickReplies: ["Pest control recommendations?", "When to irrigate crops?"],
      };
    } else if (targetLang === "hinglish") {
      return {
        lang: "hinglish",
        text: `🌱 **Khad aur NPK daalne ki scientific advice:**\n\n• **Buwai ke waqt (Basal Dose):** DAP ya NPK (12:32:16) ke sath Potash (MOP) zaroor daalein, isse jad mazboot hoti hai.\n• **Pehli sinchai (21–25 din):** Urea ki pehli top-dressing (30–35 kg per acre) Zinc Sulphate ke sath dein.\n• **Phool / Phal aane par:** Paani ki kami na hone dein. 0:52:34 ya 13:0:45 ka 1% spray karne se fruit size aur chamak shandar aati hai.\n\n⚠️ *Dhyan dein:* Zaroorat se zyada Urea daalne se fasal me keede aur rog lagne ka khatra badh jata hai.`,
        quickReplies: ["Keede aur bimari ki dawai?", "Sinchai ka sahi samay?"],
      };
    } else {
      return {
        lang: "hindi",
        text: `🌱 **फसल में खाद एवं पोषण प्रबंधन सलाह:**\n\n• **बुवाई के समय (Basal Dose):** DAP या NPK (12:32:16) के साथ पोटाश (MOP) का प्रयोग करें। इससे जड़ें मजबूत होती हैं।\n• **पहली सिंचाई (21–25 दिन):** यूरिया की पहली टॉप ड्रेसिंग (30–35 kg प्रति एकड़) के साथ जिंक सल्फेट दें।\n• **फूल/फल बनते समय:** पानी की कमी न होने दें। 0:52:34 या 13:0:45 का 1% स्प्रे करने से फल का साइज और चमक बहुत अच्छी आती है।`,
        quickReplies: ["कीट नियंत्रण कैसे करें?", "फसल में सिंचाई का सही समय?"],
      };
    }
  }

  // Crop Diseases / Rog / Pest control
  if (
    q.includes("rog") ||
    q.includes("keeda") ||
    q.includes("pest") ||
    q.includes("bimari") ||
    q.includes("disease") ||
    q.includes("कीट") ||
    q.includes("रोग") ||
    q.includes("माहू")
  ) {
    if (targetLang === "english") {
      return {
        lang: "english",
        text: `🛡️ **Crop Disease & Pest Management Guide:**\n\n• **Aphids / Jassids (Sucking Pests):** Spray Imidacloprid 17.8% SL (1 ml per 3 liters of water).\n• **Blight / Leaf Spots (Fungal):** Spray Mancozeb 75% WP (2 g/L) or Saaf (Carbendazim + Mancozeb) at 2 g/L.\n• **Yellowing of Leaves:** Typically caused by Nitrogen or Sulphur deficiency. Foliar spray of NPK 19:19:19 (1 kg per 100 liters water) ensures visible recovery within 3–4 days.`,
        quickReplies: ["When to apply urea?", "What is today's mandi rate?"],
      };
    } else if (targetLang === "hinglish") {
      return {
        lang: "hinglish",
        text: `🛡️ **Keede aur Rog ki Roktham:**\n\n• **Mahu / Aphids (Hare ya kaale keede):** Imidacloprid 17.8% SL (1 ml per 3 liter paani) me milakar spray karein.\n• **Jhoolsa / Patte par daag (Fungal Rog):** Mancozeb (2 gram per liter) ya Saaf fungicide ka spray karein.\n• **Pattiyon ka peelapan:** Aksar Nitrogen ya Sulphur ki kami se hota hai. 19:19:19 (1 kg per 100 liter paani) ka spray karein, 3 din me chamak laut aati hai.`,
        quickReplies: ["Urea kab daalein?", "Aaj ka mandi bhav kya hai?"],
      };
    } else {
      return {
        lang: "hindi",
        text: `🛡️ **फसल सुरक्षा एवं रोग रोकथाम:**\n\n• **माहू / एफिड्स (सफेद या हरे कीड़े):** इमिडाक्लोप्रिड (Imidacloprid 17.8% SL) 1 ml प्रति 3 लीटर पानी में मिलाकर छिड़काव करें।\n• **झुलसा / फंगस (पत्तियों पर काले धब्बे):** मैंकोजेब (Mancozeb) 2 ग्राम प्रति लीटर पानी में या साफ (Saaf) फफूंदनाशक का स्प्रे करें।\n• **पीलापन:** नाइट्रोजन या सल्फर की कमी से होता है। 1 kg 19:19:19 को 100 लीटर पानी में मिलाकर स्प्रे करने से 3 दिन में असर दिखता है।`,
        quickReplies: ["यूरिया कब डालें?", "आज का मंडी भाव क्या है?"],
      };
    }
  }

  // Government Schemes / PM Kisan
  if (
    q.includes("pm kisan") ||
    q.includes("yojana") ||
    q.includes("bima") ||
    q.includes("subsidy") ||
    q.includes("scheme") ||
    q.includes("योजना") ||
    q.includes("बीमा")
  ) {
    if (targetLang === "english") {
      return {
        lang: "english",
        text: `🏛️ **Major Government Farmer Schemes (2025–26):**\n\n1. **PM-Kisan Samman Nidhi:** Annual benefit of ₹6,000 transferred in 3 equal installments of ₹2,000 directly to farmer bank accounts. Mandatory requirement: Aadhaar e-KYC and land seeding.\n2. **PM Fasal Bima Yojana (PMFBY):** Comprehensive insurance covering natural disasters at highly subsidized farmer premiums (2% Kharif, 1.5% Rabi).\n3. **Kisan Credit Card (KCC):** Low-interest collateral-free loans up to ₹3 Lakh at an effective subsidized interest rate of only 4%.\n4. **Soil Health Card:** Free soil nutrient analysis via local Krishi Vigyan Kendra (KVK) to optimize fertilizer usage.`,
        quickReplies: ["How to do PM-Kisan e-KYC?", "What is today's mandi price?"],
      };
    } else if (targetLang === "hinglish") {
      return {
        lang: "hinglish",
        text: `🏛️ **Sarkari Kisan Yojanayein (2025–26):**\n\n1. **PM-Kisan Samman Nidhi:** Salana ₹6,000 (₹2,000 ki 3 kistein seedhe bank khate me). Aadhaar e-KYC aur Land Seeding complete hona zaroori hai.\n2. **PM Fasal Bima Yojana (PMFBY):** Mausam ki mar aur natural nuksan se 100% suraksha. Kharif fasal par sirf 2% aur Rabi fasal par 1.5% premium.\n3. **Kisan Credit Card (KCC):** ₹3 Lakh tak ka agriculture loan sirf 4% subsidized byaaj dar par.\n4. **Soil Health Card:** Nazdeeki KVK se mitti ki free janch karwayein aur sahi khad ki salah paayein.`,
        quickReplies: ["PM Kisan e-KYC kaise karein?", "Aaj ka mandi bhav batayein"],
      };
    } else {
      return {
        lang: "hindi",
        text: `🏛️ **प्रमुख सरकारी किसान योजनाएं (2025-26):**\n\n1. **PM-किसान सम्मान निधि:** सालाना ₹6,000 (3 किस्तों में ₹2,000)। जरूरी: आधार e-KYC और भूमि रिकॉर्ड लिंक होना चाहिए।\n2. **PM फसल बीमा योजना (PMFBY):** खरीफ फसलों पर मात्र 2% और रबी फसलों पर 1.5% प्रीमियम पर प्राकृतिक आपदाओं से 100% सुरक्षा।\n3. **किसान क्रेडिट कार्ड (KCC):** ₹3 लाख तक का कृषि ऋण सिर्फ 4% की रियायती ब्याज दर पर।\n4. **मृदा स्वास्थ्य कार्ड (Soil Health Card):** नजदीकी KVK से मिट्टी की मुफ्त जांच करवाकर सही खाद की सिफारिश पाएं।`,
        quickReplies: ["PM Kisan e-KYC कैसे करें?", "आज का मंडी भाव बताएं"],
      };
    }
  }

  // Default greetings & general QA
  if (targetLang === "english") {
    return {
      lang: "english",
      text: `🌾 **Hello Farmer Friend! Welcome to KisanMitra AI!**\n\nI am your digital agriculture & mandi advisor. You can ask me about:\n\n• **Live Mandi Rates:** Real-time prices for Mustard, Tomato, Wheat, Potato, Garlic, Rice, etc.\n• **Arbitrage Advice:** Which mandi offers the highest net profit after transport costs.\n• **Selling on KisanMitra:** How to create digital lots, find buyers, and view navigation routes.\n• **Farming Tips:** Scientific fertilizer dosing (NPK), irrigation, and pest control.\n• **Government Schemes:** PM-Kisan Samman Nidhi, KCC, and crop insurance.\n\nClick any button below or ask your question directly! 👇`,
      quickReplies: [
        "📈 Mustard price today?",
        "🍅 Where to sell Tomatoes?",
        "📦 How to create a lot?",
        "🏛️ PM-Kisan Scheme",
      ],
    };
  } else if (targetLang === "hinglish") {
    return {
      lang: "hinglish",
      text: `🌾 **Namaste Kisan Bhai! Welcome to KisanMitra AI!**\n\nMain aapka digital kheti aur mandi advisor hoon. Aap mujhse poochh sakte hain:\n\n• Kisi bhi fasal (Sarson, Tamatar, Gehun, Aloo, Lahsun, Dhan) ka **aaj ka live mandi bhav**\n• Kis mandi me bechne par **sabse jyada munafa** milega\n• KisanMitra par **digital lot banane aur buyer se connect hone** ka tarika\n• Khad, sinchai aur **keede-rog roktham** ki scientific advice\n• **Sarkari kisan yojanayein** (PM-Kisan, KCC, Fasal Bima) ki jankari\n\nNiche diye kisi bhi button par click karein ya apna sawal type karein! 👇`,
      quickReplies: [
        "📈 Sarson ka bhav batayein",
        "🍅 Tamatar kahan bechein?",
        "📦 Lot kaise banayein?",
        "🏛️ PM-Kisan Yojana",
      ],
    };
  } else {
    return {
      lang: "hindi",
      text: `🌾 **नमस्ते किसान भाई!**\n\nमैं आपका डिजिटल कृषि एवं मंडी सलाहकार हूँ। आप मुझसे पूछ सकते हैं:\n\n• किसी भी फसल (सरसों, टमाटर, आलू, गेहूं, लहसुन आदि) का **आज का ताजा मंडी भाव**\n• किस मंडी में बेचने पर **सबसे ज्यादा मुनाफा** मिलेगा\n• KisanMitra पर **डिजिटल लॉट बनाने और खरीदार खोजने** का तरीका\n• खाद, सिंचाई और **कीट-रोग नियंत्रण** की वैज्ञानिक सलाह\n• **सरकारी किसान योजनाओं** (PM-Kisan, KCC, फसल बीमा) की जानकारी\n\nनीचे दिए गए किसी भी बटन पर क्लिक करके सीधे पूछ सकते हैं! 👇`,
      quickReplies: [
        "📈 सरसों का भाव बताएं",
        "🍅 टमाटर कहाँ बेचें?",
        "📦 लॉट कैसे बनाएं?",
        "🏛️ PM-Kisan योजना",
      ],
    };
  }
}

export default function KisanChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [langMode, setLangMode] = useState<SupportedLang>("auto");

  // Welcome message adapted to current language
  const welcomeText = useMemo(() => {
    if (langMode === "english") {
      return "Hello! 🙏 I am your KisanMitra AI Assistant.\n\nHow can I help you today? Ask me about live mandi rates, best places to sell, farming advice, or government schemes.";
    } else if (langMode === "hindi") {
      return "नमस्ते किसान भाई! 🙏 मैं आपका KisanMitra AI सहायक हूँ।\n\nआज मैं आपकी क्या मदद कर सकता हूँ? आप किसी भी फसल का ताजा मंडी भाव, बेचने का सही समय या खेती की सलाह पूछ सकते हैं।";
    } else {
      return "Namaste Kisan Bhai! 🙏 Main aapka KisanMitra AI Sahayak hoon.\n\nAaj main aapki kya madad kar sakta hoon? Aap kisi bhi crop ka live mandi rate, bechne ka sahi time ya kheti ki salah poochh sakte hain.";
    }
  }, [langMode]);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "bot",
      text: "Namaste Kisan Bhai! 🙏 Main aapka KisanMitra AI Sahayak hoon.\n\nAaj main aapki kya madad kar sakta hoon? Aap kisi bhi crop ka live mandi rate, bechne ka sahi time ya kheti ki salah poochh sakte hain.\n\n(Ask in Hindi, Hinglish, or English — I reply in your language!)",
      timestamp: new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      lang: "hinglish",
      quickReplies: [
        "📈 Aaj Sarson ka kya rate hai?",
        "🍅 Tamatar kahan bechun?",
        "📦 Lot kaise banayein?",
        "🏛️ PM-Kisan Yojana",
      ],
    },
  ]);

  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeakingId, setIsSpeakingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping, isOpen]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    } else {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        setIsSpeakingId(null);
      }
    }
  }, [isOpen]);

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text) return;

    const detectedLang = detectInputLanguage(text);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text,
      timestamp: new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      lang: detectedLang,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsTyping(true);

    // Realistic bot response delay
    setTimeout(() => {
      const response = generateAgroResponse(text, langMode);
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: "bot",
        text: response.text,
        timestamp: new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        lang: response.lang,
        quickReplies: response.quickReplies,
        mandiQuote: response.mandiQuote,
      };

      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 450);
  };

  const handleClearChat = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeakingId(null);
    }

    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: "bot",
        text: welcomeText,
        timestamp: new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        lang: langMode === "auto" ? "hinglish" : langMode,
        quickReplies:
          langMode === "english"
            ? SUGGESTIONS_BY_LANG.english.slice(0, 4)
            : langMode === "hindi"
            ? SUGGESTIONS_BY_LANG.hindi.slice(0, 4)
            : SUGGESTIONS_BY_LANG.hinglish.slice(0, 4),
      },
    ]);
  };

  // Text to speech (Voice reader in Hindi/English/Hinglish)
  const toggleSpeech = (id: string, text: string, msgLang: "hindi" | "hinglish" | "english") => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      alert("आपके ब्राउज़र में आवाज़ (Text to Speech) सपोर्ट उपलब्ध नहीं है।");
      return;
    }

    if (isSpeakingId === id) {
      window.speechSynthesis.cancel();
      setIsSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    // Strip markdown formatting for cleaner speech
    const cleanText = text
      .replace(/[*#•`_]/g, "")
      .replace(/\n+/g, ". ");

    const utterance = new SpeechSynthesisUtterance(cleanText);

    if (msgLang === "english") {
      utterance.lang = "en-IN";
      utterance.rate = 1.0;
    } else {
      utterance.lang = "hi-IN";
      utterance.rate = 0.95;
    }

    utterance.onend = () => setIsSpeakingId(null);
    utterance.onerror = () => setIsSpeakingId(null);

    setIsSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  const copyToClipboard = (id: string, text: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <aside
      aria-label="KisanMitra AI Chat Assistant"
      className="fixed bottom-5 right-5 z-50 flex flex-col items-end"
    >
      {/* ============================================================
          CHAT WINDOW
      ============================================================ */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="KisanMitra AI Sahayak Chat Window"
          className="mb-3 flex h-[600px] w-[94vw] max-w-[440px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl transition-all duration-200 animate-in fade-in zoom-in-95"
        >
          {/* Header */}
          <div className="border-b border-border bg-gradient-to-r from-emerald-800 via-emerald-700 to-green-700 p-3.5 text-white shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="relative flex size-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-xs ring-2 ring-white/30">
                  <Bot className="size-5" />
                  <span className="absolute bottom-0 right-0 size-2.5 rounded-full bg-emerald-400 ring-2 ring-emerald-800" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-sm leading-tight">
                    <span>KisanMitra AI Assistant</span>
                    <span className="rounded-full bg-white/20 px-1.5 py-0.2 text-[10px] font-medium">
                      Online
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-100 flex items-center gap-1">
                    <Sparkles className="size-3 text-amber-300" />
                    Hindi · Hinglish · English
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 text-white/80">
                <button
                  type="button"
                  onClick={handleClearChat}
                  className="rounded-lg p-1.5 hover:bg-white/20 hover:text-white transition-colors"
                  title="Clear Chat / बातचीत रीसेट करें"
                >
                  <RotateCcw className="size-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="rounded-lg p-1.5 hover:bg-white/20 hover:text-white transition-colors"
                  title="Close / बंद करें"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Language Selector Pill Toggle */}
            <div className="mt-2.5 flex items-center justify-between gap-1 rounded-xl bg-black/20 p-1 text-[11px] font-bold">
              <span className="flex items-center gap-1 pl-1.5 text-white/80 text-[10px]">
                <Globe2 className="size-3" />
                Lang:
              </span>

              <div className="flex items-center gap-1">
                {(
                  [
                    { id: "auto", label: "Auto (ऑटो)" },
                    { id: "hinglish", label: "Hinglish" },
                    { id: "hindi", label: "हिंदी" },
                    { id: "english", label: "English" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLangMode(tab.id)}
                    className={`rounded-lg px-2 py-0.5 transition-all ${
                      langMode === tab.id
                        ? "bg-white text-emerald-900 shadow-xs font-black"
                        : "text-white/80 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 bg-muted/20 text-xs sm:text-sm">
            {messages.map((msg) => {
              const isUser = msg.sender === "user";
              const isSpeaking = isSpeakingId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-xs leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? "bg-primary text-primary-foreground rounded-br-xs"
                        : "bg-card border border-border text-foreground rounded-bl-xs"
                    }`}
                  >
                    {/* Live Mandi Quote Mini-Card if present */}
                    {msg.mandiQuote && (
                      <div className="mb-2.5 overflow-hidden rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-foreground">
                        <div className="flex items-center justify-between font-bold text-emerald-700 dark:text-emerald-400">
                          <span className="flex items-center gap-1">
                            <Radio className="size-3 animate-pulse" />
                            {msg.mandiQuote.crop} · {msg.mandiQuote.mandi}
                          </span>
                          <span className="text-[10px] rounded-sm bg-emerald-600 px-1.5 py-0.5 text-white font-mono">
                            LIVE
                          </span>
                        </div>
                        <div className="mt-1 flex items-baseline gap-2">
                          <span className="text-lg font-black">
                            ₹{msg.mandiQuote.priceKg.toFixed(2)}
                          </span>
                          <span className="text-muted-foreground font-semibold">/kg</span>
                          <span className="text-[11px] text-muted-foreground ml-auto">
                            ₹{msg.mandiQuote.priceQtl.toLocaleString("en-IN")}/Qtl
                          </span>
                        </div>
                      </div>
                    )}

                    <div>{msg.text}</div>

                    {/* Timestamp & Actions */}
                    <div className="mt-1.5 flex items-center justify-between gap-3 text-[10px] text-muted-foreground pt-1 border-t border-border/40">
                      <div className="flex items-center gap-1.5">
                        <span>{msg.timestamp}</span>
                        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.2 font-bold text-[9px] text-emerald-700 dark:text-emerald-300">
                          {msg.lang === "hindi" ? "हिंदी" : msg.lang === "hinglish" ? "Hinglish" : "English"}
                        </span>
                      </div>

                      {!isUser && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleSpeech(msg.id, msg.text, msg.lang)}
                            className={`rounded p-1 transition-colors ${
                              isSpeaking
                                ? "text-primary bg-primary/20"
                                : "hover:text-foreground"
                            }`}
                            title={isSpeaking ? "Stop voice" : "Listen in voice / बोलकर सुनाएं"}
                          >
                            {isSpeaking ? (
                              <VolumeX className="size-3.5 animate-pulse text-primary" />
                            ) : (
                              <Volume2 className="size-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => copyToClipboard(msg.id, msg.text)}
                            className="rounded p-1 hover:text-foreground transition-colors"
                            title="Copy text"
                          >
                            {copiedId === msg.id ? (
                              <Check className="size-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="size-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick reply suggestion buttons */}
                  {msg.quickReplies && (
                    <div className="mt-2 flex flex-wrap gap-1.5 max-w-[90%]">
                      {msg.quickReplies.map((reply) => (
                        <button
                          key={reply}
                          type="button"
                          onClick={() => handleSendMessage(reply)}
                          className="rounded-full border border-primary/30 bg-primary/5 px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/15 active:scale-95 text-left"
                        >
                          {reply}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground rounded-2xl rounded-bl-xs border border-border bg-card p-3 w-fit shadow-xs">
                <Bot className="size-3.5 text-primary animate-bounce" />
                <span className="font-semibold text-foreground">
                  {langMode === "english" ? "Thinking..." : "किसान मित्र सोच रहा है..."}
                </span>
                <span className="flex gap-1 ml-1">
                  <span className="size-1.5 animate-ping rounded-full bg-primary" />
                  <span className="size-1.5 animate-ping rounded-full bg-primary delay-150" />
                  <span className="size-1.5 animate-ping rounded-full bg-primary delay-300" />
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="border-t border-border bg-card p-2.5 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                langMode === "english"
                  ? "Ask in English, Hindi, or Hinglish..."
                  : langMode === "hindi"
                  ? "फसल, भाव या खेती के बारे में पूछें..."
                  : "Fasal, rate ya kheti ke baare me poochhein..."
              }
              className="flex-1 rounded-xl border border-input bg-background px-3.5 py-2 text-xs sm:text-sm text-foreground shadow-xs outline-hidden focus:border-primary focus:ring-1 focus:ring-primary transition-all"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isTyping}
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs transition-all hover:bg-primary/90 disabled:opacity-50 active:scale-95"
              title="Send / भेजें"
            >
              <Send className="size-4" />
            </button>
          </form>
        </div>
      )}

      {/* ============================================================
          FLOATING TRIGGER BUTTON
      ============================================================ */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="group relative flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-700 to-green-600 px-4 py-3 text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-emerald-600/30 active:scale-95"
        title="Chat with KisanMitra AI Assistant"
      >
        <span className="relative flex size-3">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
          <span className="relative inline-flex size-3 rounded-full bg-emerald-400" />
        </span>

        <Bot className="size-5 transition-transform group-hover:rotate-12" />

        <span className="text-xs sm:text-sm font-extrabold tracking-wide">
          {isOpen ? "Close Chat" : "AI Assistant / सहायक"}
        </span>
      </button>
    </aside>
  );
}
