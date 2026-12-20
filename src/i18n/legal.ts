/**
 * Pages légales (réunies dans `fr.legal`). Un paragraphe = une chaîne, une liste = un tableau.
 * Identité et contact : repris des pages légales de thespace.academy.
 * À faire relire par un juriste à chaque changement de fond, puis mettre `updatedAt` à jour.
 */
export type LegalSection = { title: string; content: readonly (string | readonly string[])[] }
export type LegalDocument = { title: string; intro: string; sections: readonly LegalSection[] }
export type LegalTexts = {
  updatedAt: string
  back: string
  navigation: string
  question: string
  contactEmail: string
  acceptTerms: string
  /** Traductions seulement : rappelle que la version française fait foi. */
  translationNotice: string | null
  terms: LegalDocument
  privacy: LegalDocument
  notice: LegalDocument
}

const terms: LegalDocument = {
  title: 'Conditions d’utilisation',
  intro:
    'Ces conditions expliquent comment utiliser CRM Freelance, un CRM créé et offert par Space Academy. En te connectant, tu les acceptes.',
  sections: [
    {
      title: '1. Qui propose le CRM',
      content: [
        'CRM Freelance est créé et édité par The Space Academy, marque exploitée par ETIKKS LAB SARL (RNE 1692156A), n° 2, rue Julnar, cité El Mhiri, L’Aouina, 2045 La Marsa, Tunis.',
      ],
    },
    {
      title: '2. À quoi il sert',
      content: [
        'Le CRM t’aide à suivre tes contacts, tes opportunités et tes relances.',
        'Les montants, objectifs et taux journaliers affichés sont des repères calculés à partir de ce que tu saisis. Le CRM ne remplace ni une comptabilité, ni une facturation, ni le conseil d’un professionnel.',
      ],
    },
    {
      title: '3. Accès et compte',
      content: [
        'Le CRM est réservé aux participants du cours Sales de Space Academy. Tu te connectes avec ton compte Space.',
        'Ton compte est personnel : ne le partage pas, et garde ton mot de passe Space secret. Préviens-nous si tu penses que quelqu’un d’autre l’utilise.',
      ],
    },
    {
      title: '4. Si tu perds l’accès au cours',
      content: [
        'Le CRM est un outil fourni avec la formation. Si tu perds l’accès au cours Sales, tu perds aussi l’accès au CRM.',
        'Tu ne pourras alors plus consulter ni exporter ce que tu y as saisi : contacts, opportunités, notes, échanges et modèles de messages. Pense à exporter tes contacts avant, tant que tu as accès au CRM.',
        'Tu gardes les droits prévus par la loi sur les données personnelles qui te concernent, comme en demander une copie ou la suppression. Écris à hello@thespace.academy.',
      ],
    },
    {
      title: '5. Prix',
      content: [
        'Le CRM est gratuit. Si cela devait changer, nous te préviendrions avant, et rien ne te serait facturé sans ton accord.',
      ],
    },
    {
      title: '6. Ce que tu t’engages à faire',
      content: [
        [
          'Enregistrer uniquement des contacts que tu as le droit d’utiliser, et les informer quand la loi le demande.',
          'Ne pas enregistrer de données sensibles : santé, religion, opinions politiques, données bancaires, mots de passe.',
          'Ne pas envoyer de messages non sollicités en masse à partir des contacts du CRM.',
          'Ne pas chercher à accéder aux données d’un autre utilisateur, ni à perturber le service.',
        ],
      ],
    },
    {
      title: '7. Tes données',
      content: [
        'Les contacts, opportunités, notes et messages que tu saisis restent à toi. Nous les hébergeons pour faire fonctionner le CRM, rien de plus.',
        'Tant que tu as accès au CRM, tu peux télécharger la liste de tes contacts (CSV) depuis l’écran Contacts. La politique de confidentialité explique comment tes données sont traitées.',
      ],
    },
    {
      title: '8. Disponibilité',
      content: [
        'Nous faisons de notre mieux pour que le CRM fonctionne, mais nous ne garantissons pas qu’il soit disponible sans interruption ni sans erreur. Exporte régulièrement tes contacts importants.',
        'Nous pouvons faire évoluer le CRM ou l’arrêter. Dans ce cas, nous te prévenons à l’avance par email pour que tu puisses récupérer tes données.',
      ],
    },
    {
      title: '9. Responsabilité',
      content: [
        'Tu es responsable de ce que tu saisis et des messages que tu envoies. Dans les limites prévues par la loi, nous ne sommes pas responsables d’une perte de chiffre d’affaires, de clients ou de données liée à l’utilisation du CRM.',
      ],
    },
    {
      title: '10. Suspension et suppression',
      content: [
        'Nous pouvons suspendre un compte qui ne respecte pas ces conditions. Tu peux demander la suppression du tien à tout moment, en écrivant à hello@thespace.academy.',
      ],
    },
    {
      title: '11. Propriété',
      content: [
        'Le code du CRM est publié sous licence open source MIT. Le nom et le logo de Space Academy restent la propriété de leur titulaire.',
      ],
    },
    {
      title: '12. Modifications',
      content: [
        'Nous pouvons mettre ces conditions à jour. La date en haut de la page indique la dernière version ; en cas de changement important, nous t’en informons.',
      ],
    },
    {
      title: '13. Droit applicable',
      content: [
        'Ces conditions sont soumises au droit tunisien. En cas de litige, nous cherchons d’abord une solution à l’amiable. Si aucun accord n’est trouvé dans les 30 jours, le litige sera porté devant les tribunaux compétents de Tunis.',
      ],
    },
  ],
}

const privacy: LegalDocument = {
  title: 'Politique de confidentialité',
  intro:
    'Cette page explique quelles données CRM Freelance enregistre, pourquoi, où elles sont stockées et comment exercer tes droits.',
  sections: [
    {
      title: '1. Qui est responsable',
      content: [
        'The Space Academy, marque exploitée par ETIKKS LAB SARL (RNE 1692156A), n° 2, rue Julnar, cité El Mhiri, L’Aouina, 2045 La Marsa, Tunis, est responsable des données de ton compte.',
        'Pour les contacts que tu enregistres (tes prospects et tes clients), c’est toi qui décides quoi noter et pourquoi : tu en es responsable. Nous les hébergeons pour ton compte.',
      ],
    },
    {
      title: '2. Les données enregistrées',
      content: [
        [
          'Ton compte : email, prénom, identifiant de ton compte Space, réglages (langue, devise, délai de relance, objectif, charges).',
          'Ce que tu saisis : contacts (nom, entreprise, téléphone, email, source, notes), opportunités, montants, échanges, relances et modèles de messages.',
          'Des données techniques de connexion : date, adresse IP et type de navigateur.',
        ],
        'À la connexion, le CRM utilise seulement quatre informations de ton compte thespace.academy : ton identifiant, ton email, ton prénom (ou nom affiché), et si tu as accès à un cours Sales. Ton mot de passe Space n’est jamais transmis au CRM.',
      ],
    },
    {
      title: '3. Pourquoi nous les utilisons',
      content: [
        [
          'Te connecter et vérifier que tu as accès au cours Sales.',
          'Faire fonctionner le CRM : afficher tes contacts, tes opportunités et tes relances.',
          'Assurer la sécurité du service et corriger les problèmes.',
          'Répondre à tes demandes.',
        ],
        'Nous ne vendons pas tes données et nous n’utilisons pas tes contacts pour notre propre prospection. Le CRM n’affiche pas de publicité et n’utilise pas d’outil de mesure d’audience.',
      ],
    },
    {
      title: '4. Qui peut les voir',
      content: [
        'Les autres utilisateurs du CRM n’ont pas accès à tes données : chaque compte ne voit que les siennes.',
        'Les personnes de Space Academy qui administrent la base peuvent techniquement y accéder. Elles ne le font que pour la maintenance, la sécurité ou à ta demande.',
        'Deux prestataires techniques font fonctionner le CRM :',
        [
          'Supabase : base de données et connexion. La base est stockée en Irlande (Union européenne).',
          'Vercel : hébergement de l’application. Tes contacts n’y sont pas stockés, mais des données techniques comme ton adresse IP y sont traitées, y compris hors d’Europe.',
        ],
      ],
    },
    {
      title: '5. WhatsApp, email et téléphone',
      content: [
        'Quand tu cliques sur WhatsApp, Email ou Appeler, le CRM ouvre ton application avec le numéro, l’adresse et le message préparé. Il n’envoie rien à ta place et ne lit pas tes conversations. L’envoi suit ensuite les règles de l’application que tu utilises.',
        'Connexion à Claude (facultative) : si tu connectes Claude, l’assistant d’Anthropic, à ton CRM, Claude lit les données que tu lui demandes (contacts, pipeline, relances, tableau de bord) pour te répondre. Ces données sont alors traitées par Anthropic selon ses propres conditions. Claude peut aussi, si tu le lui demandes, ajouter des contacts, noter tes échanges et changer une opportunité d’étape ; il ne peut rien supprimer ni changer tes réglages. Tu peux couper cet accès à tout moment dans Réglages → Connexion à Claude.',
      ],
    },
    {
      title: '6. Combien de temps nous les gardons',
      content: [
        'Tes données sont gardées tant que ton compte existe. Quand tu supprimes un contact ou une opportunité, l’élément est effacé de la base.',
        'Si tu perds l’accès au cours Sales, tu ne peux plus ouvrir ton compte, mais il n’est pas supprimé automatiquement. Tu peux demander sa suppression à tout moment.',
        'Quand tu demandes la suppression de ton compte, nous effaçons le compte et tout ce qu’il contient sous 30 jours. Des copies techniques de sauvegarde peuvent subsister pendant une durée limitée.',
      ],
    },
    {
      title: '7. Ce qui est gardé sur ton appareil',
      content: [
        'Le CRM n’utilise pas de cookie publicitaire. Il garde dans ton navigateur ce qui est nécessaire à son fonctionnement : ta session, ton choix de thème et de langue, l’activation du rappel du jour et les fichiers de l’application. Se déconnecter efface la session.',
        'La page de connexion du site thespace.academy a ses propres cookies, décrits dans la politique de confidentialité du site.',
      ],
    },
    {
      title: '8. Tes droits',
      content: [
        'Conformément à la loi organique n° 2004-63 du 27 juillet 2004 relative à la protection des données à caractère personnel, tu peux à tout moment :',
        [
          'accéder aux données personnelles qui te concernent et en demander une copie ;',
          'les faire corriger ou compléter ;',
          't’opposer à leur utilisation ;',
          'demander leur suppression.',
        ],
        'Ces droits restent valables même si tu n’as plus accès au CRM. Écris à hello@thespace.academy : nous répondons sous 30 jours. Tu peux aussi saisir l’Instance nationale de protection des données personnelles (INPDP). Si toi ou tes contacts vivez dans l’Union européenne, le RGPD peut aussi s’appliquer.',
        'Si une personne enregistrée dans ton CRM te demande d’accéder à ses données ou de les supprimer, c’est à toi de lui répondre. Nous pouvons t’aider si besoin.',
      ],
    },
    {
      title: '9. Sécurité',
      content: [
        'Les échanges avec le CRM passent par une connexion chiffrée (HTTPS) et la base de données vérifie à chaque demande que tu n’accèdes qu’à tes propres données. Aucun service n’étant totalement sûr, n’enregistre pas de mots de passe ni de données sensibles dans tes notes.',
      ],
    },
    {
      title: '10. Modifications',
      content: [
        'Nous pouvons mettre cette page à jour. La date en haut indique la dernière version ; en cas de changement important, nous t’en informons.',
      ],
    },
  ],
}

const notice: LegalDocument = {
  title: 'Mentions légales',
  intro: 'CRM Freelance est créé et offert par Space Academy.',
  sections: [
    {
      title: 'Éditeur',
      content: [
        'The Space Academy, marque exploitée par ETIKKS LAB, société à responsabilité limitée (SARL) au capital de 1 000 DT, inscrite au Registre national des entreprises sous l’identifiant unique 1692156A.',
        'Siège social : n° 2, rue Julnar, cité El Mhiri, L’Aouina, 2045 La Marsa, Tunis.',
        'Email : hello@thespace.academy · Téléphone et WhatsApp : +216 28 138 281.',
      ],
    },
    {
      title: 'Hébergement',
      content: [
        [
          'Application : Vercel Inc., États-Unis (vercel.com).',
          'Base de données : Supabase (supabase.com), données stockées en Irlande.',
        ],
      ],
    },
    {
      title: 'Propriété intellectuelle',
      content: [
        'Le code de CRM Freelance est publié sous licence open source MIT, © 2026 Space Academy. Le nom et le logo de Space Academy restent la propriété de leur titulaire.',
      ],
    },
    {
      title: 'Données personnelles',
      content: ['La politique de confidentialité explique comment tes données sont traitées.'],
    },
  ],
}

export const legal: LegalTexts = {
  updatedAt: 'Dernière mise à jour : 17 décembre 2026',
  back: 'Retour au CRM',
  navigation: 'Informations légales',
  question: 'Une question ?',
  contactEmail: 'hello@thespace.academy',
  acceptTerms: 'En te connectant, tu acceptes les conditions d’utilisation.',
  translationNotice: null,
  terms,
  privacy,
  notice,
}
