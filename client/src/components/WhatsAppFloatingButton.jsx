import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useContent } from '../context/ContentContext';

export default function WhatsAppFloatingButton() {
  const { site } = useContent();
  const whatsappUrl = `https://wa.me/${site.whatsappNumber}?text=` + encodeURIComponent(site.whatsappMessage);

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noreferrer noopener"
      className="whatsapp-float-btn"
      title="Chat directly with Manduva Logillu on WhatsApp"
      aria-label="WhatsApp Chat"
    >
      <MessageCircle size={30} />
    </a>
  );
}
