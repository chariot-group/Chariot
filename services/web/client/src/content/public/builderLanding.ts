import type { Locale } from "@/i18n/request";

/**
 * Builder landing pages, one per locale (FR-public-site — SEO pages). Editorial text, reviewed before publication.
 */
export type BuilderLandingContent = {
  metaTitle: string;
  metaDescription: string;
  title: string;
  intro: string;
  cta: string;
  strengthsTitle: string;
  strengths: { title: string; text: string }[];
  stepsTitle: string;
  steps: { name: string; text: string }[];
  exampleTitle: string;
  exampleText: string;
  exampleAlt: string;
  faqTitle: string;
  faq: { question: string; answer: string }[];
};

export const BUILDER_LANDING: Record<Locale, BuilderLandingContent> = {
  fr: {
    metaTitle: "Créer sa fiche de personnage D&D 5e sans compte | Chariot",
    metaDescription:
      "Crée ta fiche D&D 5e en 10 minutes avec un assistant guidé, gratuit et sans inscription : race, classe, caractéristiques et équipement calculés, puis PDF.",
    title: "Créer une fiche de personnage D&D 5e, gratuitement et sans compte",
    intro:
      "L'assistant de création de Chariot te guide pas à pas pour créer ton personnage de Donjons & Dragons 5e (règles 2014). Tu fais tes choix, il calcule le reste : modificateurs, points de vie, compétences, jets de sauvegarde, sorts et équipement de départ. À la fin, tu télécharges ta fiche en PDF.",
    cta: "Créer ma fiche maintenant",
    strengthsTitle: "Pourquoi créer ta fiche avec Chariot",
    strengths: [
      {
        title: "Gratuit et sans inscription",
        text: "Ouvre l'assistant et commence tout de suite : aucun compte n'est demandé pour créer et télécharger ta fiche.",
      },
      {
        title: "Les règles appliquées pour toi",
        text: "Bonus raciaux, maîtrises de classe, compétences d'historique : l'assistant n'affiche que les choix permis et calcule chaque valeur.",
      },
      {
        title: "Un PDF prêt pour la table",
        text: "Une fiche claire de 2 à 3 pages, en thème sombre ou clair, à imprimer ou à garder sur ta tablette.",
      },
      {
        title: "Un QR code vers ta fiche en ligne",
        text: "Le QR code du PDF ouvre ta fiche sur Chariot : tu la retrouves, la retélécharges ou l'enregistres dans ton compte quand tu veux.",
      },
    ],
    stepsTitle: "Créer ton personnage en 6 étapes",
    steps: [
      {
        name: "Choisis ta race et ta classe",
        text: "Choisis la race, la sous-race, la classe et l'historique de ton personnage. Chaque option est expliquée.",
      },
      {
        name: "Découvre ce qu'ils t'apportent",
        text: "L'aperçu liste les traits, capacités et maîtrises que tes choix te donnent au niveau 1.",
      },
      {
        name: "Répartis tes caractéristiques",
        text: "Utilise le tableau standard, l'achat de points ou tes propres jets : les modificateurs sont calculés.",
      },
      {
        name: "Choisis compétences, langues et options",
        text: "L'assistant te propose uniquement les compétences, langues, outils et options auxquels tu as droit.",
      },
      {
        name: "Prends ton équipement et tes sorts",
        text: "Choisis l'équipement de départ de ta classe et, si tu lances des sorts, tes sorts mineurs et sorts connus.",
      },
      {
        name: "Télécharge ta fiche en PDF",
        text: "Vérifie le récapitulatif, donne un nom à ton personnage, puis télécharge ta fiche ou enregistre-la dans un compte.",
      },
    ],
    exampleTitle: "À quoi ressemble ta fiche",
    exampleText:
      "Ta fiche reprend tout ce que contient une fiche papier : caractéristiques, compétences, attaques, sorts, équipement et histoire. Sur Chariot, elle se consulte aussi par onglets pendant la partie.",
    exampleAlt: "Fiche de personnage D&D 5e affichée dans Chariot",
    faqTitle: "Questions fréquentes",
    faq: [
      {
        question: "Faut-il créer un compte pour créer sa fiche ?",
        answer:
          "Non. L'assistant et le téléchargement du PDF sont accessibles sans compte. Un compte gratuit sert seulement à modifier ta fiche plus tard et à la garder avec tes autres personnages.",
      },
      {
        question: "L'assistant est-il gratuit ?",
        answer: "Oui, la création de fiche et le téléchargement en PDF sont gratuits.",
      },
      {
        question: "Quelles règles de D&D sont utilisées ?",
        answer:
          "Les règles de la cinquième édition de 2014 (D&D 5e). L'assistant applique les bonus, maîtrises et options de départ de chaque race, classe et historique.",
      },
      {
        question: "À quoi sert le QR code de la fiche PDF ?",
        answer:
          "Il ouvre ta fiche sur Chariot. Tu peux la relire, la retélécharger, ou te connecter pour la modifier et l'enregistrer dans ton compte.",
      },
      {
        question: "Puis-je modifier ma fiche après l'avoir téléchargée ?",
        answer:
          "Oui : ouvre le lien du QR code et choisis « Modifier avec l'assistant ». La modification demande un compte gratuit, et ta fiche y est alors enregistrée.",
      },
      {
        question: "Combien de temps faut-il pour créer un personnage ?",
        answer:
          "Une dizaine de minutes pour un premier personnage. Tu peux revenir à n'importe quelle étape avant de télécharger ta fiche.",
      },
    ],
  },
  en: {
    metaTitle: "Free D&D 5e Character Builder — No Account Needed | Chariot",
    metaDescription:
      "Build your D&D 5e character in 10 minutes with a free, guided builder, no sign-up: race, class, ability scores and equipment worked out, then a PDF.",
    title: "Free D&D 5e character builder, no account needed",
    intro:
      "The Chariot character builder walks you through creating your Dungeons & Dragons 5e character (2014 rules). You make the choices, it works out the rest: modifiers, hit points, skills, saving throws, spells and starting equipment. At the end, you download your sheet as a PDF.",
    cta: "Create my sheet now",
    strengthsTitle: "Why build your character with Chariot",
    strengths: [
      {
        title: "Free, no sign-up",
        text: "Open the builder and start right away: no account is needed to create and download your sheet.",
      },
      {
        title: "Rules applied for you",
        text: "Racial bonuses, class proficiencies, background skills: the builder only shows the options you are allowed and calculates every value.",
      },
      {
        title: "A table-ready PDF",
        text: "A clear 2 to 3-page sheet, in a dark or light theme, to print or keep on your tablet.",
      },
      {
        title: "A QR code to your online sheet",
        text: "The PDF QR code opens your sheet on Chariot: find it again, download it again or save it to your account whenever you want.",
      },
    ],
    stepsTitle: "Create your character in 6 steps",
    steps: [
      {
        name: "Pick your race and class",
        text: "Choose your character's race, subrace, class and background. Every option is explained.",
      },
      {
        name: "See what they give you",
        text: "The overview lists the traits, features and proficiencies your choices grant at level 1.",
      },
      {
        name: "Set your ability scores",
        text: "Use the standard array, point buy or your own rolls: modifiers are calculated.",
      },
      {
        name: "Choose skills, languages and options",
        text: "The builder only offers the skills, languages, tools and options you are entitled to.",
      },
      {
        name: "Take your equipment and spells",
        text: "Choose your class starting equipment and, if you cast spells, your cantrips and known spells.",
      },
      {
        name: "Download your sheet as a PDF",
        text: "Check the summary, name your character, then download your sheet or save it to an account.",
      },
    ],
    exampleTitle: "What your sheet looks like",
    exampleText:
      "Your sheet holds everything a paper sheet does: ability scores, skills, attacks, spells, equipment and backstory. On Chariot, it can also be read tab by tab during the game.",
    exampleAlt: "D&D 5e character sheet shown in Chariot",
    faqTitle: "Frequently asked questions",
    faq: [
      {
        question: "Do I need an account to build my character?",
        answer:
          "No. The builder and the PDF download work without an account. A free account is only needed to edit your sheet later and keep it with your other characters.",
      },
      { question: "Is the builder free?", answer: "Yes, building a character and downloading the PDF are free." },
      {
        question: "Which D&D rules are used?",
        answer:
          "The 2014 fifth edition rules (D&D 5e). The builder applies the starting bonuses, proficiencies and options of every race, class and background.",
      },
      {
        question: "What is the QR code on the PDF for?",
        answer:
          "It opens your sheet on Chariot. You can read it, download it again, or sign in to edit it and save it to your account.",
      },
      {
        question: "Can I edit my sheet after downloading it?",
        answer:
          "Yes: open the QR code link and choose “Edit with the builder”. Editing needs a free account, and your sheet is then saved to it.",
      },
      {
        question: "How long does it take to build a character?",
        answer: "About ten minutes for a first character. You can go back to any step before downloading your sheet.",
      },
    ],
  },
  es: {
    metaTitle: "Crear hoja de personaje D&D 5e gratis, sin cuenta | Chariot",
    metaDescription:
      "Crea tu personaje de D&D 5e en 10 minutos con un asistente guiado, gratis y sin registro: raza, clase, características y equipo calculados, y un PDF.",
    title: "Crea tu hoja de personaje de D&D 5e gratis y sin cuenta",
    intro:
      "El asistente de creación de Chariot te guía paso a paso para crear tu personaje de Dungeons & Dragons 5e (reglas de 2014). Tú eliges, él calcula el resto: modificadores, puntos de golpe, habilidades, tiradas de salvación, conjuros y equipo inicial. Al final, descargas tu hoja en PDF.",
    cta: "Crear mi hoja ahora",
    strengthsTitle: "Por qué crear tu hoja con Chariot",
    strengths: [
      {
        title: "Gratis y sin registro",
        text: "Abre el asistente y empieza ya: no hace falta una cuenta para crear y descargar tu hoja.",
      },
      {
        title: "Las reglas aplicadas por ti",
        text: "Bonificadores raciales, competencias de clase, habilidades de trasfondo: el asistente solo muestra las opciones permitidas y calcula cada valor.",
      },
      {
        title: "Un PDF listo para la mesa",
        text: "Una hoja clara de 2 a 3 páginas, en tema oscuro o claro, para imprimir o llevar en tu tableta.",
      },
      {
        title: "Un código QR a tu hoja en línea",
        text: "El código QR del PDF abre tu hoja en Chariot: la encuentras, la vuelves a descargar o la guardas en tu cuenta cuando quieras.",
      },
    ],
    stepsTitle: "Crea tu personaje en 6 pasos",
    steps: [
      {
        name: "Elige tu raza y tu clase",
        text: "Elige la raza, la subraza, la clase y el trasfondo de tu personaje. Cada opción está explicada.",
      },
      {
        name: "Descubre lo que te aportan",
        text: "El resumen muestra los rasgos, capacidades y competencias que te dan tus elecciones en el nivel 1.",
      },
      {
        name: "Reparte tus características",
        text: "Usa la serie estándar, la compra de puntos o tus propias tiradas: los modificadores se calculan.",
      },
      {
        name: "Elige habilidades, idiomas y opciones",
        text: "El asistente solo te ofrece las habilidades, idiomas, herramientas y opciones a las que tienes derecho.",
      },
      {
        name: "Toma tu equipo y tus conjuros",
        text: "Elige el equipo inicial de tu clase y, si lanzas conjuros, tus trucos y conjuros conocidos.",
      },
      {
        name: "Descarga tu hoja en PDF",
        text: "Revisa el resumen, ponle nombre a tu personaje y descarga tu hoja o guárdala en una cuenta.",
      },
    ],
    exampleTitle: "Así es tu hoja",
    exampleText:
      "Tu hoja incluye todo lo que tiene una hoja en papel: características, habilidades, ataques, conjuros, equipo e historia. En Chariot también se consulta por pestañas durante la partida.",
    exampleAlt: "Hoja de personaje de D&D 5e en Chariot",
    faqTitle: "Preguntas frecuentes",
    faq: [
      {
        question: "¿Hace falta una cuenta para crear mi hoja?",
        answer:
          "No. El asistente y la descarga del PDF funcionan sin cuenta. Una cuenta gratuita solo sirve para modificar tu hoja más tarde y guardarla con tus otros personajes.",
      },
      { question: "¿El asistente es gratuito?", answer: "Sí, crear la hoja y descargarla en PDF es gratis." },
      {
        question: "¿Qué reglas de D&D se usan?",
        answer:
          "Las reglas de la quinta edición de 2014 (D&D 5e). El asistente aplica los bonificadores, competencias y opciones iniciales de cada raza, clase y trasfondo.",
      },
      {
        question: "¿Para qué sirve el código QR del PDF?",
        answer:
          "Abre tu hoja en Chariot. Puedes leerla, volver a descargarla o iniciar sesión para modificarla y guardarla en tu cuenta.",
      },
      {
        question: "¿Puedo modificar mi hoja después de descargarla?",
        answer:
          "Sí: abre el enlace del código QR y elige «Modificar con el asistente». La modificación requiere una cuenta gratuita, donde se guarda tu hoja.",
      },
      {
        question: "¿Cuánto se tarda en crear un personaje?",
        answer:
          "Unos diez minutos para un primer personaje. Puedes volver a cualquier paso antes de descargar tu hoja.",
      },
    ],
  },
  de: {
    metaTitle: "D&D-5e-Charakterbogen erstellen, ohne Konto | Chariot",
    metaDescription:
      "Erstelle deinen D&D-5e-Charakter in 10 Minuten mit einem kostenlosen Assistenten, ohne Anmeldung: Volk, Klasse, Attribute und Ausrüstung, dann als PDF.",
    title: "D&D-5e-Charakterbogen erstellen, kostenlos und ohne Konto",
    intro:
      "Der Charakter-Assistent von Chariot führt dich Schritt für Schritt durch die Erstellung deines Charakters für Dungeons & Dragons 5e (Regeln von 2014). Du triffst die Entscheidungen, er berechnet den Rest: Modifikatoren, Trefferpunkte, Fertigkeiten, Rettungswürfe, Zauber und Startausrüstung. Am Ende lädst du deinen Bogen als PDF herunter.",
    cta: "Jetzt meinen Bogen erstellen",
    strengthsTitle: "Warum du deinen Charakter mit Chariot erstellen solltest",
    strengths: [
      {
        title: "Kostenlos und ohne Anmeldung",
        text: "Öffne den Assistenten und leg sofort los: Zum Erstellen und Herunterladen deines Bogens brauchst du kein Konto.",
      },
      {
        title: "Die Regeln werden für dich angewendet",
        text: "Volksboni, Übungen der Klasse, Fertigkeiten des Hintergrunds: Der Assistent zeigt nur erlaubte Optionen und berechnet jeden Wert.",
      },
      {
        title: "Ein PDF, bereit für den Spieltisch",
        text: "Ein übersichtlicher Bogen mit 2 bis 3 Seiten, im dunklen oder hellen Design, zum Ausdrucken oder für dein Tablet.",
      },
      {
        title: "Ein QR-Code zu deinem Online-Bogen",
        text: "Der QR-Code im PDF öffnet deinen Bogen auf Chariot: Du findest ihn wieder, lädst ihn erneut herunter oder speicherst ihn in deinem Konto, wann du willst.",
      },
    ],
    stepsTitle: "Erstelle deinen Charakter in 6 Schritten",
    steps: [
      {
        name: "Wähle Volk und Klasse",
        text: "Wähle Volk, Untervolk, Klasse und Hintergrund deines Charakters. Jede Option wird erklärt.",
      },
      {
        name: "Sieh, was sie dir bringen",
        text: "Die Übersicht zeigt die Merkmale und Übungen, die du durch deine Wahl auf Stufe 1 erhältst.",
      },
      {
        name: "Verteile deine Attributswerte",
        text: "Nutze die Standardwerte, den Punktekauf oder deine eigenen Würfe: Die Modifikatoren werden berechnet.",
      },
      {
        name: "Wähle Fertigkeiten, Sprachen und Optionen",
        text: "Der Assistent bietet dir nur die Fertigkeiten, Sprachen, Werkzeuge und Optionen an, die dir zustehen.",
      },
      {
        name: "Nimm Ausrüstung und Zauber",
        text: "Wähle die Startausrüstung deiner Klasse und, falls du Zauber wirkst, deine Zaubertricks und bekannten Zauber.",
      },
      {
        name: "Lade deinen Bogen als PDF herunter",
        text: "Prüfe die Zusammenfassung, gib deinem Charakter einen Namen und lade den Bogen herunter oder speichere ihn in einem Konto.",
      },
    ],
    exampleTitle: "So sieht dein Bogen aus",
    exampleText:
      "Dein Bogen enthält alles, was auch auf einem Papierbogen steht: Attribute, Fertigkeiten, Angriffe, Zauber, Ausrüstung und Geschichte. Auf Chariot kannst du ihn während des Spiels auch nach Tabs geordnet lesen.",
    exampleAlt: "D&D-5e-Charakterbogen in Chariot",
    faqTitle: "Häufige Fragen",
    faq: [
      {
        question: "Brauche ich ein Konto, um meinen Charakter zu erstellen?",
        answer:
          "Nein. Der Assistent und der PDF-Download funktionieren ohne Konto. Ein kostenloses Konto brauchst du nur, um deinen Bogen später zu bearbeiten und zusammen mit deinen anderen Charakteren aufzubewahren.",
      },
      {
        question: "Ist der Assistent kostenlos?",
        answer: "Ja, das Erstellen des Charakters und der PDF-Download sind kostenlos.",
      },
      {
        question: "Welche D&D-Regeln werden verwendet?",
        answer:
          "Die Regeln der fünften Edition von 2014 (D&D 5e). Der Assistent wendet die Startboni, Übungen und Optionen jedes Volks, jeder Klasse und jedes Hintergrunds an.",
      },
      {
        question: "Wofür ist der QR-Code im PDF?",
        answer:
          "Er öffnet deinen Bogen auf Chariot. Du kannst ihn lesen, erneut herunterladen oder dich anmelden, um ihn zu bearbeiten und in deinem Konto zu speichern.",
      },
      {
        question: "Kann ich meinen Bogen nach dem Herunterladen bearbeiten?",
        answer:
          "Ja: Öffne den Link des QR-Codes und wähle „Mit dem Assistenten bearbeiten“. Zum Bearbeiten brauchst du ein kostenloses Konto, in dem dein Bogen dann gespeichert wird.",
      },
      {
        question: "Wie lange dauert es, einen Charakter zu erstellen?",
        answer:
          "Etwa zehn Minuten für den ersten Charakter. Du kannst vor dem Herunterladen zu jedem Schritt zurückkehren.",
      },
    ],
  },
  pt: {
    metaTitle: "Criar ficha de personagem D&D 5e grátis, sem conta | Chariot",
    metaDescription:
      "Crie seu personagem de D&D 5e em 10 minutos com um assistente guiado, grátis e sem cadastro: raça, classe, atributos e equipamento calculados, e um PDF.",
    title: "Crie sua ficha de personagem de D&D 5e, grátis e sem conta",
    intro:
      "O assistente de criação do Chariot guia você passo a passo para criar seu personagem de Dungeons & Dragons 5e (regras de 2014). Você escolhe, ele calcula o resto: modificadores, pontos de vida, perícias, testes de resistência, magias e equipamento inicial. No final, você baixa sua ficha em PDF.",
    cta: "Criar minha ficha agora",
    strengthsTitle: "Por que criar sua ficha com o Chariot",
    strengths: [
      {
        title: "Grátis e sem cadastro",
        text: "Abra o assistente e comece agora mesmo: não é preciso ter conta para criar e baixar sua ficha.",
      },
      {
        title: "As regras aplicadas para você",
        text: "Bônus raciais, proficiências de classe, perícias de antecedente: o assistente mostra apenas as opções permitidas e calcula cada valor.",
      },
      {
        title: "Um PDF pronto para a mesa",
        text: "Uma ficha clara de 2 a 3 páginas, em tema escuro ou claro, para imprimir ou guardar no tablet.",
      },
      {
        title: "Um QR code para sua ficha online",
        text: "O QR code do PDF abre sua ficha no Chariot: você a encontra, baixa de novo ou salva na sua conta quando quiser.",
      },
    ],
    stepsTitle: "Crie seu personagem em 6 passos",
    steps: [
      {
        name: "Escolha sua raça e sua classe",
        text: "Escolha a raça, a sub-raça, a classe e o antecedente do seu personagem. Cada opção é explicada.",
      },
      {
        name: "Veja o que elas oferecem",
        text: "O resumo lista os traços, características e proficiências que suas escolhas concedem no nível 1.",
      },
      {
        name: "Distribua seus atributos",
        text: "Use o conjunto padrão, a compra de pontos ou suas próprias rolagens: os modificadores são calculados.",
      },
      {
        name: "Escolha perícias, idiomas e opções",
        text: "O assistente oferece apenas as perícias, idiomas, ferramentas e opções a que você tem direito.",
      },
      {
        name: "Pegue seu equipamento e suas magias",
        text: "Escolha o equipamento inicial da sua classe e, se você conjura magias, seus truques e magias conhecidas.",
      },
      {
        name: "Baixe sua ficha em PDF",
        text: "Confira o resumo, dê um nome ao seu personagem e baixe sua ficha ou salve-a em uma conta.",
      },
    ],
    exampleTitle: "Como é a sua ficha",
    exampleText:
      "Sua ficha traz tudo o que uma ficha de papel tem: atributos, perícias, ataques, magias, equipamento e história. No Chariot, ela também pode ser consultada por abas durante o jogo.",
    exampleAlt: "Ficha de personagem de D&D 5e no Chariot",
    faqTitle: "Perguntas frequentes",
    faq: [
      {
        question: "Preciso de uma conta para criar minha ficha?",
        answer:
          "Não. O assistente e o download do PDF funcionam sem conta. Uma conta gratuita só é necessária para editar sua ficha depois e guardá-la com seus outros personagens.",
      },
      {
        question: "O assistente é gratuito?",
        answer: "Sim, criar a ficha e baixá-la em PDF é grátis.",
      },
      {
        question: "Quais regras de D&D são usadas?",
        answer:
          "As regras da quinta edição de 2014 (D&D 5e). O assistente aplica os bônus, proficiências e opções iniciais de cada raça, classe e antecedente.",
      },
      {
        question: "Para que serve o QR code do PDF?",
        answer:
          "Ele abre sua ficha no Chariot. Você pode lê-la, baixá-la de novo ou entrar na sua conta para editá-la e salvá-la.",
      },
      {
        question: "Posso editar minha ficha depois de baixá-la?",
        answer:
          "Sim: abra o link do QR code e escolha “Editar com o assistente”. A edição exige uma conta gratuita, na qual sua ficha fica salva.",
      },
      {
        question: "Quanto tempo leva para criar um personagem?",
        answer:
          "Cerca de dez minutos para o primeiro personagem. Você pode voltar a qualquer passo antes de baixar sua ficha.",
      },
    ],
  },
  it: {
    metaTitle: "Creare una scheda personaggio D&D 5e senza account | Chariot",
    metaDescription:
      "Crea il tuo personaggio di D&D 5e in 10 minuti con una procedura guidata, gratis e senza registrazione: razza, classe, caratteristiche, equipaggiamento e PDF.",
    title: "Crea la tua scheda personaggio di D&D 5e, gratis e senza account",
    intro:
      "La procedura guidata di Chariot ti accompagna passo dopo passo nella creazione del tuo personaggio di Dungeons & Dragons 5e (regole del 2014). Tu scegli, lei calcola il resto: modificatori, punti ferita, abilità, tiri salvezza, incantesimi ed equipaggiamento iniziale. Alla fine scarichi la tua scheda in PDF.",
    cta: "Crea subito la mia scheda",
    strengthsTitle: "Perché creare la tua scheda con Chariot",
    strengths: [
      {
        title: "Gratis e senza registrazione",
        text: "Apri la procedura guidata e inizia subito: non serve un account per creare e scaricare la tua scheda.",
      },
      {
        title: "Le regole applicate per te",
        text: "Bonus razziali, competenze di classe, abilità del background: vedi solo le opzioni consentite e ogni valore viene calcolato.",
      },
      {
        title: "Un PDF pronto per il tavolo",
        text: "Una scheda chiara di 2 o 3 pagine, con tema scuro o chiaro, da stampare o tenere sul tablet.",
      },
      {
        title: "Un codice QR per la tua scheda online",
        text: "Il codice QR del PDF apre la tua scheda su Chariot: la ritrovi, la scarichi di nuovo o la salvi nel tuo account quando vuoi.",
      },
    ],
    stepsTitle: "Crea il tuo personaggio in 6 passaggi",
    steps: [
      {
        name: "Scegli razza e classe",
        text: "Scegli la razza, la sottorazza, la classe e il background del tuo personaggio. Ogni opzione è spiegata.",
      },
      {
        name: "Scopri cosa ti offrono",
        text: "Il riepilogo elenca i tratti, i privilegi e le competenze che le tue scelte ti danno al livello 1.",
      },
      {
        name: "Distribuisci le caratteristiche",
        text: "Usa la serie standard, l'acquisto a punti o i tuoi tiri di dado: i modificatori vengono calcolati.",
      },
      {
        name: "Scegli abilità, linguaggi e opzioni",
        text: "Ti vengono proposti solo le abilità, i linguaggi, gli strumenti e le opzioni a cui hai diritto.",
      },
      {
        name: "Prendi equipaggiamento e incantesimi",
        text: "Scegli l'equipaggiamento iniziale della tua classe e, se lanci incantesimi, i tuoi trucchetti e incantesimi conosciuti.",
      },
      {
        name: "Scarica la tua scheda in PDF",
        text: "Controlla il riepilogo, dai un nome al personaggio, poi scarica la scheda o salvala in un account.",
      },
    ],
    exampleTitle: "Ecco la tua scheda",
    exampleText:
      "La tua scheda contiene tutto ciò che c'è in una scheda cartacea: caratteristiche, abilità, attacchi, incantesimi, equipaggiamento e storia. Su Chariot puoi anche consultarla per schede tematiche durante la partita.",
    exampleAlt: "Scheda personaggio di D&D 5e in Chariot",
    faqTitle: "Domande frequenti",
    faq: [
      {
        question: "Serve un account per creare la scheda?",
        answer:
          "No. La procedura guidata e il download del PDF funzionano senza account. Un account gratuito serve solo per modificare la scheda in seguito e conservarla con gli altri tuoi personaggi.",
      },
      {
        question: "La procedura guidata è gratuita?",
        answer: "Sì, creare la scheda e scaricarla in PDF è gratis.",
      },
      {
        question: "Quali regole di D&D vengono usate?",
        answer:
          "Le regole della quinta edizione del 2014 (D&D 5e). Vengono applicati i bonus, le competenze e le opzioni iniziali di ogni razza, classe e background.",
      },
      {
        question: "A cosa serve il codice QR del PDF?",
        answer:
          "Apre la tua scheda su Chariot. Puoi leggerla, scaricarla di nuovo o accedere per modificarla e salvarla nel tuo account.",
      },
      {
        question: "Posso modificare la scheda dopo averla scaricata?",
        answer:
          "Sì: apri il link del codice QR e scegli «Modifica con la procedura guidata». Per modificarla serve un account gratuito, in cui la scheda viene salvata.",
      },
      {
        question: "Quanto tempo serve per creare un personaggio?",
        answer:
          "Una decina di minuti per il primo personaggio. Puoi tornare a qualsiasi passaggio prima di scaricare la scheda.",
      },
    ],
  },
};
