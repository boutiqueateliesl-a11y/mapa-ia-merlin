/* ============================================================
   CONFIGURAÇÃO — é aqui que você troca destino de leads, URL da
   oferta, pixel etc. Não precisa mexer em mais nenhum arquivo.
   ============================================================ */
window.CONFIG = {
  // Para onde vão as respostas + lead (POST com JSON).
  // Cole aqui a URL do Google Apps Script (ver README), do Make, Zapier, n8n...
  // Vazio = nada é enviado; fica só salvo no navegador da pessoa (modo teste).
  webhookUrl: "",

  // Opcional: receber também cada evento do funil no mesmo formato (POST JSON).
  eventosUrl: "",

  // Botão "próximo passo" depois do resultado. Troque pela página da oferta.
  ofertaUrl: "#oferta",

  // Botão dentro do bloco da oferta (checkout). Vazio = botão fica como "em breve".
  checkoutUrl: "",
  precoOferta: "R$ 27",

  // Vídeo do mini VSL (URL de embed do YouTube/Vimeo/Panda). Vazio = placeholder.
  videoOfertaUrl: "",

  // Rastreamento (opcional). Preencha só o que usar.
  gtmId: "",        // ex.: "GTM-XXXXXXX"
  metaPixelId: "",  // ex.: "1234567890"

  // Mascote. Se o arquivo não existir, entra o Merlin provisório (assets/merlin.svg).
  // Por onde a cópia do mapa é enviada. O Merlin diz no resultado "uma cópia já foi pro seu WhatsApp".
  // Deixe "" enquanto a automação de envio não estiver ligada de verdade.
  copiaEnviadaPor: "WhatsApp",
  mascote: "assets/merlin-perfil-v1.png",

  // Aparece no rodapé da imagem do mapa e no texto de compartilhar.
  assinatura: "@merlin",
  urlCompartilhar: "" // vazio = usa o endereço da própria página
};
