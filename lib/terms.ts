/**
 * Default bilingual Terms & Privacy text and safe plain-text renderer helper.
 * Supports blank-line separated paragraphs and bullet lines starting with "- " or "* ".
 * Zero dangerouslySetInnerHTML needed.
 */

export const DEFAULT_TERMS_EN = `Welcome! Before joining our gym, please read how we collect and use your information.

What data we collect:
- Full name, mobile number, date of birth, and address
- Preferred language (English or Hindi) for messages
- Optional last 4 digits of Aadhaar (never the full 12-digit number)
- Membership plans, attendance extensions, and payment records

Why we collect it:
- To manage your inquiry, free trial, membership renewals, and fee receipts
- To send important reminders (expiry, dues, trial follow-up) on WhatsApp
- To keep accurate billing and account history

How we protect your data:
- We never store your full Aadhaar number
- Your data is used only by the gym and is never sold to third parties
- You may ask the front desk to update your details or deactivate your profile at any time`;

export const DEFAULT_TERMS_HI = `स्वागत है! हमारे जिम से जुड़ने से पहले कृपया पढ़ें कि हम आपकी जानकारी कैसे एकत्र और उपयोग करते हैं।

हम कौन सी जानकारी एकत्र करते हैं:
- पूरा नाम, मोबाइल नंबर, जन्म तिथि और पता
- संदेशों के लिए पसंदीदा भाषा (हिन्दी या English)
- वैकल्पिक रूप से आधार के अंतिम 4 अंक (पूरा 12 अंकों का नंबर कभी नहीं)
- मेंबरशिप प्लान, एक्सटेंशन और भुगतान रिकॉर्ड

हम इसका उपयोग क्यों करते हैं:
- आपकी पूछताछ, फ्री ट्रायल, मेंबरशिप रिन्यूअल और फीस रसीद प्रबंधित करने के लिए
- व्हाट्सएप पर जरूरी रिमाइंडर (समाप्ति, बकाया, ट्रायल फॉलो-अप) भेजने के लिए
- सही बिलिंग और खाता इतिहास रखने के लिए

हम आपकी जानकारी कैसे सुरक्षित रखते हैं:
- हम आपका पूरा आधार नंबर कभी सहेजते नहीं हैं
- आपका डेटा केवल जिम द्वारा उपयोग किया जाता है और किसी तीसरे पक्ष को बेचा नहीं जाता
- आप कभी भी रिसेप्शन पर अपनी जानकारी अपडेट करने या प्रोफ़ाइल निष्क्रिय करने का अनुरोध कर सकते हैं`;

export type TermsBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] };

/** Parse plain text with paragraphs and "- " / "* " bullet points into safe structured blocks. */
export function parseTermsBlocks(raw: string): TermsBlock[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: TermsBlock[] = [];
  let paraLines: string[] = [];
  let listItems: string[] = [];

  const flushParagraph = () => {
    const text = paraLines.join(' ').trim();
    if (text) blocks.push({ type: 'paragraph', text });
    paraLines = [];
  };
  const flushList = () => {
    if (listItems.length > 0) blocks.push({ type: 'list', items: listItems });
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    const bulletMatch = /^[-*•]\s+(.+)$/.exec(line);
    if (bulletMatch) {
      flushParagraph();
      listItems.push(bulletMatch[1].trim());
    } else {
      flushList();
      paraLines.push(line);
    }
  }
  flushParagraph();
  flushList();
  return blocks;
}
