import { AieQuestion } from './aie-content';

// Conteudo revisado (versao 2) das questoes: renomeacao "Solucao/Ferramenta" -> "sistema de IA",
// ajustes de redacao (revisao Camila) e mudancas estruturais (M.7/A.13, M.6/A.10, B.7/M.16/A.30,
// M.9/A.16, Q10, M.1/A.1). O v1 permanece intacto em AIE_QUESTIONS (aie-content.ts).
// Aplicado as linhas vivas (por code, apenas onde version = 1) pela migration
// 1731544200000-UpdateQuestionsContentV2.ts.

export const AIE_QUESTIONS_V2: AieQuestion[] = [
  {
    "code": "PT_Q1_NOME_PROJETO",
    "session_code": "classificacaoDeRisco",
    "text": "Nome do projeto/sistema de IA:",
    "type": "text",
    "weights": 0,
    "options": [],
    "is_critical": false,
    "active": true,
    "order": 1,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Analista de Negócio",
      "Gestor de Negócio/Cliente"
    ]
  },
  {
    "code": "PT_Q2_ORGAO",
    "session_code": "classificacaoDeRisco",
    "text": "Órgão/Entidade Responsável:",
    "type": "text",
    "weights": 0,
    "options": [],
    "is_critical": false,
    "active": true,
    "order": 2,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Analista de Negócio",
      "Gestor de Negócio/Cliente"
    ]
  },
  {
    "code": "PT_Q3_FINALIDADE",
    "session_code": "classificacaoDeRisco",
    "text": "Descreva a principal finalidade e os objetivos do sistema de IA:",
    "type": "textarea",
    "weights": 0,
    "options": [],
    "is_critical": false,
    "active": true,
    "order": 3,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Analista de Negócio",
      "Gestor de Negócio/Cliente",
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "PT_Q4_TIPO_IA",
    "session_code": "classificacaoDeRisco",
    "text": "Qual(is) tipo(s) de tecnologia de IA são empregada(s)? (Selecione todas as aplicáveis)",
    "type": "checkbox",
    "weights": 1,
    "options": [
      {
        "text": "Sistemas Especialistas / Baseados em Regras Lógicas",
        "value": "especialista",
        "points": 0
      },
      {
        "text": "Aprendizado de Máquina Clássico (ex., regressão, árvores de decisão, SVM)",
        "value": "classico",
        "points": 1
      },
      {
        "text": "Redes Neurais Profundas (ex., CNNs, RNNs, Transformers – arquiteturas de IA que não têm, necessariamente, a geração de conteúdo como função principal)",
        "value": "redes_neurais",
        "points": 2
      },
      {
        "text": "Processamento de imagem ou audio",
        "value": "audio_video",
        "points": 2
      },
      {
        "text": "Processamento de Linguagem Natural (PLN) – para análise, classificação, extração (não primariamente generativo)",
        "value": "pln_ng",
        "points": 2
      },
      {
        "text": "Robótica Autônoma com capacidade de aprendizado",
        "value": "robotica",
        "points": 3
      },
      {
        "text": "IA Generativa (ex., LLMs para geração de texto, imagens, código; GANs)",
        "value": "ia_generativa",
        "points": 4
      },
      {
        "text": "Reconhecimento Biométrico (ex., facial, digital, voz)",
        "value": "biometrico",
        "points": 5
      },
      {
        "text": "Outro",
        "value": "outro_pt_q4",
        "points": 2
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 4,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Analista de Negócio",
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "PT_Q5_DECISOES_IA",
    "session_code": "classificacaoDeRisco",
    "text": "O sistema de IA tomará decisões, fará recomendações ou realizará ações?",
    "type": "radio",
    "weights": 1.5,
    "options": [
      {
        "text": "Apenas processa informações para análise humana, sem recomendações diretas.",
        "value": "processa_info",
        "points": 0
      },
      {
        "text": "Fornecerá recomendações para apoiar decisões humanas, em que a pessoa tem a palavra final e pode facilmente ignorar a recomendação.",
        "value": "suporte_revisao_facil",
        "points": 1
      },
      {
        "text": "Fará recomendações que influenciam fortemente decisões humanas e das quais é difícil para uma pessoa discordar.",
        "value": "influencia_forte",
        "points": 3
      },
      {
        "text": "Tomará decisões ou realizará ações de forma autônoma com impacto direto em indivíduos ou processos, mas com possibilidade de revisão/reversão humana ANTES do impacto final.",
        "value": "autonoma_revisao_pre",
        "points": 4
      },
      {
        "text": "Tomará decisões ou realizará ações de forma autônoma com impacto direto, e a revisão humana só é possível APÓS o impacto, ou é muito limitada.",
        "value": "autonoma_revisao_pos",
        "points": 6,
        "trigger_if_selected": "ALTO_RISCO"
      },
      {
        "text": "Tomará decisões ou realizará ações de forma totalmente autônoma, sem previsão de intervenção humana rotineira.",
        "value": "totalmente_autonoma",
        "points": 8
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 5,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Analista de Negócio",
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "PT_Q7_DADOS_PESSOAIS",
    "session_code": "classificacaoDeRisco",
    "text": "O sistema de IA realizará o tratamento de dados pessoais, conforme definido pela LGPD?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Não, o sistema de IA não realizará o tratamento de dados pessoais.",
        "value": "nao_dp",
        "points": 0
      },
      {
        "text": "Sim.",
        "value": "sim_dp",
        "points": 2
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 6,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Analista de Negócio",
      "Desenvolvedor/Cientista de Dados",
      "Especialista em Privacidade (PPD)"
    ]
  },
  {
    "code": "PT_Q8_DADOS_SENSIVEIS",
    "session_code": "classificacaoDeRisco",
    "text": "Os dados pessoais processados incluem dados pessoais sensíveis? (por exemplo: dados sobre origem racial ou étnica, saúde, opinião política, ou dados biométricos).",
    "type": "radio",
    "weights": 1.5,
    "options": [
      {
        "text": "Sim, processará dados pessoais sensíveis.",
        "value": "sim_sensiveis",
        "points": 6,
        "trigger_if_selected": "ALTO_RISCO"
      },
      {
        "text": "Não, processará apenas dados pessoais comuns (não sensíveis).",
        "value": "nao_sensiveis",
        "points": 1
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 7,
    "version": 1,
    "conditional_field": "PT_Q7_DADOS_PESSOAIS",
    "conditional_value": "sim_dp",
    "actors": [
      "Analista de Negócio",
      "Desenvolvedor/Cientista de Dados",
      "Especialista em Privacidade (PPD)"
    ]
  },
  {
    "code": "PT_Q9_VOLUME_TITULARES",
    "session_code": "classificacaoDeRisco",
    "text": "(Se respondeu Sim à questão sobre tratamento de dados pessoais) Qual o volume aproximado de titulares de dados pessoais afetados?",
    "type": "radio",
    "weights": 0.5,
    "options": [
      {
        "text": "Pequeno (ex., até 1.000 titulares)",
        "value": "pequeno",
        "points": 0
      },
      {
        "text": "Médio (ex., de 1.001 a 100.000 titulares)",
        "value": "medio_vol",
        "points": 1
      },
      {
        "text": "Grande (ex., de 100.001 a 2.000.000 titulares)",
        "value": "grande_vol",
        "points": 2
      },
      {
        "text": "Muito Grande (ex., mais de 2.000.000 titulares)",
        "value": "muito_grande_vol",
        "points": 3
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 8,
    "version": 1,
    "conditional_field": "PT_Q7_DADOS_PESSOAIS",
    "conditional_value": "sim_dp",
    "actors": [
      "Analista de Negócio",
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "PT_Q11_IMPACTO_DIREITOS",
    "session_code": "classificacaoDeRisco",
    "text": "O sistema de IA tem potencial para impactar significativamente o acesso de indivíduos a serviços essenciais, benefícios, oportunidades, direitos fundamentais, violação à integridade física, direito à imagem ou reputação, perda de valores financeiros ou roubo de identidade?",
    "type": "radio",
    "weights": 1.5,
    "options": [
      {
        "text": "Não se espera um impacto direto que seja significativo.",
        "value": "nenhum_sig",
        "points": 0
      },
      {
        "text": "Sim, impacto potencial baixo e indireto, facilmente mitigável — ou seja, que pode ser reduzido ou controlado.",
        "value": "baixo_indireto",
        "points": 2
      },
      {
        "text": "Sim, impacto potencial moderado, que requer análise e medidas específicas de mitigação.",
        "value": "moderado_direitos",
        "points": 4
      },
      {
        "text": "Sim, impacto potencial alto, podendo restringir ou negar direitos ou acesso a serviços essenciais.",
        "value": "alto_direitos",
        "points": 7,
        "trigger_if_selected": "ALTO_RISCO"
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 9,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Analista de Negócio",
      "Desenvolvedor/Cientista de Dados",
      "Especialista em Ética/Risco de IA"
    ]
  },
  {
    "code": "PT_Q12_CONTEXTOS_ALTO_RISCO",
    "session_code": "classificacaoDeRisco",
    "text": "O sistema de IA será utilizado em contextos que podem ser considerados de risco excessivo, com potencial para consequências significativas, irreversíveis ou de difícil reparação para os indivíduos? Ou seja, o sistema de IA tem algum dos propósitos abaixo?",
    "type": "checkbox",
    "weights": 2,
    "options": [
      {
        "text": "Instigar ou induzir o comportamento de uma pessoa ou de grupos de maneira que cause danos à saúde, à segurança ou a outros direitos fundamentais próprios ou de terceiros.",
        "value": "art-13-alinea-a",
        "points": 25,
        "trigger_if_selected": "EXCESSIVO"
      },
      {
        "text": "Explorar quaisquer vulnerabilidades de uma pessoa ou de grupos com o objetivo ou o efeito de induzir o seu comportamento de maneira que cause danos à saúde, à segurança ou a outros direitos fundamentais próprios ou de terceiros.",
        "value": "art-13-alinea-b",
        "points": 25,
        "trigger_if_selected": "EXCESSIVO"
      },
      {
        "text": "Avaliar os traços de personalidade, as características ou o comportamento passado, criminal ou não, de uma pessoa ou de grupos, para avaliar o risco de cometimento de crimes, de infrações ou de reincidência.",
        "value": "art-13-alinea-c",
        "points": 25,
        "trigger_if_selected": "EXCESSIVO"
      },
      {
        "text": "Possibilitar a produção ou disseminação ou facilitar a criação de material que caracterize ou represente abuso ou exploração sexual de crianças e adolescentes.",
        "value": "art-13-alinea-d",
        "points": 25,
        "trigger_if_selected": "EXCESSIVO"
      },
      {
        "text": "Avaliar, classificar ou ranquear as pessoas naturais, com base no seu comportamento social ou em atributos da sua personalidade, por meio de pontuação universal, para o acesso a bens e serviços e políticas públicas, de forma ilegítima ou desproporcional.",
        "value": "art.13-inciso-2",
        "points": 25,
        "trigger_if_selected": "EXCESSIVO"
      },
      {
        "text": "Implementar sistemas de armas autônomas (SAA)",
        "value": "art.13-inciso-3",
        "points": 25,
        "trigger_if_selected": "EXCESSIVO"
      },
      {
        "text": "Identificação biométrica à distância, em tempo real e em espaços acessíveis ao público, com exceção das seguintes hipóteses:\na) instrução de inquérito ou processo criminal, mediante autorização judicial prévia e motivada, quando houver indícios razoáveis da autoria ou participação em infração penal, a prova não puder ser feita por outros meios disponíveis e o fato investigado não constituir infração penal de menor potencial ofensivo;\nb) busca de vítimas de crimes e de pessoas desaparecidas, ou em circunstâncias que envolvam ameaça grave e iminente à vida ou à integridade física das pessoas;\nc) flagrante delito de crimes punidos com pena privativa de liberdade superior a 2 (dois) anos, com imediata comunicação à autoridade judicial;\nd) recaptura de réus foragidos e cumprimento de mandados de prisão e de medidas restritivas ordenadas pelo Poder Judiciário.",
        "value": "art.13-inciso-4",
        "points": 25,
        "trigger_if_selected": "EXCESSIVO"
      },
      {
        "text": "Nenhum dos propósitos listados acima.",
        "value": "nenhum_contexto_alto_risco_listado",
        "points": 0
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 10,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Analista de Negócio",
      "Desenvolvedor/Cientista de Dados",
      "Especialista em Ética/Risco de IA"
    ]
  },
  {
    "code": "PT_Q13_POTENCIAL_DISCRIMINACAO",
    "session_code": "classificacaoDeRisco",
    "text": "O sistema de IA tem potencial para criar ou agravar discriminação ilícita ou abusiva para grupos vulneráveis ou minoritários, tais como crianças/adolescentes, idosos, pessoas com deficiência ou pessoas vulneráveis?",
    "type": "radio",
    "weights": 1.5,
    "options": [
      {
        "text": "Não, esse risco não é identificado, ou o sistema de IA tem como objetivo explícito reduzir desigualdades.",
        "value": "nao_risco_ou_reduz_desigualdades",
        "points": 0
      },
      {
        "text": "Sim, existe um risco potencial, mas considerado baixo ou controlável.",
        "value": "sim_risco_baixo_controlavel",
        "points": 2
      },
      {
        "text": "Análise sobre este risco ainda não foi realizada.",
        "value": "analise_nao_realizada",
        "points": 3
      },
      {
        "text": "Sim, existe um risco identificado e significativo.",
        "value": "sim_risco_significativo",
        "points": 5,
        "trigger_if_selected": "ALTO_RISCO"
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 11,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Analista de Negócio",
      "Desenvolvedor/Cientista de Dados",
      "Especialista em Ética/Risco de IA"
    ]
  },
  {
    "code": "PT_Q14_TECNOLOGIA_EMERGENTE",
    "session_code": "classificacaoDeRisco",
    "text": "A tecnologia de IA a ser utilizada é considerada emergente, com pouca ou nenhuma regulamentação específica, ou cujos impactos de longo prazo ainda são pouco compreendidos?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Não, a tecnologia é considerada madura e seus riscos gerais são bem conhecidos.",
        "value": "nao_madura",
        "points": 0
      },
      {
        "text": "Parcialmente, alguns componentes são emergentes, outros são mais estabelecidos.",
        "value": "parcialmente_emergente",
        "points": 1
      },
      {
        "text": "Sim, a tecnologia é altamente inovadora e/ou com poucos precedentes de uso e avaliação de impacto.",
        "value": "sim_altamente_inovadora",
        "points": 3
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 12,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Analista de Negócio",
      "Desenvolvedor/Cientista de Dados",
      "Especialista Jurídico"
    ]
  },
  {
    "code": "B.1_EQUIDADE",
    "session_code": "B_ETICA",
    "text": "O sistema de IA foi projetado para evitar qualquer forma de discriminação ilícita ou abusiva a pessoas ou grupos?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, foram consideradas e evitadas potenciais fontes de discriminação ilícita ou abusiva.",
        "value": "sim_evitadas_fontes_discriminacao",
        "points": 1,
        "best_practice_description": "Considerar ativamente e mitigar fontes de discriminação ilícita ou abusiva é fundamental."
      },
      {
        "text": "Não há risco de discriminação ilícita ou abusiva, e isso foi comprovado por uma análise formal.",
        "value": "nao_ha_risco_com_analise",
        "points": 1,
        "best_practice_description": "Documentar a análise formal que comprova a ausência de riscos de discriminação ilícita ou abusiva."
      },
      {
        "text": "Não sabemos: a análise não foi realizada.",
        "value": "nao_analise_nao_realizada_detalhe",
        "points": 0,
        "reason_if_selected": "Análise de equidade e discriminação ilícita ou abusiva não foi realizada ou é insuficiente.",
        "recommendation_if_selected": "Realizar uma análise, mesmo que simplificada, sobre potenciais impactos discriminatórios."
      },
      {
        "text": "Acredita-se que não há risco de discriminação ilícita ou abusiva, mas nenhuma análise foi feita.",
        "value": "acredita_nao_ha_risco_discriminacao",
        "points": 0,
        "recommendation_if_selected": "Mesmo em sistema de IA de baixo risco, é bom documentar por que não se vislumbra risco de discriminação ilícita ou abusiva."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 1,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "B.2_TRANSPARENCIA",
    "session_code": "B_ETICA",
    "text": "Se o sistema de IA interage com usuários (cidadãos ou servidores), eles são informados de que estão interagindo com um sistema de IA?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, são claramente informados.",
        "value": "sim_claramente_informados",
        "points": 1,
        "best_practice_description": "Informar os usuários sobre a interação com IA é uma boa prática de transparência.",
        "resource": {
          "text": "Guia de Design de Transparência",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/guia-de-design-de-transparencia"
        }
      },
      {
        "text": "Não se aplica (o sistema de IA não interage diretamente com usuários).",
        "value": "na_sistema_nao_interage_diretamente_usuarios",
        "points": 1
      },
      {
        "text": "Não, não são informados.",
        "value": "nao_ou_informacao_nao_clara",
        "points": -1,
        "reason_if_selected": "Falta de transparência sobre o uso de IA na interação com usuários.",
        "recommendation_if_selected": "Implementar um aviso claro sobre a interação com IA.",
        "resource": {
          "text": "Guia de Design de Transparência",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/guia-de-design-de-transparencia"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 2,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "B.3_SUPERVISAO",
    "session_code": "B_ETICA",
    "text": "Os resultados ou ações do sistema de IA são revisados por uma pessoa antes de terem qualquer impacto externo ou de influenciarem decisões sobre pessoas?",
    "type": "radio",
    "weights": 1.5,
    "options": [
      {
        "text": "Sim, sempre há revisão humana efetiva.",
        "value": "sim_sempre_revisao_humana_efetiva",
        "points": 2,
        "best_practice_description": "Manter a revisão humana efetiva é fundamental, mesmo em sistema de IA de baixo risco, se houver qualquer impacto potencial."
      },
      {
        "text": "Não se aplica (o sistema de IA não produz resultados que precisem de revisão).",
        "value": "na_sistema_nao_produz_saidas_relevantes_revisao",
        "points": 2
      },
      {
        "text": "A revisão humana é feita por amostragem ou é opcional.",
        "value": "revisao_humana_amostral_opcional",
        "points": 1,
        "recommendation_if_selected": "Avaliar se a revisão amostral é suficiente ou se um ponto de controle mais explícito é necessário."
      },
      {
        "text": "O sistema de IA opera de forma autônoma, mas o impacto é considerado muito baixo.",
        "value": "sistema_opera_autonomo_impacto_baixo",
        "points": 1,
        "recommendation_if_selected": "Documentar claramente por que o impacto é muito baixo e se algum mecanismo de auditoria é necessário."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 3,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Analista de Negócio"
    ]
  },
  {
    "code": "B.4_LGPD",
    "session_code": "B_ETICA",
    "text": "Se o sistema de IA processa dados pessoais, a coleta e o tratamento estão em conformidade básica com a LGPD (ex., base legal adequada, finalidade clara, segurança básica)?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, conformidade básica com a LGPD foi verificada.",
        "value": "sim_conformidade_basica_lgpd_verificada",
        "points": 1,
        "best_practice_description": "A conformidade com a LGPD é um requisito legal fundamental."
      },
      {
        "text": "Não, o sistema de IA não processa dados pessoais.",
        "value": "nao_sistema_nao_processa_dp",
        "points": 1
      },
      {
        "text": "Sim, processa dados pessoais, mas a verificação de conformidade com a LGPD ainda não foi realizada.",
        "value": "sim_processa_dp_verificacao_lgpd_aprofundada",
        "points": -1,
        "reason_if_selected": "Conformidade com LGPD precisa ser aprofundada.",
        "recommendation_if_selected": "Priorizar a verificação completa da conformidade com a LGPD, incluindo base legal e segurança dos dados."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 4,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Especialista Jurídico"
    ]
  },
  {
    "code": "B.5_ROBUSTEZ",
    "session_code": "B_ETICA",
    "text": "Foram realizados testes para assegurar que o sistema de IA funciona conforme o esperado e é seguro para o uso pretendido?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, testes funcionais e de segurança básica foram realizados.",
        "value": "sim_testes_funcionais_seguranca_basica_realizados",
        "points": 2,
        "best_practice_description": "Realizar testes funcionais e de segurança adequados ao contexto."
      },
      {
        "text": "Testes limitados foram realizados.",
        "value": "testes_limitados_realizados",
        "points": 1,
        "recommendation_if_selected": "Expandir os testes para cobrir mais cenários relevantes."
      },
      {
        "text": "Testes não realizados.",
        "value": "testes_ainda_nao_realizados",
        "points": 0,
        "reason_if_selected": "Testes de funcionalidade e segurança básica não foram realizados ou são insuficientes.",
        "recommendation_if_selected": "Realizar testes funcionais e de segurança antes da implantação."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 5,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Especialista em Segurança"
    ]
  },
  {
    "code": "B.6_RESPONSABILIDADE",
    "session_code": "B_ETICA",
    "text": "Está definido quem é o responsável interno pelo funcionamento e manutenção do sistema de IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, claramente definido.",
        "value": "sim_claramente_definido",
        "points": 1,
        "best_practice_description": "Definir claramente o responsável interno pelo sistema de IA.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Não totalmente claro ou não definido.",
        "value": "nao_totalmente_claro_ou_nao_definido",
        "points": 0,
        "reason_if_selected": "Responsabilidade interna pelo sistema de IA não está claramente definida.",
        "recommendation_if_selected": "Definir formalmente o responsável interno pelo sistema de IA.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 6,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor de Negócio/Cliente"
    ]
  },
  {
    "code": "B.7_ESTRUTURA_GOVERNANCA_DE_DADOS",
    "session_code": "B_GOV",
    "text": "Existe uma estrutura formal de governança de dados, com papéis e responsabilidades claramente definidos, para gerenciar e garantir a qualidade, a segurança, o uso ético e a conformidade legal no uso dos dados que serão utilizados no sistema de IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, essa estrutura está formalmente estabelecida.",
        "value": "sim_formalmente",
        "points": 1,
        "best_practice_description": "Possuir uma estrutura formal de governança de dados é uma excelente prática de governança.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Em fase de formalização.",
        "value": "em_formalizacao",
        "points": 0.5,
        "recommendation_if_selected": "Continue o trabalho para alcançar a formalização.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Não, mas há discussões em andamento.",
        "value": "em_discussao",
        "points": 0,
        "recommendation_if_selected": "Priorize a discussão pela busca da formalização.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -1,
        "reason_if_selected": "A ausência de uma estrutura formal de governança de dados fragiliza o controle sobre a qualidade, o acesso e o uso dos dados que configuram o sistema de IA.",
        "recommendation_if_selected": "Recomenda-se estabelecer uma estrutura formal de governança de dados, com papéis e responsabilidades definidos (ver Matriz RACI).",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 7,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "B.8_CURADORIA_DE_DADOS",
    "session_code": "B_GOV",
    "text": "Existe um processo formal de curadoria de dados, incluindo validação de fontes, verificação de atualidade, qualidade e consistência dos dados que serão utilizados pelo sistema de IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, o processo está documentado e implementado.",
        "value": "sim",
        "points": 1,
        "best_practice_description": "Manter o processo formal de curadoria documentado e aplicado de forma contínua, com revisão periódica das fontes, da atualidade e da qualidade dos dados.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Em elaboração ou implementação parcial",
        "value": "em_elaboracao",
        "points": 0,
        "recommendation_if_selected": "Concluir a formalização do processo de curadoria, definindo responsáveis, critérios de validação de fontes e rotina de verificação de atualidade e consistência.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Previsto, mas ainda não iniciado",
        "value": "previsto",
        "points": -0.5,
        "recommendation_if_selected": "Iniciar o processo de curadoria antes de treinar ou operar o sistema de IA com os dados: a qualidade dos dados de entrada condiciona todos os resultados.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -1,
        "reason_if_selected": "A ausência de curadoria de dados compromete a qualidade, a atualidade e a consistência das informações que alimentam o sistema de IA, com reflexo direto em vieses e erros.",
        "recommendation_if_selected": "Estabelecer um processo formal de curadoria de dados, com papéis definidos (ver Matriz RACI — curador de dados), validação de fontes e verificação periódica de qualidade.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 8,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "B.9_DOCUMENTACAO",
    "session_code": "B_GOV",
    "text": "Existe uma documentação básica sobre o propósito, funcionamento geral e limitações do sistema de IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, documentação essencial disponível.",
        "value": "sim_documentacao_essencial_disponivel",
        "points": 2,
        "best_practice_description": "Manter documentação essencial sobre o sistema de IA.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Documentação parcial ou em desenvolvimento.",
        "value": "documentacao_parcial_ou_em_desenvolvimento",
        "points": 1,
        "recommendation_if_selected": "Completar a documentação essencial do sistema de IA.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Não há documentação.",
        "value": "nao_ha_documentacao_formal",
        "points": 0,
        "reason_if_selected": "Falta de documentação básica do sistema de IA.",
        "recommendation_if_selected": "Criar a documentação essencial do sistema de IA.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 9,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "B.10_REVISAO",
    "session_code": "B_GOV",
    "text": "Alguma pessoa, além de quem desenvolveu diretamente o sistema de IA, revisou possíveis problemas ou riscos antes da implantação?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, houve revisão por outra área ou pessoa.",
        "value": "sim_houve_revisao_outra_area_pessoa",
        "points": 2,
        "best_practice_description": "Garantir que o sistema de IA seja revisado por pares ou área independente."
      },
      {
        "text": "Não, não houve revisão externa à equipe de desenvolvimento.",
        "value": "nao_houve_revisao_externa_equipe_desenvolvimento",
        "points": 1,
        "reason_if_selected": "sistema de IA não passou por revisão independente antes da implantação.",
        "recommendation_if_selected": "Considerar uma revisão por pares ou por uma área independente."
      },
      {
        "text": "Não, não houve qualquer revisão.",
        "value": "nao_houve_qualquer_revisao",
        "points": 0,
        "reason_if_selected": "A ausência total de revisão, mesmo que informal, aumenta o risco de problemas não detectados."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 10,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor de Negócio/Cliente"
    ]
  },
  {
    "code": "B.11_RISCOS_IDENTIFICADOS",
    "session_code": "B_SINTESE",
    "text": "Mesmo sendo de baixo risco, algum ponto de atenção ou recomendação de melhoria foi identificado durante esta avaliação? (Campo para notas livres)",
    "type": "textarea",
    "weights": 0,
    "options": [],
    "is_critical": false,
    "active": true,
    "order": 11,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Especialista em Ética/Risco de IA",
      "Analista de Negócio"
    ]
  },
  {
    "code": "M.1_IDENTIFICACAO_VIESES",
    "session_code": "M_EQUIDADE",
    "text": "Foram identificados potenciais vieses (tendências que podem favorecer ou prejudicar pessoas ou grupos) nos conjuntos de dados utilizados para treinar ou operar o sistema de IA que poderiam levar a resultados discriminatórios?",
    "type": "radio",
    "weights": 3,
    "options": [
      {
        "text": "Sim, foi realizada uma análise aprofundada, os vieses foram identificados e minimizados/eliminados.",
        "value": "sim_analise_aprofundada_documentada",
        "points": 2,
        "best_practice_description": "Manter esta prática robusta de análise e documentação de vieses, atualizando-a periodicamente."
      },
      {
        "text": "Não foram identificados vieses significativos após análise.",
        "value": "nao_foram_identificados_vieses_significativos_apos_analise",
        "points": 2,
        "recommendation_if_selected": "Garantir que a análise de ausência de vieses seja exaustiva, bem documentada e revisada por pares, se possível."
      },
      {
        "text": "Não se aplica (ex., o sistema de IA não utiliza dados para treinamento).",
        "value": "na_sistema_nao_usa_dados_treinamento_assim",
        "points": 2
      },
      {
        "text": "Sim, uma análise preliminar identificou alguns potenciais vieses.",
        "value": "sim_analise_preliminar_alguns_vieses",
        "points": -1,
        "recommendation_if_selected": "Aprofundar a análise de vieses e documentar formalmente os achados e as medidas de mitigação planejadas."
      },
      {
        "text": "Não, uma análise de vieses nos dados ainda não foi realizada ou foi insuficiente.",
        "value": "nao_analise_vieses_nao_realizada",
        "points": -1,
        "reason_if_selected": "Análise de vieses nos dados não realizada ou insuficiente para um sistema de IA de alto risco.",
        "recommendation_if_selected": "Realizar urgentemente uma análise completa de vieses nos dados e no modelo."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 1,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.2_TESTES_SUBGRUPOS",
    "session_code": "M_EQUIDADE",
    "text": "O sistema de IA foi testado quanto ao seu desempenho e impacto em diferentes subgrupos populacionais (ex., por gênero, raça/cor, idade, localização geográfica, deficiência, renda)? Quais foram os achados e as ações corretivas?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, testes em diferentes subgrupos foram realizados, os resultados desagregados foram documentados e analisados, com ações corretivas implementadas quando necessário.",
        "value": "sim_testes_abrangentes_documentados",
        "points": 2,
        "best_practice_description": "Realizar testes exaustivos em diversos subgrupos relevantes, documentar os resultados de forma transparente e agir sobre os achados para garantir equidade."
      },
      {
        "text": "Sim, alguns testes foram realizados, mas a cobertura de subgrupos ou a profundidade da análise é limitada.",
        "value": "sim_testes_limitados_cobertura_parcial",
        "points": 1,
        "recommendation_if_selected": "Expandir a cobertura e profundidade dos testes em subgrupos e implementar ações corretivas baseadas nos achados."
      },
      {
        "text": "Testes com foco em equidade entre subgrupos estão planejados, mas ainda não foram executados.",
        "value": "testes_planejados_nao_executados",
        "points": 0,
        "recommendation_if_selected": "Executar os testes planejados em subgrupos antes da implantação em larga escala, especialmente para o sistema de IA de alto risco."
      },
      {
        "text": "Não, não foram realizados testes específicos com foco em equidade entre subgrupos.",
        "value": "nao_testes_especificos_nao_realizados",
        "points": -1,
        "reason_if_selected": "Ausência de testes de impacto em subgrupos populacionais para o sistema de IA de alto risco.",
        "recommendation_if_selected": "Implementar urgentemente um plano de testes de impacto em subgrupos, com análise de desempenho desagregada."
      },
      {
        "text": "Não se aplica (o sistema de IA não processa dados pessoais nem atributos sensíveis que permitam identificar subgrupos populacionais).",
        "value": "n/a_subgrupos",
        "points": 2
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 2,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.3_EMAG",
    "session_code": "M_INCLUSAO",
    "text": "O design da interface do sistema de IA (se houver interação direta com cidadãos ou servidores) atende às recomendações de acessibilidade digital (ex., Design System no Brasil, WCAG internacionalmente)? Foram realizados testes de acessibilidade com usuários com deficiência?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, a interface atende totalmente às principais recomendações e foi testada com usuários com diferentes tipos de deficiência.",
        "value": "sim_totalmente_aderente_testado",
        "points": 2,
        "best_practice_description": "Garantir total aderência às diretrizes de acessibilidade (ex., Design System, WCAG) e realizar testes de usabilidade com um grupo diversificado de usuários com deficiência."
      },
      {
        "text": "A interface atende parcialmente às recomendações e existe um plano de melhorias para atender totalmente aos critérios de conformidade.",
        "value": "parcialmente_aderente_plano_melhorias",
        "points": 1,
        "recommendation_if_selected": "Implementar o plano de melhorias de acessibilidade e realizar novos testes para garantir a conformidade total."
      },
      {
        "text": "O atendimento a essas recomendações de acessibilidade não foi verificado ou não está planejado.",
        "value": "aderencia_nao_verificada_ou_nao_planejada",
        "points": -1,
        "reason_if_selected": "Falhas na acessibilidade digital do sistema de IA, potencialmente excluindo usuários.",
        "recommendation_if_selected": "Priorizar a adequação do sistema de IA às normas de acessibilidade digital e realizar testes com usuários com deficiência."
      },
      {
        "text": "Não se aplica (o sistema de IA não possui interface direta com cidadãos ou servidores que demande o atendimento a essas recomendações).",
        "value": "na_sem_interface_direta_cidadao_servidor",
        "points": 2
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 3,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.4_INFORMA_INTERACAO_IA",
    "session_code": "M_TRANSPARENCIA",
    "text": "O sistema de IA informa claramente ao usuário final (cidadão ou servidor) que ele está interagindo com uma inteligência artificial?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, de forma explícita e compreensível.",
        "value": "sim_explicita",
        "points": 2,
        "best_practice_description": "Informar de forma explícita e compreensível que o usuário está interagindo com uma IA é uma prática fundamental de transparência.",
        "resource": {
          "text": "Guia de Design de Transparência",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/guia-de-design-de-transparencia"
        }
      },
      {
        "text": "Sim, mas de forma implícita ou em termos técnicos.",
        "value": "sim_implicita",
        "points": 1,
        "recommendation_if_selected": "A comunicação deve ser explícita e em linguagem simples. Evite jargões técnicos ou avisos escondidos.",
        "resource": {
          "text": "Guia de Design de Transparência",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/guia-de-design-de-transparencia"
        }
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -2,
        "reason_if_selected": "Falta de transparência sobre a interação com IA, o que pode enganar o usuário.",
        "recommendation_if_selected": "É essencial implementar um aviso claro e imediato de que a interação é com um sistema de IA.",
        "resource": {
          "text": "Guia de Design de Transparência",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/guia-de-design-de-transparencia"
        }
      },
      {
        "text": "Não se aplica - Não há interação direta com o usuário final.",
        "value": "na_sem_interacao_direta",
        "points": 2
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 4,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.5_MECANISMO_EXPLICACAO",
    "session_code": "M_TRANSPARENCIA",
    "text": "Em casos de decisões tomadas ou influenciadas significativamente pelo sistema de IA, há um mecanismo para que o usuário solicite uma explicação sobre como a decisão foi alcançada?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, com explicação clara e acessível.",
        "value": "sim_clara",
        "points": 2,
        "best_practice_description": "Oferecer um mecanismo de solicitação de explicações claras e acessíveis sobre decisões automatizadas é fundamental para a garantia de direitos.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Sim, mas a explicação é técnica ou limitada.",
        "value": "sim_tecnica",
        "points": 1,
        "recommendation_if_selected": "A explicação deve ser útil para o público-alvo. Simplifique a linguagem e foque nos fatores mais relevantes para a decisão.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -1,
        "reason_if_selected": "Ausência de um mecanismo para explicar decisões automatizadas impede a contestação e a responsabilização e prestação de contas.",
        "recommendation_if_selected": "Implementar um canal para que os usuários possam solicitar e receber explicações sobre as decisões que os afetam.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Não se aplica.",
        "value": "nao_se_aplica",
        "points": 2
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 5,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.6_NIVEL_AUTONOMIA",
    "session_code": "M_SUPERVISAO",
    "text": "Qual o nível de autonomia do sistema de IA ao tomar decisões ou ao realizar ações que afetem direitos ou o acesso a serviços essenciais?",
    "type": "radio",
    "weights": 3,
    "options": [
      {
        "text": "O sistema de IA não sugere nem toma decisão",
        "value": "sistema_nao_sugere_nem_toma_decisao",
        "points": 1
      },
      {
        "text": "O sistema de IA apenas processa dados e fornece informações para que um humano tome 100% da decisão final.",
        "value": "sistema_apenas_processa_dados_humano_decide_100_porcento",
        "points": 1,
        "best_practice_description": "Manter o ser humano no controle final das decisões ('human-in-the-loop'), especialmente para decisões de alto impacto."
      },
      {
        "text": "O sistema de IA sugere uma decisão, mas um humano qualificado sempre revisa a sugestão, podendo alterá-la ou rejeitá-la ANTES que a decisão tenha impacto.",
        "value": "sistema_sugere_decisao_humano_qualificado_revisa_altera_rejeita_antes_impacto",
        "points": 1,
        "best_practice_description": "Garantir que a revisão humana seja significativa, com autoridade para anular ou modificar as sugestões da IA ('human-over-the-loop')."
      },
      {
        "text": "O sistema de IA toma a decisão de forma autônoma, porém existe um processo claro para a contestar ou solicitar a sua revisão.",
        "value": "sistema_toma_decisao_processo_apelacao_revisao_humana_se_contestado",
        "points": 0,
        "recommendation_if_selected": "Fortalecer os mecanismos de supervisão humana efetiva, em vez de depender apenas da pessoa afetada contestar ou solicitar a revisão da decisão."
      },
      {
        "text": "O sistema de IA toma a decisão final de forma autônoma na maioria dos casos, com intervenção humana apenas em exceções ou para auditoria.",
        "value": "sistema_toma_decisao_final_autonoma_maioria_casos_intervencao_humana_excecoes_auditoria",
        "points": -1,
        "reason_if_selected": "Alto nível de autonomia da IA em decisões impactantes sem supervisão humana proativa e significativa.",
        "recommendation_if_selected": "Reavaliar o nível de autonomia. Paro sistema de IA de alto risco, a tomada de decisão totalmente autônoma deve ser evitada ou cercada de salvaguardas excepcionalmente robustas e supervisão contínua."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 6,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.7_BASE_LEGAL",
    "session_code": "M_LGPD",
    "text": "Para cada finalidade de tratamento de dados pessoais realizada pelo sistema de IA, foi identificada e documentada a base legal adequada da LGPD, com informações claras e atualizadas?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim. Para todas as finalidades, a base legal foi identificada, com informações claras e atualizadas, documentando também os procedimentos e as práticas utilizadas para o tratamento.",
        "value": "sim_documentada",
        "points": 2,
        "best_practice_description": "Manter a documentação das bases legais por finalidade atualizada, revisando-a a cada nova finalidade ou mudança de tratamento."
      },
      {
        "text": "Parcialmente. A base legal foi identificada, mas a documentação dos procedimentos e das práticas utilizadas para o tratamento ainda é incompleta.",
        "value": "parcialmente",
        "points": 1,
        "recommendation_if_selected": "Concluir a documentação da base legal de cada finalidade, demonstrando adequação e necessidade do tratamento."
      },
      {
        "text": "Não foi realizada a identificação das bases legais para as finalidades de tratamento.",
        "value": "nao_identificada",
        "points": -1,
        "reason_if_selected": "A ausência de identificação das bases legais da LGPD para o tratamento de dados pessoais é uma falha crítica de conformidade.",
        "recommendation_if_selected": "Identificar e documentar a base legal de cada finalidade antes de operar o sistema de IA; interromper o tratamento que não tenha base legal válida."
      },
      {
        "text": "Não se aplica. O sistema de IA não realiza tratamento de dados pessoais.",
        "value": "nao_se_aplica",
        "points": 0
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 7,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.8_CANAIS_DIREITOS_LGPD",
    "session_code": "M_LGPD",
    "text": "Há mecanismos claros e acessíveis para que os titulares de dados pessoais (ou seja, as pessoas cujo dados estão sendo tratados pelo sistema de IA) exerçam seus direitos previstos na LGPD (ex: acesso, correção, eliminação) em relação aos dados processados por este sistema de IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, existem canais específicos (ex., formulário online, e-mail exclusivo) e processos formalizados e transparentes para o exercício dos direitos.",
        "value": "sim_dedicado",
        "points": 1,
        "best_practice_description": "Manter canais dedicados, gratuitos e eficientes para o exercício dos direitos dos titulares, com prazos de resposta adequados."
      },
      {
        "text": "Sim, existem canais genéricos (ex., e-mail institucional geral, ouvidoria sem fluxo específico) ou os processos para o exercício dos direitos são complexos, demorados ou pouco divulgados.",
        "value": "sim_generico",
        "points": 0,
        "recommendation_if_selected": "Revisar e aprimorar os canais e procedimentos para o exercício dos direitos dos titulares, garantindo que sejam abrangentes, claros, gratuitos e eficientes."
      },
      {
        "text": "Não, não há mecanismos ou canais estabelecidos para o exercício desses direitos.",
        "value": "nao",
        "points": -1,
        "reason_if_selected": "Mecanismos inadequados ou inexistentes para o exercício dos direitos dos titulares (LGPD), representando significativa inconformidade.",
        "recommendation_if_selected": "Implementar urgentemente mecanismos adequados para garantir o exercício de todos os direitos dos titulares previstos na LGPD."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 8,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.9_RIPD",
    "session_code": "M_LGPD",
    "text": "Foi elaborado um Relatório de Impacto à Proteção de Dados Pessoais (RIPD), conforme exigido ou recomendado pela Agência Nacional de Proteção de Dados (ANPD)?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, o RIPD foi concluído, aprovado pelas instâncias competentes, e suas recomendações foram implementadas ou estão em implementação.",
        "value": "sim_ripd_concluido_aprovado_recomendacoes_implementadas",
        "points": 2,
        "best_practice_description": "Elaborar/atualizar o RIPD e implementar suas recomendações é fundamental para a governança de dados em sistema de IA de alto risco.",
        "resource": {
          "text": "Modelo de RIPD (PPSI)",
          "url": "https://www.gov.br/ppsi"
        }
      },
      {
        "text": "Sim, o RIPD está em fase de elaboração ou revisão.",
        "value": "sim_ripd_em_elaboracao_ou_revisao",
        "points": 1,
        "recommendation_if_selected": "Concluir a elaboração/revisão do RIPD e garantir que suas recomendações sejam devidamente tratadas e implementadas.",
        "resource": {
          "text": "Modelo de RIPD (PPSI)",
          "url": "https://www.gov.br/ppsi"
        }
      },
      {
        "text": "Não, o RIPD ainda não foi iniciado, embora sua necessidade tenha sido identificada.",
        "value": "nao_ripd_nao_iniciado_necessidade_identificada",
        "points": 0,
        "recommendation_if_selected": "Priorizar a elaboração do RIPD, dada a criticidade para o sistema de IA de alto risco.",
        "resource": {
          "text": "Modelo de RIPD (PPSI)",
          "url": "https://www.gov.br/ppsi"
        }
      },
      {
        "text": "A realização do RIPD não foi considerada necessária.",
        "value": "realizacao_ripd_nao_considerada_necessaria",
        "points": 2,
        "resource": {
          "text": "Modelo de RIPD (PPSI)",
          "url": "https://www.gov.br/ppsi"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 9,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.10_MEDIDAS_SEGURANCA_DADOS",
    "session_code": "M_LGPD",
    "text": "Quais medidas de segurança da informação (técnicas e administrativas) foram implementadas para proteger os dados pessoais contra acessos não autorizados, destruição, perda, alteração ou qualquer forma de tratamento inadequado ou ilícito? (Selecione todas as aplicáveis e detalhe)",
    "type": "checkbox",
    "weights": 3,
    "options": [
      {
        "text": "Criptografia de dados em trânsito e em repouso.",
        "value": "criptografia_transito_repouso",
        "best_practice_description": "Implementar criptografia forte para dados em trânsito e em repouso."
      },
      {
        "text": "Controle de acesso rigoroso baseado em perfis e necessidade de saber (princípio do menor privilégio).",
        "value": "controle_acesso_rigoroso_perfis",
        "best_practice_description": "Aplicar controle de acesso rigoroso e o princípio do menor privilégio."
      },
      {
        "text": "Técnicas de pseudonimização ou anonimização, quando aplicável.",
        "value": "pseudonimizacao_anonimizacao",
        "best_practice_description": "Utilizar pseudonimização ou anonimização sempre que a identificação direta não for necessária."
      },
      {
        "text": "Geração e monitoramento de logs de auditoria detalhados sobre acesso e tratamento de dados.",
        "value": "logs_auditoria_detalhados",
        "best_practice_description": "Manter logs de auditoria detalhados e monitorá-los ativamente."
      },
      {
        "text": "Políticas de segurança da informação estabelecidas e treinamento regular para os envolvidos.",
        "value": "politicas_seguranca_informacao_treinamento",
        "best_practice_description": "Ter políticas de segurança claras e promover treinamento contínuo."
      },
      {
        "text": "Plano de resposta a incidentes de segurança de dados pessoais.",
        "value": "gestao_incidentes_seguranca_dp",
        "best_practice_description": "Manter um plano de resposta a incidentes de segurança de dados pessoais testado e atualizado."
      },
      {
        "text": "Nenhuma medida específica de segurança de dados pessoais significativa foi implementada.",
        "value": "nenhuma_medida_especifica_seguranca_dp_significativa",
        "points": -1,
        "reason_if_selected": "Ausência de medidas de segurança significativas para proteção de dados pessoais em um sistema de IA de alto risco.",
        "recommendation_if_selected": "Implementar urgentemente um conjunto robusto de medidas de segurança técnica e administrativa."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 10,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.11_TESTES_CONFIABILIDADE",
    "session_code": "M_ROBUSTEZ",
    "text": "O sistema de IA foi submetido a testes de funcionamento e de geração de resultados (inferência) em condições variadas e representativas do uso real?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, testes adequados e documentados foram realizados em condições variadas.",
        "value": "sim_testes_adequados_documentados_condicoes_variadas",
        "points": 1,
        "best_practice_description": "Realizar testes abrangentes de confiabilidade e desempenho em diversas condições, documentando os resultados."
      },
      {
        "text": "Testes foram realizados, mas de forma limitada ou não cobriram todas as condições relevantes.",
        "value": "testes_limitados_ou_nao_cobriram_condicoes_relevantes",
        "points": 0,
        "recommendation_if_selected": "Expandir os testes de confiabilidade e desempenho para cobrir um espectro mais amplo de condições de uso e cenários."
      },
      {
        "text": "Testes de confiabilidade e desempenho não foram realizados.",
        "value": "testes_insuficientes_ou_nao_realizados_confiabilidade_desempenho",
        "points": -1,
        "reason_if_selected": "Testes de confiabilidade e desempenho do sistema de IA insuficientes.",
        "recommendation_if_selected": "Priorizar a realização de testes de confiabilidade e desempenho antes da implantação ou expansão do uso."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 11,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.12_SEGURANCA_IA_ESPECIFICA",
    "session_code": "M_ROBUSTEZ",
    "text": "Foram consideradas vulnerabilidades específicas do sistema de IA (ex., ataques planejados para explorar falhas do modelo, envenenamento de dados) e implementadas mitigações apropriadas?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, as principais vulnerabilidades específicas de IA foram consideradas e mitigações apropriadas foram implementadas.",
        "value": "sim_vulnerabilidades_consideradas_mitigacoes_apropriadas",
        "points": 2,
        "best_practice_description": "Analisar e mitigar continuamente vulnerabilidades específicas de IA, como ataques de adversariado e envenenamento de dados."
      },
      {
        "text": "Foi realizada uma análise superficial das vulnerabilidades de IA, com mitigações limitadas.",
        "value": "analise_superficial_vulnerabilidades_ia_mitigacoes_limitadas",
        "points": 1,
        "recommendation_if_selected": "Aprofundar a análise de vulnerabilidades específicas de IA e implementar defesas mais robustas."
      },
      {
        "text": "Não, vulnerabilidades específicas de IA não foram adequadamente consideradas ou mitigadas.",
        "value": "nao_vulnerabilidades_especificas_ia_nao_consideradas",
        "points": 0,
        "reason_if_selected": "Vulnerabilidades específicas de IA não foram adequadamente consideradas.",
        "recommendation_if_selected": "Realizar uma análise de risco focada em segurança de IA e implementar as mitigações necessárias."
      },
      {
        "text": "Não se aplica (o sistema de IA não está exposto a vetores de ataque relevantes nem processa dados ou entradas que possam ser alvo desse tipo de vulnerabilidade).",
        "value": "n/a_sistema_nao_exposto",
        "points": 2
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 12,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.13_PAPEIS_RESPONSABILIDADES_CICLO_VIDA_IA",
    "session_code": "M_RESPONSABILIZACAO",
    "text": "Os papéis e responsabilidades de todos os envolvidos no ciclo de vida do sistema de IA (desde a concepção até a desativação) estão claramente definidos e documentados?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, uma matriz de responsabilidades (ex., RACI) clara e detalhada foi estabelecida e divulgada entre os envolvidos.",
        "value": "sim_matriz_responsabilidades_raci_clara_divulgada",
        "points": 2,
        "best_practice_description": "Manter uma matriz de responsabilidades (RACI) clara, atualizada e comunicada a todos os envolvidos no ciclo de vida da IA.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "As responsabilidades estão apenas parcialmente documentadas.",
        "value": "responsabilidades_parcialmente_documentadas",
        "points": 1,
        "recommendation_if_selected": "Formalizar e documentar de forma abrangente os papéis e responsabilidades de todos os atores no ciclo de vida do sistema de IA.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "As responsabilidades foram definidas informalmente.",
        "value": "responsabilidades_definidas_informalmente",
        "points": 0.5,
        "recommendation_if_selected": "Formalizar e documentar de forma abrangente os papéis e responsabilidades de todos os atores no ciclo de vida do sistema de IA.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Não há definição clara de papéis e responsabilidades.",
        "value": "definicao_responsabilidades_ainda_pendente",
        "points": 0,
        "reason_if_selected": "Papéis e responsabilidades no ciclo de vida da IA não estão claramente definidos, dificultando a governança e a responsabilização e prestação de contas.",
        "recommendation_if_selected": "Definir e documentar urgentemente os papéis e responsabilidades no ciclo de vida da IA.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 13,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.14_MECANISMOS_CONTESTACAO_REPARACAO",
    "session_code": "M_RESPONSABILIZACAO",
    "text": "Existem mecanismos claros, acessíveis, eficazes e devidamente divulgados para que indivíduos ou grupos afetados possam contestar decisões, reportar erros ou vieses, e buscar reparação por danos causados pelo sistema de IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, canais dedicados são claramente divulgados, com procedimentos definidos, imparciais e prazos de resposta razoáveis.",
        "value": "sim_canais_dedicados_claramente_divulgados_procedimentos_definidos_prazos_resposta",
        "points": 2,
        "best_practice_description": "Manter mecanismos de contestação e reparação que sejam claros, acessíveis, justos, eficazes e transparentes, com prazos e procedimentos bem definidos."
      },
      {
        "text": "Sim, mas por meio de canais de ouvidoria ou atendimento geral, sem um fluxo específico ou especializado para questões de IA.",
        "value": "sim_canais_ouvidoria_atendimento_geral_sem_fluxo_especifico_ia",
        "points": 1,
        "recommendation_if_selected": "Considerar a criação de fluxos ou canais especializados para tratar contestações e pedidos de reparação relacionados a sistemas de IA, dada a sua especificidade."
      },
      {
        "text": "Mecanismos de contestação existem, mas são de difícil acesso, pouco divulgados, complexos ou percebidos como pouco eficazes.",
        "value": "mecanismos_contestacao_existem_dificil_acesso_pouco_eficazes",
        "points": -1,
        "recommendation_if_selected": "Simplificar, divulgar e melhorar a eficácia dos mecanismos de contestação e reparação, garantindo que sejam centrados no usuário."
      },
      {
        "text": "Não existem mecanismos implementados ou planejados para contestação e reparação.",
        "value": "nao_existem_mecanismos_formais_implementados_ou_planejados_contestacao_reparacao",
        "points": -2,
        "reason_if_selected": "Ausência de mecanismos eficazes para contestação e reparação por danos causados pela IA, uma falha significativa de responsabilização e prestação de contas.",
        "recommendation_if_selected": "Implementar urgentemente mecanismos formais, acessíveis e eficazes para contestação e reparação."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 14,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.15_RASTREABILIDADE_DECISOES",
    "session_code": "M_RESPONSABILIZACAO",
    "text": "O sistema de IA possui mecanismos para registrar e rastrear as decisões ou ações tomadas durante seu ciclo de vida (desde a entrada de dados até a saída de resultados)?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, com rastreabilidade completa: é possível identificar o usuário responsável por cada decisão ou ação. Quando os dados são anonimizados, a identificação pode ser recuperada de forma controlada, se necessário.",
        "value": "sim_detalhado",
        "points": 2,
        "best_practice_description": "Implementar logs detalhados e auditáveis que permitam a rastreabilidade completa das decisões e ações do sistema de IA.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Sim, mas com rastreabilidade parcial: apenas parte do processo é rastreável, ou os registros não permitem vincular com clareza as decisões a usuários ou eventos específicos.",
        "value": "sim_limitado",
        "points": 1,
        "recommendation_if_selected": "Aumentar o nível de detalhe e a capacidade de auditoria dos logs do sistema de IA para garantir uma rastreabilidade mais completa.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Sim, mas restrita a dados anonimizados, sem possibilidade de reversão, o que impede identificar usuários ou origens específicas.",
        "value": "sim_restrita",
        "points": 0,
        "recommendation_if_selected": "Aumentar o nível de detalhe e a capacidade de auditoria dos logs do sistema de IA para garantir uma rastreabilidade mais completa.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Não: não há registro nem rastreamento das decisões e ações do sistema de IA.",
        "value": "nao",
        "points": -1,
        "reason_if_selected": "A falta de rastreabilidade impede a auditoria e a responsabilização por decisões da IA.",
        "recommendation_if_selected": "É fundamental implementar mecanismos de logging e auditoria para rastrear as operações do sistema de IA.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 15,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.16_ESTRUTURA_GOVERNANCA_DE_DADOS",
    "session_code": "M_GOV",
    "text": "Existe uma estrutura formal de governança de dados, com papéis e responsabilidades claramente definidos, para gerenciar e garantir a qualidade, a segurança, o uso ético e a conformidade legal no uso dos dados que serão utilizados no sistema de IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, essa estrutura está formalmente estabelecida.",
        "value": "sim_formalmente",
        "points": 1,
        "best_practice_description": "Possuir uma estrutura formal de governança de dados é uma excelente prática de governança.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Em fase de formalização.",
        "value": "em_formalizacao",
        "points": 0.5,
        "recommendation_if_selected": "Continue o trabalho para alcançar a formalização.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Não, mas há discussões em andamento.",
        "value": "em_discussao",
        "points": 0,
        "recommendation_if_selected": "Priorize a discussão pela busca da formalização.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -1,
        "reason_if_selected": "A ausência de uma estrutura formal de governança de dados fragiliza o controle sobre a qualidade, o acesso e o uso dos dados que configuram o sistema de IA.",
        "recommendation_if_selected": "Recomenda-se estabelecer uma estrutura formal de governança de dados, com papéis e responsabilidades definidos (ver Matriz RACI).",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 16,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "M.17_CURADORIA_DE_DADOS",
    "session_code": "M_GOV",
    "text": "Existe um processo formal de curadoria de dados, incluindo validação de fontes, verificação de atualidade, qualidade e consistência dos dados que serão utilizados pelo sistema de IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, o processo está documentado e implementado",
        "value": "sim",
        "points": 1,
        "best_practice_description": "Manter o processo formal de curadoria documentado e aplicado de forma contínua, com revisão periódica das fontes, da atualidade e da qualidade dos dados.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Em elaboração ou implementação parcial",
        "value": "em_elaboracao",
        "points": 0,
        "recommendation_if_selected": "Concluir a formalização do processo de curadoria, definindo responsáveis, critérios de validação de fontes e rotina de verificação de atualidade e consistência.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Previsto, mas ainda não iniciado",
        "value": "previsto",
        "points": -0.5,
        "recommendation_if_selected": "Iniciar o processo de curadoria antes de treinar ou operar o sistema de IA com os dados: a qualidade dos dados de entrada condiciona todos os resultados.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -1,
        "reason_if_selected": "A ausência de curadoria de dados compromete a qualidade, a atualidade e a consistência das informações que alimentam o sistema de IA, com reflexo direto em vieses e erros.",
        "recommendation_if_selected": "Estabelecer um processo formal de curadoria de dados, com papéis definidos (ver Matriz RACI — curador de dados), validação de fontes e verificação periódica de qualidade.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 17,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "M.18_ESTRUTURA_GOVERNANCA_FORMAL",
    "session_code": "M_GOV",
    "text": "Existe um comitê, área ou pessoa formalmente designada no órgão para supervisionar o uso e a conformidade ética do sistema de IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, existe um comitê interdisciplinar.",
        "value": "sim_comite",
        "points": 2,
        "best_practice_description": "Manter um comitê interdisciplinar para a supervisão ética contínua é uma excelente prática de governança."
      },
      {
        "text": "Sim, existe uma área.",
        "value": "sim_area",
        "points": 1,
        "best_practice_description": "Ter uma área dedicada para a supervisão ética contínua é uma boa prática de governança. Considere um comitê interdisciplinar para alcançar nível de excelência."
      },
      {
        "text": "Sim, existe uma pessoa/ponto focal designado.",
        "value": "sim_pessoa",
        "points": 0.5,
        "recommendation_if_selected": "Considere evoluir de um ponto focal para um comitê multidisciplinar para enriquecer a supervisão ética."
      },
      {
        "text": "Sim, mas a estrutura de governança está fora do órgão.",
        "value": "sim_fora_orgao",
        "points": 2,
        "recommendation_if_selected": "Avaliar a necessidade de criar um ponto focal ou comitê interno para complementar a governança externa."
      },
      {
        "text": "Não, mas há discussões em andamento.",
        "value": "discussoes",
        "points": 0,
        "recommendation_if_selected": "Formalize as discussões e designe um responsável ou crie um grupo de trabalho para a governança de IA."
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -1,
        "reason_if_selected": "Ausência de governança formal para os aspectos éticos do projeto, um ponto crítico para o sistema de IA de alto risco.",
        "recommendation_if_selected": "É fundamental designar formalmente um responsável ou um comitê para a supervisão ética de projetos de IA."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 18,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "M.19_POLITICAS_INTERNAS",
    "session_code": "M_GOV",
    "text": "O órgão possui diretrizes ou políticas internas para o uso responsável de IA, incluindo a contratação de serviços de IA de terceiros?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, as diretrizes ou políticas estão formalmente aprovadas e divulgadas.",
        "value": "sim",
        "points": 2,
        "best_practice_description": "Manter políticas de IA atualizadas e garantir que sejam conhecidas e seguidas por todas as equipes relevantes."
      },
      {
        "text": "Em fase de elaboração/discussão.",
        "value": "elaboracao",
        "points": 1,
        "recommendation_if_selected": "Priorize a finalização, aprovação e divulgação das políticas de IA para orientar os projetos."
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": 0,
        "reason_if_selected": "A falta de diretrizes internas gera insegurança e inconsistência no uso de IA.",
        "recommendation_if_selected": "Desenvolver diretrizes ou uma política interna para o uso responsável de IA é um passo fundamental."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 19,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "M.20_CONSULTA_ESPECIALISTAS_EXTERNOS",
    "session_code": "M_GOV",
    "text": "Foram consultados especialistas externos (ex., acadêmicos, especialistas em ética, representantes da sociedade civil, órgãos de controle) durante o desenvolvimento ou avaliação do sistema de IA? Como as contribuições foram incorporadas?",
    "type": "radio",
    "weights": 0.5,
    "options": [
      {
        "text": "Sim, houve consulta formal a especialistas externos e as contribuições foram consideradas e documentadas.",
        "value": "sim_consulta_formal_feedback_considerado_documentado",
        "points": 2,
        "best_practice_description": "Engajar especialistas externos de forma contínua e documentar como seu feedback é incorporado para aprimorar o sistema de IA."
      },
      {
        "text": "Sim, houve consultas, mas as contribuições foram incorporadas apenas em parte ou o processo não foi documentado.",
        "value": "sim_consultas_informais",
        "points": 1,
        "recommendation_if_selected": "Formalizar o processo de consulta a especialistas externos e garantir que o feedback seja sistematicamente analisado e incorporado."
      },
      {
        "text": "Consultas a especialistas externos estão planejadas, mas ainda não foram realizadas.",
        "value": "consultas_planejadas_ainda_nao_realizadas",
        "points": 0,
        "recommendation_if_selected": "Realizar as consultas planejadas a especialistas externos o mais breve possível."
      },
      {
        "text": "Não, não foram realizadas consultas a especialistas externos.",
        "value": "nao_nao_foram_realizadas_consultas_especialistas_externos",
        "points": 0,
        "recommendation_if_selected": "Considerar a consulta a especialistas externos para obter perspectivas independentes sobre os riscos e impactos éticos do sistema de IA."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 20,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "M.21_CONFORMIDADE_OUTRAS_LEIS_NORMAS",
    "session_code": "M_LEGAL",
    "text": "O sistema de IA e seu uso estão em conformidade com outras legislações e normativas aplicáveis ao seu contexto (ex., Marco Civil da Internet, Lei de Acesso à Informação, regulações setoriais)?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, uma análise de conformidade abrangente foi realizada e o sistema de IA atende a todos os normativos aplicáveis identificados.",
        "value": "sim_analise_conformidade_abrangente_realizada_sistema_atende_todos_normativos_aplicaveis_identificados",
        "points": 2,
        "best_practice_description": "Manter uma análise de conformidade contínua e documentada com todas as legislações e normas aplicáveis, atualizando-a conforme surgem novas regulamentações."
      },
      {
        "text": "Uma análise de conformidade parcial foi realizada, e algumas adequações podem ser necessárias para atender a todos os requisitos.",
        "value": "analise_conformidade_parcial_realizada_algumas_adequacoes_podem_ser_necessarias",
        "points": 1,
        "recommendation_if_selected": "Concluir a análise de conformidade com todas as leis e normas relevantes e implementar as adequações necessárias com urgência."
      },
      {
        "text": "A análise de conformidade com outros normativos ainda não foi realizada ou é insuficiente.",
        "value": "analise_conformidade_outros_normativos_ainda_nao_realizada",
        "points": 0,
        "reason_if_selected": "Análise de conformidade com outras legislações/normas (além da LGPD) não realizada ou insuficiente, expondo o projeto a riscos legais.",
        "recommendation_if_selected": "Realizar urgentemente uma análise de conformidade abrangente com todas as leis e normas pertinentes ao sistema de IA e seu contexto de uso."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 21,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.22_DADOS_TREINAMENTO",
    "session_code": "M_CICLO_VIDA",
    "text": "Os dados utilizados para treinamento do modelo de IA foram avaliados quanto à sua qualidade, representatividade e potenciais vieses? Foram tomadas medidas corretivas?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, foi realizada uma avaliação detalhada e medidas corretivas foram tomadas.",
        "value": "sim_avaliacao_detalhada_medidas_tomadas",
        "points": 2,
        "best_practice_description": "Manter processos rigorosos de avaliação e tratamento da qualidade, representatividade e vieses dos dados de treinamento."
      },
      {
        "text": "Sim, foi realizada uma avaliação, mas de forma superficial ou limitada, com medidas corretivas parciais.",
        "value": "sim_avaliacao_superficial_ou_limitada_medidas_parciais",
        "points": 1,
        "recommendation_if_selected": "Aprofundar a avaliação dos dados de treinamento e implementar medidas corretivas mais robustas."
      },
      {
        "text": "Não, a avaliação não foi realizada, foi insuficiente, ou não foram tomadas medidas corretivas.",
        "value": "nao_avaliacao_nao_realizada_ou_insuficiente_sem_medidas_corretivas",
        "points": 0,
        "reason_if_selected": "Qualidade, representatividade ou vieses dos dados de treinamento não foram adequadamente avaliados e tratados.",
        "recommendation_if_selected": "Priorizar a avaliação da qualidade, representatividade e vieses dos dados de treinamento e implementar medidas corretivas."
      },
      {
        "text": "Não se aplica (ex., o sistema de IA não utiliza dados para treinamento).",
        "value": "na_nao_aplicavel_modelo_nao_treinado_com_dados",
        "points": 2
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 22,
    "version": 1,
    "conditional_field": "PT_Q4_TIPO_IA",
    "conditional_value": "classico,redes_neurais,pln_ng,ia_generativa",
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.23_IMPLANTACAO_OPERACAO_MONITORAMENTO_CONTINUO",
    "session_code": "M_CICLO_VIDA",
    "text": "Como é/será realizado o monitoramento contínuo do sistema de IA em operação, considerando seu desempenho técnico, impactos sociais e conformidade ética?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Existe um plano de monitoramento abrangente e periódico, com responsabilidades definidas, que avalia de forma integrada as métricas técnicas e os impactos éticos e sociais (ex., equidade entre subgrupos), gerando ações de melhoria contínua.",
        "value": "plano_de_monitoramento_abrangente_e_periodico",
        "points": 2,
        "best_practice_description": "Manter o plano de monitoramento contínuo abrangente, com métricas técnicas e éticas, responsabilidades claras e processos de revisão e melhoria contínua."
      },
      {
        "text": "Além do monitoramento técnico, existe um plano em desenvolvimento ou parcialmente implementado para incluir a verificação de conformidade ética, como a detecção de vieses que possam surgir durante o uso e de outros impactos sociais.",
        "value": "existe_um_plano_em_desenvolvimento_ou_parcialmente_implementado",
        "points": 1,
        "recommendation_if_selected": "Concluir e implantar o plano de monitoramento, incluindo a verificação de conformidade ética e a detecção de vieses que possam surgir durante o uso."
      },
      {
        "text": "Existe um monitoramento contínuo focado estritamente em aspectos técnicos (ex., tempo de resposta, disponibilidade, acurácia geral), sem uma análise específica de vieses ou impactos éticos.",
        "value": "sem_uma_analise_específica_de_vieses_ou_impactos_eticos",
        "points": 0,
        "recommendation_if_selected": "Expandir o monitoramento técnico para incluir métricas éticas, detecção de vieses emergentes e avaliação de impactos sociais."
      },
      {
        "text": "Não existe um plano formal para o monitoramento contínuo do sistema de IA, além do acompanhamento básico para verificar se ele está operacional.",
        "value": "nao_existe_um_plano_formal_para_o_monitoramento",
        "points": -1,
        "reason_if_selected": "Sem monitoramento contínuo, degradação de desempenho, vieses e impactos indevidos podem persistir sem detecção.",
        "recommendation_if_selected": "Desenvolver e implantar um plano formal de monitoramento contínuo que abranja aspectos técnicos, éticos e de impacto, com responsáveis e periodicidade definidos."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 23,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "M.24_RISCOS_MITIGACAO",
    "session_code": "M_SINTESE",
    "text": "Foram identificados os principais riscos éticos ou operacionais do sistema de IA e planejadas medidas para mitigá-los? Descreva brevemente os 1-3 principais riscos e suas mitigações.",
    "type": "textarea",
    "weights": 0,
    "options": [],
    "is_critical": false,
    "active": true,
    "order": 24,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Especialista em Ética/Risco de IA",
      "Analista de Negócio"
    ]
  },
  {
    "code": "M.25_ACEITABILIDADE_RISCO_RESIDUAL",
    "session_code": "M_SINTESE",
    "text": "A equipe considera aceitável o nível de risco residual geral do sistema de IA, considerando as medidas de mitigação adotadas?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, o risco residual é considerado aceitável e gerenciável.",
        "value": "sim_aceitavel_gerenciavel",
        "points": 3,
        "best_practice_description": "Documentar a análise de risco residual e a justificativa para sua aceitabilidade."
      },
      {
        "text": "Parcialmente, alguns riscos residuais ainda geram preocupação e exigirão monitoramento intensivo.",
        "value": "parcialmente_alguns_riscos_preocupam_monitoramento_intensivo",
        "points": 1,
        "recommendation_if_selected": "Revisar as medidas de mitigação para os riscos que ainda geram preocupação e fortalecer o monitoramento."
      },
      {
        "text": "Não, o risco residual ainda é considerado alto e necessita de revisões/garantias adicionais.",
        "value": "nao_risco_residual_alto_revisoes_necessarias",
        "points": -2,
        "reason_if_selected": "Risco residual do sistema de IA considerado inaceitável ou preocupante pela equipe.",
        "recommendation_if_selected": "Revisar urgentemente o projeto e as medidas de mitigação para reduzir o risco residual a um nível aceitável."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 25,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor de Negócio/Cliente",
      "Especialista em Ética/Risco de IA"
    ]
  },
  {
    "code": "A.1_IDENTIFICACAO_VIESES",
    "session_code": "A_EQUIDADE",
    "text": "Foram identificados potenciais vieses (tendências que podem favorecer ou prejudicar pessoas ou grupos) nos conjuntos de dados utilizados para treinar ou operar o sistema de IA que poderiam levar a resultados discriminatórios?",
    "type": "radio",
    "weights": 3,
    "options": [
      {
        "text": "Sim, foi realizada uma análise aprofundada, os vieses foram identificados e documentados.",
        "value": "sim_analise_aprofundada_documentada",
        "points": 2,
        "best_practice_description": "Manter esta prática robusta de análise e documentação de vieses, atualizando-a periodicamente."
      },
      {
        "text": "Sim, uma análise preliminar identificou alguns potenciais vieses.",
        "value": "sim_analise_preliminar_alguns_vieses",
        "points": 1,
        "recommendation_if_selected": "Aprofundar a análise de vieses e documentar formalmente os achados e as medidas de mitigação planejadas."
      },
      {
        "text": "Não foram identificados vieses significativos após análise.",
        "value": "nao_foram_identificados_vieses_significativos_apos_analise",
        "points": 1,
        "recommendation_if_selected": "Garantir que a análise de ausência de vieses seja exaustiva, bem documentada e revisada por pares, se possível."
      },
      {
        "text": "Não, uma análise de vieses nos dados ainda não foi realizada ou foi insuficiente.",
        "value": "nao_analise_vieses_nao_realizada",
        "points": -1,
        "reason_if_selected": "Análise de vieses nos dados não realizada ou insuficiente para um sistema de IA de alto risco.",
        "recommendation_if_selected": "Realizar urgentemente uma análise completa de vieses nos dados e no modelo."
      },
      {
        "text": "Não se aplica (ex., o sistema de IA não utiliza dados para treinamento).",
        "value": "na_sistema_nao_usa_dados_treinamento_assim",
        "points": 2
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 1,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.2_MITIGACAO_VIESES",
    "session_code": "A_EQUIDADE",
    "text": "Quais medidas foram ou serão implementadas para reduzir os vieses identificados nos dados e/ou no algoritmo? (Selecione todas as aplicáveis e detalhe em campo próprio, se necessário)",
    "type": "checkbox",
    "weights": 3,
    "options": [
      {
        "text": "Pré-processamento dos dados (ex., reamostragem, reponderação, aumento de dados para grupos sub-representados).",
        "value": "pre_processamento_dados",
        "best_practice_description": "Aplicar técnicas de pré-processamento para balancear dados e remover proxies de atributos sensíveis, garantindo a qualidade e representatividade."
      },
      {
        "text": "Modificação do algoritmo ou do processo de aprendizado para promover equidade (ex., restrições de equidade, que orientam o algoritmo para evitar diferenças injustificadas no tratamento de pessoas ou grupos; regularização contraditória).",
        "value": "modificacao_algoritmo_fairness",
        "best_practice_description": "Utilizar algoritmos 'fairness-aware' ou ajustar o processo de treinamento para otimizar métricas de equidade relevantes para o contexto."
      },
      {
        "text": "Pós-processamento dos resultados do modelo para reduzir disparidades (ex., ajuste dos limiares de decisão para diferentes grupos).",
        "value": "pos_processamento_resultados",
        "best_practice_description": "Aplicar técnicas de pós-processamento para corrigir disparidades nos resultados, com cautela para não introduzir outros problemas ou injustiças."
      },
      {
        "text": "Coleta de dados adicionais para melhorar a representatividade de grupos sub-representados ou historicamente marginalizados.",
        "value": "coleta_dados_adicionais",
        "best_practice_description": "Investir na coleta de dados mais representativos e de alta qualidade, especialmente de grupos minoritários ou vulneráveis."
      },
      {
        "text": "Definição e monitoramento contínuo de métricas de equidade específicas (ex., paridade demográfica, igualdade de oportunidades, equidade preditiva).",
        "value": "metricas_equidade_especificas",
        "best_practice_description": "Definir, justificar e monitorar continuamente múltiplas métricas de equidade apropriadas para o contexto do sistema de IA e seus impactos."
      },
      {
        "text": "Nenhuma medida específica de mitigação de viés foi implementada ou está planejada.",
        "value": "nenhuma_medida_mitigacao_vies",
        "points": -2,
        "reason_if_selected": "Ausência de medidas para mitigar vieses identificados em sistema de IA de alto risco.",
        "recommendation_if_selected": "É fundamental implementar múltiplas estratégias para mitigar vieses de forma proativa e documentada."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 2,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.3_TESTES_SUBGRUPOS",
    "session_code": "A_EQUIDADE",
    "text": "O sistema de IA foi testado quanto ao seu desempenho e impacto em diferentes subgrupos populacionais (ex., por gênero, raça/cor, idade, localização geográfica, deficiência, renda)? Quais foram os achados e as ações corretivas?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, testes em diferentes subgrupos foram realizados, os resultados desagregados foram documentados e analisados, com ações corretivas implementadas quando necessário.",
        "value": "sim_testes_abrangentes_documentados",
        "points": 2,
        "best_practice_description": "Realizar testes exaustivos em diversos subgrupos relevantes, documentar os resultados de forma transparente e agir sobre os achados para garantir equidade."
      },
      {
        "text": "Sim, alguns testes foram realizados, mas a cobertura de subgrupos ou a profundidade da análise é limitada.",
        "value": "sim_testes_limitados_cobertura_parcial",
        "points": 1,
        "recommendation_if_selected": "Expandir a cobertura e profundidade dos testes em subgrupos e implementar ações corretivas baseadas nos achados."
      },
      {
        "text": "Testes com foco em equidade entre subgrupos estão planejados, mas ainda não foram executados.",
        "value": "testes_planejados_nao_executados",
        "points": 0,
        "recommendation_if_selected": "Executar os testes planejados em subgrupos antes da implantação em larga escala, especialmente para o sistema de IA de alto risco."
      },
      {
        "text": "Não, não foram realizados testes específicos com foco em equidade entre subgrupos.",
        "value": "nao_testes_especificos_nao_realizados",
        "points": -1,
        "reason_if_selected": "Ausência de testes de impacto em subgrupos populacionais para o sistema de IA de alto risco.",
        "recommendation_if_selected": "Implementar urgentemente um plano de testes de impacto em subgrupos, com análise de desempenho desagregada."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 3,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.4_PROMOCAO_EQUIDADE",
    "session_code": "A_EQUIDADE",
    "text": "O sistema de IA visa, de alguma forma, promover ativamente a equidade, a inclusão de grupos vulneráveis ou a redução de desigualdades existentes? Descreva como.",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, este é um dos objetivos primários ou secundários do sistema de IA, com métricas específicas para acompanhar este resultado.",
        "value": "sim_objetivo_primario_secundario",
        "points": 2,
        "best_practice_description": "Definir a promoção da equidade como um objetivo explícito do sistema de IA, com métricas claras de acompanhamento e avaliação de impacto."
      },
      {
        "text": "Embora não seja um objetivo primário, espera-se que o sistema de IA contribua indiretamente para a equidade e há um plano para monitorar esse impacto positivo.",
        "value": "contribui_indiretamente",
        "points": 1,
        "recommendation_if_selected": "Documentar como o sistema de IA pode contribuir para a equidade e estabelecer formas de monitorar e potencializar esse impacto."
      },
      {
        "text": "Não, o sistema de IA não tem um foco específico na promoção de equidade ou na redução de desigualdades.",
        "value": "nao_foco_especifico_equidade",
        "points": 0,
        "recommendation_if_selected": "Avaliar se existem oportunidades para que o sistema de IA contribua para a equidade, mesmo que não seja seu foco primário, e considerar os riscos de exacerbar desigualdades."
      },
      {
        "text": "Existe o risco de o sistema de IA, se não cuidadosamente gerenciado, aprofundar desigualdades existentes.",
        "value": "risco_aprofundar_desigualdades",
        "points": -1,
        "reason_if_selected": "Risco de aprofundar desigualdades precisa ser ativamente mitigado.",
        "recommendation_if_selected": "Implementar medidas robustas e proativas para mitigar o risco de aprofundar desigualdades, com monitoramento contínuo."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 4,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.5_EMAG",
    "session_code": "A_INCLUSAO",
    "text": "O design da interface do sistema de IA (se houver interação direta com cidadãos ou servidores) atende às recomendações de acessibilidade digital (ex., Design System no Brasil, WCAG internacionalmente)? Foram realizados testes de acessibilidade com usuários com deficiência?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, a interface atende totalmente às principais recomendações e foi testada com usuários com diferentes tipos de deficiência.",
        "value": "sim_totalmente_aderente_testado",
        "points": 2,
        "best_practice_description": "Garantir total aderência às diretrizes de acessibilidade (ex., Design System, WCAG) e realizar testes de usabilidade com um grupo diversificado de usuários com deficiência."
      },
      {
        "text": "A interface atende parcialmente às recomendações e existe um plano de melhorias para atender totalmente aos critérios de conformidade.",
        "value": "parcialmente_aderente_plano_melhorias",
        "points": 1,
        "recommendation_if_selected": "Implementar o plano de melhorias de acessibilidade e realizar novos testes para garantir a conformidade total."
      },
      {
        "text": "O atendimento a essas recomendações de acessibilidade não foi verificado ou não está planejado.",
        "value": "aderencia_nao_verificada_ou_nao_planejada",
        "points": -1,
        "reason_if_selected": "Falhas na acessibilidade digital do sistema de IA, potencialmente excluindo usuários.",
        "recommendation_if_selected": "Priorizar a adequação do sistema de IA às normas de acessibilidade digital e realizar testes com usuários com deficiência."
      },
      {
        "text": "Não se aplica (o sistema de IA não possui interface direta com cidadãos ou servidores que demande o atendimento a essas recomendações).",
        "value": "na_sem_interface_direta_cidadao_servidor",
        "points": 2
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 5,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.6_ALTERNATIVAS_ACESSO",
    "session_code": "A_INCLUSAO",
    "text": "Existem alternativas de acesso ou interação com o serviço proporcionado pelo sistema de IA para pessoas com diferentes níveis de deficiência, baixa literacia digital, ou sem acesso a tecnologias digitais?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, alternativas robustas, equivalentes em qualidade e devidamente divulgadas estão disponíveis.",
        "value": "sim_alternativas_robustas_equivalentes_divulgadas",
        "points": 2,
        "best_practice_description": "Oferecer e divulgar amplamente alternativas de acesso robustas e equivalentes para garantir que ninguém seja excluído."
      },
      {
        "text": "Sim, algumas alternativas existem, mas podem não ser totalmente equivalentes em termos de qualidade ou facilidade de acesso.",
        "value": "sim_algumas_alternativas_nao_equivalentes_acessiveis",
        "points": 1,
        "recommendation_if_selected": "Melhorar as alternativas de acesso existentes para torná-las verdadeiramente equivalentes e facilmente acessíveis a todos."
      },
      {
        "text": "Alternativas de acesso estão em fase de desenvolvimento ou planejamento.",
        "value": "alternativas_em_desenvolvimento_planejamento",
        "points": 0,
        "recommendation_if_selected": "Acelerar o desenvolvimento e a implementação das alternativas de acesso planejadas."
      },
      {
        "text": "Não, não foram previstas alternativas de acesso para esses grupos.",
        "value": "nao_foram_previstas_alternativas_acesso",
        "points": -1,
        "reason_if_selected": "Ausência de alternativas de acesso para grupos com dificuldades, levando à exclusão.",
        "recommendation_if_selected": "Desenvolver e implementar urgentemente alternativas de acesso para garantir a inclusão de todos os cidadãos."
      },
      {
        "text": "Não se aplica.",
        "value": "nao_se_aplica",
        "points": 2
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 6,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.7_INFORMA_INTERACAO_IA",
    "session_code": "A_TRANSPARENCIA",
    "text": "O sistema de IA informa claramente ao usuário final (cidadão ou servidor) que ele está interagindo com uma inteligência artificial?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, de forma explícita e compreensível.",
        "value": "sim_explicita",
        "points": 3,
        "best_practice_description": "Informar de forma explícita e compreensível que o usuário está interagindo com uma IA é uma prática fundamental de transparência.",
        "resource": {
          "text": "Guia de Design de Transparência",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/guia-de-design-de-transparencia"
        }
      },
      {
        "text": "Sim, mas de forma implícita ou em termos técnicos.",
        "value": "sim_implicita",
        "points": 1,
        "recommendation_if_selected": "A comunicação deve ser explícita e em linguagem simples. Evite jargões técnicos ou avisos escondidos.",
        "resource": {
          "text": "Guia de Design de Transparência",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/guia-de-design-de-transparencia"
        }
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -2,
        "reason_if_selected": "Falta de transparência sobre a interação com IA, o que pode enganar o usuário.",
        "recommendation_if_selected": "É essencial implementar um aviso claro e imediato de que a interação é com um sistema de IA.",
        "resource": {
          "text": "Guia de Design de Transparência",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/guia-de-design-de-transparencia"
        }
      },
      {
        "text": "Não se aplica - Não há interação direta com o usuário final.",
        "value": "na_sem_interacao_direta",
        "points": 3
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 7,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.8_MECANISMO_EXPLICACAO",
    "session_code": "A_TRANSPARENCIA",
    "text": "Em casos de decisões tomadas ou influenciadas significativamente pelo sistema de IA, há um mecanismo para que o usuário solicite uma explicação sobre como a decisão foi alcançada?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, com explicação clara e acessível.",
        "value": "sim_clara",
        "points": 2,
        "best_practice_description": "Oferecer um mecanismo de solicitação de explicações claras e acessíveis sobre decisões automatizadas é fundamental para a garantia de direitos.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Sim, mas a explicação é técnica ou limitada.",
        "value": "sim_tecnica",
        "points": 1,
        "recommendation_if_selected": "A explicação deve ser útil para o público-alvo. Simplifique a linguagem e foque nos fatores mais relevantes para a decisão.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -1,
        "reason_if_selected": "Ausência de um mecanismo para explicar decisões automatizadas impede a contestação e a responsabilização e prestação de contas.",
        "recommendation_if_selected": "Implementar um canal para que os usuários possam solicitar e receber explicações sobre as decisões que os afetam.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Não se aplica.",
        "value": "nao-se-aplica",
        "points": 2
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 8,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.9_DOCUMENTACAO_PUBLICA",
    "session_code": "A_TRANSPARENCIA",
    "text": "A documentação sobre o sistema de IA (ex., propósito, capacidades, limitações, avaliação de impacto ético) será disponibilizada publicamente ou para órgãos de controle e fiscalização?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, um resumo com as principais informações é/será público, e documentação mais detalhada está/estará disponível para órgãos de controle.",
        "value": "sim_resumo_publico_detalhes_controle",
        "points": 2,
        "best_practice_description": "Adotar uma política de transparência ativa, publicando resumos compreensíveis sobre o sistema de IA e disponibilizando documentação completa para controle social.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Apenas informações muito gerais sobre o sistema de IA são/serão públicas.",
        "value": "apenas_informacoes_gerais_publicas",
        "points": 1,
        "recommendation_if_selected": "Ampliar a quantidade e o detalhe das informações disponibilizadas publicamente sobre o sistema de IA.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "A documentação é principalmente para uso interno e não há planos de divulgação externa.",
        "value": "documentacao_uso_interno",
        "points": 0,
        "recommendation_if_selected": "Considerar a publicação de informações relevantes sobre o sistema de IA para aumentar a transparência e o controle social.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "A documentação é limitada",
        "value": "documentacao_limitada_nao_disponivel_externo",
        "points": -1,
        "reason_if_selected": "Documentação do sistema de IA insuficiente ou não acessível para controle social, limitando a transparência e a responsabilização e prestação de contas.",
        "recommendation_if_selected": "Desenvolver documentação abrangente sobre o sistema de IA e estabelecer um plano para sua disponibilização (parcial ou total) a públicos relevantes.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Não há documentação",
        "value": "nao_ha_documentacao",
        "points": -3,
        "reason_if_selected": "A ausência completa de documentação inviabiliza a transparência, o controle social e a responsabilização e prestação de contas do sistema de IA.",
        "recommendation_if_selected": "Desenvolver documentação abrangente sobre o sistema de IA e estabelecer um plano para sua disponibilização (parcial ou total) a públicos relevantes.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 9,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.10_NIVEL_AUTONOMIA",
    "session_code": "A_SUPERVISAO",
    "text": "Qual o nível de autonomia do sistema de IA ao tomar decisões ou ao realizar ações que afetem direitos ou o acesso a serviços essenciais?",
    "type": "radio",
    "weights": 3,
    "options": [
      {
        "text": "O sistema de IA não sugere nem toma decisão",
        "value": "sistema_nao_sugere_nem_toma_decisao",
        "points": 1
      },
      {
        "text": "O sistema de IA apenas processa dados e fornece informações para que um humano tome 100% da decisão final.",
        "value": "sistema_apenas_processa_dados_humano_decide_100_porcento",
        "points": 1,
        "best_practice_description": "Manter o ser humano no controle final das decisões ('human-in-the-loop'), especialmente para decisões de alto impacto."
      },
      {
        "text": "O sistema de IA sugere uma decisão, mas um humano qualificado sempre revisa a sugestão, podendo alterá-la ou rejeitá-la ANTES que a decisão tenha impacto.",
        "value": "sistema_sugere_decisao_humano_qualificado_revisa_altera_rejeita_antes_impacto",
        "points": 1,
        "best_practice_description": "Garantir que a revisão humana seja significativa, com autoridade para anular ou modificar as sugestões da IA ('human-over-the-loop')."
      },
      {
        "text": "O sistema de IA toma a decisão de forma autônoma, porém existe um processo claro para a contestar ou solicitar a sua revisão.",
        "value": "sistema_toma_decisao_processo_apelacao_revisao_humana_se_contestado",
        "points": 0,
        "recommendation_if_selected": "Fortalecer os mecanismos de supervisão humana efetiva, em vez de depender apenas da pessoa afetada contestar ou solicitar a revisão da decisão."
      },
      {
        "text": "O sistema de IA toma a decisão final de forma autônoma na maioria dos casos, com intervenção humana apenas em exceções ou para auditoria.",
        "value": "sistema_toma_decisao_final_autonoma_maioria_casos_intervencao_humana_excecoes_auditoria",
        "points": -2,
        "reason_if_selected": "Alto nível de autonomia da IA em decisões impactantes sem supervisão humana proativa e significativa.",
        "recommendation_if_selected": "Reavaliar o nível de autonomia. Paro sistema de IA de alto risco, a tomada de decisão totalmente autônoma deve ser evitada ou cercada de salvaguardas excepcionalmente robustas e supervisão contínua."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 10,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.11_PROCEDIMENTOS_INTERVENCAO_HUMANA",
    "session_code": "A_SUPERVISAO",
    "text": "Existem procedimentos claros e eficazes para a intervenção humana (ex., para corrigir erros, anular decisões injustas, ou assumir o controle em situações imprevistas)?",
    "type": "radio",
    "weights": 3,
    "options": [
      {
        "text": "Sim, existem procedimentos bem definidos, com pessoal treinado e autorizado a intervir prontamente e de forma eficaz.",
        "value": "sim_procedimentos_bem_definidos_pessoal_treinado_autorizado_intervir_prontamente",
        "points": 2,
        "best_practice_description": "Manter procedimentos de intervenção humana claros, eficazes e testados, com pessoal devidamente capacitado e com autonomia para intervir."
      },
      {
        "text": "Existem procedimentos, mas são complexos, demorados, ou a capacidade de intervenção humana efetiva é limitada.",
        "value": "sim_procedimentos_complexos_demorados_capacidade_intervencao_limitada",
        "points": 0,
        "recommendation_if_selected": "Simplificar e agilizar os procedimentos de intervenção humana, garantindo que sejam eficazes e que o pessoal tenha a autonomia e o treinamento necessários."
      },
      {
        "text": "Não existem procedimentos formais para intervenção humana além da operação padrão do sistema de IA.",
        "value": "nao_existem_procedimentos_formais_intervencao_humana_alem_operacao_padrao",
        "points": -2,
        "reason_if_selected": "Ausência de procedimentos claros para intervenção humana em caso de falhas ou injustiças, aumentando o risco de danos.",
        "recommendation_if_selected": "Desenvolver e implementar urgentemente procedimentos formais e eficazes para intervenção humana."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 11,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.12_RESPONSAVEL_FINAL_DECISOES",
    "session_code": "A_SUPERVISAO",
    "text": "Quem responde, em última instância, pelas consequências do que o sistema de IA decide ou faz? A pessoa ou função responsável está claramente definida?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Um indivíduo ou equipe específica está claramente identificado e assume a responsabilidade legal e administrativa final.",
        "value": "individuo_ou_equipe_claramente_identificada_responsavel_legal_administrativamente",
        "points": 2,
        "best_practice_description": "Designar claramente um responsável humano (indivíduo ou equipe com autoridade) pelas decisões e impactos do sistema de IA.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "A responsabilidade é compartilhada entre diferentes áreas e funções (desenvolvedores, usuários, gestores), sem definição clara de um responsável final.",
        "value": "responsabilidade_difusa_entre_diferentes_atores",
        "points": 1,
        "recommendation_if_selected": "Clarificar e formalizar a cadeia de responsabilidade, designando um ponto focal para a responsabilização e prestação de contas final.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "A responsabilidade final não está claramente definida.",
        "value": "responsabilidade_nao_claramente_definida",
        "points": -2,
        "reason_if_selected": "Responsabilidade final pelas decisões da IA não está claramente definida, dificultando a responsabilização e prestação de contas.",
        "recommendation_if_selected": "Definir e documentar urgentemente quem é o responsável final pelas consequências das decisões do sistema de IA.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 12,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados",
      "Especialista em Ética/Risco de IA"
    ]
  },
  {
    "code": "A.13_BASE_LEGAL",
    "session_code": "A_LGPD",
    "text": "Para cada finalidade de tratamento de dados pessoais realizada pelo sistema de IA, foi identificada e documentada a base legal adequada da LGPD, com informações claras e atualizadas?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim. Para todas as finalidades, a base legal foi identificada, com informações claras e atualizadas, documentando também os procedimentos e as práticas utilizadas para o tratamento.",
        "value": "sim_documentada",
        "points": 2,
        "best_practice_description": "Manter a documentação das bases legais por finalidade atualizada, revisando-a a cada nova finalidade ou mudança de tratamento."
      },
      {
        "text": "Parcialmente. A base legal foi identificada, mas a documentação dos procedimentos e das práticas utilizadas para o tratamento ainda é incompleta.",
        "value": "parcialmente",
        "points": 1,
        "recommendation_if_selected": "Concluir a documentação da base legal de cada finalidade, demonstrando adequação e necessidade do tratamento."
      },
      {
        "text": "Não foi realizada a identificação das bases legais para as finalidades de tratamento.",
        "value": "nao_identificada",
        "points": -2,
        "reason_if_selected": "A ausência de identificação das bases legais da LGPD para o tratamento de dados pessoais é uma falha crítica de conformidade.",
        "recommendation_if_selected": "Identificar e documentar a base legal de cada finalidade antes de operar o sistema de IA; interromper o tratamento que não tenha base legal válida."
      },
      {
        "text": "Não se aplica. O sistema de IA não realiza tratamento de dados pessoais.",
        "value": "nao_se_aplica",
        "points": 0
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 13,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.14_MINIMIZACAO_DADOS",
    "session_code": "A_LGPD",
    "text": "Foram implementadas medidas para coletar e usar apenas os dados pessoais necessários para as finalidades do sistema de IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, foi realizada uma análise de necessidade e apenas os dados estritamente essenciais são coletados e utilizados.",
        "value": "sim_analise_necessidade_apenas_essenciais",
        "points": 2,
        "best_practice_description": "Adotar o princípio da minimização de dados ('data minimization by design and by default'), coletando e processando apenas os dados estritamente necessários."
      },
      {
        "text": "Alguns dados adicionais, que não são estritamente essenciais, ainda são coletados ou utilizados, embora medidas tenham sido adotadas para reduzir esse uso.",
        "value": "esforcos_minimizacao_feitos_alguns_adicionais",
        "points": 1,
        "recommendation_if_selected": "Revisar todos os pontos de coleta e uso de dados para eliminar aqueles que não são estritamente necessários para as finalidades declaradas."
      },
      {
        "text": "Não houve um processo formal para avaliar quais dados são necessários; a coleta e uso são amplos.",
        "value": "nao_processo_formal_minimizacao_dados",
        "points": 0,
        "reason_if_selected": "Falha na minimização de dados pessoais coletados/usados, aumentando riscos de privacidade.",
        "recommendation_if_selected": "Implementar urgentemente um processo de revisão para minimizar a coleta e uso de dados pessoais ao estritamente necessário."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 14,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.15_CANAIS_DIREITOS_LGPD",
    "session_code": "A_LGPD",
    "text": "Há mecanismos claros e acessíveis para que os titulares de dados pessoais (ou seja, as pessoas cujo dados estão sendo tratados pelo sistema de IA) exerçam seus direitos previstos na LGPD (ex: acesso, correção, eliminação) em relação aos dados processados por este sistema de IA?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, existem canais específicos (ex., formulário online, e-mail exclusivo) e processos formalizados e transparentes para o exercício dos direitos.",
        "value": "sim_dedicado",
        "points": 2,
        "best_practice_description": "Manter canais dedicados, gratuitos e eficientes para o exercício dos direitos dos titulares, com prazos de resposta adequados."
      },
      {
        "text": "Sim, existem canais genéricos (ex., e-mail institucional geral, ouvidoria sem fluxo específico) ou os processos para o exercício dos direitos são complexos, demorados ou pouco divulgados.",
        "value": "sim_generico",
        "points": 0,
        "recommendation_if_selected": "Revisar e aprimorar os canais e procedimentos para o exercício dos direitos dos titulares, garantindo que sejam abrangentes, claros, gratuitos e eficientes."
      },
      {
        "text": "Não, não há mecanismos ou canais estabelecidos para o exercício desses direitos.",
        "value": "nao",
        "points": -2,
        "reason_if_selected": "Mecanismos inadequados ou inexistentes para o exercício dos direitos dos titulares (LGPD), representando significativa inconformidade.",
        "recommendation_if_selected": "Implementar urgentemente mecanismos adequados para garantir o exercício de todos os direitos dos titulares previstos na LGPD."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 15,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.16_RIPD",
    "session_code": "A_LGPD",
    "text": "Foi elaborado um Relatório de Impacto à Proteção de Dados Pessoais (RIPD), conforme exigido ou recomendado pela Agência Nacional de Proteção de Dados (ANPD)?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, o RIPD foi concluído, aprovado pelas instâncias competentes, e suas recomendações foram implementadas ou estão em implementação.",
        "value": "sim_ripd_concluido_aprovado_recomendacoes_implementadas",
        "points": 2,
        "best_practice_description": "Elaborar/atualizar o RIPD e implementar suas recomendações é fundamental para a governança de dados em sistema de IA de alto risco.",
        "resource": {
          "text": "Modelo de RIPD (PPSI)",
          "url": "https://www.gov.br/ppsi"
        }
      },
      {
        "text": "Sim, o RIPD está em fase de elaboração ou revisão.",
        "value": "sim_ripd_em_elaboracao_ou_revisao",
        "points": 1,
        "recommendation_if_selected": "Concluir a elaboração/revisão do RIPD e garantir que suas recomendações sejam devidamente tratadas e implementadas.",
        "resource": {
          "text": "Modelo de RIPD (PPSI)",
          "url": "https://www.gov.br/ppsi"
        }
      },
      {
        "text": "Não, o RIPD ainda não foi iniciado, embora sua necessidade tenha sido identificada.",
        "value": "nao_ripd_nao_iniciado_necessidade_identificada",
        "points": 0,
        "recommendation_if_selected": "Priorizar a elaboração do RIPD, dada a criticidade para o sistema de IA de alto risco.",
        "resource": {
          "text": "Modelo de RIPD (PPSI)",
          "url": "https://www.gov.br/ppsi"
        }
      },
      {
        "text": "A realização do RIPD não foi considerada necessária.",
        "value": "realizacao_ripd_nao_considerada_necessaria_justificar",
        "points": -1,
        "reason_if_selected": "Verificar se o sistema de IA se enquadra nos critérios de alto risco definidos pela ANPD. Se houver alto risco, a elaboração do RIPD é obrigatória e a avaliação de desnecessidade deve ser revista. Recomenda-se manter documentada a análise que justificou a dispensa do RIPD para casos de baixo/médio risco.",
        "recommendation_if_selected": "Reavaliar urgentemente a necessidade de elaboração de um RIPD. Paro sistema de IA de alto risco envolvendo dados pessoais, a sua ausência é um grande ponto de atenção.",
        "resource": {
          "text": "Modelo de RIPD (PPSI)",
          "url": "https://www.gov.br/ppsi"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 16,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.17_MEDIDAS_SEGURANCA_DADOS",
    "session_code": "A_LGPD",
    "text": "Quais medidas de segurança da informação (técnicas e administrativas) foram implementadas para proteger os dados pessoais contra acessos não autorizados, destruição, perda, alteração ou qualquer forma de tratamento inadequado ou ilícito? (Selecione todas as aplicáveis e detalhe)",
    "type": "checkbox",
    "weights": 3,
    "options": [
      {
        "text": "Criptografia de dados em trânsito e em repouso.",
        "value": "criptografia_transito_repouso",
        "best_practice_description": "Implementar criptografia forte para dados em trânsito e em repouso."
      },
      {
        "text": "Controle de acesso rigoroso baseado em perfis e necessidade de saber (princípio do menor privilégio).",
        "value": "controle_acesso_rigoroso_perfis",
        "best_practice_description": "Aplicar controle de acesso rigoroso e o princípio do menor privilégio."
      },
      {
        "text": "Técnicas de pseudonimização ou anonimização, quando aplicável.",
        "value": "pseudonimizacao_anonimizacao",
        "best_practice_description": "Utilizar pseudonimização ou anonimização sempre que a identificação direta não for necessária."
      },
      {
        "text": "Geração e monitoramento de logs de auditoria detalhados sobre acesso e tratamento de dados.",
        "value": "logs_auditoria_detalhados",
        "best_practice_description": "Manter logs de auditoria detalhados e monitorá-los ativamente."
      },
      {
        "text": "Políticas de segurança da informação estabelecidas e treinamento regular para os envolvidos.",
        "value": "politicas_seguranca_informacao_treinamento",
        "best_practice_description": "Ter políticas de segurança claras e promover treinamento contínuo."
      },
      {
        "text": "Plano de resposta a incidentes de segurança de dados pessoais.",
        "value": "gestao_incidentes_seguranca_dp",
        "best_practice_description": "Manter um plano de resposta a incidentes de segurança de dados pessoais testado e atualizado."
      },
      {
        "text": "Nenhuma medida específica de segurança de dados pessoais significativa foi implementada.",
        "value": "nenhuma_medida_especifica_seguranca_dp_significativa",
        "points": -3,
        "reason_if_selected": "Ausência de medidas de segurança significativas para proteção de dados pessoais em um sistema de IA de alto risco.",
        "recommendation_if_selected": "Implementar urgentemente um conjunto robusto de medidas de segurança técnica e administrativa."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 17,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.18_TESTES_VALIDACAO",
    "session_code": "A_ROBUSTEZ",
    "text": "O sistema de IA foi submetido a testes rigorosos de acurácia, confiabilidade, resiliência e desempenho em cenários variados, incluindo dados não previstos, de baixa qualidade ou maliciosos? Detalhe os resultados e métricas.",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, testes rigorosos foram realizados e documentados para diversos cenários, com métricas claras de desempenho e robustez.",
        "value": "testes_exaustivos_documentados_diversos_cenarios_metricas",
        "points": 2,
        "best_practice_description": "Realizar e documentar testes exaustivos de robustez, incluindo cenários adversariais e dados de baixa qualidade, utilizando métricas apropriadas."
      },
      {
        "text": "Foram realizados testes funcionais básicos, mas com cobertura limitada de cenários atípicos ou criados para provocar falhas.",
        "value": "testes_funcionais_basicos_cobertura_limitada_cenarios_atipicos",
        "points": 1,
        "recommendation_if_selected": "Ampliar o escopo e a profundidade dos testes para incluir cenários mais desafiadores e adversariais, focando na robustez do sistema de IA."
      },
      {
        "text": "Os testes de validação e robustez estão em fase inicial ou ainda serão realizados.",
        "value": "testes_ainda_fase_inicial_ou_nao_realizados",
        "points": 0,
        "reason_if_selected": "Testes de validação e robustez do sistema de IA insuficientes ou não realizados, comprometendo a confiabilidade em produção.",
        "recommendation_if_selected": "Priorizar a execução de testes abrangentes de validação e robustez antes da implantação em larga escala."
      },
      {
        "text": "Não foram realizados testes de validação e robustez",
        "value": "nao_foram_realizados_testes",
        "points": -2,
        "reason_if_selected": "A ausência completa de testes de validação e robustez representa uma falha crítica que compromete a segurança e a confiabilidade do sistema de IA em produção.",
        "recommendation_if_selected": "Priorizar a execução de testes abrangentes de validação e robustez antes da implantação em larga escala."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 18,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.19_SEGURANCA_CIBERNETICA_IA",
    "session_code": "A_ROBUSTEZ",
    "text": "Foram implementadas medidas de segurança cibernética específicas para proteger o modelo de IA, os dados de treinamento e os componentes do sistema de IA contra ataques (ex., envenenamento de dados, ataques planejados para explorar falhas do modelo, extração de modelo)?",
    "type": "radio",
    "weights": 3,
    "options": [
      {
        "text": "Sim, defesas específicas foram implementadas contra os principais tipos de ataques a Soluções/Ferramentas de IA relevantes para o contexto.",
        "value": "defesas_especificas_implementadas_principais_ataques_ia",
        "points": 2,
        "best_practice_description": "Implementar e atualizar continuamente defesas contra ataques específicos a IA (ex., adversariais, envenenamento, extração de modelo)."
      },
      {
        "text": "Foram implementadas medidas genéricas de segurança de software, mas sem foco específico nas vulnerabilidades de IA.",
        "value": "medidas_genericas_seguranca_software_sem_foco_vulnerabilidades_ia",
        "points": 1,
        "recommendation_if_selected": "Complementar as medidas de segurança genéricas com defesas específicas contra vulnerabilidades de IA, baseadas em uma análise de risco."
      },
      {
        "text": "A segurança do modelo de IA e seus componentes contra ataques específicos não foi analisada nem tratada como uma questão de risco.",
        "value": "seguranca_modelo_ia_nao_analisada_tratada_risco_especifico",
        "points": -2,
        "reason_if_selected": "Segurança cibernética específica para o modelo de IA não foi adequadamente tratada, expondo o sistema de IA a riscos significativos.",
        "recommendation_if_selected": "Realizar uma análise de risco focada em segurança de IA e implementar as defesas e mitigações necessárias."
      },
      {
        "text": "Não se aplica. Não há este risco/possibilidade",
        "value": "nao_se_aplica_seguranca_modelo_ia",
        "points": 2
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 19,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.20_DETECCAO_FALHAS_ALERTAS",
    "session_code": "A_ROBUSTEZ",
    "text": "Existem mecanismos para detectar e alertar sobre falhas operacionais, degradação de desempenho do modelo, ou resultados anômalos e potencialmente prejudiciais do sistema de IA?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, há monitoramento contínuo com alertas automáticos e/ou manuais para falhas, degradação e anomalias.",
        "value": "sim_monitoramento_continuo_alertas_automaticos_manuais_anomalias",
        "points": 2,
        "best_practice_description": "Implementar monitoramento contínuo com alertas automáticos para detectar falhas, degradação de desempenho e anomalias em tempo real."
      },
      {
        "text": "Existe um monitoramento básico do funcionamento geral, mas sem detecção antecipada de anomalias complexas ou de pequenas mudanças no desempenho do modelo.",
        "value": "monitoramento_basico_funcionamento_sem_deteccao_proativa_anomalias_complexas",
        "points": 0,
        "recommendation_if_selected": "Aprimorar os mecanismos de monitoramento para incluir a detecção proativa de anomalias, desvios de conceito (concept drift) e degradação de desempenho."
      },
      {
        "text": "Não há monitoramento específico para esses fins.",
        "value": "nao_ha_monitoramento_especifico_para_esses_fins",
        "points": -2,
        "reason_if_selected": "Ausência de monitoramento para detecção de falhas e anomalias, impedindo a resposta rápida a problemas.",
        "recommendation_if_selected": "Implementar um sistema de monitoramento robusto para detectar falhas, degradação de desempenho e resultados anômalos."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 20,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.21_PLANO_CONTINGENCIA_RECUPERACAO",
    "session_code": "A_ROBUSTEZ",
    "text": "Existe um plano de contingência e recuperação de desastres para o caso de falhas críticas do sistema de IA (ex., para reverter para processos manuais seguros, restaurar o sistema de IA)?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, um plano de contingência detalhado e testado.",
        "value": "sim_plano_contingencia_detalhado_testado_em_vigor",
        "points": 2,
        "best_practice_description": "Manter um plano de contingência e recuperação de desastres detalhado, testado regularmente e atualizado."
      },
      {
        "text": "Um plano existe, mas não foi totalmente testado ou não é suficientemente detalhado.",
        "value": "plano_existe_nao_totalmente_testado_ou_detalhado",
        "points": 1,
        "recommendation_if_selected": "Detalhar e testar exaustivamente o plano de contingência e recuperação, garantindo sua eficácia."
      },
      {
        "text": "Não há um plano de contingência para falhas críticas do sistema de IA.",
        "value": "nao_ha_plano_contingencia_formal",
        "points": -2,
        "reason_if_selected": "Ausência de plano de contingência para falhas críticas do sistema de IA, colocando a continuidade dos serviços e a segurança em risco.",
        "recommendation_if_selected": "Desenvolver e implementar urgentemente um plano de contingência e recuperação de desastres."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 21,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.22_PAPEIS_RESPONSABILIDADES_CICLO_VIDA_IA",
    "session_code": "A_RESPONSABILIZACAO",
    "text": "Os papéis e responsabilidades de todos os envolvidos no ciclo de vida do sistema de IA (desde a concepção até a desativação) estão claramente definidos e documentados?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, uma matriz de responsabilidades (ex., RACI) clara e detalhada foi estabelecida e divulgada entre os envolvidos.",
        "value": "sim_matriz_responsabilidades_raci_clara_divulgada",
        "points": 2,
        "best_practice_description": "Manter uma matriz de responsabilidades (RACI) clara, atualizada e comunicada a todos os envolvidos no ciclo de vida da IA.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "As responsabilidades foram definidas informalmente ou estão apenas parcialmente documentadas.",
        "value": "responsabilidades_definidas_informalmente_parcialmente_documentadas",
        "points": 0,
        "recommendation_if_selected": "Formalizar e documentar de forma abrangente os papéis e responsabilidades de todos os atores no ciclo de vida do sistema de IA.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Não há definição clara de papéis e responsabilidades.",
        "value": "definicao_responsabilidades_ainda_pendente",
        "points": -2,
        "reason_if_selected": "Papéis e responsabilidades no ciclo de vida da IA não estão claramente definidos, dificultando a governança e a responsabilização e prestação de contas.",
        "recommendation_if_selected": "Definir e documentar urgentemente os papéis e responsabilidades no ciclo de vida da IA.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 22,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.23_MECANISMOS_CONTESTACAO_REPARACAO",
    "session_code": "A_RESPONSABILIZACAO",
    "text": "Existem mecanismos claros, acessíveis, eficazes e devidamente divulgados para que indivíduos ou grupos afetados possam contestar decisões, reportar erros ou vieses, e buscar reparação por danos causados pelo sistema de IA?",
    "type": "radio",
    "weights": 3,
    "options": [
      {
        "text": "Sim, canais dedicados são claramente divulgados, com procedimentos definidos, imparciais e prazos de resposta razoáveis.",
        "value": "sim_canais_dedicados_claramente_divulgados_procedimentos_definidos_prazos_resposta",
        "points": 2,
        "best_practice_description": "Manter mecanismos de contestação e reparação que sejam claros, acessíveis, justos, eficazes e transparentes, com prazos e procedimentos bem definidos."
      },
      {
        "text": "Sim, mas por meio de canais de ouvidoria ou atendimento geral, sem um fluxo específico ou especializado para questões de IA.",
        "value": "sim_canais_ouvidoria_atendimento_geral_sem_fluxo_especifico_ia",
        "points": 1,
        "recommendation_if_selected": "Considerar a criação de fluxos ou canais especializados para tratar contestações e pedidos de reparação relacionados a Soluções/Ferramentas de IA, dada a sua especificidade."
      },
      {
        "text": "Mecanismos de contestação existem, mas são de difícil acesso, pouco divulgados, complexos ou percebidos como pouco eficazes.",
        "value": "mecanismos_contestacao_existem_dificil_acesso_pouco_eficazes",
        "points": -1,
        "recommendation_if_selected": "Simplificar, divulgar e melhorar a eficácia dos mecanismos de contestação e reparação, garantindo que sejam centrados no usuário."
      },
      {
        "text": "Não existem mecanismos implementados ou planejados para contestação e reparação.",
        "value": "nao_existem_mecanismos_formais_implementados_ou_planejados_contestacao_reparacao",
        "points": -2,
        "reason_if_selected": "Ausência de mecanismos eficazes para contestação e reparação por danos causados pela IA, uma falha significativa de responsabilização e prestação de contas.",
        "recommendation_if_selected": "Implementar urgentemente mecanismos formais, acessíveis e eficazes para contestação e reparação."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 23,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.24_RASTREABILIDADE_DECISOES",
    "session_code": "A_RESPONSABILIZACAO",
    "text": "O sistema de IA possui mecanismos para registrar e rastrear as decisões e ações tomadas durante seu ciclo de vida (desde a entrada de dados até a saída de resultados)?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, é possível identificar o usuário responsável por cada decisão. Quando os dados são anonimizados, a identificação pode ser recuperada, se necessário.",
        "value": "sim_detalhado",
        "points": 2,
        "best_practice_description": "Implementar logs detalhados e auditáveis que permitam a rastreabilidade completa das decisões e ações do sistema de IA.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Sim, mas a rastreabilidade é limitada (dados anônimos).",
        "value": "sim_limitado",
        "points": 1,
        "recommendation_if_selected": "Aumentar o nível de detalhe e a capacidade de auditoria dos logs do sistema de IA para garantir uma rastreabilidade mais completa.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -2,
        "reason_if_selected": "A falta de rastreabilidade impede a auditoria e a responsabilização por decisões da IA.",
        "recommendation_if_selected": "É fundamental implementar mecanismos de logging e auditoria para rastrear as operações do sistema de IA.",
        "resource": {
          "text": "Ficha de Sistema de IA",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/ficha-de-sistema-de-ia"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 24,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.25_AUDITORIA_ETICA_CONFORMIDADE",
    "session_code": "A_RESPONSABILIZACAO",
    "text": "Qual é o escopo das auditorias (internas ou externas) realizadas no ecossistema de IA, além das verificações puramente técnicas de desempenho e segurança?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "As auditorias são abrangentes, integrando as dimensões técnica, legal e ética. A avaliação de conformidade (ex., com o Relatório de Impacto à Proteção de Dados Pessoais – RIPD) e a análise de impactos em equidade são componentes padrão e recorrentes do processo.",
        "value": "nao_ha_previsao_auditorias_foco_especifico_etica_conformidade_legal_ia",
        "points": 2,
        "best_practice_description": "Manter auditorias abrangentes que integrem as dimensões técnica, legal e ética, com avaliação de conformidade (ex.: RIPD) e de equidade como componentes recorrentes."
      },
      {
        "text": "As auditorias incluem verificações legais e também avaliações éticas periódicas (ex., análise de equidade entre subgrupos), embora estas possam ser conduzidas de forma separada dos processos de auditoria técnica.",
        "value": "incluem_verificações_legais_e_também_avaliações_éticas_periódicas",
        "points": 1.5,
        "recommendation_if_selected": "Integrar as avaliações éticas ao processo regular de auditoria, em vez de conduzi-las separadamente, para garantir recorrência e rastreabilidade."
      },
      {
        "text": "As auditorias focam primariamente em aspectos técnicos e de segurança, e as considerações éticas e legais são tratadas de forma secundária ou informal.",
        "value": "considerações_éticas_e_legais_são_tratadas_de_forma_secundária_ou_informal",
        "points": 0.5,
        "recommendation_if_selected": "Incorporar auditorias éticas e de conformidade regulares nos processos de governança da IA, realizadas por equipes independentes e qualificadas."
      },
      {
        "text": "As auditorias verificam a conformidade com a documentação e requisitos legais (ex., LGPD, contratos), mas não incluem uma avaliação proativa e sistemática de impactos éticos, como a análise de vieses que podem levar a resultados injustos para pessoas ou grupos.",
        "value": "não_incluem_uma_avaliação_proativa_e_sistemática_de_impactos_éticos",
        "points": -0.5,
        "reason_if_selected": "Ausência de previsão para auditorias éticas e de conformidade da IA, limitando a supervisão e a melhoria contínua.",
        "recommendation_if_selected": "Planejar e implementar auditorias periódicas que avaliem os aspectos éticos e de conformidade legal do sistema de IA."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 25,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.26_IMPACTO_AMBIENTAL_IA",
    "session_code": "A_SUSTENTABILIDADE",
    "text": "Como as implicações de sustentabilidade ambiental (ex., consumo de energia, eficiência de hardware) são tratadas no ciclo de vida do sistema de IA?",
    "type": "radio",
    "weights": 0.5,
    "options": [
      {
        "text": "A sustentabilidade ambiental é um critério formal no projeto e operação do sistema de IA. O impacto é avaliado e monitorado, com metas documentadas para a otimização contínua da eficiência energética.",
        "value": "sustentabilidade_ambiental_é_um_critério_formal",
        "points": 1.5,
        "best_practice_description": "Manter a sustentabilidade ambiental como critério formal do projeto, com metas documentadas e monitoramento do consumo de recursos computacionais."
      },
      {
        "text": "O consumo de energia e a eficiência dos recursos são monitorados ativamente como métricas de desempenho. Existem estratégias para otimizar a infraestrutura e os algoritmos, embora sem um relatório de sustentabilidade formal.",
        "value": "monitorados_ativamente_como_métricas_de_desempenho",
        "points": 1,
        "recommendation_if_selected": "Formalizar o monitoramento já realizado em metas de eficiência energética e registrar os resultados na documentação do projeto."
      },
      {
        "text": "Não há uma avaliação formal de impacto ambiental, mas são aplicadas práticas de engenharia para otimizar a eficiência da infraestrutura, como o dimensionamento de recursos computacionais de acordo com a demanda.",
        "value": "Não_há_uma_avaliação_formal_de_impacto_ambiental",
        "points": 0.5,
        "recommendation_if_selected": "Aprofundar a análise do impacto ambiental e identificar estratégias para otimizar a eficiência energética."
      },
      {
        "text": "O impacto ambiental do sistema de IA não é uma preocupação avaliada, e não existem estratégias para otimizar a eficiência energética.",
        "value": "impacto_ambiental_do_sistema_não_é_uma_preocupação_avaliada",
        "points": 0,
        "reason_if_selected": "O impacto ambiental do sistema de IA (consumo de energia e de recursos computacionais) não é avaliado nem gerido.",
        "recommendation_if_selected": "Avaliar e monitorar o impacto ambiental da IA, implementando medidas para otimizar a eficiência energética e o uso de recursos."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 26,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados",
      "Especialista em Ética/Risco de IA",
      "Gestor do Órgão"
    ]
  },
  {
    "code": "A.27_IMPACTOS_TRABALHO_HABILIDADES_SERVIDORES",
    "session_code": "A_SUSTENTABILIDADE",
    "text": "Foram considerados os impactos do sistema de IA sobre o emprego, as funções e as habilidades requeridas dos servidores públicos ou trabalhadores envolvidos? Existem planos de gestão de mudança, requalificação ou transição?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, uma análise de impacto foi realizada e planos de gestão de mudança, requalificação ou transição estão em andamento ou planejados.",
        "value": "sim_analise_impacto_realizada_planos_gestao_mudanca_requalificacao_transicao_andamento_planejados",
        "points": 2,
        "best_practice_description": "Analisar proativamente os impactos da IA no trabalho e implementar planos de gestão de mudança, requalificação e transição justa para os trabalhadores."
      },
      {
        "text": "Não, trata-se de uma nova atividade automatizada, sem impactos em empregos existentes.",
        "value": "nao_nova_atividade_sem_impacto_empregos",
        "points": 1,
        "recommendation_if_selected": "Documentar a análise que confirma a ausência de impacto em empregos existentes."
      },
      {
        "text": "O impacto é considerado baixo ou já foi absorvido pela equipe sem necessidade de planos formais.",
        "value": "impacto_considerado_baixo_ou_ja_absorvido_pela_equipe",
        "points": 1,
        "recommendation_if_selected": "Mesmo para impactos considerados baixos, documentar a avaliação e monitorar a situação para identificar necessidades futuras."
      },
      {
        "text": "Não, os impactos sobre o trabalho e as habilidades não foram formalmente avaliados.",
        "value": "nao_impactos_sobre_trabalho_habilidades_nao_formalmente_avaliados",
        "points": 0,
        "recommendation_if_selected": "Avaliar os potenciais impactos do sistema de IA sobre o trabalho e as habilidades dos envolvidos, e planejar medidas de adaptação, se necessário."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 27,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Especialista em Ética/Risco de IA",
      "Gestor do Órgão"
    ]
  },
  {
    "code": "A.28_PLANO_CAPACITACAO_SERVIDORES_IA",
    "session_code": "A_CAPACITACAO",
    "text": "Existe um plano de capacitação para os servidores públicos ou operadores do sistema de IA sobre os aspectos técnicos, éticos, legais e de uso responsável da IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, um programa de capacitação abrangente está implementado ou em fase final de desenvolvimento.",
        "value": "sim_programa_capacitacao_abrangente_implementado_ou_fase_final_desenvolvimento",
        "points": 2,
        "best_practice_description": "Implementar e manter um programa de capacitação contínuo e abrangente sobre IA (técnico, ético, legal, uso responsável) para todos os envolvidos."
      },
      {
        "text": "Não se aplica, a capacitação necessária é focada nos desenvolvedores da solução, não nos operadores.",
        "value": "nao_se_aplica_capacitacao_para_desenvolvedores",
        "points": 2,
        "best_practice_description": "Garantir que a capacitação dos desenvolvedores inclua os aspectos éticos, legais e de uso responsável."
      },
      {
        "text": "Uma capacitação básica sobre o uso funcional do sistema de IA foi ou será fornecida, mas sem grande aprofundamento em aspectos éticos e legais.",
        "value": "capacitacao_basica_uso_funcional_sistema_fornecida",
        "points": 1,
        "recommendation_if_selected": "Expandir a capacitação para incluir módulos robustos sobre os aspectos éticos, legais e de uso responsável da IA."
      },
      {
        "text": "Não há um plano de capacitação específico além do treinamento operacional básico do sistema de IA.",
        "value": "nao_ha_plano_capacitacao_especifico_alem_treinamento_operacional_basico",
        "points": 0,
        "recommendation_if_selected": "Desenvolver um plano de capacitação que aborde os aspectos técnicos, éticos, legais e de uso responsável da IA."
      },
      {
        "text": "Não houve nem haverá nenhum tipo de capacitação ou treinamento.",
        "value": "nao_houve_nem_havera_capacitacao",
        "points": -1,
        "recommendation_if_selected": "É essencial desenvolver e implementar um plano de capacitação abrangente para todos os envolvidos, cobrindo aspectos técnicos, éticos e de uso responsável."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 28,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "A.29_INICIATIVAS_CONSCIENTIZACAO_LITERACIA_IA_CIDADAOS",
    "session_code": "A_CAPACITACAO",
    "text": "Existem iniciativas para promover a conscientização e a literacia em IA para os cidadãos afetados pelo sistema de IA, de forma a capacitá-los a interagir de forma informada e crítica?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, materiais informativos, campanhas ou programas de literacia em IA estão planejados ou em execução.",
        "value": "sim_materiais_informativos_campanhas_programas_literacia_planejados_execucao",
        "points": 2,
        "best_practice_description": "Desenvolver e implementar iniciativas de conscientização e literacia em IA para o público afetado, utilizando linguagem clara e canais acessíveis."
      },
      {
        "text": "Informações básicas sobre o sistema de IA estão disponibilizadas no site ou canais de comunicação do órgão, mas não há iniciativas específicas de literacia.",
        "value": "informacoes_basicas_disponibilizadas_site_canais_comunicacao_orgao",
        "points": 1,
        "recommendation_if_selected": "Considerar o desenvolvimento de materiais e iniciativas específicas para promover a literacia em IA entre os cidadãos afetados."
      },
      {
        "text": "Não há iniciativas específicas de conscientização ou literacia em IA para o público externo.",
        "value": "nao_ha_iniciativas_especificas_conscientizacao_literacia_ia_publico_externo",
        "points": 0,
        "recommendation_if_selected": "Considerar a criação de materiais e iniciativas específicas para promover a literacia em IA entre os cidadãos afetados, aumentando a transparência e a confiança."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 29,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "A.30_ESTRUTURA_GOVERNANCA_DE_DADOS",
    "session_code": "A_GOV_PROJETO",
    "text": "Existe uma estrutura formal de governança de dados, com papéis e responsabilidades claramente definidos, para gerenciar e garantir a qualidade, a segurança, o uso ético e a conformidade legal no uso dos dados que serão utilizados no sistema de IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, essa estrutura está formalmente estabelecida.",
        "value": "sim_formalmente",
        "points": 1,
        "best_practice_description": "Possuir uma estrutura formal de governança de dados é uma excelente prática de governança.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Em fase de formalização.",
        "value": "em_formalizacao",
        "points": 0.5,
        "recommendation_if_selected": "Continue o trabalho para alcançar a formalização.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Não, mas há discussões em andamento",
        "value": "em_discussao",
        "points": 0,
        "recommendation_if_selected": "Priorize a discussão pela busca da formalização.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -1,
        "reason_if_selected": "A ausência de uma estrutura formal de governança de dados fragiliza o controle sobre a qualidade, o acesso e o uso dos dados que configuram o sistema de IA.",
        "recommendation_if_selected": "Recomenda-se estabelecer uma estrutura formal de governança de dados, com papéis e responsabilidades definidos (ver Matriz RACI).",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 30,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "A.31_CURADORIA_DE_DADOS",
    "session_code": "A_GOV_PROJETO",
    "text": "Existe um processo formal de curadoria de dados, incluindo validação de fontes, verificação de atualidade, qualidade e consistência dos dados que serão utilizados pelo sistema de IA?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, o processo está documentado e implementado",
        "value": "sim",
        "points": 1,
        "best_practice_description": "Manter o processo formal de curadoria documentado e aplicado de forma contínua, com revisão periódica das fontes, da atualidade e da qualidade dos dados.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Em elaboração ou implementação parcial",
        "value": "em_elaboracao",
        "points": 0,
        "recommendation_if_selected": "Concluir a formalização do processo de curadoria, definindo responsáveis, critérios de validação de fontes e rotina de verificação de atualidade e consistência.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Previsto, mas ainda não iniciado",
        "value": "previsto",
        "points": -0.5,
        "recommendation_if_selected": "Iniciar o processo de curadoria antes de treinar ou operar o sistema de IA com os dados: a qualidade dos dados de entrada condiciona todos os resultados.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -1,
        "reason_if_selected": "A ausência de curadoria de dados compromete a qualidade, a atualidade e a consistência das informações que alimentam o sistema de IA, com reflexo direto em vieses e erros.",
        "recommendation_if_selected": "Estabelecer um processo formal de curadoria de dados, com papéis definidos (ver Matriz RACI — curador de dados), validação de fontes e verificação periódica de qualidade.",
        "resource": {
          "text": "Matriz RACI",
          "url": "https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/matriz-raci"
        }
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 31,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "A.32_ESTRUTURA_GOVERNANCA_FORMAL",
    "session_code": "A_GOV_PROJETO",
    "text": "Existe uma área ou pessoa formalmente designada no órgão para supervisionar o uso e a conformidade ética de Soluções/Ferramentas de IA?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, existe uma área/comitê dedicado.",
        "value": "sim_area",
        "points": 3,
        "best_practice_description": "Manter um comitê de ética em IA ou uma área dedicada para a supervisão contínua é uma excelente prática de governança."
      },
      {
        "text": "Sim, existe uma pessoa/ponto focal designado.",
        "value": "sim_pessoa",
        "points": 2,
        "recommendation_if_selected": "Considere evoluir de um ponto focal para um comitê multidisciplinar para enriquecer a supervisão ética."
      },
      {
        "text": "Sim, mas a estrutura de governança está fora do órgão.",
        "value": "sim_fora_orgao",
        "points": 1,
        "recommendation_if_selected": "Avaliar a necessidade de criar um ponto focal ou comitê interno para complementar a governança externa."
      },
      {
        "text": "Não, mas há discussões em andamento.",
        "value": "discussoes",
        "points": 1,
        "recommendation_if_selected": "Formalize as discussões e designe um responsável ou crie um grupo de trabalho para a governança de IA."
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -2,
        "reason_if_selected": "Ausência de governança formal para os aspectos éticos do projeto, um ponto crítico para o sistema de IA de alto risco.",
        "recommendation_if_selected": "É fundamental designar formalmente um responsável ou um comitê para a supervisão ética de projetos de IA."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 32,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "A.33_POLITICAS_INTERNAS",
    "session_code": "A_GOV_PROJETO",
    "text": "O órgão possui diretrizes ou políticas internas para o uso responsável de IA, incluindo a contratação de serviços de IA de terceiros?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, as diretrizes ou políticas estão formalmente aprovadas e divulgadas.",
        "value": "sim",
        "points": 2,
        "best_practice_description": "Manter políticas de IA atualizadas e garantir que sejam conhecidas e seguidas por todas as equipes relevantes."
      },
      {
        "text": "Sim, em fase de elaboração/discussão.",
        "value": "elaboracao",
        "points": 1,
        "recommendation_if_selected": "Priorize a finalização, aprovação e divulgação das políticas de IA para orientar os projetos."
      },
      {
        "text": "Não.",
        "value": "nao",
        "points": -1,
        "reason_if_selected": "A falta de diretrizes internas gera insegurança e inconsistência no uso de IA.",
        "recommendation_if_selected": "Desenvolver diretrizes ou uma política interna para o uso responsável de IA é um passo fundamental."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 33,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "A.34_CONSULTA_ESPECIALISTAS_EXTERNOS",
    "session_code": "A_GOV_PROJETO",
    "text": "Foram consultados especialistas externos (ex., acadêmicos, especialistas em ética, representantes da sociedade civil, órgãos de controle) durante o desenvolvimento ou avaliação do sistema de IA? Como as contribuições foram incorporadas?",
    "type": "radio",
    "weights": 0.5,
    "options": [
      {
        "text": "Sim, houve consulta formal a especialistas externos e as contribuições foram consideradas e documentadas.",
        "value": "sim_consulta_formal_feedback_considerado_documentado",
        "points": 2,
        "best_practice_description": "Engajar especialistas externos de forma contínua e documentar como seu feedback é incorporado para aprimorar o sistema de IA."
      },
      {
        "text": "Sim, ocorreram algumas consultas informais a especialistas externos.",
        "value": "sim_consultas_informais",
        "points": 1,
        "recommendation_if_selected": "Formalizar o processo de consulta a especialistas externos e garantir que o feedback seja sistematicamente analisado e incorporado."
      },
      {
        "text": "Consultas a especialistas externos estão planejadas, mas ainda não foram realizadas.",
        "value": "consultas_planejadas_ainda_nao_realizadas",
        "points": 0,
        "recommendation_if_selected": "Realizar as consultas planejadas a especialistas externos o mais breve possível."
      },
      {
        "text": "Não, não foram realizadas consultas a especialistas externos.",
        "value": "nao_nao_foram_realizadas_consultas_especialistas_externos",
        "points": 0,
        "recommendation_if_selected": "Considerar a consulta a especialistas externos para obter perspectivas independentes sobre os riscos e impactos éticos do sistema de IA."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 34,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Gestor do Órgão"
    ]
  },
  {
    "code": "A.35_REQUISITOS_ETICOS_AQUISICAO_TERCEIROS",
    "session_code": "A_GOV_PROJETO",
    "text": "Os processos de aquisição ou contratação de sistema de IA de terceiros incluíram requisitos e cláusulas contratuais claras sobre aspectos éticos, transparência, segurança, conformidade com a LGPD e responsabilidade?",
    "type": "radio",
    "weights": 0.5,
    "options": [
      {
        "text": "Sim, requisitos éticos e de conformidade robustos foram incluídos nos processos licitatórios e nos contratos.",
        "value": "sim_requisitos_eticos_conformidade_robustos_incluidos_processos_licitatorios_contratos",
        "points": 2,
        "best_practice_description": "Incluir sistematicamente requisitos éticos, de transparência, segurança e conformidade (LGPD) robustos em todos os processos de aquisição de IA de terceiros."
      },
      {
        "text": "Alguns requisitos básicos de conformidade e segurança foram incluídos, mas sem grande detalhamento sobre aspectos éticos.",
        "value": "alguns_requisitos_basicos_incluidos_sem_grande_detalhamento_etica",
        "points": 1,
        "recommendation_if_selected": "Aprimorar os processos de aquisição para incluir requisitos éticos mais detalhados e específicos para Soluções/Ferramentas de IA."
      },
      {
        "text": "Não, os processos de aquisição focaram primariamente em aspectos técnicos e de custo, sem cláusulas específicas sobre ética em IA.",
        "value": "nao_processos_aquisicao_focaram_primariamente_aspectos_tecnicos_custo",
        "points": -1,
        "reason_if_selected": "Processos de aquisição de IA de terceiros não consideraram adequadamente requisitos éticos, transferindo riscos para a organização.",
        "recommendation_if_selected": "Revisar os processos de aquisição para incorporar requisitos éticos e de conformidade como critérios essenciais na contratação de IA de terceiros."
      },
      {
        "text": "Não se aplica (o desenvolvimento do sistema de IA é totalmente interno).",
        "value": "na_desenvolvimento_totalmente_interno",
        "points": 2
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 35,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados",
      "Especialista em Ética/Risco de IA",
      "Especialista Jurídico",
      "Gestor do Órgão"
    ]
  },
  {
    "code": "A.36_CONFORMIDADE_OUTRAS_LEIS_NORMAS",
    "session_code": "A_LEGAL_NORMATIVO",
    "text": "O sistema de IA e seu uso estão em conformidade com outras legislações e normativas aplicáveis ao seu contexto (ex., Marco Civil da Internet, Lei de Acesso à Informação, regulações setoriais, resoluções do CNJ para o Judiciário)?",
    "type": "radio",
    "weights": 1.5,
    "options": [
      {
        "text": "Sim, uma análise de conformidade abrangente foi realizada e o sistema de IA atende a todos os normativos aplicáveis identificados.",
        "value": "sim_analise_conformidade_abrangente_realizada_sistema_atende_todos_normativos_aplicaveis_identificados",
        "points": 2,
        "best_practice_description": "Manter uma análise de conformidade contínua e documentada com todas as legislações e normas aplicáveis, atualizando-a conforme surgem novas regulamentações."
      },
      {
        "text": "Uma análise de conformidade parcial foi realizada, e algumas adequações podem ser necessárias para atender a todos os requisitos.",
        "value": "analise_conformidade_parcial_realizada_algumas_adequacoes_podem_ser_necessarias",
        "points": 0,
        "recommendation_if_selected": "Concluir a análise de conformidade com todas as leis e normas relevantes e implementar as adequações necessárias com urgência."
      },
      {
        "text": "A análise de conformidade com outros normativos ainda não foi realizada ou é insuficiente.",
        "value": "analise_conformidade_outros_normativos_ainda_nao_realizada",
        "points": -1,
        "reason_if_selected": "Análise de conformidade com outras legislações/normas (além da LGPD) não realizada ou insuficiente, expondo o projeto a riscos legais.",
        "recommendation_if_selected": "Realizar urgentemente uma análise de conformidade abrangente com todas as leis e normas pertinentes ao sistema de IA e seu contexto de uso."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 36,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.37_TREINAMENTO_VALIDACAO_MODELO_CRITERIOS_SELECAO",
    "session_code": "A_CICLO_VIDA",
    "text": "Quais critérios, além da acurácia puramente técnica, foram utilizados para o treinamento, validação e seleção do modelo final de IA (ex., interpretabilidade, robustez, equidade, eficiência de recursos)?",
    "type": "radio",
    "weights": 0.5,
    "options": [
      {
        "text": "Múltiplos critérios, incluindo aspectos éticos, interpretabilidade, robustez e equidade, foram considerados e documentados na seleção do modelo.",
        "value": "multiplos_criterios_incluindo_eticos_interpretabilidade_considerados_documentados",
        "points": 2,
        "best_practice_description": "Adotar uma abordagem multicritério para seleção de modelos, balanceando acurácia com interpretabilidade, robustez, equidade e eficiência."
      },
      {
        "text": "O foco principal foi na acurácia e no desempenho técnico, com pouca atenção a outros critérios.",
        "value": "foco_principal_acuracia_desempenho_tecnico",
        "points": 1,
        "recommendation_if_selected": "Expandir os critérios de seleção de modelos para incluir explicitamente interpretabilidade, robustez, equidade e outros fatores éticos relevantes."
      },
      {
        "text": "Os critérios para seleção do modelo não foram explicitamente definidos ou documentados.",
        "value": "criterios_selecao_modelo_nao_explicitamente_definidos",
        "points": 0,
        "recommendation_if_selected": "Definir e documentar claramente os critérios utilizados para a seleção do modelo de IA, incluindo aspectos éticos e de robustez."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 37,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.38_TESTES_PRE_IMPLANTACAO_AMBIENTE_CONTROLADO_PILOTO",
    "session_code": "A_CICLO_VIDA",
    "text": "Foram realizados testes do sistema de IA em um ambiente controlado ou em um projeto piloto antes da implementação em larga escala? Quais foram os principais aprendizados e ajustes realizados?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, testes em ambiente controlado e/ou piloto foram realizados, e as lições aprendidas foram incorporadas para aprimorar o sistema de IA.",
        "value": "sim_testes_ambiente_controlado_piloto_realizados_licoes_aprendidas_incorporadas",
        "points": 1,
        "best_practice_description": "Realizar testes em ambiente controlado e projetos piloto antes da implementação em larga escala, incorporando os aprendizados."
      },
      {
        "text": "Testes em ambiente controlado ou piloto estão planejados, mas ainda não foram executados.",
        "value": "testes_planejados_mas_nao_executados",
        "points": 0,
        "recommendation_if_selected": "Executar os testes planejados em ambiente controlado ou piloto antes de prosseguir para a implementação em larga escala."
      },
      {
        "text": "Não foram realizados testes em ambiente controlado ou piloto antes da decisão de implementação em larga escala.",
        "value": "nao_foram_realizados_testes_ambiente_controlado_piloto",
        "points": -1,
        "reason_if_selected": "Ausência de testes em ambiente controlado/piloto antes da implementação em larga escala, aumentando o risco de falhas e impactos negativos.",
        "recommendation_if_selected": "Considerar a realização de testes em ambiente controlado ou um projeto piloto, mesmo que a implementação já tenha iniciado, para identificar e mitigar riscos."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 38,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.39_IMPLANTACAO_OPERACAO_MONITORAMENTO_CONTINUO",
    "session_code": "A_CICLO_VIDA",
    "text": "Como é/será realizado o monitoramento contínuo do sistema de IA em operação, considerando seu desempenho técnico, impactos sociais e conformidade ética?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Existe um plano de monitoramento contínuo detalhado, com métricas claras (incluindo éticas), frequências, responsabilidades definidas e processos de revisão.",
        "value": "plano_monitoramento_continuo_detalhado_metricas_responsabilidades_definidas",
        "points": 2,
        "best_practice_description": "Implementar um plano de monitoramento contínuo abrangente, com métricas técnicas e éticas, responsabilidades claras e processos de feedback para melhoria contínua."
      },
      {
        "text": "Há/Haverá um monitoramento básico do funcionamento técnico, mas sem foco específico em aspectos éticos, vieses que possam surgir durante o uso ou impactos de longo prazo.",
        "value": "monitoramento_basico_funcionamento_sem_foco_especifico_etica_impactos_longo_prazo",
        "points": 0,
        "recommendation_if_selected": "Expandir o plano de monitoramento para incluir explicitamente métricas éticas, detecção de vieses emergentes e avaliação de impactos sociais de longo prazo."
      },
      {
        "text": "Não há um plano de monitoramento contínuo definido para o sistema de IA após a implantação.",
        "value": "sem_plano_monitoramento_continuo_definido",
        "points": -2,
        "reason_if_selected": "Ausência de plano de monitoramento contínuo pós-implantação, um risco crítico para o sistema de IA de alto impacto.",
        "recommendation_if_selected": "Desenvolver e implementar urgentemente um plano de monitoramento contínuo que abranja aspectos técnicos, éticos e de impacto."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 39,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.40_DESATIVACAO_PLANO_ETICO_SEGURO",
    "session_code": "A_CICLO_VIDA",
    "text": "Existe um plano para a desativação segura e ética do sistema de IA ao final de sua vida útil, incluindo o tratamento adequado dos dados e a comunicação aos impactados?",
    "type": "radio",
    "weights": 1,
    "options": [
      {
        "text": "Sim, há um plano de desativação segura e ética, que inclui o tratamento e a eliminação dos dados.",
        "value": "sim_plano_desativacao_previsto",
        "points": 2,
        "best_practice_description": "Desenvolver e documentar um plano para a desativação segura e ética do sistema de IA, incluindo o tratamento de dados e a comunicação."
      },
      {
        "text": "Há uma política para eliminar os dados",
        "value": "ha_politica_de_expurgo_de_dados",
        "points": 1,
        "recommendation_if_selected": "Considerar e documentar um plano para a desativação segura e ética do sistema de IA."
      },
      {
        "text": "Não há plano de desativação nem política para eliminar os dados",
        "value": "nao_ha_plano_desativacao",
        "points": -1,
        "recommendation_if_selected": "Considerar e documentar um plano para a desativação segura e ética do sistema de IA."
      }
    ],
    "is_critical": false,
    "active": true,
    "order": 40,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.41_PRINCIPAIS_RISCOS",
    "session_code": "A_SINTESE",
    "text": "Com base em toda a avaliação, liste os principais riscos éticos, legais ou sociais identificados para este sistema de IA que requerem maior atenção ou mitigação:",
    "type": "textarea",
    "weights": 0,
    "options": [],
    "is_critical": false,
    "active": true,
    "order": 41,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.42_ESTRATEGIAS_MITIGACAO",
    "session_code": "A_SINTESE",
    "text": "Para cada risco principal listado acima, descreva as estratégias de mitigação propostas ou já implementadas, os responsáveis e um cronograma estimado (se aplicável):",
    "type": "textarea",
    "weights": 0,
    "options": [],
    "is_critical": false,
    "active": true,
    "order": 42,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.43_RISCO_RESIDUAL_ESTIMADO",
    "session_code": "A_SINTESE",
    "text": "Após a aplicação das estratégias de mitigação, qual o nível de risco residual estimado para cada um dos riscos principais? (Utilize uma escala como Baixo, Médio, Alto e justifique)",
    "type": "textarea",
    "weights": 0,
    "options": [],
    "is_critical": false,
    "active": true,
    "order": 43,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  },
  {
    "code": "A.44_ACEITABILIDADE_RISCO_RESIDUAL",
    "session_code": "A_SINTESE",
    "text": "A equipe do projeto considera aceitável o nível de risco residual geral do sistema de IA, dado o contexto, os benefícios esperados e as medidas de salvaguarda implementadas?",
    "type": "radio",
    "weights": 2,
    "options": [
      {
        "text": "Sim, o risco residual é considerado aceitável e gerenciável.",
        "value": "sim_aceitavel_gerenciavel",
        "points": 3,
        "best_practice_description": "Atingir um nível de risco residual aceitável e gerenciável, com documentação clara das justificativas e aprovação formal da instância de governança."
      },
      {
        "text": "Parcialmente, alguns riscos residuais ainda geram preocupação e exigirão monitoramento intensivo ou medidas adicionais futuras.",
        "value": "parcialmente_alguns_riscos_preocupam",
        "points": 1,
        "recommendation_if_selected": "Elaborar planos para tratar os riscos residuais que ainda geram preocupação, intensificar o monitoramento e, se necessário, buscar validação da instância de governança para prosseguir."
      },
      {
        "text": "Não, o risco residual ainda é considerado muito alto para prosseguir com a implementação ou operação sem revisões significativas ou garantias adicionais.",
        "value": "nao_risco_residual_muito_alto",
        "points": -3,
        "reason_if_selected": "Risco residual geral do sistema de IA considerado inaceitável pela equipe do projeto, indicando necessidade de reavaliação fundamental.",
        "recommendation_if_selected": "Interromper ou revisar profundamente o projeto até que o risco residual seja reduzido a um nível aceitável, com aprovação formal das instâncias competentes."
      }
    ],
    "is_critical": true,
    "active": true,
    "order": 44,
    "version": 1,
    "conditional_field": null,
    "conditional_value": null,
    "actors": [
      "Desenvolvedor/Cientista de Dados"
    ]
  }
];
