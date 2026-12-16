/**
 * Tous les textes de l'interface. Tutoiement, ton simple et chaleureux.
 * Les clés sont en anglais, les valeurs en français.
 */
export const fr = {
  app: {
    name: 'CRM Freelance',
    offeredBy: 'Offert par Space Academy · open source',
  },
  common: {
    save: 'Enregistrer',
    saving: 'Enregistrement…',
    cancel: 'Annuler',
    close: 'Fermer',
    comingSoon: 'Bientôt disponible',
    comingSoonHint: 'Cet écran arrive dans une prochaine mise à jour.',
    loading: 'Chargement…',
    skipToContent: 'Aller au contenu',
  },
  nav: {
    sectionFollowUp: 'Suivi',
    sectionSteering: 'Pilotage',
    today: 'Aujourd’hui',
    pipeline: 'Pipeline',
    contacts: 'Contacts',
    dashboard: 'Tableau de bord',
    templates: 'Modèles',
    settings: 'Réglages',
    mainNavigation: 'Navigation principale',
    account: 'Mon compte',
    add: 'Ajouter',
    addTitle: 'Ajouter',
    addSubtitle: 'Que veux-tu créer ?',
    newContact: 'Nouveau contact',
    newOpportunity: 'Nouvelle opportunité',
  },
  pages: {
    login: { title: 'Connexion', subtitle: 'Retrouve tes clients, ton pipeline et tes relances.' },
    signup: { title: 'Créer un compte', subtitle: 'Gratuit, prêt en une minute.' },
    checkEmail: {
      title: 'Vérifie ta boîte mail',
      subtitle: 'On t’a envoyé un lien pour confirmer ton adresse.',
    },
    forgotPassword: {
      title: 'Mot de passe oublié',
      subtitle: 'Indique ton email, on t’envoie un lien pour en choisir un nouveau.',
    },
    resetPassword: {
      title: 'Nouveau mot de passe',
      subtitle: 'Choisis un nouveau mot de passe pour ton compte.',
    },
    today: { title: 'Aujourd’hui', subtitle: 'Tes relances du jour, en un coup d’œil.' },
    pipeline: { title: 'Pipeline', subtitle: 'Tes opportunités, étape par étape.' },
    contacts: { title: 'Contacts', subtitle: 'Tes prospects et tes clients.' },
    contactDetail: { title: 'Fiche contact' },
    opportunityDetail: { title: 'Fiche opportunité' },
    settings: { title: 'Réglages', subtitle: 'Ton profil et tes préférences.' },
    notFound: {
      title: 'Page introuvable',
      subtitle: 'Cette page n’existe pas ou a été déplacée.',
      backHome: 'Revenir à Aujourd’hui',
    },
  },
  theme: {
    label: 'Thème',
    light: 'Clair',
    dark: 'Sombre',
    system: 'Système',
  },
} as const

export type Messages = typeof fr
