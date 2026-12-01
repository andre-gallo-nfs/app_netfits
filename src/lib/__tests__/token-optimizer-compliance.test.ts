import { describe, it, expect } from "vitest";
import { tokenOptimizer } from "../ai/token-optimizer";
import { DEFAULT_OPERATIONAL_PARAMS } from "../operational-params-store";

describe("TokenOptimizer Compliance & Business Rules (Carlos Formigari Directives)", () => {
  const dummyContext = {
    nfsBalance: 1196,
    cppResgateBrl: 0.01,
    userCategory: "atleta",
    user: {
      id: "usr-carlos",
      fullName: "Carlos Formigari",
      email: "carlos@example.com",
      referralCode: "CARLOS2026",
      referralsCount: 3,
      transactionsCount: 12,
      plan: "free",
      isClubMember: false,
    },
    params: DEFAULT_OPERATIONAL_PARAMS,
  };

  it("1. 'O que ganho aqui?' deve explicar o ecossistema 100% gratuito v1.0 sem cotação em reais ou assinatura paga", () => {
    const res = tokenOptimizer.evaluateQuery("O que ganho aqui?", dummyContext);
    expect(res.handled).toBe(true);

    // Deve apresentar os benefícios 100% gratuitos da v1.0
    expect(res.text).toContain("100% gratuito");
    expect(res.text).toContain("+50 nfs");
    expect(res.text).toContain("Quizzes pedagógicos");
    expect(res.text).toContain("4 nfs por R$ 1,00 gasto");

    // PROIBIDO na v1.0 (Opção A App Store): NUNCA citar assinatura paga ou cotação fixa em reais
    expect(res.text).not.toContain("R$ 19,90");
    expect(res.text).not.toContain("R$ 0,01");
    expect(res.text).not.toContain("100 nfs = R$ 1,00");
    expect(res.text).not.toContain("100 nfs equivalem a R$ 1,00");
    expect(res.text).not.toContain("R$ 11,96");
  });

  it("2. Consulta sobre treinos deve orientar gratuitamente para Feed educativo, Quizzes e Shop sem mencionar assinatura paga", () => {
    const res = tokenOptimizer.evaluateQuery("Quantos pontos ganho por treino com meu Garmin?", dummyContext);
    expect(res.handled).toBe(true);
    expect(res.text).toContain("Quizzes pedagógicos no Feed");
    expect(res.text).toContain("4 nfs por R$ 1,00 gasto");
    expect(res.route).toBe("/feed");

    // Nenhuma assinatura paga nem paridade fixa
    expect(res.text).not.toContain("R$ 19,90");
    expect(res.text).not.toContain("R$ 0,01");
    expect(res.text).not.toContain("100 nfs = R$ 1,00");
  });

  it("3. Consulta sobre Feed deve especificar Quizzes pedagógicos e 0 nfs na leitura simples", () => {
    const res = tokenOptimizer.evaluateQuery("Como ganhar pontos lendo artigos no feed?", dummyContext);
    expect(res.handled).toBe(true);
    expect(res.text).toContain("Quizzes Pedagógicos de Fixação");
    expect(res.text).toContain("+5 nfs");
    expect(res.text).toContain("+10 nfs");
    expect(res.text).toContain("não gera pontos diretamente");
    expect(res.text).not.toContain("+10 nfs por leitura de post");
  });

  it("4. Consulta sobre planos/assinatura deve confirmar gratuidade total da v1.0 sem cobrança mensal", () => {
    const res = tokenOptimizer.evaluateQuery("Quais os benefícios do Clube Netfits?", dummyContext);
    expect(res.handled).toBe(true);
    expect(res.text).toContain("100% gratuito");
    expect(res.text).toContain("sem nenhuma assinatura ou cobrança mensal");
    expect(res.text).not.toContain("R$ 19,90");
    expect(res.route).toBe("/feed");
  });

  it("5. Fallback para perguntas não mapeadas não deve conter saldo em R$, cotação fixa nem assinatura paga", () => {
    const res = tokenOptimizer.evaluateQuery("Pergunta aleatória sobre o futuro da longevidade", dummyContext);
    expect(res.handled).toBe(false);
    expect(res.text).toContain("1.196 nfs");
    expect(res.text).toContain("100% gratuito");

    // Verifica remoção de conversão em dinheiro e assinatura paga
    expect(res.text).not.toContain("R$ 19,90");
    expect(res.text).not.toContain("R$ 11,96");
    expect(res.text).not.toContain("100 nfs equivalem a R$ 1,00");
    expect(res.text).not.toContain("lendo artigos no Feed (+10 nfs)");
  });

  it("6. Todas as respostas determinísticas devem estar livres de 'R$ 0,01' e '100 nfs = R$ 1,00'", () => {
    const testQueries = [
      "Qual meu saldo?",
      "Quanto vale 1 nfs?",
      "Quero comprar um tênis no shop",
      "Como assinar o clube?",
      "Posso treinar na esteira?",
      "Como indicar um amigo?",
      "O que tem no feed?",
      "Quem é a Dra Isabella?",
      "Quando vencem meus pontos?",
      "Como funciona a biometria?",
      "O que ganho aqui?",
    ];

    for (const q of testQueries) {
      const response = tokenOptimizer.evaluateQuery(q, dummyContext);
      expect(response.text).not.toContain("R$ 0,01");
      expect(response.text).not.toContain("100 nfs = R$ 1,00");
      expect(response.text).not.toContain("100 nfs equivalem a R$ 1,00");
      expect(response.text).not.toContain("R$ 11,96");
    }
  });

  it("7. CFM Compliance: Médicos Fibios identificados estritamente como fundadores da Fibios sem cashback de consultas", () => {
    const res = tokenOptimizer.evaluateQuery("Posso agendar consulta médica na Fibios e ganhar pontos?", dummyContext);
    expect(res.handled).toBe(true);
    expect(res.text).toContain("Dra. Isabella Formigari");
    expect(res.text).toContain("Médica CRM-SP 282951, sócia fundadora da Fibios");
    expect(res.text).toContain("Dr. Franco Merici");
    expect(res.text).toContain("Médico CRM-SP 212567, sócio fundador da Fibios");
    expect(res.text).toContain("curadoria médica e científica");
    expect(res.text).toContain("Fibios Score");
    expect(res.text).toContain("não comercializa consultas nem oferece cashback em atos médicos");
    expect(res.text).not.toContain("médicos especialistas");
    expect(res.text).not.toContain("agendar consulta com desconto");
  });
});
