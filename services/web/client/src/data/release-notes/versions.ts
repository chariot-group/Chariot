import type { ReleaseNote } from '@/data/release-notes/types';

export const ALL_RELEASE_NOTES: ReleaseNote[] = [
  {
    version: '2.12.2',
    date: '2026-12-15',
    translations: {
      fr: {
        title: 'Assistant de création, montée de niveau, thème clair & créateur de rencontres',
        highlights: [
          { text: 'Chariot a désormais une seule adresse : chariot.tools. Vos anciens liens et QR codes continuent de fonctionner.' },
          { text: 'Créez votre personnage sans compte avec le nouvel assistant : race, classe, historique, équipement et sorts, étape par étape. Téléchargez la fiche en PDF ou retrouvez-la dans votre compte en vous connectant.' },
          { text: 'Montée de niveau : préparez le niveau suivant depuis la fiche avec l\'assistant, modifiez-le à votre rythme puis validez-le.' },
          { text: 'Créateur de rencontres (bêta) : choisissez des monstres de la librairie communautaire selon la difficulté voulue et ajoutez-les à un groupe en une fois.' },
          { text: 'Thème clair : choisissez Sombre, Clair ou Système dans votre profil. Il s\'applique aussi à la page de connexion et à l\'export PDF.' },
          { text: 'Un « ? » sur chaque champ de la fiche et de l\'assistant explique son rôle et ses règles. Vous pouvez le masquer dans vos préférences.' },
          { text: 'Le tracker d\'initiative devient un tableau plus lisible : en-tête et pied fixes, jets contre la mort depuis la fenêtre des points de vie, lignes plus fines sur mobile.' },
          { text: 'Nouvel export PDF, aligné sur les fiches de l\'app, avec de la place pour noter à la main les points de vie, les emplacements de sorts et les jets contre la mort.' },
          { text: 'Sécurité de votre compte : votre adresse e-mail est désormais vérifiée, et les e-mails arrivent dans votre langue.' },
          { text: 'Newsletter : abonnez-vous ou désabonnez-vous à tout moment depuis votre profil.' },
          { text: 'Confort sur mobile : tirer pour recharger, plus de zoom involontaire sur les champs, menus de sélection plus fiables.' },
          { text: 'Corrections : la liste de vos PNJ se recharge après un échec, le menu Maître du jeu se ferme après une action, et le MJ quitte la fiche d\'un joueur à la fin de la session.' },
        ],
      },
      en: {
        title: 'Character builder, level-up, light theme & encounter builder',
        highlights: [
          { text: 'Chariot now has a single address: chariot.tools. Your old links and QR codes keep working.' },
          { text: 'Build your character without an account with the new builder: race, class, background, equipment and spells, step by step. Download the sheet as a PDF or find it in your account when you sign in.' },
          { text: 'Level-up: prepare the next level from the sheet with the builder, edit it at your own pace, then validate it.' },
          { text: 'Encounter builder (beta): pick monsters from the community library for the difficulty you want and add them to a group in one go.' },
          { text: 'Light theme: choose Dark, Light or System in your profile. It also applies to the sign-in page and the PDF export.' },
          { text: 'A "?" on every sheet and builder field explains what it is for and its rules. You can hide it in your preferences.' },
          { text: 'The initiative tracker becomes an easier-to-read table: fixed header and footer, death saves from the hit points dialog, thinner rows on mobile.' },
          { text: 'New PDF export, matching the app\'s sheets, with room to write hit points, spell slots and death saves by hand.' },
          { text: 'Account security: your e-mail address is now verified, and e-mails arrive in your language.' },
          { text: 'Newsletter: subscribe or unsubscribe at any time from your profile.' },
          { text: 'Mobile comfort: pull to refresh, no more accidental zoom on fields, more reliable select menus.' },
          { text: 'Fixes: your NPC list reloads after a failure, the Game Master menu closes after an action, and the GM leaves a player\'s sheet when the session ends.' },
        ],
      },
      es: {
        title: 'Asistente de creación, subida de nivel, tema claro y creador de encuentros',
        highlights: [
          { text: 'Chariot ahora tiene una sola dirección: chariot.tools. Tus enlaces y códigos QR antiguos siguen funcionando.' },
          { text: 'Crea tu personaje sin cuenta con el nuevo asistente: raza, clase, trasfondo, equipo y conjuros, paso a paso. Descarga la ficha en PDF o encuéntrala en tu cuenta al iniciar sesión.' },
          { text: 'Subida de nivel: prepara el siguiente nivel desde la ficha con el asistente, modifícalo a tu ritmo y luego valídalo.' },
          { text: 'Creador de encuentros (beta): elige monstruos de la biblioteca comunitaria según la dificultad que quieras y añádelos a un grupo de una vez.' },
          { text: 'Tema claro: elige Oscuro, Claro o Sistema en tu perfil. También se aplica a la página de inicio de sesión y a la exportación PDF.' },
          { text: 'Un «?» en cada campo de la ficha y del asistente explica para qué sirve y sus reglas. Puedes ocultarlo en tus preferencias.' },
          { text: 'El rastreador de iniciativa se convierte en una tabla más legible: cabecera y pie fijos, tiradas de salvación contra muerte desde la ventana de puntos de golpe, filas más finas en móvil.' },
          { text: 'Nueva exportación PDF, alineada con las fichas de la app, con espacio para anotar a mano los puntos de golpe, los espacios de conjuro y las tiradas contra muerte.' },
          { text: 'Seguridad de tu cuenta: tu dirección de correo ahora se verifica, y los correos llegan en tu idioma.' },
          { text: 'Boletín: suscríbete o date de baja en cualquier momento desde tu perfil.' },
          { text: 'Comodidad en móvil: desliza para recargar, sin zoom involuntario en los campos, menús de selección más fiables.' },
          { text: 'Correcciones: tu lista de PNJ se recarga tras un fallo, el menú de Director de juego se cierra tras una acción, y el DJ sale de la ficha de un jugador al terminar la sesión.' },
        ],
      },
      de: {
        title: 'Charakter-Assistent, Stufenaufstieg, helles Design und Begegnungsplaner',
        highlights: [
          { text: 'Chariot hat jetzt eine einzige Adresse: chariot.tools. Deine alten Links und QR-Codes funktionieren weiterhin.' },
          { text: 'Erstelle deinen Charakter ohne Konto mit dem neuen Assistenten: Volk, Klasse, Hintergrund, Ausrüstung und Zauber, Schritt für Schritt. Lade den Bogen als PDF herunter oder finde ihn nach der Anmeldung in deinem Konto wieder.' },
          { text: 'Stufenaufstieg: Bereite die nächste Stufe direkt vom Bogen aus mit dem Assistenten vor, bearbeite sie in deinem Tempo und bestätige sie dann.' },
          { text: 'Begegnungsplaner (Beta): Wähle Monster aus der Community-Bibliothek passend zur gewünschten Schwierigkeit und füge sie auf einmal zu einer Gruppe hinzu.' },
          { text: 'Helles Design: Wähle in deinem Profil Dunkel, Hell oder System. Es gilt auch für die Anmeldeseite und den PDF-Export.' },
          { text: 'Ein „?“ an jedem Feld des Bogens und des Assistenten erklärt Zweck und Regeln. Du kannst es in deinen Einstellungen ausblenden.' },
          { text: 'Der Initiative-Tracker wird zu einer besser lesbaren Tabelle: feste Kopf- und Fußzeile, Todesrettungswürfe im Fenster der Trefferpunkte, schmalere Zeilen auf dem Smartphone.' },
          { text: 'Neuer PDF-Export im Stil der Bögen in der App, mit Platz, um Trefferpunkte, Zauberplätze und Todesrettungswürfe von Hand einzutragen.' },
          { text: 'Sicherheit deines Kontos: Deine E-Mail-Adresse wird jetzt bestätigt, und E-Mails kommen in deiner Sprache an.' },
          { text: 'Newsletter: Du kannst ihn jederzeit in deinem Profil abonnieren oder abbestellen.' },
          { text: 'Mehr Komfort auf dem Smartphone: zum Aktualisieren ziehen, kein versehentliches Zoomen in Feldern mehr, zuverlässigere Auswahlmenüs.' },
          { text: 'Korrekturen: Deine NSC-Liste lädt nach einem Fehler neu, das Spielleitermenü schließt sich nach einer Aktion, und der SL verlässt den Bogen eines Spielers am Ende der Sitzung.' },
        ],
      },
      pt: {
        title: 'Assistente de criação, subida de nível, tema claro e criador de encontros',
        highlights: [
          { text: 'O Chariot agora tem um único endereço: chariot.tools. Seus links e QR codes antigos continuam funcionando.' },
          { text: 'Crie seu personagem sem conta com o novo assistente: raça, classe, antecedente, equipamento e magias, passo a passo. Baixe a ficha em PDF ou encontre-a na sua conta ao entrar.' },
          { text: 'Subida de nível: prepare o próximo nível a partir da ficha com o assistente, edite-o no seu ritmo e depois confirme.' },
          { text: 'Criador de encontros (beta): escolha monstros da biblioteca da comunidade conforme a dificuldade desejada e adicione-os a um grupo de uma só vez.' },
          { text: 'Tema claro: escolha Escuro, Claro ou Sistema no seu perfil. Ele também vale para a página de login e a exportação em PDF.' },
          { text: 'Um “?” em cada campo da ficha e do assistente explica para que serve e suas regras. Você pode ocultá-lo nas suas preferências.' },
          { text: 'O rastreador de iniciativa virou uma tabela mais fácil de ler: cabeçalho e rodapé fixos, testes contra a morte na janela de pontos de vida, linhas mais finas no celular.' },
          { text: 'Nova exportação em PDF, alinhada às fichas do aplicativo, com espaço para anotar à mão os pontos de vida, os espaços de magia e os testes contra a morte.' },
          { text: 'Segurança da sua conta: seu endereço de e-mail agora é verificado, e os e-mails chegam no seu idioma.' },
          { text: 'Newsletter: inscreva-se ou cancele a inscrição a qualquer momento no seu perfil.' },
          { text: 'Conforto no celular: puxe para atualizar, sem zoom acidental nos campos, menus de seleção mais confiáveis.' },
          { text: 'Correções: sua lista de NPCs recarrega após uma falha, o menu do Mestre fecha após uma ação, e o Mestre sai da ficha de um jogador quando a sessão termina.' },
        ],
      },
      it: {
        title: 'Creazione guidata, passaggio di livello, tema chiaro e creatore di incontri',
        highlights: [
          { text: 'Chariot ha ora un unico indirizzo: chariot.tools. I tuoi vecchi link e codici QR continuano a funzionare.' },
          { text: 'Crea il tuo personaggio senza account con la nuova procedura guidata: razza, classe, background, equipaggiamento e incantesimi, passo dopo passo. Scarica la scheda in PDF o ritrovala nel tuo account quando accedi.' },
          { text: 'Passaggio di livello: prepara il livello successivo dalla scheda con la procedura guidata, modificalo con calma e poi confermalo.' },
          { text: 'Creatore di incontri (beta): scegli i mostri dalla libreria della community in base alla difficoltà desiderata e aggiungili a un gruppo in una volta sola.' },
          { text: 'Tema chiaro: scegli Scuro, Chiaro o Sistema nel tuo profilo. Vale anche per la pagina di accesso e per l’esportazione in PDF.' },
          { text: 'Un «?» su ogni campo della scheda e della procedura guidata ne spiega lo scopo e le regole. Puoi nasconderlo nelle tue preferenze.' },
          { text: 'Il tracker dell’iniziativa diventa una tabella più leggibile: intestazione e piè di pagina fissi, tiri salvezza contro morte dalla finestra dei punti ferita, righe più sottili su telefono.' },
          { text: 'Nuova esportazione in PDF, in linea con le schede dell’app, con spazio per annotare a mano punti ferita, slot incantesimo e tiri salvezza contro morte.' },
          { text: 'Sicurezza del tuo account: il tuo indirizzo e-mail viene ora verificato e le e-mail arrivano nella tua lingua.' },
          { text: 'Newsletter: iscriviti o annulla l’iscrizione in qualsiasi momento dal tuo profilo.' },
          { text: 'Comodità su telefono: trascina per aggiornare, niente più zoom involontario sui campi, menu di selezione più affidabili.' },
          { text: 'Correzioni: l’elenco dei PNG si ricarica dopo un errore, il menu Game Master si chiude dopo un’azione e il GM esce dalla scheda di un giocatore al termine della sessione.' },
        ],
      },
    },
  },
  {
    version: '2.11.3',
    date: '2026-11-13',
    translations: {
      fr: {
        title: 'Chargement plus rapide, fiches repensées, PNJ compagnons & effets de combat',
        highlights: [
          { text: 'Chariot se charge nettement plus vite, y compris la page de connexion, surtout sur une connexion lente.' },
          { text: 'Les fiches de personnage adoptent une mise en page en tuiles et des formulaires plus clairs : multiclasse, dés de vie par classe, dégâts des sorts saisis comme « 8d6+2 ».' },
          { text: 'Vos PNJ rejoignent l\'espace joueur : liez un PNJ à un personnage pour le retrouver dans la barre latérale et dans l\'onglet compagnons, désormais avec recherche et sélection multiple.' },
          { text: 'En combat, ajoutez des effets personnalisés et plusieurs dégâts d\'un coup depuis le tracker d\'initiative ; le bonus ajouté automatiquement est affiché pendant la saisie, Tab passe à l\'initiative suivante et la vue mobile est plus lisible.' },
          { text: 'Repos long pour les PNJ, pour vos PJ hors session et pour tout un groupe d\'un clic depuis la barre latérale.' },
          { text: 'Vos liens rapides peuvent être visibles depuis toutes vos campagnes ou depuis l\'espace joueur, regroupés sous « Liens communs ».' },
          { text: 'Partagez une page de la librairie communautaire avec un lien ou un QR code : la personne arrive directement sur le bon contenu.' },
          { text: 'Un nouvel écran d\'accueil vous guide quand votre espace est vide, et l\'interface gagne en lisibilité : couleurs unifiées, textes plus contrastés.' },
          { text: 'Barre latérale et lobby : votre personnage en session est séparé des autres, groupes et compagnons se replient, et chaque participant apparaît sous le nom de son personnage, dans le même ordre pour tout le monde.' },
          { text: 'Meilleur affichage sur mobile et tablette : boutique, notes de version, profil et parrainage.' },
          { text: 'Corrections : rouvrir l\'édition d\'une fiche juste après l\'avoir enregistrée ne la sauvegarde plus une seconde fois, le MJ ne repasse plus par l\'accueil à la fin d\'un combat, et les noms de groupes et campagnes sont limités à 50 caractères avec un compteur.' },
        ],
      },
      en: {
        title: 'Faster loading, redesigned sheets, NPC companions & combat effects',
        highlights: [
          { text: 'Chariot loads noticeably faster, including the login page, especially on slow connections.' },
          { text: 'Character sheets get a tile layout and clearer forms: multiclass, hit dice per class, spell damage typed as "8d6+2".' },
          { text: 'Your NPCs join the player space: link an NPC to a character to find it in the sidebar and in the companions tab, now with search and multiple selection.' },
          { text: 'In combat, add custom effects and several damage entries at once from the initiative tracker; the automatically added bonus is shown while you type, Tab moves to the next initiative, and the mobile view is easier to read.' },
          { text: 'Long rest for NPCs, for your player characters outside a session, and for a whole group in one click from the sidebar.' },
          { text: 'Your quick links can be visible from all your campaigns or from the player space, grouped under "Common links".' },
          { text: 'Share a community library page with a link or QR code: the recipient lands directly on the right content.' },
          { text: 'A new welcome screen guides you when your space is empty, and the interface is easier to read: unified colors, higher text contrast.' },
          { text: 'Sidebar and lobby: your session character is separated from the others, groups and companions can be collapsed, and each participant appears under their character name, in the same order for everyone.' },
          { text: 'Better display on mobile and tablet: shop, release notes, profile and referral.' },
          { text: 'Fixes: reopening a sheet\'s edit mode right after saving no longer saves it a second time, the GM no longer goes through the welcome page at the end of a combat, and group and campaign names are limited to 50 characters with a counter.' },
        ],
      },
      es: {
        title: 'Carga más rápida, fichas rediseñadas, PNJ compañeros y efectos de combate',
        highlights: [
          { text: 'Chariot carga mucho más rápido, incluida la página de inicio de sesión, sobre todo con conexiones lentas.' },
          { text: 'Las fichas de personaje adoptan un diseño en mosaicos y formularios más claros: multiclase, dados de golpe por clase, daño de conjuros escrito como «8d6+2».' },
          { text: 'Tus PNJ llegan al espacio de jugador: vincula un PNJ a un personaje para encontrarlo en la barra lateral y en la pestaña de compañeros, ahora con búsqueda y selección múltiple.' },
          { text: 'En combate, añade efectos personalizados y varios daños a la vez desde el rastreador de iniciativa; el bonificador añadido automáticamente se muestra mientras escribes, Tab pasa a la siguiente iniciativa y la vista móvil es más legible.' },
          { text: 'Descanso largo para los PNJ, para tus personajes jugadores fuera de sesión y para todo un grupo con un clic desde la barra lateral.' },
          { text: 'Tus enlaces rápidos pueden verse desde todas tus campañas o desde el espacio de jugador, agrupados en «Enlaces comunes».' },
          { text: 'Comparte una página de la biblioteca comunitaria con un enlace o un código QR: la persona llega directamente al contenido correcto.' },
          { text: 'Una nueva pantalla de bienvenida te guía cuando tu espacio está vacío, y la interfaz es más legible: colores unificados, textos con más contraste.' },
          { text: 'Barra lateral y lobby: tu personaje en sesión se separa de los demás, los grupos y compañeros se pliegan, y cada participante aparece con el nombre de su personaje, en el mismo orden para todos.' },
          { text: 'Mejor visualización en móvil y tableta: tienda, notas de versión, perfil y referidos.' },
          { text: 'Correcciones: reabrir la edición de una ficha justo después de guardarla ya no la guarda una segunda vez, el DJ ya no pasa por la página de bienvenida al final de un combate, y los nombres de grupos y campañas se limitan a 50 caracteres con un contador.' },
        ],
      },
    },
  },
  {
    version: '2.9.0',
    date: '2026-09-06',
    translations: {
      fr: {
        title: 'Export PDF, concentration & librairie communautaire',
        highlights: [
          { text: 'Exportez vos fiches joueur en PDF (thème sombre ou clair), depuis la fiche ou le menu de la barre latérale. L\'export PNJ arrive bientôt.' },
          { text: 'Suivez la concentration en combat : indiquez le sort maintenu dans le tracker d\'initiative, et recevez un rappel de jet de sauvegarde de CON quand vous perdez des PV.' },
          { text: 'En session, le MJ ouvre la librairie communautaire (grimoire) depuis l\'en-tête pour consulter sorts, monstres et personnages préfaits sans quitter la table.' },
          { text: 'La recherche de sorts gagne un filtre par école de magie. La création de PNJ peut aussi s\'appuyer sur des personnages préfaits, pas seulement des monstres.' },
          { text: 'L\'initiative affiche désormais le modificateur à côté du jet : le total utilisé pour l\'ordre de tour est jet + bonus.' },
          { text: 'Le minuteur de session vit dans le lobby, avec un indicateur dans l\'en-tête et un toast d\'alerte à 30 minutes. Le QR code et le code d\'invitation disparaissent une fois la session lancée.' },
          { text: 'Les wheels déposées en lobby sont libérées si un joueur part avant le lancement, et la session ne se lance que si le dépôt correspond au nombre de participants.' },
          { text: 'Nombreux ajustements de fiches : Escape ne ferme plus le formulaire quand une modale est ouverte, catégories de sorts sans niveaux vides, sections d\'actions toujours visibles, apparence qui s\'adapte au contenu, et noms dupliqués suffixés.' },
        ],
      },
      en: {
        title: 'PDF export, concentration & community library',
        highlights: [
          { text: 'Export player sheets as PDF (dark or light theme) from the sheet or the sidebar menu. NPC export is coming soon.' },
          { text: 'Track concentration in combat: set the maintained spell on the initiative tracker, and get a CON save reminder when you lose HP.' },
          { text: 'In session, the GM opens the community library (grimoire) from the header to browse spells, monsters, and premade characters without leaving the table.' },
          { text: 'Spell search now filters by school of magic. NPC creation can also use premade player characters, not only monsters.' },
          { text: 'Initiative now shows the modifier next to the roll: turn order uses roll + bonus.' },
          { text: 'The session timer lives in the lobby, with a header live indicator and a warning toast at 30 minutes. The QR code and invite code disappear once the session is launched.' },
          { text: 'Wheels deposited in the lobby are released if a player leaves before launch, and the session only starts when deposits match the participant count.' },
          { text: 'Many sheet adjustments: Escape no longer closes the form while a modal is open, spell categories without empty levels, action sections always visible, appearance sizing to content, and suffixed duplicate names.' },
        ],
      },
      es: {
        title: 'Exportación PDF, concentración y biblioteca comunitaria',
        highlights: [
          { text: 'Exporta tus fichas de jugador en PDF (tema oscuro o claro) desde la ficha o el menú de la barra lateral. La exportación de PNJ llegará pronto.' },
          { text: 'Sigue la concentración en combate: indica el hechizo mantenido en el rastreador de iniciativa y recibe un recordatorio de tirada de salvación de CON cuando pierdes PV.' },
          { text: 'En sesión, el DJ abre la biblioteca comunitaria (grimorio) desde el encabezado para consultar hechizos, monstruos y personajes prediseñados sin salir de la mesa.' },
          { text: 'La búsqueda de hechizos gana un filtro por escuela de magia. La creación de PNJ también puede basarse en personajes prediseñados, no solo en monstruos.' },
          { text: 'La iniciativa muestra ahora el modificador junto a la tirada: el total usado para el orden de turno es tirada + bonificador.' },
          { text: 'El temporizador de sesión vive en el lobby, con un indicador en el encabezado y un aviso a los 30 minutos. El código QR y el código de invitación desaparecen una vez lanzada la sesión.' },
          { text: 'Las wheels depositadas en el lobby se liberan si un jugador se va antes del lanzamiento, y la sesión solo arranca si el depósito coincide con el número de participantes.' },
          { text: 'Numerosos ajustes de fichas: Escape ya no cierra el formulario con un modal abierto, categorías de hechizos sin niveles vacíos, secciones de acciones siempre visibles, apariencia que se adapta al contenido, y nombres duplicados con sufijo.' },
        ],
      },
    },
  },
  {
    version: '2.8.0',
    date: '2026-06-26',
    translations: {
      fr: {
        title: 'Sessions repensées, images & personnalisation',
        highlights: [
          { text: 'La session s\'ouvre désormais dans une modale entièrement repensée. Partagez un QR code ou un lien d\'invitation pour que vos joueurs rejoignent la table en un clin d\'œil.' },
          { text: 'Ajoutez des liens rapides externes dans vos campagnes pour accéder en un clic à vos ressources favorites (cartes, musiques, notes…).' },
          { text: 'Personnalisez vos fiches avec une image de personnage et votre photo de profil — visibles sur les fiches, dans le tracker d\'initiative et pendant les sessions.' },
          { text: 'Les capacités et traits avec compteur d\'utilisations se comportent comme les emplacements de sorts : valeur max affichée, décrémentation à chaque usage depuis la fiche.' },
          { text: 'Les aides contextuelles (infobulles) sont enfin accessibles sur mobile et tablette, pas seulement au survol de la souris.' },
          { text: 'De nombreux correctifs dans les formulaires : saisie des tailles et poids, portées des actions (y compris les formats 24/96), classes, emplacements de sorts, pièces et affichage mobile.' },
          { text: 'Codes promo plus transparents à la caisse : un message clair s\'affiche si un code est expiré, inactif ou ne remplit pas les conditions. Le parrainage est aussi plus lisible pour le parrain et le filleul.' },
          { text: 'Correctifs session : création de personnage responsive, accès MJ aux fiches des joueurs, et fin de la clôture automatique quand tous les joueurs sont inactifs.' },
        ],
      },
      en: {
        title: 'Redesigned sessions, images & personalization',
        highlights: [
          { text: 'Sessions now open in a fully redesigned modal. Share a QR code or invite link so your players can join the table in a snap.' },
          { text: 'Add external quick links to your campaigns for one-click access to your favorite resources (maps, music, notes…).' },
          { text: 'Personalize your sheets with a character image and profile photo — visible on sheets, in the initiative tracker, and during sessions.' },
          { text: 'Abilities and traits with use counters now behave like spell slots: max value shown, decrements on each use from the sheet.' },
          { text: 'Contextual help (info tooltips) is now accessible on mobile and tablet, not just on mouse hover.' },
          { text: 'Many form fixes: size and weight entry, action ranges (including 24/96 formats), classes, spell slots, coins, and mobile display.' },
          { text: 'Clearer promo codes at checkout: an explicit message appears when a code is expired, inactive, or does not meet the conditions. Referral is also easier to understand for sponsor and referee.' },
          { text: 'Session fixes: responsive character creation, GM access to player sheets, and sessions no longer auto-close when all players are inactive.' },
        ],
      },
      es: {
        title: 'Sesiones rediseñadas, imágenes y personalización',
        highlights: [
          { text: 'La sesión se abre ahora en un modal completamente rediseñado. Comparte un código QR o un enlace de invitación para que tus jugadores se unan a la mesa al instante.' },
          { text: 'Añade enlaces rápidos externos en tus campañas para acceder con un clic a tus recursos favoritos (mapas, música, notas…).' },
          { text: 'Personaliza tus fichas con una imagen de personaje y tu foto de perfil — visibles en las fichas, en el rastreador de iniciativa y durante las sesiones.' },
          { text: 'Las habilidades y rasgos con contador de usos se comportan como las ranuras de hechizos: valor máximo mostrado, decremento en cada uso desde la ficha.' },
          { text: 'La ayuda contextual (información emergente) es ahora accesible en móvil y tableta, no solo al pasar el ratón.' },
          { text: 'Numerosas correcciones en los formularios: entrada de tamaños y pesos, alcances de acciones (incluidos formatos 24/96), clases, ranuras de hechizos, monedas y visualización móvil.' },
          { text: 'Códigos promocionales más claros en la caja: aparece un mensaje explícito si un código está caducado, inactivo o no cumple las condiciones. El apadrinamiento también es más legible para padrino y ahijado.' },
          { text: 'Correcciones de sesión: creación de personaje responsive, acceso del DJ a las fichas de los jugadores, y las sesiones ya no se cierran solas cuando todos los jugadores están inactivos.' },
        ],
      },
    },
  },
  {
    version: '2.7.0',
    date: '2026-06-20',
    translations: {
      fr: {
        title: 'Sidebar repensée, vue combat & nouveau profil',
        highlights: [
          { text: 'La barre latérale a été entièrement revue : meilleure séparation des espaces joueur et MJ, hiérarchie visuelle plus claire et navigation plus intuitive.' },
          { text: 'Clic droit sur les éléments de la sidebar : déplacer, dupliquer, modifier, supprimer — et même chose accessible via "..." sur mobile et tablette.' },
          { text: 'Dupliquez vos groupes et personnages en quelques clics. Placez temporairement un personnage non-joueur dans le groupe des joueurs le temps d\'une session.' },
          { text: 'Vue rapide du combat : consultez n\'importe quelle fiche sans perdre le fil de l\'initiative.' },
          { text: 'Les erreurs dans les formulaires de personnage indiquent maintenant précisément l\'onglet ou le champ à corriger.' },
          { text: 'Filtres de sorts dans l\'ajout via la librairie communautaire (par classe et niveau) et sélection multiple pour ajouter plusieurs sorts en une seule fois.' },
          { text: 'Page profil entièrement redessinée, avec préférences de langue et d\'unité (m / ft avec affichage double optionnel).' },
          { text: 'Ce module de notes de version — vous lisez actuellement la 2.7.0. Retrouvez les versions précédentes depuis votre profil.' },
        ],
      },
      en: {
        title: 'Redesigned sidebar, combat view & new profile',
        highlights: [
          { text: 'The sidebar has been completely reworked: clearer separation between player and GM spaces, improved visual hierarchy, and more intuitive navigation.' },
          { text: 'Right-click on sidebar items to move, duplicate, edit, or delete — accessible via "..." on mobile and tablet.' },
          { text: 'Duplicate groups and characters in a few clicks. Temporarily place an NPC in the player group for the duration of a session.' },
          { text: 'Combat quick view: browse any character sheet without losing track of the initiative order.' },
          { text: 'Character form errors now pinpoint exactly which tab or field needs attention.' },
          { text: 'Spell filters in community library spell addition (by class and level), plus multi-select to add several spells at once.' },
          { text: 'Fully redesigned profile page, with language and unit preferences (m / ft with optional dual display).' },
          { text: 'This release notes module — you are reading 2.7.0 right now. Browse previous versions from your profile.' },
        ],
      },
      es: {
        title: 'Barra lateral rediseñada, vista de combate & nuevo perfil',
        highlights: [
          { text: 'La barra lateral ha sido completamente renovada: mejor separación entre los espacios de jugador y DJ, jerarquía visual más clara y navegación más intuitiva.' },
          { text: 'Clic derecho en los elementos de la barra lateral: mover, duplicar, editar, eliminar — accesible via "..." en móvil y tableta.' },
          { text: 'Duplica grupos y personajes en pocos clics. Coloca temporalmente un PNJ en el grupo de jugadores durante una sesión.' },
          { text: 'Vista rápida de combate: consulta cualquier ficha sin perder el hilo de la iniciativa.' },
          { text: 'Los errores en los formularios de personaje ahora indican exactamente qué pestaña o campo necesita atención.' },
          { text: 'Filtros de hechizos en la adición vía la biblioteca comunitaria (por clase y nivel), y selección múltiple para añadir varios hechizos a la vez.' },
          { text: 'Página de perfil completamente rediseñada, con preferencias de idioma y unidad (m / ft con visualización doble opcional).' },
          { text: 'Este módulo de notas de versión — estás leyendo la 2.7.0 ahora mismo. Consulta versiones anteriores desde tu perfil.' },
        ],
      },
    },
  },
  {
    version: '2.6.1',
    date: '2026-06-07',
    translations: {
      fr: {
        title: 'Paiements gratuits & sessions renforcées',
        highlights: [
          { text: 'Les commandes réduites à 0 € sont désormais traitées sans passer par la caisse — le bouton "Obtenir gratuitement" apparaît automatiquement.' },
          { text: 'La connexion à une session est plus robuste : plus de déconnexions fantômes lors d\'un rechargement de page ni de doubles connexions.' },
          { text: 'Les joueurs peuvent maintenant saisir leur initiative pendant la phase de préparation du combat, si le MJ le permet.' },
          { text: 'Le MJ peut définir en masse la visibilité de plusieurs PNJ en une seule action dans le tracker d\'initiative.' },
        ],
      },
      en: {
        title: 'Free payments & stronger sessions',
        highlights: [
          { text: 'Orders reduced to €0 are now processed without checkout — a "Get for free" button appears automatically.' },
          { text: 'Session connections are now more reliable: no more ghost disconnections on page refresh or duplicate connections.' },
          { text: 'Players can now enter their initiative during the combat preparation phase, if the GM allows it.' },
          { text: 'The GM can bulk-set the visibility of multiple NPCs in a single action from the initiative tracker.' },
        ],
      },
      es: {
        title: 'Pagos gratuitos y sesiones más robustas',
        highlights: [
          { text: 'Los pedidos reducidos a 0 € se procesan ahora sin pasar por caja — el botón "Obtener gratis" aparece automáticamente.' },
          { text: 'La conexión a una sesión es más fiable: sin desconexiones fantasma al recargar la página ni conexiones duplicadas.' },
          { text: 'Los jugadores pueden ahora introducir su iniciativa durante la fase de preparación del combate, si el DJ lo permite.' },
          { text: 'El DJ puede configurar la visibilidad de varios PNJ en masa en una sola acción desde el rastreador de iniciativa.' },
        ],
      },
    },
  },
  {
    version: '2.6.0',
    date: '2026-06-06',
    translations: {
      fr: {
        title: 'Combat enrichi & magie repensée',
        highlights: [
          { text: 'Le tracker d\'initiative affiche désormais les personnages inconscients (fond jaune) et morts (fond rouge) — les tours des créatures mortes sont sautés automatiquement.' },
          { text: 'Le MJ choisit quels champs d\'un PNJ sont visibles par les joueurs : nom, PV, CA, conditions… champ par champ.' },
          { text: 'Saisie groupée d\'initiative : le MJ peut sélectionner plusieurs personnages et leur attribuer la même valeur en une seule fois.' },
          { text: 'Les sorts mineurs (cantrips) ont un nombre d\'utilisations illimité et un bouton "Lancer" dédié. Les emplacements de sorts affichent maintenant les slots utilisés.' },
          { text: 'Les sens (vision dans le noir, perception passive…) s\'ajoutent et s\'éditent dans la fiche joueur et PNJ, avec support de la librairie communautaire.' },
          { text: 'En session, modifiez les pièces, PV et notes directement sans passer en mode édition complet.' },
          { text: 'Ajout des points d\'inspiration : gagnez-en en mode édition, dépensez-les depuis la fiche.' },
        ],
      },
      en: {
        title: 'Richer combat & redesigned magic',
        highlights: [
          { text: 'The initiative tracker now shows unconscious (yellow) and dead (red) characters — dead creatures\' turns are automatically skipped.' },
          { text: 'The GM chooses which NPC fields are visible to players: name, HP, AC, conditions… field by field.' },
          { text: 'Bulk initiative entry: the GM can select multiple characters and assign them the same value in one go.' },
          { text: 'Cantrips have unlimited uses and a dedicated "Cast" button. Spell slots now show used slots instead of remaining ones.' },
          { text: 'Senses (darkvision, passive perception…) can be added and edited on player and NPC sheets, with community library support.' },
          { text: 'In a session, edit coins, HP, and notes directly without entering full edit mode.' },
          { text: 'Inspiration points added: earn them in edit mode, spend them from the sheet.' },
        ],
      },
      es: {
        title: 'Combate enriquecido y magia rediseñada',
        highlights: [
          { text: 'El rastreador de iniciativa ahora muestra personajes inconscientes (fondo amarillo) y muertos (fondo rojo) — los turnos de las criaturas muertas se saltan automáticamente.' },
          { text: 'El DJ elige qué campos de un PNJ son visibles para los jugadores: nombre, PV, CA, condiciones… campo por campo.' },
          { text: 'Entrada de iniciativa en masa: el DJ puede seleccionar varios personajes y asignarles el mismo valor de una sola vez.' },
          { text: 'Los trucos tienen usos ilimitados y un botón "Lanzar" dedicado. Las ranuras de hechizos ahora muestran las ranuras usadas.' },
          { text: 'Los sentidos (visión en la oscuridad, percepción pasiva…) se añaden y editan en las fichas de jugador y PNJ, con soporte de la biblioteca comunitaria.' },
          { text: 'En sesión, edita monedas, PV y notas directamente sin entrar en el modo edición completo.' },
          { text: 'Puntos de inspiración añadidos: gánalos en modo edición, gástalos desde la ficha.' },
        ],
      },
    },
  },
  {
    version: '2.5.0',
    date: '2026-05-08',
    translations: {
      fr: {
        title: 'Sessions & navigation améliorées',
        highlights: [
          { text: 'Le MJ dispose d\'une section "Mes joueurs" dédiée pendant les sessions, avec accès direct aux fiches de chaque participant.' },
          { text: 'Les connexions et déconnexions des participants sont notifiées en temps réel à tous les membres de la session.' },
          { text: 'Boutons "Charger plus" sur toutes les listes longues : groupes actifs et archivés, personnages, campagnes.' },
        ],
      },
      en: {
        title: 'Improved sessions & navigation',
        highlights: [
          { text: 'The GM gets a dedicated "My Players" section during sessions, with direct access to each participant\'s sheet.' },
          { text: 'Participant connections and disconnections are notified in real time to all session members.' },
          { text: '"Load more" buttons on all long lists: active and archived groups, characters, campaigns.' },
        ],
      },
      es: {
        title: 'Sesiones y navegación mejoradas',
        highlights: [
          { text: 'El DJ tiene una sección "Mis jugadores" dedicada durante las sesiones, con acceso directo a la ficha de cada participante.' },
          { text: 'Las conexiones y desconexiones de los participantes se notifican en tiempo real a todos los miembros de la sesión.' },
          { text: 'Botones "Cargar más" en todas las listas largas: grupos activos y archivados, personajes, campañas.' },
        ],
      },
    },
  },
  {
    version: '2.4.0',
    date: '2026-05-01',
    translations: {
      fr: {
        title: 'Sorts, repos & vie en session',
        highlights: [
          { text: 'Système de sorts complet : préparez vos sorts, lancez-les, gérez vos emplacements par niveau et lancez-les à des niveaux supérieurs (upcasting).' },
          { text: 'Repos courts et longs : dépensez des dés de vie, récupérez vos emplacements de sorts et habiletés, restaurez vos PV et réduisez l\'épuisement.' },
          { text: 'Compteurs d\'utilisations sur les capacités et traits (ex : Rage du Barbare) avec réinitialisation sur repos court ou long.' },
          { text: 'Rejoignez ou quittez une session volontairement, et consultez qui est actuellement connecté.' },
          { text: 'Infobulle sur le minuteur de session : la session dure 8 h et se ferme automatiquement après 5 min d\'inactivité totale.' },
        ],
      },
      en: {
        title: 'Spells, rests & session life',
        highlights: [
          { text: 'Full spell system: prepare your spells, cast them, manage slots by level, and upcast to higher levels.' },
          { text: 'Short and long rests: spend hit dice, recover spell slots and abilities, restore HP, and reduce exhaustion.' },
          { text: 'Use-count trackers on abilities and traits (e.g. Barbarian Rage) with reset on short or long rest.' },
          { text: 'Voluntarily join or leave a session, and see who is currently connected.' },
          { text: 'Session timer tooltip: sessions last 8 h and auto-close after 5 min of total inactivity.' },
        ],
      },
      es: {
        title: 'Hechizos, descansos & vida en sesión',
        highlights: [
          { text: 'Sistema de hechizos completo: prepara tus hechizos, lánzalos, gestiona las ranuras por nivel y lánzalos a niveles superiores (upcasting).' },
          { text: 'Descansos cortos y largos: gasta dados de golpe, recupera ranuras de hechizos y habilidades, restaura PV y reduce el agotamiento.' },
          { text: 'Contadores de usos en habilidades y rasgos (p. ej. Ira del Bárbaro) con restablecimiento en descanso corto o largo.' },
          { text: 'Únete o abandona una sesión voluntariamente, y consulta quién está conectado actualmente.' },
          { text: 'Información sobre el temporizador de sesión: las sesiones duran 8 h y se cierran automáticamente tras 5 min de inactividad total.' },
        ],
      },
    },
  },
  {
    version: '2.3.0',
    date: '2026-04-26',
    translations: {
      fr: {
        title: 'Sessions de jeu & améliorations de la librairie communautaire',
        highlights: [
          { text: 'Nouveau service de session : rejoignez une partie en temps réel avec votre groupe.' },
          { text: 'La librairie communautaire est maintenant accessible dans toutes les langues de l\'application.' },
        ],
      },
      en: {
        title: 'Game sessions & community library improvements',
        highlights: [
          { text: 'New session service: join a game in real time with your group.' },
          { text: 'The community library is now accessible in all application languages.' },
        ],
      },
      es: {
        title: 'Sesiones de juego & mejoras de la biblioteca comunitaria',
        highlights: [
          { text: 'Nuevo servicio de sesión: únete a una partida en tiempo real con tu grupo.' },
          { text: 'La biblioteca comunitaria ahora es accesible en todos los idiomas de la aplicación.' },
        ],
      },
    },
  },
  {
    version: '2.2.0',
    date: '2026-04-10',
    translations: {
      fr: {
        title: 'Formulaires puissants & UX enrichie',
        highlights: [
          { text: 'Calculatrice rapide de PV dans toutes les fiches : +/- pour ajuster, = pour définir une valeur exacte (PV actuels, temporaires et max).' },
          { text: 'Raccourcis clavier dans tous les formulaires : Entrée pour valider, Échap pour annuler.' },
          { text: 'Support des actions bonus : créez des actions de type "Bonus Action" et retrouvez-les filtrées dans la fiche de combat.' },
          { text: 'Dégâts multiples par action : ajoutez plusieurs types de dégâts/soins sur une même action (ex : 1d6 perforant + 1d4 poison).' },
          { text: 'Facteur de puissance (FP) affiché en fractions pour les valeurs inférieures à 1 (1/2, 1/4, 1/8).' },
        ],
      },
      en: {
        title: 'Powerful forms & richer UX',
        highlights: [
          { text: 'Quick HP calculator on all sheets: +/- to adjust, = to set an exact value (current, temp, and max HP).' },
          { text: 'Keyboard shortcuts in all forms: Enter to submit, Escape to cancel.' },
          { text: 'Bonus action support: create "Bonus Action" actions and find them filtered on the combat sheet.' },
          { text: 'Multiple damage entries per action: add several damage/healing types on one action (e.g. 1d6 piercing + 1d4 poison).' },
          { text: 'Challenge Rating displayed as fractions for sub-1 values (1/2, 1/4, 1/8).' },
        ],
      },
      es: {
        title: 'Formularios potentes & UX enriquecida',
        highlights: [
          { text: 'Calculadora rápida de PV en todas las fichas: +/- para ajustar, = para definir un valor exacto (PV actuales, temporales y máximos).' },
          { text: 'Atajos de teclado en todos los formularios: Intro para confirmar, Escape para cancelar.' },
          { text: 'Soporte de acciones bonus: crea acciones de tipo "Acción de bonus" y encuéntralas filtradas en la ficha de combate.' },
          { text: 'Daños múltiples por acción: añade varios tipos de daño/curación en una sola acción (p. ej. 1d6 perforante + 1d4 veneno).' },
          { text: 'Índice de peligrosidad mostrado como fracciones para valores inferiores a 1 (1/2, 1/4, 1/8).' },
        ],
      },
    },
  },
  {
    version: '2.1.0',
    date: '2026-03-06',
    translations: {
      fr: {
        title: 'Achats & création depuis la librairie communautaire',
        highlights: [
          { text: 'Rechargez vos tokens directement depuis l\'application, sans quitter Chariot.' },
          { text: 'Créez un personnage ou un PNJ directement depuis une entrée de la librairie communautaire en un clic.' },
          { text: 'Nouveau formulaire de création et d\'édition pour les personnages et les PNJ.' },
        ],
      },
      en: {
        title: 'Purchases & creation from the community library',
        highlights: [
          { text: 'Top up your tokens directly from the app, without leaving Chariot.' },
          { text: 'Create a character or NPC directly from a community library entry in one click.' },
          { text: 'New creation and edit form for characters and NPCs.' },
        ],
      },
      es: {
        title: 'Compras & creación desde la biblioteca comunitaria',
        highlights: [
          { text: 'Recarga tus tokens directamente desde la aplicación, sin salir de Chariot.' },
          { text: 'Crea un personaje o PNJ directamente desde una entrada de la biblioteca comunitaria en un clic.' },
          { text: 'Nuevo formulario de creación y edición para personajes y PNJ.' },
        ],
      },
    },
  },
  {
    version: '2.0.0',
    date: '2026-02-07',
    translations: {
      fr: {
        title: 'Lancement de Chariot',
        highlights: [
          { text: 'Bienvenue sur Chariot ! L\'application de gestion de personnages D&D est en ligne.' },
          { text: 'Connexion sécurisée avec votre préférence de langue mémorisée (FR, EN, ES).' },
          { text: 'Navigation contextuelle : la barre latérale s\'adapte à votre rôle (Joueur ou Maître du Jeu).' },
          { text: 'Fiches de personnages complètes pour les joueurs et les PNJ : informations générales, combat, magie, inventaire, histoire.' },
          { text: 'Page de profil avec historique de vos tokens.' },
        ],
      },
      en: {
        title: 'Chariot launch',
        highlights: [
          { text: 'Welcome to Chariot! The D&D character management app is live.' },
          { text: 'Secure login with your language preference saved (FR, EN, ES).' },
          { text: 'Contextual navigation: the sidebar adapts to your role (Player or Game Master).' },
          { text: 'Full character sheets for players and NPCs: general info, combat, magic, inventory, history.' },
          { text: 'Profile page with your token history.' },
        ],
      },
      es: {
        title: 'Lanzamiento de Chariot',
        highlights: [
          { text: '¡Bienvenido a Chariot! La aplicación de gestión de personajes de D&D está en línea.' },
          { text: 'Inicio de sesión seguro con tu preferencia de idioma guardada (FR, EN, ES).' },
          { text: 'Navegación contextual: la barra lateral se adapta a tu rol (Jugador o Maestro del Juego).' },
          { text: 'Fichas de personaje completas para jugadores y PNJ: información general, combate, magia, inventario, historia.' },
          { text: 'Página de perfil con tu historial de tokens.' },
        ],
      },
    },
  },
];
