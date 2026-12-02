'use client';

import { useLocale } from 'next-intl';

const WHATSAPP_NUMBER = '8613829659110';

const MESSAGES: Record<string, string> = {
  zh: '你好，我想咨询毛衣 OEM/ODM 定制，方便报个 MOQ 和价格吗？',
  'zh-TW': '你好，我想諮詢毛衣 OEM/ODM 訂製，方便報個 MOQ 和價格嗎？',
  en: "Hi, I'd like to ask about custom knitwear OEM/ODM. Could you share MOQ and pricing?",
  vn: 'Xin chào, tôi muốn hỏi về gia công dệt kim OEM/ODM. Bạn có thể cho biết MOQ và giá không?',
  ru: 'Здравствуйте! Хочу узнать про OEM/ODM производство трикотажа. Подскажите MOQ и цены?',
  es: 'Hola, me interesa el OEM/ODM de punto. ¿Me pueden compartir el MOQ y precios?',
  de: 'Hallo, ich interessiere mich für Strick-OEM/ODM. Können Sie MOQ und Preise nennen?',
  fr: 'Bonjour, je souhaite des informations sur la fabrication OEM/ODM de maille. Quel est le MOQ et les prix ?',
  pt: 'Olá, gostaria de saber sobre OEM/ODM de malhas. Pode informar o MOQ e os preços?',
  ja: 'こんにちは。ニットのOEM/ODMについて相談したいのですが、MOQと価格を教えていただけますか？',
  ar: 'مرحباً، أرغب في الاستفسار عن تصنيع التريكو OEM/ODM. هل يمكنكم إرسال الحد الأدنى للطلب والأسعار؟',
};

export default function WhatsAppFloat() {
  const locale = useLocale();
  const text = MESSAGES[locale] || MESSAGES.en;

  return (
    <a
      href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed right-5 bottom-5 z-40 flex items-center gap-2 rounded-full bg-[#25D366] py-3 pl-3 pr-4 text-white shadow-lg transition-colors hover:bg-[#1ebe5b]"
    >
      <svg viewBox="0 0 32 32" width="24" height="24" fill="currentColor" aria-hidden="true">
        <path d="M16.04 3C9.4 3 4.02 8.38 4.02 15.02c0 2.12.56 4.19 1.62 6.01L4 29l8.16-1.6a12 12 0 0 0 3.88.64h.01c6.63 0 12.02-5.38 12.02-12.02C28.07 8.38 22.68 3 16.04 3zm0 21.96h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.01.59.6-2.94-.24-.38a9.87 9.87 0 0 1-1.51-5.26c0-5.47 4.45-9.92 9.93-9.92 2.65 0 5.14 1.03 7.01 2.91a9.86 9.86 0 0 1 2.91 7.02c0 5.47-4.45 9.92-9.92 9.92zm5.44-7.43c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35z" />
      </svg>
      <span className="hidden text-sm font-medium sm:inline">WhatsApp</span>
    </a>
  );
}
