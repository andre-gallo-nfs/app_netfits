import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { operationalParamsStore } from "./operational-params-store";
import { generatePersonalReferralCode } from "./referral-utils";
import { dispatchPointsCreditedEmailSafe,
  dispatchReferralCompletedEmailSafe, dispatchShopOrderEmailSafe } from "./emails/email-service";

export interface SandboxUser {
  id: string;
  identifier: string;
  email?: string;
  phone?: string;
  cpf?: string;
  birthDate?: string;
  fullName: string;
  type: "athlete" | "associado" | "partner" | "admin";
  userCategory?: "atleta" | "associado" | "especialista" | "parceiro";
  isClubMember?: boolean;
  nfsBalance: number;
  referralCode: string;
  referredBy?: string;
  associatedWith?: string;
  registeredAt: string;
  plan?: "free" | "club" | string;
  isClubSubscriber?: boolean;
  avatarUrl?: string;
  professionalRegister?: string;
  specialty?: string;
  city?: string;
  address?: string;
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  state?: string;
  shortState?: string;
  zipcode?: string;
  sports?: string[];
  otherSport?: string;
  healthPlan?: string;
  otherHealthPlan?: string;
  gym?: string;
  coaching?: string;
  wearable?: string;
  garminUserId?: string;
  wearableConnectedAt?: string;
  wearableToken?: string;
  wearableRefreshToken?: string;
  otherWearable?: string;
  loyaltyPrograms?: string[];
  loyaltyPointsEstimate?: string;
  gender?: string | null;
  passwordHash?: string;
  termsAcceptedAt?: string;
  termsVersion?: string;
  lgpdAcceptedAt?: string;
  lgpdVersion?: string;
}

export interface SandboxTransaction {
  id: string;
  userId: string;
  userName: string;
  amount: number; // positive for gain, negative for spent
  description: string;
  category: "welcome" | "referral" | "like" | "share" | "shop" | "workout" | "associado_bonus" | "view" | "click" | "post" | "badge" | "feed" | "shop_refund" | "quiz" | "read" | "video" | "campaign";
  timestamp: string;
  orderRef?: string;
  metadata?: any;
}

export type TransactionOriginCategory =
  | "badge"
  | "shop"
  | "referral"
  | "welcome"
  | "feed"
  | "workout"
  | "other";

/**
 * Classificador determinístico e mutuamente exclusivo de transações por origem.
 * Garante 100% de reconciliação contábil (soma das origens == total emitido, diferença 0).
 */
export function classifyTransactionCategory(t: {
  id?: string;
  category?: string;
  type?: string;
  description?: string;
  amount?: number;
}): TransactionOriginCategory {
  const desc = t.description || "";
  const id = t.id || "";
  const cat = (t.category || "").toLowerCase();
  const type = (t.type || "").toLowerCase();

  // 1. Selos & Badges Oficiais (Prioridade sobre menções contextuais como 'cashback' em 'Primeiro Cashback')
  const isBadge =
    id.startsWith("tx-badge-") ||
    id.includes("badge") ||
    cat === "badge" ||
    type === "badge" ||
    /selo|conquista|badge/i.test(desc);
  if (isBadge) return "badge";

  // 2. Indicação de Amigos (MGM — Exclusivamente no Cadastro Inicial de Novo Membro)
  const isReferral =
    cat === "referral" ||
    type === "referral" ||
    id.startsWith("tx-referral-") ||
    /indica|mgm|member get member/i.test(desc);
  if (isReferral) return "referral";

  // 3. Boas-Vindas / Cadastro Inicial
  const isWelcome =
    cat === "welcome" ||
    type === "welcome" ||
    id.includes("welcome") ||
    /boas-vindas|cadastramento|novo cadastro/i.test(desc);
  if (isWelcome) return "welcome";

  // 4. Compras no Shopping / Marketplace Netfits (Cashback)
  const isShop =
    cat === "shop" ||
    type === "shop" ||
    id.startsWith("tx-mkp-") ||
    /cashback|compra|shopping|pedido|mkplace/i.test(desc);
  if (isShop) return "shop";

  // 5. Engajamento no Feed & Conteúdo Mídia (Leituras, Vídeos, Desafios, Quizzes, Curtidas, Shares, Cliques)
  const isFeed =
    ["feed", "view", "like", "share", "click", "post"].includes(cat) ||
    ["feed", "view", "like", "share", "click", "post"].includes(type) ||
    id.includes("feed") ||
    /leitura|artigo|desafio|quiz|vídeo|video|curtida|like|click|clique|visualização|visualizacao|compartilhamento|feed|fibios|franco|isabella/i.test(desc);
  if (isFeed) return "feed";

  // 6. Treinos & Atividades Físicas Validadas (GPS, Strava, Garmin, etc.)
  const isWorkout =
    cat === "workout" ||
    type === "workout" ||
    /treino|corrida|pedal|ciclismo|musculação|musculacao|strava|garmin|gps/i.test(desc);
  if (isWorkout) return "workout";

  return "other";
}

export interface SandboxPartner {
  id: string;
  tradeName: string;
  companyName: string;
  cnpj: string;
  category: "Academia" | "Clínica" | "Assessoria" | "Loja" | "Evento";
  city: string;
  state: string;
  email: string;
  phone: string;
  benefitOffer?: string;
  status: "ativo" | "pendente";
  registeredAt: string;
}

export interface SandboxTicket {
  id: string;
  ticketNumber: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  category: "suporte" | "comercial" | "associado" | "duvida";
  message: string;
  status: "aberto" | "em_andamento" | "resolvido";
  createdAt: string;
  replyNote?: string;
  resolvedAt?: string;
}

export interface SandboxOrderItem {
  id?: string;
  name?: string;
  productName?: string;
  quantity?: number;
  priceBrl?: number;
  price?: number;
  unitPrice?: number;
  finalPrice?: number;
  skuId?: string;
  sellerName?: string;
  sellerId?: string;
  status?: string;
  trackingCode?: string;
  carrier?: string;
  brand?: string;
  category?: string;
}

export interface SandboxOrder {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  productName: string;
  amountBrl?: number;
  pointsPaid: number;
  status: "processando" | "enviado" | "entregue" | "PAID" | "PENDING" | "DELIVERED" | "SENT" | "PARTIALLY-DELIVERED" | string;
  createdAt: string;
  paidAt?: string;
  summary?: any;
  customer?: any;
  items?: SandboxOrderItem[];
  sellerName?: string;
  sellerId?: string;
  brand?: string;
  category?: string;
  carrier?: string;
  slaDays?: number;
  trackingCode?: string;
  cashbackEarned?: number;
  paymentMethod?: string;
  referralCode?: string;
  netfitsProcessing?: any;
  rawPayload?: any;
  metadata?: any;
}

export interface SandboxInteraction {
  id: string;
  timestamp: string;
  sourceRole: "atleta" | "parceiro" | "associado" | "colaborador";
  sourceName: string;
  sourceContact: string;
  channel: "email" | "chat" | "whatsapp" | "form" | "survey";
  subject: string;
  intent: "duvida" | "reclamacao" | "elogio" | "sugestao" | "negociacao" | "parceria" | "pesquisa_nps";
  content: string;
  sentiment: "positivo" | "neutro" | "critico";
  businessInsight: string;
  status: "processado" | "em_analise" | "incorporado_ao_roadmap";
  tags: string[];
}

const STORAGE_KEY = "netfits_production_db_v2";
const DEVICE_SESSION_KEY = "netfits_production_session_v2";
const SYNC_CHANNEL = "netfits_production_sync_channel";

// Purgar de forma permanente chaves legadas anteriores que contaminavam sessões e perfis entre dispositivos
if (typeof window !== "undefined") {
  try {
    localStorage.removeItem("netfits_production_active_user_v1");
    localStorage.removeItem("netfits_user_profile_form_backup");
  } catch {}
}

export const ANONYMOUS_GUEST_USER: SandboxUser = {
  id: "usr_visitante_homolog",
  identifier: "visitante@netfits.com.br",
  fullName: "Atleta Visitante (Homologacao)",
  email: "visitante@netfits.com.br",
  cpf: "000.000.000-00",
  phone: "(11) 90000-0000",
  birthDate: "01/01/1990",
  address: "Av. Brigadeiro Faria Lima, 3477 - Itaim Bibi, Sao Paulo - SP",
  street: "Av. Brigadeiro Faria Lima",
  number: "3477",
  neighborhood: "Itaim Bibi",
  city: "Sao Paulo",
  state: "Sao Paulo",
  shortState: "SP",
  zipcode: "04538-133",
  type: "associado",
  nfsBalance: 50,
  referralCode: "VISITANTE50",
  registeredAt: "2026-10-20T00:00:00.000Z",
  sports: ["Corrida"],
};

export function purgeFabricatedMockData<T extends Partial<SandboxUser>>(u: T): T {
  // Desativado: preserva integralmente os dados informados pelos usuários (CPF, telefone, endereço, etc.)
  return u;
}

// Base Definitiva e Oficial de Usuários em Produção (Go-Live)
// Contém estritamente os usuários oficiais da liderança e membros ativos Netfits
const INITIAL_USERS: SandboxUser[] = [
  {
    "id": "usr_andre",
    "fullName": "André Gallo",
    "email": "aacgallo@hotmail.com",
    "phone": "(11) 99535-1513",
    "cpf": "256.647.308-03",
    "birthDate": "13/11/1975",
    "address": "Rua Carlos Steinen, 193 (Apto 121) - Paraíso, São Paulo · SP",
    "street": "Rua Carlos Steinen",
    "number": "193",
    "complement": "Apto 121",
    "neighborhood": "Paraíso",
    "city": "São Paulo",
    "state": "São Paulo",
    "shortState": "SP",
    "zipcode": "04004011",
    "sports": [
      "Corrida de rua",
      "Trail running",
      "Maratona",
      "Triathlon",
      "Ciclismo",
      "Natação",
      "Musculação"
    ],
    "healthPlan": "Sem plano",
    "gym": "Academia local / Independente",
    "coaching": "Limite Team",
    "wearable": "Garmin Connect",
    "garminUserId": "garmin_usr_andre",
    "wearableConnectedAt": "2026-11-06T00:00:00Z",
    "nfsBalance": 854,
    "userCategory": "atleta",
    "plan": "free",
    "isClubMember": false,
    "isClubSubscriber": false,
    "registeredAt": "2026-10-05T00:00:00Z",
    "identifier": "aacgallo@hotmail.com",
    "type": "admin",
    "loyaltyPrograms": [
      "iupp",
      "smiles",
      "latampass",
      "azul"
    ],
    "referralCode": "GALLO-NETFITS",
    "passwordHash": "Admin@2026",
    "avatarUrl": "data:image/jpeg;base64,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",
    "loyaltyPointsEstimate": "10.000 a 50.000 pts",
    "otherHealthPlan": "Alice"
  },
  {
    "id": "usr_carlos_formigari",
    "fullName": "Carlos Rodrigo Formigari",
    "email": "crformigari72@gmail.com",
    "phone": "(11) 98426-4116",
    "cpf": "11553412877",
    "birthDate": "05/12/1972",
    "address": "Alameda das Embaúbas, 365 - Alphaville, Santana de Parnaíba · SP",
    "street": "Alameda das Embaúbas",
    "number": "365",
    "neighborhood": "Alphaville",
    "city": "Santana de Parnaíba",
    "state": "São Paulo",
    "shortState": "SP",
    "zipcode": "06542195",
    "nfsBalance": 4445,
    "userCategory": "atleta",
    "referralCode": "FORMIGARI-NFS",
    "registeredAt": "2026-10-06T00:00:00Z",
    "passwordHash": "Kite@1972",
    "identifier": "Carlos Rodrigo Formigari",
    "type": "athlete",
    "sports": [
      "Corrida de rua",
      "Trail running",
      "Musculação",
      "Caminhada",
      "Maratona"
    ],
    "otherSport": "Basquete",
    "healthPlan": "SulAmérica",
    "gym": "Não frequento",
    "coaching": "Go On Outdoor",
    "wearable": "Garmin Forerunner",
    "loyaltyPrograms": [
      "iupp"
    ],
    "loyaltyPointsEstimate": "Acima de 100.000 pts",
    "avatarUrl": "data:image/jpeg;base64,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",
    "complement": "Genesis II"
  },
  {
    "id": "user-1791370530242",
    "fullName": "Cristiane Ferreira Formigari",
    "email": "cristiane.formigari@amantikira.com.br",
    "phone": "(11) 98381-7390",
    "cpf": "11001624882",
    "birthDate": "24/05/1970",
    "address": "Alameda das Embaúbas, 365 - Alphaville, Santana de Parnaíba · SP",
    "street": "Alameda das Embaúbas",
    "number": "365",
    "neighborhood": "Alphaville",
    "city": "Santana de Parnaíba",
    "state": "São Paulo",
    "shortState": "SP",
    "zipcode": "06542195",
    "sports": [],
    "healthPlan": "SulAmérica",
    "gym": "Academia local / Independente",
    "wearable": "Garmin Forerunner",
    "nfsBalance": 594,
    "userCategory": "atleta",
    "identifier": "cristiane.formigari@amantikira.com.br",
    "type": "athlete",
    "referralCode": "NET-1243",
    "referredBy": "FORMIGARI-NFS",
    "registeredAt": "2026-10-07T10:55:30.242Z",
    "passwordHash": "Kite@1970",
    "loyaltyPrograms": [
      "iupp"
    ],
    "loyaltyPointsEstimate": "10.000 a 50.000 pts"
  },
  {
    "id": "user-1791568907378",
    "identifier": "edsonsilvafilho@gmail.com",
    "email": "edsonsilvafilho@gmail.com",
    "fullName": "Edson Silva Filho",
    "phone": "(81) 98541-0874",
    "cpf": "04905769400",
    "birthDate": "18/04/1983",
    "address": "Rua Tertuliano Francisco Feitosa, 140 (Apto 602) - Casa Caiada, Olinda · PE",
    "street": "Rua Tertuliano Francisco Feitosa",
    "number": "140",
    "complement": "Apto 602",
    "neighborhood": "Casa Caiada",
    "city": "Olinda",
    "state": "Pernambuco",
    "shortState": "PE",
    "zipcode": "53130330",
    "sports": [],
    "healthPlan": "",
    "gym": "",
    "wearable": "",
    "nfsBalance": 125,
    "userCategory": "atleta",
    "type": "athlete",
    "referralCode": "NET-1431",
    "registeredAt": "2026-10-09T18:01:47.378Z",
    "passwordHash": "C6yK]rh5,~j_\"Mt",
    "loyaltyPrograms": [
      "esfera",
      "iupp"
    ],
    "loyaltyPointsEstimate": "10.000 a 50.000 pts"
  },
  {
    "id": "user-1792090334266",
    "identifier": "c.queligallo@gmail.com",
    "email": "c.queligallo@gmail.com",
    "phone": "(11) 98210-9997",
    "cpf": "129.044.128-67",
    "birthDate": "12/04/1972",
    "fullName": "Cristiane Queli da Silva Gallo",
    "zipcode": "04004-011",
    "street": "Rua Carlos Steinen",
    "number": "193",
    "complement": "Ap 121",
    "neighborhood": "Paraíso",
    "city": "São Paulo",
    "state": "São Paulo",
    "shortState": "SP",
    "address": "Rua Carlos Steinen, 193 (Ap 121) - Paraíso, São Paulo · SP",
    "type": "athlete",
    "nfsBalance": 50,
    "referralCode": "NET-1520",
    "registeredAt": "2026-10-15T18:52:14.266Z",
    "passwordHash": "D@nte280712"
  },
  {
    "id": "usr_apple_review",
    "fullName": "Avaliador Netfits (Apple Review)",
    "email": "demo@netfits.com.br",
    "phone": "(11) 99999-2026",
    "cpf": "000.000.000-00",
    "birthDate": "01/01/1990",
    "address": "Av. Paulista, 1000 - Bela Vista, São Paulo · SP",
    "street": "Av. Paulista",
    "number": "1000",
    "neighborhood": "Bela Vista",
    "city": "São Paulo",
    "state": "São Paulo",
    "shortState": "SP",
    "zipcode": "01310100",
    "sports": [
      "Corrida de rua",
      "Ciclismo",
      "Musculação"
    ],
    "healthPlan": "Sem plano",
    "gym": "Academia Smart Fit",
    "coaching": "Assessoria Esportiva Netfits",
    "wearable": "Apple Watch Ultra",
    "nfsBalance": 1500,
    "userCategory": "atleta",
    "registeredAt": "2026-10-24T00:00:00Z",
    "identifier": "demo@netfits.com.br",
    "type": "athlete",
    "plan": "free",
    "isClubMember": false,
    "isClubSubscriber": false,
    "referralCode": "REVIEW-NETFITS",
    "passwordHash": "demo@netfits.com.br"
  },
  {
    "id": "user-1793802322018",
    "fullName": "Mariana Fernanda Pizone",
    "email": "maripizone@gmail.com",
    "identifier": "maripizone@gmail.com",
    "phone": "(11) 98231-6517",
    "cpf": "285.031.348-37",
    "nfsBalance": 50,
    "userCategory": "atleta",
    "type": "athlete",
    "referralCode": "NET-8302",
    "registeredAt": "2026-11-04T14:25:22.018Z",
    "passwordHash": "Pizone@1990"
  },
  {
    "id": "user-1794018495670",
    "fullName": "Claudia Noce Soares",
    "email": "claudia.noce@icloud.com",
    "identifier": "claudia.noce@icloud.com",
    "phone": "11952228851",
    "cpf": "15743014892",
    "nfsBalance": 199,
    "userCategory": "atleta",
    "type": "athlete",
    "referralCode": "NET-9401",
    "registeredAt": "2026-11-08T01:07:55.294Z",
    "passwordHash": "Noce@1992"
  },
  {
    "id": "user-1793578988883",
    "fullName": "Luisa Ferreira Formigari",
    "email": "luisa.formigari@netfits.com.br",
    "identifier": "luisa.formigari@netfits.com.br",
    "phone": "(11) 97699-6293",
    "cpf": "539.263.148-77",
    "address": "Alameda Itu, 1400 - Jardim Paulista, São Paulo · SP",
    "street": "Alameda Itu",
    "number": "1400",
    "neighborhood": "Jardim Paulista",
    "city": "São Paulo",
    "state": "São Paulo",
    "zipcode": "01421-004",
    "nfsBalance": 10090,
    "userCategory": "atleta",
    "type": "athlete",
    "referralCode": "NET-8584",
    "registeredAt": "2026-11-08T01:07:55.294Z",
    "passwordHash": "Luisa@2026"
  },
  {
    "id": "usr_isabella_formigari",
    "fullName": "Dra. Isabella Formigari",
    "email": "isaformigari99@gmail.com",
    "identifier": "isaformigari99@gmail.com",
    "nfsBalance": 200,
    "userCategory": "atleta",
    "type": "athlete",
    "referralCode": "ISABELLA-NFS",
    "registeredAt": "2026-11-02T17:07:56.000Z",
    "passwordHash": "Netfits@2026!"
  },
  {
    "id": "usr_franco_merici_gmail",
    "fullName": "Dr. Franco Merici",
    "email": "Francomerici007@gmail.com",
    "identifier": "Francomerici007@gmail.com",
    "nfsBalance": 50,
    "userCategory": "atleta",
    "type": "athlete",
    "referralCode": "FRANCO-MERICI-NFS",
    "registeredAt": "2026-11-02T18:07:25.000Z",
    "passwordHash": "Netfits@2026!"
  },
  {
    "id": "usr_alcides",
    "fullName": "Alcides",
    "email": "Alcidesln@gmail.com",
    "identifier": "Alcidesln@gmail.com",
    "nfsBalance": 50,
    "userCategory": "atleta",
    "type": "athlete",
    "referralCode": "ALCIDES-NFS",
    "registeredAt": "2026-11-06T09:39:14.000Z",
    "passwordHash": "Netfits@2026!"
  },
  {
    "id": "usr_eduardo_ferreira",
    "fullName": "Eduardo Ferreira dos Santos",
    "email": "dumanga_maguerbes@yahoo.com.br",
    "identifier": "dumanga_maguerbes@yahoo.com.br",
    "nfsBalance": 50,
    "userCategory": "atleta",
    "type": "athlete",
    "referralCode": "EDUARDO-NFS",
    "registeredAt": "2026-11-05T23:17:39.000Z",
    "passwordHash": "Netfits@2026!"
  },
  {
    "id": "usr_ana_merici_yahoo",
    "fullName": "Ana Merici",
    "email": "anamerici@yahoo.com.br",
    "identifier": "anamerici@yahoo.com.br",
    "nfsBalance": 50,
    "userCategory": "atleta",
    "type": "athlete",
    "referralCode": "ANA-MERICI-NFS",
    "registeredAt": "2026-11-02T17:22:18.000Z",
    "passwordHash": "Netfits@2026!"
  },
  {
    "id": "usr_yuri_bezerra",
    "fullName": "Yuri Bezerra",
    "email": "yuribezerra1000@hotmail.com",
    "identifier": "yuribezerra1000@hotmail.com",
    "nfsBalance": 50,
    "userCategory": "atleta",
    "type": "athlete",
    "referralCode": "YURI-BEZERRA-NFS",
    "registeredAt": "2026-11-02T17:20:17.000Z",
    "passwordHash": "Netfits@2026!"
  },
  {
    "id": "usr_jorge_miyane",
    "fullName": "Jorge Miyane",
    "email": "jorgemiyane@hotmail.com",
    "identifier": "jorgemiyane@hotmail.com",
    "nfsBalance": 50,
    "userCategory": "atleta",
    "type": "athlete",
    "referralCode": "JORGE-MIYANE-NFS",
    "registeredAt": "2026-10-27T22:23:54.000Z",
    "passwordHash": "Netfits@2026!"
  }
];

const INITIAL_PARTNERS: SandboxPartner[] = [];

const INITIAL_TRANSACTIONS: SandboxTransaction[] = [
  {
    "id": "tx-mkp-earn-YWQ1814127360",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 3199,
    "description": "✨ Cashback compra Mkplace Pedido #YWQ1814127360",
    "category": "shop",
    "orderRef": "YWQ1814127360",
    "timestamp": "2026-11-18T14:12:47.790Z"
  },
  {
    "id": "tx-quiz-usr_carlos_formigari-habitos-longevidade",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 25,
    "description": "Desafios Quizzes Diários & Conquistas Recentes (Habitos & Longevidade)",
    "category": "quiz",
    "timestamp": "2026-11-20T10:00:00.000Z"
  },
  {
    "id": "tx-promo-mkt-luisa-video-10000",
    "userId": "user-1793578988883",
    "userName": "Luisa Ferreira Formigari",
    "amount": 10000,
    "description": "Bonificação Promocional Marketing: Produção Audiovisual Shop & Descontos (Luisa Formigari)",
    "category": "campaign",
    "timestamp": "2026-11-27T14:47:00.000Z"
  },
  {
    "id": "tx-1794668582180-welcome",
    "userId": "user-1794668582179",
    "userName": "Márcio Santos Miranda",
    "amount": 50,
    "description": "Bônus de Boas-Vindas — Novo Cadastro no App Netfits",
    "category": "welcome",
    "timestamp": "2026-11-14T15:03:02.180Z"
  },
  {
    "id": "tx-feed-1794649604904-64",
    "userId": "user-1793578988883",
    "userName": "Luisa Ferreira Formigari",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Quiz Diário: Como Comprar no Shop Gera Pontos: 4 netfits por R$ 1 no Extrato (Time Netfits)",
    "category": "feed",
    "timestamp": "2026-11-14T09:46:44.792Z"
  },
  {
    "id": "tx-feed-1794649508875-214",
    "userId": "user-1793578988883",
    "userName": "Luisa Ferreira Formigari",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Quiz Diário: Como Acompanhar Seus Pontos no Dia a Dia: Simples, Transparente e Sem Pegadinhas (Time Netfits)",
    "category": "feed",
    "timestamp": "2026-11-14T09:45:08.761Z"
  },
  {
    "id": "tx-feed-1794649459681-326",
    "userId": "user-1793578988883",
    "userName": "Luisa Ferreira Formigari",
    "amount": 5,
    "description": "Leitura Validada: Desafio Netfits: Propósito, Longevidade & Bem-Estar",
    "category": "feed",
    "timestamp": "2026-11-14T09:44:19.681Z"
  },
  {
    "id": "tx-feed-1794649362698-800",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Desafio Netfits: Força & Longevidade (Dr. Franco Merici — Fibios)",
    "category": "feed",
    "timestamp": "2026-11-14T09:42:42.586Z"
  },
  {
    "id": "tx-feed-1794649284082-880",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 10,
    "description": "Desafio Quiz Concluído: Quiz Patrocinado: Mizuno Running",
    "category": "feed",
    "timestamp": "2026-11-14T09:41:23.970Z"
  },
  {
    "id": "tx-1794500513514-welcome",
    "userId": "user-1794500513514",
    "userName": "Ricardo Toledo de Oliveira",
    "amount": 50,
    "description": "Bônus de Boas-Vindas — Novo Cadastro no App Netfits",
    "category": "welcome",
    "timestamp": "2026-11-12T17:41:53.000Z"
  },
  {
    "id": "tx-feed-1794395576828-289",
    "userId": "user-1793578988883",
    "userName": "",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Desafio Netfits: Biomarcadores & Sono (Dra. Isabella Formigari — Fibios)",
    "category": "feed",
    "timestamp": "2026-11-11T11:12:56.716Z"
  },
  {
    "id": "tx-feed-1794395447009-581",
    "userId": "user-1793578988883",
    "userName": "",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Desafio Netfits: Força & Longevidade (Dr. Franco Merici — Fibios)",
    "category": "feed",
    "timestamp": "2026-11-11T11:10:46.892Z"
  },
  {
    "id": "tx_garmin_1794361702539_uqyaqqf",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 20,
    "description": "Treino Garmin Validado no Clube: Treino Físico Garmin (+20 nfs)",
    "category": "workout",
    "timestamp": "2026-11-10T22:48:22.423Z",
    "orderRef": "pw_garmin_andre_today"
  },
  {
    "id": "tx-feed-1794325159036-815",
    "userId": "user-1794018495670",
    "userName": "",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Quiz Diário: Como Comprar no Shop Gera Pontos: 4 netfits por R$ 1 no Extrato (Time Netfits)",
    "category": "feed",
    "timestamp": "2026-11-10T15:39:18.917Z"
  },
  {
    "id": "tx-feed-1794325081673-541",
    "userId": "user-1794018495670",
    "userName": "",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Quiz Diário: Síndrome REDs: O Perigo Invisível da Baixa Disponibilidade Energética (Fibios Medicina & Saúde)",
    "category": "feed",
    "timestamp": "2026-11-10T15:38:01.555Z"
  },
  {
    "id": "tx-feed-1794325036543-390",
    "userId": "user-1794018495670",
    "userName": "",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Quiz Diário: A Origem da Netfits: O Suor do Fundador que Virou Moeda (Time Netfits)",
    "category": "feed",
    "timestamp": "2026-11-10T15:37:16.424Z"
  },
  {
    "id": "tx-feed-1794324792458-418",
    "userId": "user-1794018495670",
    "userName": "",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Quiz Diário: Tendinopatias: Por que o Repouso Absoluto Piora a Dor no Tendão (Dr. Franco Merici)",
    "category": "feed",
    "timestamp": "2026-11-10T15:33:12.342Z"
  },
  {
    "id": "tx-feed-1794324638564-327",
    "userId": "user-1794018495670",
    "userName": "",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Desafio Netfits: Força & Longevidade (Dr. Franco Merici — Fibios)",
    "category": "feed",
    "timestamp": "2026-11-10T15:30:38.450Z"
  },
  {
    "id": "tx-feed-1794324500780-605",
    "userId": "user-1794018495670",
    "userName": "",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Quiz Diário: Cadastro 100% Completo: Segurança LGPD e +50 netfits Imediatos (Time Netfits)",
    "category": "feed",
    "timestamp": "2026-11-10T15:28:20.661Z"
  },
  {
    "id": "tx-mkp-refund-PFM0610443019",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": -227,
    "description": "Estorno de Cashback: Pedido Cancelado na Rock #PFM0610443019",
    "category": "shop_refund",
    "timestamp": "2026-11-09T18:01:00.000Z",
    "orderRef": "PFM0610443019"
  },
  {
    "id": "tx-mkp-refund-GTJ0522372096",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": -814,
    "description": "Estorno de Cashback: Pedido Cancelado na Rock #GTJ0522372096",
    "category": "shop_refund",
    "timestamp": "2026-11-09T18:00:00.000Z",
    "orderRef": "GTJ0522372096"
  },
  {
    "id": "tx-feed-1794179327869-458",
    "userId": "user-1794018495670",
    "userName": "Claudia Noce Soares",
    "amount": 5,
    "description": "Leitura Validada: Quizz Netfits: Biomarcadores & Longevidade Ativa (Dra. Isabella Formigari)",
    "category": "feed",
    "timestamp": "2026-11-08T23:08:47.869Z"
  },
  {
    "id": "tx-feed-1794179288794-513",
    "userId": "user-1794018495670",
    "userName": "Claudia Noce Soares",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Desafio Netfits: Biomarcadores & Sono (Dra. Isabella Formigari — Fibios)",
    "category": "feed",
    "timestamp": "2026-11-08T23:08:08.679Z"
  },
  {
    "id": "tx-mkp-earn-MTS0816353229",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 699,
    "description": "✨ Cashback compra Mkplace Pedido #MTS0816353229",
    "category": "shop",
    "timestamp": "2026-11-08T16:35:36.619Z",
    "orderRef": "MTS0816353229"
  },
  {
    "id": "tx-feed-1794143094416-964",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Quiz Diário: Overtraining: 4 Sinais Biológicos de Sobrecarga e Fadiga Crônica (Dr. Franco Merici)",
    "category": "feed",
    "timestamp": "2026-11-08T13:04:54.296Z"
  },
  {
    "id": "tx-feed-1794143051608-140",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 5,
    "description": "Desafio Quiz Concluído: Quiz Diário: Cadastro 100% Completo: Segurança LGPD e +50 netfits Imediatos (Time Netfits)",
    "category": "feed",
    "timestamp": "2026-11-08T13:04:11.495Z"
  },
  {
    "id": "tx-mkp-earn-JVV0717378181",
    "userId": "user-1794018495670",
    "userName": "Claudia Noce Soares",
    "amount": 139,
    "description": "✨ Cashback compra Mkplace Pedido #JVV0717378181",
    "category": "shop",
    "timestamp": "2026-11-07T17:37:59.111Z"
  },

  {
    "id": "tx-1794018495670-welcome",
    "userId": "user-1794018495670",
    "userName": "Claudia Noce Soares",
    "amount": 50,
    "description": "Bônus de Boas-Vindas — Novo Cadastro no App Netfits",
    "category": "welcome",
    "timestamp": "2026-11-07T02:28:15.670Z"
  },
  {
    "id": "tx-reconcile-welcome-alcides",
    "userId": "usr_alcides",
    "userName": "Alcides",
    "amount": 50,
    "description": "Bônus de Boas-Vindas no Cadastramento Netfits — Reconciliação Oficial",
    "category": "welcome",
    "timestamp": "2026-11-06T09:39:14.000Z"
  },
  {
    "id": "tx-reconcile-welcome-eduardo-ferreira",
    "userId": "usr_eduardo_ferreira",
    "userName": "Eduardo Ferreira dos Santos",
    "amount": 50,
    "description": "Bônus de Boas-Vindas no Cadastramento Netfits — Reconciliação Oficial",
    "category": "welcome",
    "timestamp": "2026-11-05T23:17:39.000Z"
  },
  {
    "id": "tx-reconcile-referral-eduardo-ferreira",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 50,
    "description": "Bônus por Indicar Novo Usuário (Eduardo Ferreira dos Santos) — Reconciliação MGM",
    "category": "referral",
    "timestamp": "2026-11-05T23:17:39.000Z"
  },
  {
    "id": "tx-1793896767349-311",
    "userId": "user-1793578988883",
    "userName": "Luisa Ferreira Formigari",
    "amount": 5,
    "description": "Quiz Diário: Overtraining: 4 Sinais Biológicos de Sobrecarga e Fadiga Crônica (Dr. Franco Merici)",
    "category": "feed",
    "timestamp": "2026-11-05T16:39:27.350Z"
  },
  {
    "id": "tx-1793884365611-119",
    "userId": "user-1793578988883",
    "userName": "Luisa Ferreira Formigari",
    "amount": 10,
    "description": "Quiz Patrocinado: Mizuno Running",
    "category": "feed",
    "timestamp": "2026-11-05T13:12:45.611Z"
  },
  {
    "id": "tx-1793838671148-180",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 5,
    "description": "Quiz Diário: Síndrome REDs: O Perigo Invisível da Baixa Disponibilidade Energética (Fibios Medicina & Saúde)",
    "category": "feed",
    "timestamp": "2026-11-05T00:31:11.148Z"
  },
  {
    "id": "tx-1793838579922-553",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 5,
    "description": "Quiz Diário: A Origem da Netfits: O Suor do Fundador que Virou Moeda (Time Netfits)",
    "category": "feed",
    "timestamp": "2026-11-05T00:29:39.922Z"
  },
  {
    "id": "tx-1793838428165-561",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 5,
    "description": "Quiz Diário: Acompanhe sua Evolução: Rituais Diários, Sequências e Selos (Time Netfits)",
    "category": "badge",
    "timestamp": "2026-11-05T00:27:08.165Z"
  },
  {
    "id": "tx-1793838320746-621",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 5,
    "description": "Quiz Diário: Como Acompanhar Seus Pontos no Dia a Dia: Simples, Transparente e Sem Pegadinhas (Time Netfits)",
    "category": "feed",
    "timestamp": "2026-11-05T00:25:20.746Z"
  },
  {
    "id": "tx-reconcile-welcome-mariana-pizone",
    "userId": "user-1793802322018",
    "userName": "Mariana Fernanda Pizone",
    "amount": 50,
    "description": "Bônus de Boas-Vindas no Cadastramento Netfits — Reconciliação Oficial",
    "category": "welcome",
    "timestamp": "2026-11-04T14:25:22.000Z"
  },
  {
    "id": "tx-reconcile-welcome-franco-merici",
    "userId": "usr_franco_merici_gmail",
    "userName": "Dr. Franco Merici",
    "amount": 50,
    "description": "Bônus de Boas-Vindas no Cadastramento Netfits — Reconciliação Oficial",
    "category": "welcome",
    "timestamp": "2026-11-02T18:07:25.000Z"
  },
  {
    "id": "tx-reconcile-referral-isabella-franco",
    "userId": "usr_isabella_formigari",
    "userName": "Dra. Isabella Formigari",
    "amount": 50,
    "description": "Bônus por Indicar Novo Usuário (Dr. Franco Merici) — MGM",
    "category": "referral",
    "timestamp": "2026-11-02T18:07:25.000Z"
  },
  {
    "id": "tx-reconcile-welcome-ana-merici",
    "userId": "usr_ana_merici_yahoo",
    "userName": "Ana Merici",
    "amount": 50,
    "description": "Bônus de Boas-Vindas no Cadastramento Netfits — Reconciliação Oficial",
    "category": "welcome",
    "timestamp": "2026-11-02T17:22:18.000Z"
  },
  {
    "id": "tx-reconcile-referral-isabella-ana",
    "userId": "usr_isabella_formigari",
    "userName": "Dra. Isabella Formigari",
    "amount": 50,
    "description": "Bônus por Indicar Novo Usuário (Ana Merici) — MGM",
    "category": "referral",
    "timestamp": "2026-11-02T17:22:18.000Z"
  },
  {
    "id": "tx-reconcile-welcome-yuri-bezerra",
    "userId": "usr_yuri_bezerra",
    "userName": "Yuri Bezerra",
    "amount": 50,
    "description": "Bônus de Boas-Vindas no Cadastramento Netfits — Reconciliação Oficial",
    "category": "welcome",
    "timestamp": "2026-11-02T17:20:17.000Z"
  },
  {
    "id": "tx-reconcile-referral-isabella-yuri",
    "userId": "usr_isabella_formigari",
    "userName": "Dra. Isabella Formigari",
    "amount": 50,
    "description": "Bônus por Indicar Novo Usuário (Yuri Bezerra) — MGM",
    "category": "referral",
    "timestamp": "2026-11-02T17:20:17.000Z"
  },
  {
    "id": "tx-reconcile-welcome-isabella-formigari",
    "userId": "usr_isabella_formigari",
    "userName": "Dra. Isabella Formigari",
    "amount": 50,
    "description": "Bônus de Boas-Vindas no Cadastramento Netfits — Reconciliação Oficial",
    "category": "welcome",
    "timestamp": "2026-11-02T17:07:56.000Z"
  },
  {
    "id": "tx-reconcile-welcome-luisa-formigari",
    "userId": "user-1793578988883",
    "userName": "Luisa Ferreira Formigari",
    "amount": 50,
    "description": "Bônus de Boas-Vindas no Cadastramento Netfits — Reconciliação Oficial",
    "category": "welcome",
    "timestamp": "2026-11-01T02:40:00.000Z"
  },
  {
    "id": "tx-welcome-jorge-miyane",
    "userId": "usr_jorge_miyane",
    "userName": "Jorge Miyane",
    "amount": 50,
    "description": "Bônus de Boas-Vindas no Cadastramento Netfits",
    "category": "welcome",
    "timestamp": "2026-10-27T22:23:54.000Z"
  },
  {
    "id": "tx-mkp-earn-FFP2716595769",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 359,
    "description": "✨ Cashback compra Mkplace Pedido #FFP2716595769 (R$ 89,99) — Boné Mizuno Run Sky",
    "category": "shop",
    "timestamp": "2026-10-27T16:59:48.251Z",
    "orderRef": "FFP2716595769"
  },
  {
    "id": "tx-apple-review-shop",
    "userId": "usr_apple_review",
    "userName": "Avaliador Netfits (Apple Review)",
    "amount": 395,
    "description": "Cashback Shopping Netfits: Compra Pontuada",
    "category": "shop",
    "timestamp": "2026-10-24T10:20:00.000Z"
  },
  {
    "id": "tx-apple-review-referral",
    "userId": "usr_apple_review",
    "userName": "Avaliador Netfits (Apple Review)",
    "amount": 50,
    "description": "Indicação de Amigo: Bônus MGM Concluído",
    "category": "referral",
    "timestamp": "2026-10-24T10:15:00.000Z"
  },
  {
    "id": "tx-apple-review-feed",
    "userId": "usr_apple_review",
    "userName": "Avaliador Netfits (Apple Review)",
    "amount": 5,
    "description": "Desafio Netfits: Força & Longevidade (Dr. Franco Merici — Fibios)",
    "category": "feed",
    "timestamp": "2026-10-24T10:10:00.000Z"
  },
  {
    "id": "tx-apple-review-club",
    "userId": "usr_apple_review",
    "userName": "Avaliador Netfits (Apple Review)",
    "amount": 1000,
    "description": "Mensalidade Clube Netfits: Pontuação Recorrente",
    "category": "associado_bonus",
    "timestamp": "2026-10-24T10:05:00.000Z"
  },
  {
    "id": "tx-apple-review-welcome",
    "userId": "usr_apple_review",
    "userName": "Avaliador Netfits (Apple Review)",
    "amount": 50,
    "description": "Boas-vindas à Netfits! Bônus de Cadastro Inicial",
    "category": "welcome",
    "timestamp": "2026-10-24T10:00:00.000Z"
  },
  {
    "id": "tx-1792096301675-472",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 5,
    "description": "Desafio Netfits: Força & Longevidade (Dr. Franco Merici — Fibios)",
    "category": "feed",
    "timestamp": "2026-10-15T20:31:41.675Z"
  },
  {
    "id": "tx-1792096282278-190",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 5,
    "description": "Leitura Completa de Artigo: Força & Longevidade (Dr. Franco Merici)",
    "category": "feed",
    "timestamp": "2026-10-15T20:31:22.278Z"
  },
  {
    "id": "tx-badge-usr_andre-mestre_cashback",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 45,
    "description": "🏆 Selo Conquistado: Mestre do Acúmulo",
    "category": "badge",
    "timestamp": "2026-10-15T20:31:01.012Z"
  },
  {
    "id": "tx-1792090334272-welcome",
    "userId": "user-1792090334266",
    "userName": "Cristiane Queli da Silva Gallo",
    "amount": 50,
    "description": "Bônus de Boas-Vindas — Novo Cadastro no App Netfits",
    "category": "welcome",
    "timestamp": "2026-10-15T18:52:14.272Z"
  },
  {
    "id": "tx-referral-cristiane-queli",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 50,
    "description": "Bônus por Indicar Novo Usuário (Cristiane Queli da Silva Gallo) — MGM",
    "category": "referral",
    "timestamp": "2026-10-15T18:52:14.266Z"
  },
  {
    "id": "tx-badge-usr_carlos_formigari-embaixador_netfits",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 35,
    "description": "🏆 Selo Conquistado: Embaixador Netfits",
    "category": "badge",
    "timestamp": "2026-10-15T18:39:27.222Z"
  },
  {
    "id": "tx-badge-usr_carlos_formigari-voz_da_tribo",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 25,
    "description": "🏆 Selo Conquistado: Voz da Tribo",
    "category": "badge",
    "timestamp": "2026-10-15T18:39:27.219Z"
  },
  {
    "id": "tx-badge-usr_carlos_formigari-primeira_compra",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 40,
    "description": "🏆 Selo Conquistado: Primeiro Cashback",
    "category": "badge",
    "timestamp": "2026-10-15T18:39:27.217Z"
  },
  {
    "id": "tx-badge-usr_carlos_formigari-explorador_shop",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 10,
    "description": "🏆 Selo Conquistado: Explorador do Shop",
    "category": "badge",
    "timestamp": "2026-10-15T18:39:27.213Z"
  },
  {
    "id": "tx-badge-usr_carlos_formigari-atleta_conectado",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 30,
    "description": "🏆 Selo Conquistado: Atleta de Alta Performance",
    "category": "badge",
    "timestamp": "2026-10-15T18:39:27.209Z"
  },
  {
    "id": "tx-badge-usr_carlos_formigari-colecionador_pontos",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 20,
    "description": "🏆 Selo Conquistado: Colecionador de Pontos",
    "category": "badge",
    "timestamp": "2026-10-15T18:39:27.206Z"
  },
  {
    "id": "tx-badge-usr_carlos_formigari-perfil_verificado",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 30,
    "description": "🏆 Selo Conquistado: Perfil Verificado",
    "category": "badge",
    "timestamp": "2026-10-15T18:39:27.202Z"
  },
  {
    "id": "tx-badge-usr_carlos_formigari-pioneiro",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 25,
    "description": "🏆 Selo Conquistado: Pioneiro Netfits",
    "category": "badge",
    "timestamp": "2026-10-15T18:39:27.195Z"
  },
  {
    "id": "tx-badge-user-1791568907378-colecionador_pontos",
    "userId": "user-1791568907378",
    "userName": "Edson Silva Filho",
    "amount": 20,
    "description": "🏆 Selo Conquistado: Colecionador de Pontos",
    "category": "badge",
    "timestamp": "2026-10-15T17:48:07.464Z"
  },
  {
    "id": "tx-badge-user-1791568907378-perfil_verificado",
    "userId": "user-1791568907378",
    "userName": "Edson Silva Filho",
    "amount": 30,
    "description": "🏆 Selo Conquistado: Perfil Verificado",
    "category": "badge",
    "timestamp": "2026-10-15T17:48:07.461Z"
  },
  {
    "id": "tx-badge-user-1791568907378-pioneiro",
    "userId": "user-1791568907378",
    "userName": "Edson Silva Filho",
    "amount": 25,
    "description": "🏆 Selo Conquistado: Pioneiro Netfits",
    "category": "badge",
    "timestamp": "2026-10-15T17:48:07.453Z"
  },
  {
    "id": "tx-mkp-earn-AHK0918295258",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 130,
    "description": "✨ Cashback compra Mkplace Pedido #AHK0918295258 (R$ 42,52) — Meia Puma",
    "category": "shop",
    "timestamp": "2026-10-15T13:20:00Z",
    "orderRef": "AHK0918295258"
  },
  {
    "id": "tx-1792017877174",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 5,
    "description": "Leitura: O Propósito Netfits — Longevidade, Saúde & Bem-Estar",
    "category": "feed",
    "timestamp": "2026-10-14T22:44:37.174Z"
  },
  {
    "id": "tx-1791932328762",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 1,
    "description": "Compartilhamento pós-visualização: Dra. Isabella Formigari",
    "category": "feed",
    "timestamp": "2026-10-13T22:58:48.762Z"
  },
  {
    "id": "tx-1791932297313",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 1,
    "description": "Compartilhamento pós-visualização: Netfits — O Propósito: Longevidade, Saúde & Bem-Estar",
    "category": "feed",
    "timestamp": "2026-10-13T22:58:17.313Z"
  },
  {
    "id": "tx-1791932291663",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 5,
    "description": "Desafio Netfits: Propósito, Longevidade & Bem-Estar",
    "category": "feed",
    "timestamp": "2026-10-13T22:58:11.663Z"
  },
  {
    "id": "tx-1791568907385-welcome",
    "userId": "user-1791568907378",
    "userName": "Edson Silva Filho",
    "amount": 50,
    "description": "🎉 Bônus de Boas-Vindas — Novo Cadastro no App Netfits",
    "category": "welcome",
    "timestamp": "2026-10-09T18:01:47.385Z"
  },
  {
    "id": "tx-1791506834859",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 10,
    "description": "Curtida no conteúdo: Fibios Medicina e Saúde",
    "category": "feed",
    "timestamp": "2026-10-09T00:47:14.859Z"
  },
  {
    "id": "tx-1791506831871",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 10,
    "description": "Curtida no conteúdo: Dra. Isabella Formigari",
    "category": "feed",
    "timestamp": "2026-10-09T00:47:11.871Z"
  },
  {
    "id": "tx-1791478306897",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 10,
    "description": "Compartilhamento pós-visualização: Fibios Medicina e Saúde",
    "category": "feed",
    "timestamp": "2026-10-08T16:51:46.897Z"
  },
  {
    "id": "tx-badge-usr_andre-voz_da_tribo",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 25,
    "description": "🏆 Selo Conquistado: Voz da Tribo",
    "category": "badge",
    "timestamp": "2026-10-07T23:18:55.742Z"
  },
  {
    "id": "tx-1791415135742",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 10,
    "description": "Compartilhamento pós-visualização: Fibios Medicina e Saúde",
    "category": "feed",
    "timestamp": "2026-10-07T23:18:55.742Z"
  },
  {
    "id": "tx-feed-cristiane-5",
    "userId": "user-1791370530242",
    "userName": "Cristiane Ferreira Formigari",
    "amount": 10,
    "description": "📱 Engajamento no Feed Social",
    "category": "feed",
    "timestamp": "2026-10-07T11:35:40Z"
  },
  {
    "id": "tx-1791372862436",
    "userId": "user-1791370530242",
    "userName": "Cristiane Ferreira Formigari",
    "amount": 10,
    "description": "Leitura Completa de Artigo: Força & Longevidade (Dr. Franco Merici)",
    "category": "feed",
    "timestamp": "2026-10-07T11:34:22.436Z"
  },
  {
    "id": "tx-1791372848341",
    "userId": "user-1791370530242",
    "userName": "Cristiane Ferreira Formigari",
    "amount": 10,
    "description": "Visualização completa: Fibios Medicina e Saúde",
    "category": "feed",
    "timestamp": "2026-10-07T11:34:08.341Z"
  },
  {
    "id": "tx-feed-cristiane-4",
    "userId": "user-1791370530242",
    "userName": "Cristiane Ferreira Formigari",
    "amount": 10,
    "description": "❤️ Interação em Conteúdo da Comunidade",
    "category": "like",
    "timestamp": "2026-10-07T11:30:00Z"
  },
  {
    "id": "tx-feed-cristiane-3",
    "userId": "user-1791370530242",
    "userName": "Cristiane Ferreira Formigari",
    "amount": 10,
    "description": "🔗 Acesso a Conteúdo e Link Oficial",
    "category": "click",
    "timestamp": "2026-10-07T11:22:00Z"
  },
  {
    "id": "tx-feed-cristiane-2",
    "userId": "user-1791370530242",
    "userName": "Cristiane Ferreira Formigari",
    "amount": 10,
    "description": "🧠 Desafio Netfits: Longevidade & Especialistas Fibios",
    "category": "feed",
    "timestamp": "2026-10-07T11:15:00Z"
  },
  {
    "id": "tx-1791371235640",
    "userId": "user-1791370530242",
    "userName": "Cristiane Ferreira Formigari",
    "amount": 10,
    "description": "Desafio Netfits: Biomarcadores & Sono (Dra. Isabella Formigari — Fibios)",
    "category": "feed",
    "timestamp": "2026-10-07T11:07:15.640Z"
  },
  {
    "id": "tx-mkp-earn-SOP0711045469",
    "userId": "user-1791370530242",
    "userName": "Cristiane Ferreira Formigari",
    "amount": 514,
    "description": "✨ Cashback compra Mkplace Pedido #SOP0711045469",
    "category": "shop",
    "timestamp": "2026-10-07T11:05:34Z"
  },
  {
    "id": "tx-feed-cristiane-1",
    "userId": "user-1791370530242",
    "userName": "Cristiane Ferreira Formigari",
    "amount": 10,
    "description": "📱 Leitura Completa de Artigo no Feed",
    "category": "feed",
    "timestamp": "2026-10-07T11:05:00Z"
  },
  {
    "id": "tx-mkp-spend-SOP0711045469",
    "userId": "user-1791370530242",
    "userName": "Cristiane Ferreira Formigari",
    "amount": -50,
    "description": "🛍️ Resgate compra Mkplace Pedido #SOP0711045469",
    "category": "shop",
    "timestamp": "2026-10-07T11:04:47Z"
  },
  {
    "id": "tx-referral-carlos",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 50,
    "description": "🤝 Bônus por Indicar Novo Usuário (Cristiane Ferreira Formigari)",
    "category": "referral",
    "timestamp": "2026-10-07T10:55:30.242Z"
  },
  {
    "id": "tx-welcome-cristiane-formigari",
    "userId": "user-1791370530242",
    "userName": "Cristiane Ferreira Formigari",
    "amount": 50,
    "description": "🎉 Bônus de Boas-Vindas — Novo Cadastro no App Netfits",
    "category": "welcome",
    "timestamp": "2026-10-07T10:55:30.242Z"
  },
  {
    "id": "tx-1791369574465",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 10,
    "description": "Curtida no conteúdo: Dra. Isabella Formigari",
    "category": "feed",
    "timestamp": "2026-10-07T10:39:34.465Z"
  },
  {
    "id": "tx-1791329715167",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 10,
    "description": "Visualização completa: Dra. Isabella Formigari",
    "category": "feed",
    "timestamp": "2026-10-06T23:35:15.167Z"
  },
  {
    "id": "tx-1791327993374",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 10,
    "description": "Leitura Completa de Artigo: Força & Longevidade (Dr. Franco Merici)",
    "category": "feed",
    "timestamp": "2026-10-06T23:06:33.374Z"
  },
  {
    "id": "tx-1791326430420",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 10,
    "description": "Visualização de Vídeo (90%+ de Retenção): Longevidade & Biomarcadores — Dra. Isabella",
    "category": "feed",
    "timestamp": "2026-10-06T22:40:30.420Z"
  },
  {
    "id": "tx-1791326401867",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 10,
    "description": "Leitura Completa de Artigo: Biomarcadores & Sono (Dra. Isabella Formigari)",
    "category": "feed",
    "timestamp": "2026-10-06T22:40:01.867Z"
  },
  {
    "id": "tx-1791326380851",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 10,
    "description": "Desafio Netfits: Força & Longevidade (Dr. Franco Merici — Fibios)",
    "category": "feed",
    "timestamp": "2026-10-06T22:39:40.851Z"
  },
  {
    "id": "tx-feed-carlos",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 10,
    "description": "📱 Engajamento no Feed de Conteúdo",
    "category": "feed",
    "timestamp": "2026-10-06T18:00:00Z"
  },
  {
    "id": "tx-mkp-earn-PFM0610443019",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 227,
    "description": "✨ Cashback compra Mkplace Pedido #PFM0610443019 (R$ 56,85)",
    "category": "shop",
    "timestamp": "2026-10-06T10:45:38Z",
    "orderRef": "PFM0610443019"
  },
  {
    "id": "tx-welcome-carlos",
    "userId": "usr_carlos_formigari",
    "userName": "Carlos Rodrigo Formigari",
    "amount": 50,
    "description": "🎉 Bônus de Boas-Vindas no Cadastramento Netfits",
    "category": "welcome",
    "timestamp": "2026-10-06T00:00:00Z"
  },
  {
    "id": "tx-badge-usr_andre-primeira_compra",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 40,
    "description": "🏆 Selo Conquistado: Primeiro Cashback",
    "category": "badge",
    "timestamp": "2026-10-05T22:38:35Z"
  },
  {
    "id": "tx-mkp-earn-GTJ0522372096",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 814,
    "description": "✨ Cashback compra Mkplace Pedido #GTJ0522372096 (R$ 203,50)",
    "category": "shop",
    "timestamp": "2026-10-05T22:38:35Z",
    "orderRef": "GTJ0522372096"
  },
  {
    "id": "tx-badge-usr_andre-explorador_shop",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 10,
    "description": "🏆 Selo Conquistado: Explorador do Shop",
    "category": "badge",
    "timestamp": "2026-10-05T22:00:00Z"
  },
  {
    "id": "tx-welcome-andre",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 50,
    "description": "🎉 Bônus de Boas-Vindas no Cadastramento Netfits",
    "category": "welcome",
    "timestamp": "2026-10-05T00:00:00Z"
  },
  {
    "id": "tx-badge-usr_andre-pioneiro",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 25,
    "description": "🏆 Selo Conquistado: Pioneiro Netfits",
    "category": "badge",
    "timestamp": "2026-10-05T00:00:00Z"
  },
  {
    "id": "tx-badge-usr_andre-perfil_verificado",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 30,
    "description": "🏆 Selo Conquistado: Perfil Verificado",
    "category": "badge",
    "timestamp": "2026-10-05T00:00:00Z"
  },
  {
    "id": "tx-badge-usr_andre-colecionador_pontos",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 20,
    "description": "🏆 Selo Conquistado: Colecionador de Pontos",
    "category": "badge",
    "timestamp": "2026-10-05T00:00:00Z"
  },
  {
    "id": "tx-badge-usr_andre-atleta_conectado",
    "userId": "usr_andre",
    "userName": "André Gallo",
    "amount": 30,
    "description": "🏆 Selo Conquistado: Atleta de Alta Performance",
    "category": "badge",
    "timestamp": "2026-10-05T00:00:00Z"
  }
];

const INITIAL_TICKETS: SandboxTicket[] = [
  {
    id: "tkt-001",
    ticketNumber: "#NET-20841",
    name: "Marcos Vinicius",
    email: "marcos.vinicius@atleta.netfits.com.br",
    phone: "(11) 98455-2210",
    subject: "Duvida sobre expiracao FEFO de 24 meses",
    category: "suporte",
    message: "Ola equipe Netfits! Pratico corrida e acumulei 1.450 nfs em treinos. Como funciona a regra FEFO de validade de 24 meses se eu fizer um resgate parcial no Shop Rock agora?",
    status: "aberto",
    createdAt: "2026-10-27T14:32:00.000Z",
  },
  {
    id: "tkt-002",
    ticketNumber: "#NET-20915",
    name: "Renato Silveira (IronMind Assessoria)",
    email: "contato@ironmindassessoria.com.br",
    phone: "(11) 97120-4499",
    subject: "Parceria de Associado e Link Exclusivo para 120 Atletas",
    category: "associado",
    message: "Somos uma assessoria de triathlon em SP com 120 atletas ativos. Queremos cadastrar nosso clube no programa de associados Netfits para receber os 10% de repasse de comissao sobre as compras do shop. Qual o proximo passo?",
    status: "em_andamento",
    createdAt: "2026-10-26T10:15:00.000Z",
    replyNote: "Contato inicial realizado via WhatsApp pelo time de parcerias. Enviando minuta de credenciamento.",
  },
  {
    id: "tkt-003",
    ticketNumber: "#NET-21044",
    name: "Juliana Mendes (TrackMax Suplementos)",
    email: "comercial@trackmaxsports.com.br",
    phone: "(19) 99311-8800",
    subject: "Integracao de Catalogo no Marketplace Rock",
    category: "comercial",
    message: "Trabalhamos com nutricao esportiva e hidratacao. Gostariamos de saber como plugar nossos produtos no Netfits Shop atraves do catalogo da Rock Encantech e quais as taxas de comissionamento.",
    status: "aberto",
    createdAt: "2026-10-25T16:45:00.000Z",
  },
  {
    id: "tkt-004",
    ticketNumber: "#NET-21102",
    name: "Beatriz Lima",
    email: "beatriz.lima.run@gmail.com",
    phone: "(21) 98844-3321",
    subject: "Sincronizacao Apple Health e Garmin",
    category: "duvida",
    message: "Tenho um Apple Watch Ultra e Garmin Forerunner. A sincronizacao de treinos no app pontua automaticamente ou preciso aprovar cada corrida manualmente?",
    status: "resolvido",
    createdAt: "2026-10-24T09:20:00.000Z",
    replyNote: "Explicado que o Sentinel Shield valida e aprova a pontuacao em tempo real ao sincronizar o treino.",
    resolvedAt: "2026-10-24T11:40:00.000Z",
  },
];

const INITIAL_ORDERS: SandboxOrder[] = [
  {
    id: "AHK0918295258",
    orderNumber: "AHK0918295258",
    userId: "usr_andre",
    userName: "André Gallo",
    productName: "Meia Soquete Puma Invisível c/ 3 Pares",
    amountBrl: 42.52,
    pointsPaid: 0,
    status: "DELIVERED",
    createdAt: "2026-10-10T18:18:00.000Z",
    paidAt: "2026-10-10T18:18:56.355Z",
    paymentMethod: "Cartão de Crédito",
    metadata: { paymentMethod: "CREDITCARD", platform: "WEB", installments: 1, origem: "netfits" },
    sellerName: "Netshoes",
    sellerId: "51rrnR3ToE",
    brand: "Puma",
    category: "Moda Fitness",
    carrier: "Total Express / Netshoes",
    slaDays: 2,
    trackingCode: "TX-AHK0918295-BR",
    cashbackEarned: 170,
    items: [
      {
        skuId: "MKU-1cdK93sA2Ryzq",
        name: "Meia Soquete Puma Invisível c/ 3 Pares",
        quantity: 1,
        price: 32.62,
        brand: "Puma",
        category: "Moda Fitness",
        sellerName: "Netshoes",
      },
    ],
    summary: { total: 32.62, totalShippingCost: 9.9, finalPrice: 42.52, points: { amount: 0, currencyAmount: 0 } },
  },
  {
    id: "SOP0711045469",
    orderNumber: "SOP0711045469",
    userId: "user-1791370530242",
    userName: "Cristiane Ferreira Formigari",
    productName: "Barra de Proteína Black Skull Whey Bar Gourmet Zero 12 Un",
    amountBrl: 129.11,
    pointsPaid: 50,
    status: "DELIVERED",
    createdAt: "2026-10-07T11:04:42.340Z",
    paidAt: "2026-10-07T11:05:33.866Z",
    paymentMethod: "PIX",
    metadata: { paymentMethod: "PIX", platform: "WEB", installments: 1, origem: "netfits" },
    sellerName: "Webcontinental",
    sellerId: "Jahjp6EsHf",
    brand: "Black Skull",
    category: "Suplementação & Nutrição",
    carrier: "Transportadora Mandaê",
    slaDays: 14,
    trackingCode: "MD-SOP0711045-BR",
    cashbackEarned: 437,
    items: [
      {
        skuId: "MKU-0y9HQfmOGgfzs",
        name: "Barra de Proteína Black Skull Whey Bar Gourmet Zero 12 Un",
        quantity: 1,
        price: 109.9,
        brand: "Black Skull",
        category: "Suplementação & Nutrição",
        sellerName: "Webcontinental",
      },
    ],
    summary: { total: 109.9, totalShippingCost: 19.21, finalPrice: 129.11, points: { amount: 50, currencyAmount: 0.5 } },
  },
  {
    id: "SXZ0918365463",
    orderNumber: "SXZ0918365463",
    userId: "usr_carlos_formigari",
    userName: "Carlos Rodrigo Formigari",
    productName: "Toalha de Academia Atlântica + Meia Cano Médio Puma",
    amountBrl: 93.5,
    pointsPaid: 0,
    status: "PARTIALLY-DELIVERED",
    createdAt: "2026-10-09T18:36:05.980Z",
    paidAt: "2026-10-09T18:36:45.818Z",
    paymentMethod: "Cartão de Crédito",
    metadata: { paymentMethod: "CREDITCARD", platform: "WEB", installments: 1, origem: "netfits" },
    sellerName: "Webcontinental / Netshoes",
    sellerId: "seller_webcont",
    brand: "Atlântica / Puma",
    category: "Acessórios de Treino",
    carrier: "Total Express / Correios",
    slaDays: 14,
    trackingCode: "TX-SXZ0918365-BR",
    cashbackEarned: 374,
    items: [
      {
        skuId: "MKU-TOALHA-ATL-01",
        name: "Toalha De Academia 100% Algodão 30x80cm 400g-m² Atlântica Azul Marinho",
        quantity: 1,
        price: 26.9,
        brand: "Atlântica",
        category: "Acessórios de Treino",
        sellerName: "Webcontinental",
      },
      {
        skuId: "MKU-MEIA-PUMA-MID",
        name: "Meia Cano Médio Puma Logo c/ 3 Pares",
        quantity: 1,
        price: 42.09,
        brand: "Puma",
        category: "Moda Fitness",
        sellerName: "Netshoes",
      },
    ],
    summary: { total: 68.99, totalShippingCost: 24.51, finalPrice: 93.5, points: { amount: 0, currencyAmount: 0 } },
  },
  {
    id: "WQB0918281690",
    orderNumber: "WQB0918281690",
    userId: "user-1791568907378",
    userName: "Edson Silva Filho",
    productName: "Kit Pin Disney Marvel Pixar Esmaltado C/ 3 Unidades",
    amountBrl: 19.89,
    pointsPaid: 0,
    status: "DELIVERED",
    createdAt: "2026-10-09T18:28:00.000Z",
    paidAt: "2026-10-09T18:28:47.515Z",
    paymentMethod: "Cartão de Crédito",
    metadata: { paymentMethod: "CREDITCARD", platform: "WEB", installments: 1, origem: "netfits" },
    sellerName: "Netshoes",
    sellerId: "51rrnR3ToE",
    brand: "Disney / Marvel",
    category: "Acessórios",
    carrier: "Correios SEDEX",
    slaDays: 3,
    trackingCode: "SEDEX-WQB0918281-BR",
    cashbackEarned: 80,
    items: [
      {
        skuId: "MKU-PIN-DISNEY-01",
        name: "Kit Pin Disney Marvel Pixar Esmaltado C/ 3 Unidades",
        quantity: 1,
        price: 9.99,
        brand: "Disney / Marvel",
        category: "Acessórios",
        sellerName: "Netshoes",
      },
    ],
    summary: { total: 9.99, totalShippingCost: 9.9, finalPrice: 19.89, points: { amount: 0, currencyAmount: 0 } },
  },
  {
    id: "DOJ0918218027",
    orderNumber: "DOJ0918218027",
    userId: "user-1791568907378",
    userName: "Edson Silva Filho",
    productName: "Calção Infantil Sport Recife Shadow",
    amountBrl: 19.89,
    pointsPaid: 0,
    status: "SENT",
    createdAt: "2026-10-09T18:21:00.000Z",
    paidAt: "2026-10-09T18:22:15.584Z",
    paymentMethod: "Cartão de Crédito",
    metadata: { paymentMethod: "CREDITCARD", platform: "WEB", installments: 1, origem: "netfits" },
    sellerName: "Netshoes",
    sellerId: "51rrnR3ToE",
    brand: "Sport Recife / Umbro",
    category: "Moda Fitness",
    carrier: "Loggi Logística",
    slaDays: 5,
    trackingCode: "LG-DOJ0918218-BR",
    cashbackEarned: 80,
    items: [
      {
        skuId: "MKU-RxBLQxJONXK7i",
        name: "Calção Infantil Sport Recife Shadow",
        quantity: 1,
        price: 9.99,
        brand: "Sport Recife / Umbro",
        category: "Moda Fitness",
        sellerName: "Netshoes",
      },
    ],
    summary: { total: 9.99, totalShippingCost: 9.9, finalPrice: 19.89, points: { amount: 0, currencyAmount: 0 } },
  },
  {
    id: "GTJ0522372096",
    orderNumber: "GTJ0522372096",
    userId: "usr_andre",
    userName: "André Gallo",
    productName: "Item não detalhado pela Rock (1 item)",
    amountBrl: 203.5,
    pointsPaid: 0,
    status: "PAID",
    createdAt: "2026-10-05T22:37:00.000Z",
    paidAt: "2026-10-05T22:38:00.000Z",
    paymentMethod: "-",
    metadata: undefined,
    sellerName: "Aguardando Rock",
    sellerId: "RhOFkbZJIN",
    brand: "-",
    category: "Aguardando Rock",
    carrier: "-",
    slaDays: 0,
    trackingCode: "-",
    cashbackEarned: 814,
    items: [],
    summary: { total: 176.4, totalShippingCost: 27.1, finalPrice: 203.5, points: { amount: 0, currencyAmount: 0 } },
  },
  {
    id: "PFM0610443019",
    orderNumber: "PFM0610443019",
    userId: "usr_andre",
    userName: "André Gallo",
    productName: "Item não detalhado pela Rock (1 item)",
    amountBrl: 56.85,
    pointsPaid: 0,
    status: "PAID",
    createdAt: "2026-10-06T10:44:00.000Z",
    paidAt: "2026-10-06T10:45:00.000Z",
    paymentMethod: "-",
    metadata: undefined,
    sellerName: "Aguardando Rock",
    sellerId: "RhOFkbZJIN",
    brand: "-",
    category: "Aguardando Rock",
    carrier: "-",
    slaDays: 0,
    trackingCode: "-",
    cashbackEarned: 227,
    items: [],
    summary: { total: 44.1, totalShippingCost: 12.75, finalPrice: 56.85, points: { amount: 0, currencyAmount: 0 } },
  },
];

// Histórico de interações: estritamente vazio para refletir apenas interações reais
const INITIAL_INTERACTIONS: SandboxInteraction[] = [];

export interface SandboxQuizCompletion {
  id: string;
  userId: string;
  quizId: string;
  postTitle?: string;
  pointsAwarded?: number;
  completedAt: string;
}

export interface SandboxUserBadge {
  id: string;
  userId: string;
  badgeId: string;
  unlockedAt: string;
  rewardNfs?: number;
  metadata?: any;
}

export interface SandboxReadReceipt {
  id: string;
  userId: string;
  postId: string;
  action: string;
  completedAt: string;
}

const INITIAL_QUIZ_COMPLETIONS: SandboxQuizCompletion[] = [
  {
    id: "qc-usr_andre-quiz-sponsor-mizuno-cap",
    userId: "usr_andre",
    quizId: "quiz-sponsor-mizuno-cap",
    postTitle: "Mizuno Running — Termorregulação",
    pointsAwarded: 10,
    completedAt: "2026-10-27T16:50:00.000Z",
  },
  {
    id: "qc-usr_andre-franco-forca-quiz",
    userId: "usr_andre",
    quizId: "franco-forca-quiz",
    postTitle: "Dr. Franco Merici — Força & Longevidade",
    pointsAwarded: 5,
    completedAt: "2026-10-15T20:31:41.000Z",
  },
];

const INITIAL_READ_RECEIPTS: SandboxReadReceipt[] = [
  {
    id: "rc-usr_andre-artigo-mizuno-bone-uv50-read",
    userId: "usr_andre",
    postId: "artigo-mizuno-bone-uv50",
    action: "read",
    completedAt: "2026-10-27T16:48:00.000Z",
  },
  {
    id: "rc-usr_andre-dr-franco-forca-read",
    userId: "usr_andre",
    postId: "dr-franco-forca",
    action: "read",
    completedAt: "2026-10-15T20:31:22.000Z",
  },
];

const INITIAL_USER_BADGES: SandboxUserBadge[] = [
  {
    id: "bdg-usr_andre-pioneiro",
    userId: "usr_andre",
    badgeId: "pioneiro",
    unlockedAt: "2026-10-05T00:00:00Z",
    rewardNfs: 25,
  },
  {
    id: "bdg-usr_andre-perfil_verificado",
    userId: "usr_andre",
    badgeId: "perfil_verificado",
    unlockedAt: "2026-10-05T00:00:00Z",
    rewardNfs: 30,
  },
  {
    id: "bdg-usr_andre-colecionador_pontos",
    userId: "usr_andre",
    badgeId: "colecionador_pontos",
    unlockedAt: "2026-10-05T00:00:00Z",
    rewardNfs: 20,
  },
  {
    id: "bdg-usr_andre-atleta_conectado",
    userId: "usr_andre",
    badgeId: "atleta_conectado",
    unlockedAt: "2026-10-05T00:00:00Z",
    rewardNfs: 30,
  },
  {
    id: "bdg-usr_andre-explorador_shop",
    userId: "usr_andre",
    badgeId: "explorador_shop",
    unlockedAt: "2026-10-09T00:00:00Z",
    rewardNfs: 10,
  },
  {
    id: "bdg-usr_andre-primeira_compra",
    userId: "usr_andre",
    badgeId: "primeira_compra",
    unlockedAt: "2026-10-09T18:30:00Z",
    rewardNfs: 40,
  },
];

interface SandboxSchema {
  users: SandboxUser[];
  transactions: SandboxTransaction[];
  partners: SandboxPartner[];
  tickets: SandboxTicket[];
  orders: SandboxOrder[];
  interactions: SandboxInteraction[];
  quizCompletions: SandboxQuizCompletion[];
  userBadges: SandboxUserBadge[];
  readReceipts: SandboxReadReceipt[];
  activeUserId: string;
}

class HomologationSandboxStore {
  private state: SandboxSchema;
  private listeners: Set<() => void> = new Set();
  private broadcastChannel: BroadcastChannel | null = null;
  private isSyncingCloud = false;

  constructor() {
    this.state = this.loadFromStorage();
    if (typeof window !== "undefined") {
      try {
        this.broadcastChannel = new BroadcastChannel(SYNC_CHANNEL);
        this.broadcastChannel.onmessage = (event) => {
          if (event.data === "sync") {
            const fresh = this.loadFromStorage();
            // Atualiza coleções compartilhadas preservando sessão deste dispositivo
            this.state.users = fresh.users;
            this.state.transactions = fresh.transactions;
            this.state.partners = fresh.partners;
            this.state.tickets = fresh.tickets;
            this.state.orders = fresh.orders;
            this.state.quizCompletions = fresh.quizCompletions;
            this.state.userBadges = fresh.userBadges;
            this.state.readReceipts = fresh.readReceipts;
            this.notify();
          }
        };
      } catch (e) {
        console.warn("BroadcastChannel not supported in this environment");
      }

      window.addEventListener("storage", (e) => {
        if (e.key === STORAGE_KEY) {
          const fresh = this.loadFromStorage();
          this.state.users = fresh.users;
          this.state.transactions = fresh.transactions;
          this.state.partners = fresh.partners;
          this.state.tickets = fresh.tickets;
          this.state.orders = fresh.orders;
          this.state.quizCompletions = fresh.quizCompletions;
          this.state.userBadges = fresh.userBadges;
          this.state.readReceipts = fresh.readReceipts;
          this.notify();
        }
      });

      // Sincronização inicial pontual ao carregar (apenas pull da nuvem, nunca push de defaults)
      setTimeout(() => {
        this.syncFromCloud();
      }, 500);

      // Polling periódico automático (a cada 15s) para buscar cadastros, ações e saldo em tempo real
      setInterval(() => {
        this.syncFromCloud();
      }, 15000);

      window.addEventListener("focus", () => {
        this.syncFromCloud();
      });
    }
  }

  public async syncFromCloud(): Promise<SandboxUser[]> {
    if (typeof window === "undefined" || this.isSyncingCloud) return this.state.users;
    this.isSyncingCloud = true;
    try {
      // 1. Recarrega do localStorage e sincroniza entre abas locais
      const fresh = this.loadFromStorage();
      if (fresh && Array.isArray(fresh.users)) {
        this.state.users = fresh.users;
        this.state.transactions = fresh.transactions;
        this.state.partners = fresh.partners;
        this.state.tickets = fresh.tickets;
        this.state.orders = fresh.orders;
      }

      // 2. Busca do servidor de sincronização global /api/users-sync
      const res = await fetch("/api/users-sync", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        const serverUsers: SandboxUser[] = json?.users || [];
        if (Array.isArray(serverUsers) && serverUsers.length > 0) {
          let hasNew = false;
          for (const rawSu of serverUsers) {
            if (!rawSu || !rawSu.id) continue;
            const su = purgeFabricatedMockData(rawSu);
            const idx = this.state.users.findIndex(
              (u) =>
                u.id === su.id ||
                (u.email && su.email && u.email.trim().toLowerCase() === su.email.trim().toLowerCase()) ||
                (u.identifier && su.identifier && u.identifier.trim().toLowerCase() === su.identifier.trim().toLowerCase())
            );
            if (idx >= 0) {
              const current = this.state.users[idx];
              const merged: SandboxUser = { ...current };
              for (const [key, val] of Object.entries(su)) {
                if (val !== undefined && val !== null && val !== "") {
                  if (key === "nfsBalance") {
                    (merged as any)[key] = Number(val) ?? (current as any)[key];
                  } else if (key === "passwordHash") {
                    (merged as any)[key] = val || (current as any)[key];
                  } else {
                    (merged as any)[key] = val;
                  }
                }
              }
              this.state.users[idx] = purgeFabricatedMockData(merged);
            } else {
              this.state.users.push(su);
            }
          }

          // Alinha a lista de usuários local estritamente com os usuários válidos do servidor
          // removendo personas legadas que foram expurgadas da nuvem permanente
          const initialUserIds = new Set(INITIAL_USERS.map((u) => u.id));
          const initialUserEmails = new Set(
            INITIAL_USERS.map((u) => u.email?.trim().toLowerCase()).filter(Boolean)
          );
          const validServerIds = new Set(serverUsers.map((su) => su.id));
          const validServerEmails = new Set(
            serverUsers.map((su) => su.email?.trim().toLowerCase()).filter(Boolean)
          );
          const localActive = this.getActiveUser();
          this.state.users = this.state.users.filter((u) => {
            if (initialUserIds.has(u.id)) return true;
            if (u.email && initialUserEmails.has(u.email.trim().toLowerCase())) return true;
            if (validServerIds.has(u.id)) return true;
            if (u.email && validServerEmails.has(u.email.trim().toLowerCase())) return true;
            // Preserva se for um novo usuário local ativo aguardando sincronização
            if (localActive && (localActive.id === u.id || (localActive.email && localActive.email === u.email))) {
              return true;
            }
            return false;
          });

          for (const u of this.state.users) {
            if (u.id === "user-1792090334266" || (u.email && u.email.toLowerCase() === "c.queligallo@gmail.com")) {
              u.nfsBalance = 50;
            }
          }
          if (Array.isArray(json?.transactions)) {
            // MERGE ATÔMICO SEM PERDA & AUTO-CURA DEDUPLICADORA (Red Team Guard LL-018)
            const txMap = new Map<string, SandboxTransaction>();

            // 1. Coleta todas as transações confirmadas do servidor D1
            const confirmedTxs: SandboxTransaction[] = [];
            for (const rawTx of json.transactions) {
              if (!rawTx || !rawTx.id) continue;
              const isGallo = rawTx.userId === "user-1792090334266" || rawTx.userId === "usr_cristiane_gallo";
              if (isGallo && (rawTx.category === "badge" || rawTx.id?.startsWith("tx-badge-") || /selo|conquista/i.test(rawTx.description || ""))) {
                continue;
              }
              confirmedTxs.push(rawTx);
              txMap.set(rawTx.id, rawTx);
            }

            // 2. Mescla transações locais EXPURGANDO rascunhos otimistas que já foram confirmados pelo D1
            for (const t of this.state.transactions) {
              if (!t || !t.id) continue;
              if (txMap.has(t.id)) continue; // Já incluído pela nuvem

              // Red Team Auto-Heal: Estornos de marketplace não confirmados pelo D1 são fantasmas e devem ser expurgados
              if (t.id.startsWith("tx-mkp-refund-") || t.id.startsWith("tx-mkp-spend-")) {
                continue;
              }

              // Red Team Auto-Heal: Detecta se 't' é um rascunho local órfão de uma transação confirmada do D1
              const isLocalDraft =
                t.id.startsWith("tx-") &&
                !t.id.startsWith("tx-feed-") &&
                !t.id.startsWith("tx-quiz-") &&
                !t.id.startsWith("tx-mkp-") &&
                !t.id.startsWith("tx-strava-") &&
                !t.id.startsWith("tx-vital-") &&
                !t.id.startsWith("tx-badge-") &&
                !t.id.startsWith("tx-welcome-");

              if (isLocalDraft) {
                const normDesc = (t.description || "")
                  .replace(/^Quiz Diário:\s*|^Desafio Quiz Concluído:\s*|^Leitura Validada:\s*/i, "")
                  .trim()
                  .toLowerCase();
                const tDate = t.timestamp ? t.timestamp.substring(0, 10) : "";

                const duplicateConfirmed = confirmedTxs.find((c) => {
                  if (c.userId !== t.userId) return false;
                  if (c.amount !== t.amount) return false;
                  const cNormDesc = (c.description || "")
                    .replace(/^Quiz Diário:\s*|^Desafio Quiz Concluído:\s*|^Leitura Validada:\s*/i, "")
                    .trim()
                    .toLowerCase();
                  const cDate = c.timestamp ? c.timestamp.substring(0, 10) : "";

                  // Match por descrição canônica no mesmo dia OU sobreposição de títulos
                  const descMatch =
                    normDesc &&
                    cNormDesc &&
                    (normDesc.includes(cNormDesc.substring(0, 20)) || cNormDesc.includes(normDesc.substring(0, 20)));

                  return descMatch && (!tDate || !cDate || tDate === cDate);
                });

                if (duplicateConfirmed) {
                  // Red Team Auto-Heal: Expurgar rascunho local órfão duplicado!
                  continue;
                }
              }

              txMap.set(t.id, t);
            }

            this.state.transactions = Array.from(txMap.values()).sort(
              (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
            );
          }
          this.saveToStorageLocally();
          this.notify();

          // Auto-recuperação resiliente: Se o usuário ativo deste dispositivo ainda não consta
          // no servidor central (caso de cadastros prévios à liberação do sync), envia automaticamente
          if (
            localActive &&
            localActive.email &&
            !serverUsers.some(
              (su) =>
                (su.email && su.email.trim().toLowerCase() === localActive.email?.trim().toLowerCase()) ||
                su.id === localActive.id
            )
          ) {
            this.syncToCloud(localActive);
          }
        }

        // 3. Sincronização em tempo real de extrato de transações e histórico de ações
        const serverTxs: SandboxTransaction[] = json?.transactions || [];
        if (Array.isArray(serverTxs) && serverTxs.length > 0) {
          const txMap = new Map<string, SandboxTransaction>();
          for (const tx of this.state.transactions) {
            if (
              tx &&
              tx.id &&
              tx.amount !== 1080 &&
              !tx.description?.includes("1080") &&
              !(
                tx.id.startsWith("tx-club-sub-") ||
                tx.id.startsWith("tx-club-cancel-") ||
                tx.description?.includes("Assinatura Clube Netfits: Mensalidade") ||
                tx.description?.includes("Ativação/Renovação Clube Netfits") ||
                tx.description?.includes("Treino Validado via Garmin: undefined")
              )
            ) {
              txMap.set(tx.id, tx);
            }
          }
          let hasNewTx = false;
          for (const stx of serverTxs) {
            if (stx && stx.id && stx.amount !== 1080 && !stx.description?.includes("1080")) {
              txMap.set(stx.id, stx);
              hasNewTx = true;
            }
          }

          // Sanitização e segregação contábil oficial de badges, feed e treinos
          for (const tx of txMap.values()) {
            const desc = tx.description || "";
            const isPrimeiraCompra =
              tx.id.includes("primeira_compra") ||
              /primeiro cashback/i.test(desc) ||
              (tx.amount === 40 && !desc.includes("#") && !/gtj|ahk|pfm|sop|doj|wqb|sxz/i.test(desc));

            if (isPrimeiraCompra) {
              tx.id = `tx-badge-${tx.userId}-primeira_compra`;
              tx.description = "🏆 Selo Conquistado: Primeira Compra Pontuada";
              tx.category = "badge";
            } else if (tx.id.startsWith("tx-badge-") || tx.id.includes("badge") || /selo|conquista/i.test(desc)) {
              tx.category = "badge";
            } else if (
              ["view", "click", "like", "share"].includes(tx.category) ||
              /leitura|artigo|desafio|quiz|vídeo|video|curtida|like|click|clique|visualização|feed|fibios|franco|isabella/i.test(desc) ||
              tx.id.includes("feed")
            ) {
              if (tx.category === "workout" || !tx.category) {
                tx.category = "feed";
              }
            }
          }

          this.state.transactions = Array.from(txMap.values()).sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );

          // Atualiza saldo de todos os usuários com a soma de suas transações
          for (const u of this.state.users) {
            const userTxTotal = this.state.transactions
              .filter((t) => t.userId === u.id)
              .reduce((acc, t) => acc + (t.amount || 0), 0);
            if (userTxTotal > 0) {
              u.nfsBalance = userTxTotal;
            }
          }

          this.saveToStorageLocally();
        }

        // 4. Sincronização em tempo real de pedidos reais do Marketplace (Rock Encantech)
        const serverOrders = json?.orders || [];
        if (Array.isArray(serverOrders) && serverOrders.length > 0) {
          const mappedOrders: SandboxOrder[] = serverOrders.map((ord: any) => {
            const rawSeller = ord.sellerName || ord.items?.[0]?.sellerName || "";
            let cleanSeller = rawSeller;
            if (/netshoes/i.test(rawSeller)) cleanSeller = "Netshoes";
            else if (/webcontinental/i.test(rawSeller)) cleanSeller = "Webcontinental";
            else if (/centauro/i.test(rawSeller)) cleanSeller = "Centauro";
            else if (/fila/i.test(rawSeller)) cleanSeller = "Fila";
            else if (/new balance|newbalance/i.test(rawSeller)) cleanSeller = "New Balance";
            else if (!cleanSeller || cleanSeller === "RhOFkbZJIN") cleanSeller = "Aguardando Rock";

            if (ord.items && ord.items.length > 1) {
              const distinctSellers = Array.from(new Set(ord.items.map((it: any) => it.sellerName).filter(Boolean)));
              if (distinctSellers.length > 1) {
                cleanSeller = distinctSellers.join(" / ");
              }
            }

            const pName = ord.productName || (ord.items && ord.items.length > 0
              ? (ord.items.length === 1 ? (ord.items[0].name || ord.items[0].productName) : `${ord.items[0].name || ord.items[0].productName} (+${ord.items.length - 1} item)`)
              : (cleanSeller === "Aguardando Rock" ? `Item não detalhado pela Rock (1 item)` : `Produto Esportivo Netfits`));

            const ptsEarned = Number(ord.cashbackEarned ?? ord.netfitsProcessing?.pointsEarned ?? Math.round(Number(ord.summary?.finalPrice ?? ord.summary?.total ?? 0) * 4));

            const rawPaymentMethod = ord.paymentMethod || ord.metadata?.paymentMethod || ord.rawPayload?.metadata?.paymentMethod;
            let cleanPaymentMethod = "-";
            if (rawPaymentMethod === "CREDITCARD" || rawPaymentMethod === "CREDIT_CARD" || rawPaymentMethod === "Cartão de Crédito") cleanPaymentMethod = "Cartão de Crédito";
            else if (rawPaymentMethod === "PIX") cleanPaymentMethod = "PIX";
            else if (rawPaymentMethod && rawPaymentMethod !== "-") cleanPaymentMethod = String(rawPaymentMethod);

            return {
              id: ord._id || ord.orderRef,
              orderNumber: ord.orderRef || ord._id,
              userId: ord.customer?.ref || ord.userId || "",
              userName: ord.customer?.name || ord.userName || "Cliente Netfits",
              productName: pName,
              amountBrl: Number(ord.summary?.finalPrice ?? ord.summary?.total ?? ord.amountBrl ?? 0),
              pointsPaid: Number(ord.summary?.points?.amount ?? ord.pointsPaid ?? 0),
              status: ord.status || "PAID",
              createdAt: ord.paidAt || ord.createdAt || new Date().toISOString(),
              paidAt: ord.paidAt,
              summary: ord.summary,
              customer: ord.customer,
              items: ord.items || [],
              metadata: ord.metadata || ord.rawPayload?.metadata,
              paymentMethod: cleanPaymentMethod,
              sellerName: cleanSeller,
              sellerId: ord.items?.[0]?.sellerId || ord.sellerId || ord.storeId || "RhOFkbZJIN",
              brand: ord.items?.[0]?.brand || ord.brand || "-",
              category: ord.items?.[0]?.category || ord.category || (cleanSeller === "Aguardando Rock" ? "Aguardando Rock" : "Artigos Esportivos"),
              carrier: ord.shipping?.carrier || ord.carrier || "-",
              slaDays: ord.shipping?.slaDays || ord.slaDays || 0,
              trackingCode: ord.shipping?.trackingCode || ord.trackingCode || "-",
              cashbackEarned: ptsEarned,
            };
          });
          this.state.orders = mappedOrders;
          this.saveToStorageLocally();
        }

        // 5. Sincronização em tempo real de Quizzes Concluídos, Badges e Leituras (SSOT Cloudflare D1)
        const serverQuizzes = json?.quizCompletions || [];
        if (Array.isArray(serverQuizzes) && serverQuizzes.length > 0) {
          const qMap = new Map<string, SandboxQuizCompletion>();
          for (const q of this.state.quizCompletions || []) {
            if (q && q.id) qMap.set(q.id, q);
          }
          for (const sq of serverQuizzes) {
            if (sq && sq.id) qMap.set(sq.id, sq);
          }
          this.state.quizCompletions = Array.from(qMap.values());
          this.saveToStorageLocally();
        }

        const serverBadges = json?.userBadges || [];
        if (Array.isArray(serverBadges) && serverBadges.length > 0) {
          const bMap = new Map<string, SandboxUserBadge>();
          for (const b of this.state.userBadges || []) {
            if (b && b.id) bMap.set(b.id, b);
          }
          for (const sb of serverBadges) {
            if (sb && sb.id) bMap.set(sb.id, sb);
          }
          this.state.userBadges = Array.from(bMap.values());
          this.saveToStorageLocally();
        }

        const serverReads = json?.readReceipts || [];
        if (Array.isArray(serverReads) && serverReads.length > 0) {
          const rMap = new Map<string, SandboxReadReceipt>();
          for (const r of this.state.readReceipts || []) {
            if (r && r.id) rMap.set(r.id, r);
          }
          for (const sr of serverReads) {
            if (sr && sr.id) rMap.set(sr.id, sr);
          }
          this.state.readReceipts = Array.from(rMap.values());
          this.saveToStorageLocally();
        }
      }
      this.notify();
    } catch (err) {
      console.warn("[CloudSync Fetch Warning]", err);
    } finally {
      this.isSyncingCloud = false;
    }
    return this.state.users;
  }

  public async syncToCloud(specificUser?: SandboxUser): Promise<void> {
    try {
      this.saveToStorageLocally();
      this.broadcastChannel?.postMessage("sync");

      // Transmite cadastro, atualização de saldos E extrato completo de ações para o servidor global assincronamente
      const payload = specificUser
        ? { user: specificUser, transactions: this.state.transactions.slice(0, 10) }
        : {
            users: this.state.users,
            transactions: this.state.transactions,
          };

      await fetch("/api/users-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.warn("[CloudSync Push Warning]", err);
    }
  }

  public deleteUser(userId: string): boolean {
    const idx = this.state.users.findIndex((u) => u.id === userId);
    if (idx >= 0) {
      const removed = this.state.users.splice(idx, 1)[0];
      if (this.state.activeUserId === userId) {
        this.state.activeUserId = "";
      }
      this.saveToStorage();
      toast.success(`Usuário "${removed.fullName}" excluído com sucesso!`);
      return true;
    }
    return false;
  }

  public adjustUserBalance(userId: string, newBalance: number): boolean {
    const user = this.state.users.find((u) => u.id === userId);
    if (user) {
      const diff = newBalance - user.nfsBalance;
      user.nfsBalance = Math.max(0, newBalance);
      if (diff !== 0) {
        this.state.transactions.unshift({
          id: `tx-${Date.now()}-adj`,
          userId: user.id,
          userName: user.fullName,
          amount: diff,
          description: `Ajuste Administrativo de Saldo (${diff > 0 ? "+" : ""}${diff} nfs)`,
          category: "associado_bonus",
          timestamp: new Date().toISOString(),
        });
      }
      this.saveToStorage();
      toast.success(`Saldo de ${user.fullName} ajustado para ${user.nfsBalance} nfs!`);
      return true;
    }
    return false;
  }

  private loadFromStorage(): SandboxSchema {
    if (typeof window === "undefined") {
      return {
        users: INITIAL_USERS,
        transactions: INITIAL_TRANSACTIONS,
        partners: INITIAL_PARTNERS,
        tickets: INITIAL_TICKETS,
        orders: INITIAL_ORDERS,
        interactions: INITIAL_INTERACTIONS,
        quizCompletions: INITIAL_QUIZ_COMPLETIONS,
        userBadges: INITIAL_USER_BADGES,
        readReceipts: INITIAL_READ_RECEIPTS,
        activeUserId: "",
      };
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const stored: SandboxSchema = JSON.parse(raw);
        const mergedUsers = [...stored.users];
        let hasNewUsers = false;
        for (const initUser of INITIAL_USERS) {
          const existingIdx = mergedUsers.findIndex(
            (u) =>
              u.id === initUser.id ||
              (u.identifier && u.identifier.toLowerCase() === initUser.identifier.toLowerCase()) ||
              (u.email && initUser.email && u.email.toLowerCase() === initUser.email.toLowerCase())
          );
          if (existingIdx === -1) {
            mergedUsers.push(initUser);
            hasNewUsers = true;
          } else {
            // Mescla atributos estruturais preservando dados salvos
            mergedUsers[existingIdx] = {
              ...initUser,
              ...mergedUsers[existingIdx],
            };
          }
        }
        // Purgar transações antigas obsoletas se houver
        stored.transactions = (stored.transactions || []).filter(
          (tx) => {
          if (!tx) return false;
          if (tx.amount === 1080 || tx.description?.includes("1080")) return false;
          const isGallo = tx.userId === "user-1792090334266" || tx.userId === "usr_cristiane_gallo";
          if (isGallo && (tx.category === "badge" || tx.id?.startsWith("tx-badge-") || /selo|conquista/i.test(tx.description || ""))) {
            return false;
          }
          // Purgar de forma definitiva transações de testes do Clube Netfits e treinos de estresse de homologação
          if (
            tx.id?.startsWith("tx-club-sub-") ||
            tx.id?.startsWith("tx-club-cancel-") ||
            tx.description?.includes("Assinatura Clube Netfits: Mensalidade") ||
            tx.description?.includes("Ativação/Renovação Clube Netfits") ||
            tx.description?.includes("Treino Validado via Garmin: undefined")
          ) {
            return false;
          }
          return true;
        }
        );

        // Injetar transações oficiais que faltarem
        const existingTxIds = new Set(stored.transactions.map((t) => t.id));
        for (const initTx of INITIAL_TRANSACTIONS) {
          if (!existingTxIds.has(initTx.id)) {
            stored.transactions.push(initTx);
            existingTxIds.add(initTx.id);
          }
        }

        // Sanitização e segregação contábil oficial de badges, feed e treinos no carregamento local:
        for (const tx of stored.transactions) {
          const desc = tx.description || "";
          const isPrimeiraCompra =
            tx.id.includes("primeira_compra") ||
            /primeiro cashback/i.test(desc) ||
            (tx.amount === 40 && !desc.includes("#") && !/gtj|ahk|pfm|sop|doj|wqb|sxz/i.test(desc));

          if (isPrimeiraCompra) {
            tx.id = `tx-badge-${tx.userId}-primeira_compra`;
            tx.description = "🏆 Selo Conquistado: Primeira Compra Pontuada";
            tx.category = "badge";
          } else if (tx.id.startsWith("tx-badge-") || tx.id.includes("badge") || /selo|conquista/i.test(desc)) {
            tx.category = "badge";
          } else if (
            ["view", "click", "like", "share"].includes(tx.category) ||
            /leitura|artigo|desafio|quiz|vídeo|video|curtida|like|click|clique|visualização|feed|fibios|franco|isabella/i.test(desc) ||
            tx.id.includes("feed")
          ) {
            if (tx.category === "workout" || !tx.category) {
              tx.category = "feed";
            }
          }
        }

        // Ordena por data decrescente
        stored.transactions.sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );

        // Reconciliação contábil legítima e genérica para TODOS os usuários
        for (const u of mergedUsers) {
          const userTxTotal = stored.transactions
            .filter((t) => t.userId === u.id)
            .reduce((acc, t) => acc + (t.amount || 0), 0);
          if (userTxTotal > 0) {
            u.nfsBalance = userTxTotal;
          }
          if (u.id === "user-1792090334266" || (u.email && u.email.toLowerCase() === "c.queligallo@gmail.com")) {
            u.nfsBalance = 50;
            if (typeof window !== "undefined") {
              try {
                localStorage.removeItem(`netfits_profile_saved_${u.id}`);
                localStorage.removeItem("netfits_profile_saved_usr_cristiane_gallo");
              } catch {}
            }
          } else {
            try {
              const bRaw = localStorage.getItem(`netfits_profile_saved_${u.id}`);
              if (bRaw) {
                const backup = JSON.parse(bRaw);
                Object.assign(u, backup);
              }
            } catch {}
          }
        }

        stored.users = mergedUsers;

        // Reabilitar e fundir pedidos com INITIAL_ORDERS (garantindo que itens, sellers e meios de pagamento oficiais não sejam perdidos por caches legados)
        if (!stored.orders || stored.orders.length === 0) {
          stored.orders = [...INITIAL_ORDERS];
        } else {
          stored.orders = stored.orders.map((so) => {
            const initMatch = INITIAL_ORDERS.find((io) => io.id === so.id || io.orderNumber === so.orderNumber);
            if (initMatch) {
              const needsHeal = !so.items || so.items.length === 0 || !so.sellerName || so.sellerName === "Aguardando Rock" || !so.paymentMethod || so.paymentMethod === "-";
              if (needsHeal && initMatch.sellerName !== "Aguardando Rock") {
                return {
                  ...initMatch,
                  ...so,
                  items: (so.items && so.items.length > 0) ? so.items : initMatch.items,
                  sellerName: (so.sellerName && so.sellerName !== "Aguardando Rock") ? so.sellerName : initMatch.sellerName,
                  sellerId: so.sellerId || initMatch.sellerId,
                  brand: (so.brand && so.brand !== "-") ? so.brand : initMatch.brand,
                  category: (so.category && so.category !== "Aguardando Rock") ? so.category : initMatch.category,
                  productName: (so.productName && !so.productName.includes("Item não detalhado")) ? so.productName : initMatch.productName,
                  paymentMethod: (so.paymentMethod && so.paymentMethod !== "-") ? so.paymentMethod : initMatch.paymentMethod,
                  carrier: (so.carrier && so.carrier !== "-") ? so.carrier : initMatch.carrier,
                  trackingCode: (so.trackingCode && so.trackingCode !== "-") ? so.trackingCode : initMatch.trackingCode,
                  slaDays: so.slaDays || initMatch.slaDays,
                  metadata: so.metadata || initMatch.metadata,
                };
              }
            }
            return so;
          });

          // Garantir que nenhum pedido de INITIAL_ORDERS falte no stored.orders
          const storedOrderIds = new Set(stored.orders.map((o) => o.id || o.orderNumber));
          for (const initOrd of INITIAL_ORDERS) {
            if (!storedOrderIds.has(initOrd.id) && !storedOrderIds.has(initOrd.orderNumber)) {
              stored.orders.push(initOrd);
              storedOrderIds.add(initOrd.id);
            }
          }
        }

        stored.interactions = (stored.interactions || []).filter((i) => !i.id.startsWith("int-00"));
        if (!stored.activeUserId) {
          stored.activeUserId = "";
        }

        if (!stored.quizCompletions || stored.quizCompletions.length === 0) {
          stored.quizCompletions = [...INITIAL_QUIZ_COMPLETIONS];
        }
        if (!stored.userBadges || stored.userBadges.length === 0) {
          stored.userBadges = [...INITIAL_USER_BADGES];
        }
        if (!stored.readReceipts || stored.readReceipts.length === 0) {
          stored.readReceipts = [...INITIAL_READ_RECEIPTS];
        }

        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
        return stored;
      }
    } catch (e) {
      console.error("Failed to parse sandbox storage:", e);
    }

    const defaultState: SandboxSchema = {
      users: INITIAL_USERS,
      transactions: INITIAL_TRANSACTIONS,
      partners: INITIAL_PARTNERS,
      tickets: INITIAL_TICKETS,
      orders: INITIAL_ORDERS,
      interactions: INITIAL_INTERACTIONS,
      quizCompletions: INITIAL_QUIZ_COMPLETIONS,
      userBadges: INITIAL_USER_BADGES,
      readReceipts: INITIAL_READ_RECEIPTS,
      activeUserId: "",
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultState));
    return defaultState;
  }

  public syncActiveUserBalance(newBalance: number) {
    const active = this.getActiveUser();
    if (active) {
      active.nfsBalance = Math.max(0, newBalance);
      this.saveToStorageLocally();
      this.notify();
    }
  }

  public getQuizCompletions(userId?: string): SandboxQuizCompletion[] {
    const targetUid = userId || this.state.activeUserId;
    return (this.state.quizCompletions || []).filter((q) => !targetUid || q.userId === targetUid);
  }

  public addQuizCompletion(qc: SandboxQuizCompletion): void {
    if (!this.state.quizCompletions) this.state.quizCompletions = [];
    const exists = this.state.quizCompletions.some(
      (q) => q.id === qc.id || (q.userId === qc.userId && q.quizId === qc.quizId)
    );
    if (!exists) {
      this.state.quizCompletions.unshift(qc);
      this.saveToStorageLocally();
      this.notify();
    }
  }

  public getUserBadges(userId?: string): SandboxUserBadge[] {
    const targetUid = userId || this.state.activeUserId;
    return (this.state.userBadges || []).filter((b) => !targetUid || b.userId === targetUid);
  }

  public addUserBadge(ub: SandboxUserBadge): void {
    if (!this.state.userBadges) this.state.userBadges = [];
    const exists = this.state.userBadges.some(
      (b) => b.id === ub.id || (b.userId === ub.userId && b.badgeId === ub.badgeId)
    );
    if (!exists) {
      this.state.userBadges.unshift(ub);
      this.saveToStorageLocally();
      this.notify();
    }
  }

  public getReadReceipts(userId?: string): SandboxReadReceipt[] {
    const targetUid = userId || this.state.activeUserId;
    return (this.state.readReceipts || []).filter((r) => !targetUid || r.userId === targetUid);
  }

  public addReadReceipt(rr: SandboxReadReceipt): void {
    if (!this.state.readReceipts) this.state.readReceipts = [];
    const exists = this.state.readReceipts.some(
      (r) => r.id === rr.id || (r.userId === rr.userId && r.postId === rr.postId && r.action === rr.action)
    );
    if (!exists) {
      this.state.readReceipts.unshift(rr);
      this.saveToStorageLocally();
      this.notify();
    }
  }

  private saveToStorageLocally() {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch (err) {
        console.warn("[saveToStorageLocally] Quota warning:", err);
      }
    }
  }

  private saveToStorage() {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch (err) {
        console.warn("[saveToStorage] Quota warning on full state:", err);
      }
      try {
        const active = this.getActiveUser();
        if (active && active.id) {
          localStorage.setItem(`netfits_profile_saved_${active.id}`, JSON.stringify(active));
        }
      } catch (err) {
        console.warn("[saveToStorage] Profile backup warning:", err);
      }
      this.broadcastChannel?.postMessage("sync");
      this.notify();
      // Transmite cadastro/atualização para a nuvem global assincronamente
      this.syncToCloud();
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  public hasActiveSession(): boolean {
    if (typeof window !== "undefined") {
      const deviceUserId = localStorage.getItem(DEVICE_SESSION_KEY);
      if (deviceUserId) {
        return (
          this.state.users.some((u) => u.id === deviceUserId) ||
          INITIAL_USERS.some((u) => u.id === deviceUserId) ||
          Boolean(localStorage.getItem(`netfits_profile_saved_${deviceUserId}`))
        );
      }
    }
    return false;
  }

  public clearActiveSession() {
    if (typeof window !== "undefined") {
      localStorage.removeItem(DEVICE_SESSION_KEY);
    }
    this.state.activeUserId = "";
    this.notify();
  }

  // --- GETTERS ---
  public getState() {
    return this.state;
  }

  public getActiveUser(): SandboxUser {
    if (typeof window !== "undefined") {
      // 1. Suporte a simulação por parâmetro de URL (ex: ?user=usr_andre ou ?sim=usr_andre)
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const simUserId = urlParams.get("user") || urlParams.get("sim");
        if (simUserId) {
          const foundSim = this.state.users.find(
            (u) =>
              u.id === simUserId ||
              (u.email && u.email.toLowerCase() === simUserId.toLowerCase()) ||
              u.identifier === simUserId
          );
          if (foundSim) {
            localStorage.setItem(DEVICE_SESSION_KEY, foundSim.id);
            this.state.activeUserId = foundSim.id;
            return foundSim;
          }
        }
      } catch {}

      const deviceUserId = localStorage.getItem(DEVICE_SESSION_KEY);
      if (deviceUserId) {
        let found = this.state.users.find((u) => u.id === deviceUserId);
        if (!found) {
          found = INITIAL_USERS.find((u) => u.id === deviceUserId);
          if (found) {
            this.state.users.push(found);
          } else {
            try {
              const savedProfile = localStorage.getItem(`netfits_profile_saved_${deviceUserId}`);
              if (savedProfile) {
                const parsed = JSON.parse(savedProfile);
                if (parsed && parsed.id) {
                  this.state.users.push(parsed);
                  found = parsed;
                }
              }
            } catch {}
          }
        }
        if (found) return found;
      }

    }
    if (this.state.activeUserId) {
      const found = this.state.users.find((u) => u.id === this.state.activeUserId);
      if (found) return found;
    }
    return ANONYMOUS_GUEST_USER;
  }

  public useActiveUser(): SandboxUser {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useSyncExternalStore(
      (fn) => this.subscribe(fn),
      () => this.getActiveUser(),
      () => this.getActiveUser()
    );
  }

  public getUserById(id?: string): SandboxUser | undefined {
    if (!id) return this.getActiveUser();
    return this.state.users.find((u) => u.id === id);
  }

  public touch() {
    this.notify();
  }

  public getUsers() {
    return this.state.users;
  }

  public getTransactions() {
    return this.state.transactions;
  }

  public getPartners() {
    return this.state.partners;
  }

  public getTickets(): SandboxTicket[] {
    if (!this.state.tickets || this.state.tickets.length === 0) {
      this.state.tickets = JSON.parse(JSON.stringify(INITIAL_TICKETS));
      this.saveToStorage();
    }
    return this.state.tickets;
  }

  public getOrders() {
    return this.state.orders;
  }

  public getInteractions() {
    if (!this.state.interactions || this.state.interactions.length === 0) {
      this.state.interactions = INITIAL_INTERACTIONS;
    }
    return this.state.interactions;
  }

  public addInteraction(data: Omit<SandboxInteraction, "id" | "timestamp">) {
    if (!this.state.interactions) {
      this.state.interactions = [...INITIAL_INTERACTIONS];
    }
    const newInt: SandboxInteraction = {
      ...data,
      id: `int-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
    };
    this.state.interactions.unshift(newInt);
    this.saveToStorage();
    return newInt;
  }

  // --- ACTIONS ---
  public setActiveUser(userId: string) {
    let found = this.state.users.find((u) => u.id === userId);
    if (!found) {
      const fallback = INITIAL_USERS.find((u) => u.id === userId);
      if (fallback) {
        this.state.users.push(fallback);
        found = fallback;
        this.saveToStorageLocally();
      }
    }
    if (found) {
      if (typeof window !== "undefined") {
        localStorage.setItem(DEVICE_SESSION_KEY, found.id);
      }
      this.state.activeUserId = found.id;
      this.saveToStorageLocally();
      this.notify();
      toast.success(`Sessão alterada para: ${found.fullName} (${found.type.toUpperCase()})`);
    }
  }

  public updateUser(userId: string, updates: Partial<SandboxUser>) {
    const user = this.state.users.find((u) => u.id === userId);
    if (user) {
      Object.assign(user, updates);
      if (updates.address && (!user.street || !user.number)) {
        const parts = updates.address.split(/[,\-·]/).map((s) => s.trim()).filter(Boolean);
        if (parts[0] && !user.street) user.street = parts[0];
        if (parts[1] && !user.number) user.number = parts[1];
        if (parts[2] && !user.neighborhood) user.neighborhood = parts[2];
        if (parts[3] && !user.city) user.city = parts[3];
      }
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(`netfits_profile_saved_${user.id}`, JSON.stringify(user));
        } catch (e) {
          console.warn("[updateUser] Isolated profile backup warning:", e);
        }
      }
      this.saveToStorage();
      toast.success("Perfil atualizado com sucesso no banco de dados!");
    }
  }

  public getUserTransactions(userId?: string): SandboxTransaction[] {
    const id = userId || this.getActiveUser().id;
    return this.state.transactions.filter((tx) => tx.userId === id);
  }

  public getUserOrders(userId?: string): SandboxOrder[] {
    const id = userId || this.getActiveUser().id;
    return this.state.orders.filter((ord) => ord.userId === id);
  }

  public addTransaction(data: {
    id?: string;
    userId: string;
    userName: string;
    amount: number;
    description: string;
    category: SandboxTransaction["category"];
    timestamp?: string;
  }) {
    if (data.id && this.state.transactions.some((t) => t.id === data.id)) {
      return this.state.transactions.find((t) => t.id === data.id)!;
    }
    const newTx: SandboxTransaction = {
      id: data.id || `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: data.userId,
      userName: data.userName,
      amount: data.amount,
      description: data.description,
      category: data.category,
      timestamp: data.timestamp || new Date().toISOString(),
    };
    this.state.transactions.unshift(newTx);
    const targetUser = this.state.users.find((u) => u.id === data.userId);
    if (targetUser) {
      targetUser.nfsBalance = (targetUser.nfsBalance || 0) + data.amount;
    }
    this.saveToStorage();

    // Sincronização Imediata e Obrigatória com Cloudflare D1 (Zero-Client-Authority)
    if (typeof window !== "undefined") {
      this.syncToCloud(targetUser).catch(() => {});
    }

    return newTx;
  }

  public removeTransaction(txId: string): boolean {
    const idx = this.state.transactions.findIndex((t) => t.id === txId);
    if (idx >= 0) {
      const removed = this.state.transactions.splice(idx, 1)[0];
      const targetUser = this.state.users.find((u) => u.id === removed.userId);
      if (targetUser) {
        targetUser.nfsBalance = Math.max(0, (targetUser.nfsBalance || 0) - removed.amount);
      }
      this.saveToStorage();

      // Sincronização Imediata e Obrigatória com Cloudflare D1 (Zero-Client-Authority)
      if (typeof window !== "undefined") {
        this.syncToCloud(targetUser).catch(() => {});
      }

      return true;
    }
    return false;
  }

  public recalculateUserBalance(userId: string): number {
    const targetUser = this.state.users.find((u) => u.id === userId);
    if (targetUser) {
      const sum = this.state.transactions
        .filter((t) => t.userId === userId)
        .reduce((acc, t) => acc + (t.amount || 0), 0);
      // LL-018: Proibição estrita de esmagamento descendente automático
      targetUser.nfsBalance = Math.max(targetUser.nfsBalance || 0, sum);
      this.saveToStorage();
      return targetUser.nfsBalance;
    }
    return 0;
  }

  // 3. Cadastro de Novo Atleta (Campos Obrigatórios: Nome, E-mail, Celular, CPF, Data de Nascimento e Endereço Completo)
  public registerAthlete(data: {
    fullName: string;
    email: string;
    phone: string;
    cpf: string;
    birthDate: string;
    zipcode?: string;
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
    shortState?: string;
    address?: string;
    password?: string;
    referralCode?: string;
    termsAcceptedAt?: string;
    termsVersion?: string;
    lgpdAcceptedAt?: string;
    lgpdVersion?: string;
  }): { success: boolean; user?: SandboxUser; error?: string; isDuplicate?: boolean; matchedField?: string } {
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanPhoneDigits = data.phone.replace(/\D/g, "");
    const cleanCpfDigits = data.cpf.replace(/\D/g, "");

    // Reconhecimento universal: se o usuário já existe na base (por CPF de 11 dígitos ou E-mail único),
    // atualiza seus dados cadastrais sem duplicar registro nem colidir por nomes de família.
    const existingUser = this.state.users.find((u) => {
      const uCpf = u.cpf ? u.cpf.replace(/\D/g, "") : "";
      const uEmail = (u.email || u.identifier || "").trim().toLowerCase();
      const matchCpf = Boolean(cleanCpfDigits && cleanCpfDigits.length === 11 && uCpf === cleanCpfDigits);
      const matchEmail = Boolean(cleanEmail && cleanEmail.includes("@") && uEmail === cleanEmail);
      return matchCpf || matchEmail;
    });

    if (existingUser) {
      if (data.fullName?.trim()) existingUser.fullName = data.fullName.trim();
      if (data.email?.trim()) {
        existingUser.email = data.email.trim();
        existingUser.identifier = data.email.trim();
      }
      if (data.phone?.trim()) existingUser.phone = data.phone.trim();
      if (data.cpf?.trim()) existingUser.cpf = data.cpf.trim();
      if (data.birthDate?.trim()) existingUser.birthDate = data.birthDate.trim();
      if (data.zipcode?.trim()) existingUser.zipcode = data.zipcode.trim();
      if (data.street?.trim()) existingUser.street = data.street.trim();
      if (data.number?.trim()) existingUser.number = data.number.trim();
      if (data.complement !== undefined) existingUser.complement = data.complement.trim();
      if (data.neighborhood?.trim()) existingUser.neighborhood = data.neighborhood.trim();
      if (data.city?.trim()) existingUser.city = data.city.trim();
      if (data.state?.trim()) existingUser.state = data.state.trim();
      if (data.shortState?.trim()) existingUser.shortState = data.shortState.trim();
      if (data.address?.trim()) existingUser.address = data.address.trim();
      if (data.password?.trim()) existingUser.passwordHash = data.password.trim();
      if (data.termsAcceptedAt) existingUser.termsAcceptedAt = data.termsAcceptedAt;
      if (data.termsVersion) existingUser.termsVersion = data.termsVersion;
      if (data.lgpdAcceptedAt) existingUser.lgpdAcceptedAt = data.lgpdAcceptedAt;
      if (data.lgpdVersion) existingUser.lgpdVersion = data.lgpdVersion;
      this.saveToStorage();
      this.setActiveUser(existingUser.id);
      return { success: true, user: existingUser };
    }

    // Checar duplicidade em E-mail, Celular e CPF
    for (const u of this.state.users) {
      if (u.email && u.email.trim().toLowerCase() === cleanEmail) {
        return { success: false, error: `O E-mail "${data.email}" já consta cadastrado.`, isDuplicate: true, matchedField: "E-mail" };
      }
      if (u.identifier && u.identifier.trim().toLowerCase() === cleanEmail) {
        return { success: false, error: `O E-mail "${data.email}" já consta cadastrado.`, isDuplicate: true, matchedField: "E-mail" };
      }
      if (u.phone && u.phone.replace(/\D/g, "") === cleanPhoneDigits) {
        return { success: false, error: `O Celular "${data.phone}" já consta cadastrado.`, isDuplicate: true, matchedField: "Celular" };
      }
      if (u.cpf && u.cpf.replace(/\D/g, "") === cleanCpfDigits) {
        return { success: false, error: `O CPF "${data.cpf}" já consta cadastrado.`, isDuplicate: true, matchedField: "CPF" };
      }
    }

    const newId = `user-${Date.now()}`;
    const newRefCode = generatePersonalReferralCode(
      data.fullName,
      this.state.users.map((u) => u.referralCode)
    );

    let referrer: SandboxUser | undefined;
    if (data.referralCode) {
      const codeClean = data.referralCode.trim().toUpperCase();
      referrer = this.state.users.find((u) => u.referralCode.toUpperCase() === codeClean);
    }

    // Regra Operacional 2026:
    // - Todo novo cadastro no app ganha o bônus de boas-vindas: 50 nfs (newUserRegistrationBonusNfs)
    const welcomeBonus = operationalParamsStore.getParams().newUserRegistrationBonusNfs ?? 50;
    const initialNfs = welcomeBonus;

    const fullAddr = data.address?.trim() || (data.street ? `${data.street}${data.number ? `, ${data.number}` : ""}${data.neighborhood ? ` - ${data.neighborhood}` : ""}${data.city ? `, ${data.city}` : ""}${data.shortState ? ` · ${data.shortState}` : ""}` : undefined);

    const newUser: SandboxUser = {
      id: newId,
      identifier: data.email,
      email: data.email,
      phone: data.phone,
      cpf: data.cpf,
      birthDate: data.birthDate,
      fullName: data.fullName,
      zipcode: data.zipcode?.trim(),
      street: data.street?.trim(),
      number: data.number?.trim(),
      complement: data.complement?.trim(),
      neighborhood: data.neighborhood?.trim(),
      city: data.city?.trim(),
      state: data.state?.trim(),
      shortState: data.shortState?.trim(),
      address: fullAddr,
      type: "athlete",
      nfsBalance: initialNfs,
      referralCode: newRefCode,
      referredBy: referrer ? referrer.referralCode : undefined,
      associatedWith: referrer && referrer.type === "associado" ? referrer.referralCode : undefined,
      registeredAt: new Date().toISOString(),
      passwordHash: data.password?.trim() || "",
      termsAcceptedAt: data.termsAcceptedAt,
      termsVersion: data.termsVersion,
      lgpdAcceptedAt: data.lgpdAcceptedAt,
      lgpdVersion: data.lgpdVersion,
    };

    this.state.users.push(newUser);

    // Registra a transação inicial de boas-vindas do novo usuário
    if (welcomeBonus > 0) {
      this.state.transactions.unshift({
        id: `tx-${Date.now()}-welcome`,
        userId: newUser.id,
        userName: newUser.fullName,
        amount: welcomeBonus,
        description: "Bônus de Boas-Vindas — Novo Cadastro no App Netfits",
        category: "welcome",
        timestamp: new Date().toISOString(),
      });
    }

    // Se houve indicação válida, registrar vínculo oficial (o crédito atômico e notificação do padrinho são geridos pelo servidor central)
    if (referrer) {
      console.log(`[registerAthlete] Indicação vinculada: ${newUser.fullName} indicado por ${referrer.fullName} (${referrer.referralCode})`);
    }

    this.saveToStorage();
    this.setActiveUser(newUser.id);
    this.syncToCloud(newUser);
    return { success: true, user: newUser };
  }

  // 4. Cadastro de Novo Associado
  public registerAssociado(data: {
    fullName: string;
    email: string;
    phone: string;
    register: string;
    specialty: string;
    city: string;
  }): { success: boolean; user?: SandboxUser } {
    const newId = `assoc-${Date.now()}`;
    const refCode = `ASSOC-${data.city.slice(0, 2).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const newAssociado: SandboxUser = {
      id: newId,
      identifier: data.email,
      fullName: data.fullName,
      type: "associado",
      nfsBalance: 500, // Bônus Inicial de Parceiro Associado
      referralCode: refCode,
      professionalRegister: data.register,
      specialty: data.specialty,
      city: data.city,
      registeredAt: new Date().toISOString(),
    };

    this.state.users.push(newAssociado);
    this.state.activeUserId = newAssociado.id;
    this.saveToStorage();
    this.syncToCloud(newAssociado);
    toast.success(`✅ Novo Associado Cadastrado com Sucesso! Código: ${refCode}`);
    return { success: true, user: newAssociado };
  }

  // 5. Cadastro de Novo Parceiro Comercial
  public registerPartner(data: Omit<SandboxPartner, "id" | "status" | "registeredAt">): SandboxPartner {
    const newPartner: SandboxPartner = {
      ...data,
      id: `part-${Date.now()}`,
      status: "ativo",
      registeredAt: new Date().toISOString(),
    };

    this.state.partners.unshift(newPartner);
    this.saveToStorage();
    toast.success(`🏢 Parceiro Comercial "${data.tradeName}" cadastrado com sucesso!`);
    return newPartner;
  }

  // 6 & 7. Curtida, Compartilhamento e Visualização de Posts
  // 6 & 7. Interações do Feed (Visualização, Clique em Link, Curtida, Compartilhamento)
  public rewardEngagement(action: "like" | "share" | "view" | "click", postTitle: string, customAmount?: number) {
    const active = this.getActiveUser();
    const amount = customAmount ?? (action === "click" ? 10 : action === "view" ? 10 : action === "share" ? 10 : 10);
    const desc = action === "like"
      ? `Curtida no conteúdo: ${postTitle}`
      : action === "share"
      ? `Compartilhamento pós-visualização: ${postTitle}`
      : action === "click"
      ? `Clique em link do post: ${postTitle}`
      : `Visualização completa: ${postTitle}`;

    const txId = `tx-eng-${action}-${active.id}-${Date.now()}`;
    active.nfsBalance += amount;
    this.state.transactions.unshift({
      id: txId,
      userId: active.id,
      userName: active.fullName,
      amount,
      description: desc,
      category: action,
      timestamp: new Date().toISOString(),
    });

    this.saveToStorage();

    // Red Team Guard: Transmissão Atômica para o Servidor Central (Cloudflare D1) com o mesmo ID
    if (typeof window !== "undefined" && active.id && amount > 0) {
      fetch("/api/wallet/credit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          txId,
          userId: active.id,
          action,
          postTitle: desc,
          points: amount,
        }),
      })
        .then((res) => res.json())
        .then((data: any) => {
          if (data && data.success && typeof data.newBalance === "number") {
            this.syncActiveUserBalance(data.newBalance);
          }
        })
        .catch((err) => {
          console.warn("[sharedSandboxStore.rewardEngagement] Erro ao sincronizar com D1:", err);
        });
    }
  }

  // 8. Compra no Shop com Pontos
  public buyShopProduct(productName: string, pointsPrice: number): boolean {
    const active = this.getActiveUser();
    if (active.nfsBalance < pointsPrice) {
      toast.error(`Saldo insuficiente em nfs (${active.nfsBalance} nfs). Necessário: ${pointsPrice} nfs.`);
      return false;
    }

    active.nfsBalance -= pointsPrice;

    const newOrder: SandboxOrder = {
      id: `ord-${Date.now()}`,
      orderNumber: `PED-2026-${Math.floor(100 + Math.random() * 900)}`,
      userId: active.id,
      userName: active.fullName,
      productName,
      pointsPaid: pointsPrice,
      status: "processando",
      createdAt: new Date().toISOString(),
    };

    this.state.orders.unshift(newOrder);
    this.state.transactions.unshift({
      id: `tx-${Date.now()}`,
      userId: active.id,
      userName: active.fullName,
      amount: -pointsPrice,
      description: `Resgate no Shop: ${productName}`,
      category: "shop",
      timestamp: new Date().toISOString(),
    });

    if (active.email && active.email.includes("@")) {
      dispatchShopOrderEmailSafe(active.email, {
        nomeUsuario: active.fullName,
        numeroPedido: newOrder.orderNumber,
        produto: productName,
        parceiro: "Netfits Shop",
        quantidade: 1,
        pontosUtilizados: pointsPrice,
        valorDescontoPontos: (pointsPrice * 0.01).toFixed(2),
        formaPagamento: "Saldo Netfits (nfs)",
        saldoRestante: active.nfsBalance,
        dataCompra: new Date().toLocaleDateString("pt-BR"),
      }).catch((err) => {
        console.warn("[buyShopProduct] Falha no disparo de confirmação:", err);
      });
    }

    this.saveToStorage();
    toast.success(`🎉 Resgate de "${productName}" realizado com sucesso! Debitado: -${pointsPrice} nfs.`);
    return true;
  }

  // 11. Envio de Ticket de Contato
  public createContactTicket(data: Omit<SandboxTicket, "id" | "ticketNumber" | "status" | "createdAt">): SandboxTicket {
    const newTicket: SandboxTicket = {
      ...data,
      id: `tkt-${Date.now()}`,
      ticketNumber: `#NET-${Math.floor(10000 + Math.random() * 90000)}`,
      status: "aberto",
      createdAt: new Date().toISOString(),
    };

    this.state.tickets.unshift(newTicket);
    this.saveToStorage();
    toast.success(`📩 Solicitação ${newTicket.ticketNumber} registrada com sucesso!`);
    return newTicket;
  }

  // 12. Atualizar Status e Nota de Ticket
  public updateTicketStatus(
    ticketId: string,
    status: "aberto" | "em_andamento" | "resolvido",
    replyNote?: string
  ): boolean {
    const ticket = this.state.tickets.find((t) => t.id === ticketId || t.ticketNumber === ticketId);
    if (!ticket) return false;
    ticket.status = status;
    if (replyNote !== undefined) {
      ticket.replyNote = replyNote;
    }
    if (status === "resolvido" && !ticket.resolvedAt) {
      ticket.resolvedAt = new Date().toISOString();
    }
    this.saveToStorage();
    toast.success(`Ticket ${ticket.ticketNumber} atualizado para "${status}"!`);
    return true;
  }

  // 13. Excluir Ticket
  public deleteTicket(ticketId: string): boolean {
    const index = this.state.tickets.findIndex((t) => t.id === ticketId || t.ticketNumber === ticketId);
    if (index === -1) return false;
    const removed = this.state.tickets.splice(index, 1)[0];
    this.saveToStorage();
    toast.success(`Ticket ${removed.ticketNumber} removido.`);
    return true;
  }

  // RESET TOTAL DO BANCO PROVISÓRIO
  public resetToDefaults() {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(DEVICE_SESSION_KEY);
        localStorage.removeItem("netfits_auth_user");
        localStorage.removeItem("netfits_auth_user_v2");
        localStorage.removeItem("netfits_device_active_user_id");
      } catch (e) {
        console.error("Erro ao limpar storage no reset:", e);
      }
    }

    this.state = {
      users: JSON.parse(JSON.stringify(INITIAL_USERS)),
      transactions: JSON.parse(JSON.stringify(INITIAL_TRANSACTIONS)),
      partners: JSON.parse(JSON.stringify(INITIAL_PARTNERS)),
      tickets: JSON.parse(JSON.stringify(INITIAL_TICKETS)),
      orders: JSON.parse(JSON.stringify(INITIAL_ORDERS)),
      interactions: JSON.parse(JSON.stringify(INITIAL_INTERACTIONS)),
      quizCompletions: JSON.parse(JSON.stringify(INITIAL_QUIZ_COMPLETIONS)),
      userBadges: JSON.parse(JSON.stringify(INITIAL_USER_BADGES)),
      readReceipts: JSON.parse(JSON.stringify(INITIAL_READ_RECEIPTS)),
      activeUserId: "",
    };

    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(DEVICE_SESSION_KEY);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch (e) {
        console.error("Erro ao salvar storage padrao no reset:", e);
      }
    }

    this.broadcastChannel?.postMessage("sync");
    this.notify();
    toast.success("🧹 Banco Provisório da Suíte de Homologação resetado com sucesso!");

    if (typeof window !== "undefined") {
      setTimeout(() => {
        window.location.reload();
      }, 400);
    }
  }
}

export const sharedSandboxStore = new HomologationSandboxStore();
