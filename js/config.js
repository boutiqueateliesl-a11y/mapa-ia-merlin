/* ============================================================
   CONFIGURAÇÃO — é aqui que você troca destino de leads, URL da
   oferta, pixel etc. Não precisa mexer em mais nenhum arquivo.
   ============================================================ */
window.CONFIG = {
  // Para onde vão as respostas + lead (POST com JSON).
  // Cole aqui a URL do Google Apps Script (ver README), do Make, Zapier, n8n...
  // Vazio = nada é enviado; fica só salvo no navegador da pessoa (modo teste).
  webhookUrl: "https://script.google.com/macros/s/AKfycbyb4LuKlWlNZP9Z6ShjLCyfBhFnbSIAiFkxW0iMvDk1fSmO25TUzuyAi2Pm9jafC6Uqmw/exec",

  // Opcional: receber também cada evento do funil no mesmo formato (POST JSON).
  eventosUrl: "",

  // Botão "próximo passo" depois do resultado. Troque pela página da oferta.
  ofertaUrl: "#oferta",

  // Botão dentro do bloco da oferta (checkout). Vazio = botão fica como "em breve".
  checkoutUrl: "https://pay.cakto.com.br/3ahw3w8_1418299",
  precoOferta: "R$ 27",

  // Vídeo do mini VSL (URL de embed do YouTube/Vimeo/Panda). Vazio = placeholder.
  videoOfertaUrl: "https://player-vz-4178b429-77f.tv.pandavideo.com.br/embed/?v=e6ba522a-9e8a-4824-9c23-05f049c50ef9&controls=play-large,play,current-time,volume,fullscreen", // link de incorporação (embed) do vídeo
  // A oferta (o que recebe, botão e garantia) só aparece quando o vídeo chega neste segundo. 0 = aparece desde o início.
  ofertaAposSegundos: 45, // 45s = quando o vídeo diz "No Método Merlin você recebe..."
  videoVertical: true, // true = vídeo em pé (9:16) · false = deitado (16:9)

  // Rastreamento (opcional). Preencha só o que usar.
  gtmId: "",        // ex.: "GTM-XXXXXXX"
  metaPixelId: "",  // ex.: "1234567890"

  // Mascote. Se o arquivo não existir, entra o Merlin provisório (assets/merlin.svg).
  // Por onde a cópia do mapa é enviada. O Merlin diz no resultado "uma cópia já foi pro seu WhatsApp".
  // Deixe "" enquanto a automação de envio não estiver ligada de verdade.
  copiaEnviadaPor: "e-mail",
  mascote: "assets/merlin-perfil-v1.png",

  // Aparece no rodapé da imagem do mapa e no texto de compartilhar.
  assinatura: "@merlin",
  urlCompartilhar: "" // vazio = usa o endereço da própria página
};
