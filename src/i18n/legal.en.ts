/**
 * Legal pages in English. Translation of src/i18n/legal.ts: the French version is authoritative.
 * Any change of substance goes into legal.ts first, then here.
 */
import type { LegalDocument, LegalTexts } from './legal'

const terms: LegalDocument = {
  title: 'Terms of use',
  intro:
    'These terms explain how to use CRM Freelance, a CRM created and offered by Space Academy. By signing in, you accept them.',
  sections: [
    {
      title: '1. Who provides the CRM',
      content: [
        'CRM Freelance is created and published by The Space Academy, a brand operated by ETIKKS LAB SARL (RNE 1692156A), No. 2, rue Julnar, cité El Mhiri, L’Aouina, 2045 La Marsa, Tunis.',
      ],
    },
    {
      title: '2. What it is for',
      content: [
        'The CRM helps you follow up on your contacts, opportunities and follow-ups.',
        'The amounts, goals and daily rates shown are guidelines calculated from what you enter. The CRM does not replace accounting, invoicing or advice from a professional.',
      ],
    },
    {
      title: '3. Access and account',
      content: [
        'The CRM is reserved for participants in the Space Academy Sales course. You sign in with your Space account.',
        'Your account is personal: do not share it, and keep your Space password secret. Let us know if you think someone else is using it.',
      ],
    },
    {
      title: '4. If you lose access to the course',
      content: [
        'The CRM is a tool provided with the course. If you lose access to the Sales course, you also lose access to the CRM.',
        'You will then no longer be able to view or export what you entered: contacts, opportunities, notes, interactions and message templates. Remember to export your contacts beforehand, while you still have access to the CRM.',
        'You keep the rights the law gives you over your personal data, such as asking for a copy or for its deletion. Write to hello@thespace.academy.',
      ],
    },
    {
      title: '5. Price',
      content: [
        'The CRM is free. If this were to change, we would tell you beforehand, and nothing would be charged without your consent.',
      ],
    },
    {
      title: '6. What you agree to do',
      content: [
        [
          'Only save contacts you are allowed to use, and inform them when the law requires it.',
          'Do not save sensitive data: health, religion, political opinions, bank details, passwords.',
          'Do not send unsolicited bulk messages to the contacts in the CRM.',
          'Do not try to access another user’s data or to disrupt the service.',
        ],
      ],
    },
    {
      title: '7. Your data',
      content: [
        'The contacts, opportunities, notes and messages you enter remain yours. We host them to run the CRM, nothing more.',
        'As long as you have access to the CRM, you can download your contact list (CSV) from the Contacts screen. The privacy policy explains how your data is processed.',
      ],
    },
    {
      title: '8. Availability',
      content: [
        'We do our best to keep the CRM running, but we do not guarantee that it will be available without interruption or errors. Export your important contacts regularly.',
        'We may change the CRM or shut it down. In that case, we will notify you by email in advance so that you can retrieve your data.',
      ],
    },
    {
      title: '9. Liability',
      content: [
        'You are responsible for what you enter and for the messages you send. To the extent permitted by law, we are not liable for any loss of revenue, clients or data related to the use of the CRM.',
      ],
    },
    {
      title: '10. Suspension and deletion',
      content: [
        'We may suspend an account that does not comply with these terms. You can ask for yours to be deleted at any time by writing to hello@thespace.academy.',
      ],
    },
    {
      title: '11. Ownership',
      content: [
        'The CRM code is published under the MIT open source license. The Space Academy name and logo remain the property of their owner.',
      ],
    },
    {
      title: '12. Changes',
      content: [
        'We may update these terms. The date at the top of the page shows the latest version; if there is an important change, we will let you know.',
      ],
    },
    {
      title: '13. Governing law',
      content: [
        'These terms are governed by Tunisian law. In the event of a dispute, we first seek an amicable solution. If no agreement is reached within 30 days, the dispute will be brought before the competent courts of Tunis.',
      ],
    },
  ],
}

const privacy: LegalDocument = {
  title: 'Privacy policy',
  intro:
    'This page explains what data CRM Freelance saves, why, where it is stored and how to exercise your rights.',
  sections: [
    {
      title: '1. Who is responsible',
      content: [
        'The Space Academy, a brand operated by ETIKKS LAB SARL (RNE 1692156A), No. 2, rue Julnar, cité El Mhiri, L’Aouina, 2045 La Marsa, Tunis, is responsible for your account data.',
        'For the contacts you save (your prospects and clients), you decide what to note and why: you are responsible for them. We host them on your behalf.',
      ],
    },
    {
      title: '2. The data saved',
      content: [
        [
          'Your account: email, first name, Space account ID, settings (language, currency, follow-up delay, goal, expenses).',
          'What you enter: contacts (name, company, phone, email, source, notes), opportunities, amounts, interactions, follow-ups and message templates.',
          'Technical sign-in data: date, IP address and browser type.',
        ],
        'When you sign in, the CRM only uses four pieces of information from your thespace.academy account: your ID, your email, your first name (or display name), and whether you have access to a Sales course. Your Space password is never sent to the CRM.',
      ],
    },
    {
      title: '3. Why we use it',
      content: [
        [
          'To sign you in and check that you have access to the Sales course.',
          'To run the CRM: show your contacts, opportunities and follow-ups.',
          'To keep the service secure and fix problems.',
          'To answer your requests.',
        ],
        'We do not sell your data and we do not use your contacts for our own prospecting. The CRM shows no advertising and uses no audience measurement tool.',
      ],
    },
    {
      title: '4. Who can see it',
      content: [
        'Other CRM users have no access to your data: each account only sees its own.',
        'The Space Academy staff who administer the database can technically access it. They only do so for maintenance, security or at your request.',
        'Two technical providers run the CRM:',
        [
          'Supabase: database and sign-in. The database is stored in Ireland (European Union).',
          'Vercel: hosting of the application. Your contacts are not stored there, but technical data such as your IP address is processed there, including outside Europe.',
        ],
      ],
    },
    {
      title: '5. WhatsApp, email and phone',
      content: [
        'When you click WhatsApp, Email or Call, the CRM opens your application with the number, the address and the prepared message. It sends nothing on your behalf and does not read your conversations. Sending then follows the rules of the application you use.',
        'Connection to Claude (optional): if you connect Claude, Anthropic’s assistant, to your CRM, Claude reads the data you ask it about (contacts, pipeline, follow-ups, dashboard) to answer you. That data is then processed by Anthropic under its own terms. If you ask it to, Claude can also add contacts, log your exchanges and move an opportunity to another stage; it cannot delete anything or change your settings. You can cut this access at any time in Settings → Connection to Claude.',
      ],
    },
    {
      title: '6. How long we keep it',
      content: [
        'Your data is kept as long as your account exists. When you delete a contact or an opportunity, the item is erased from the database.',
        'If you lose access to the Sales course, you can no longer open your account, but it is not deleted automatically. You can ask for its deletion at any time.',
        'When you ask for your account to be deleted, we erase the account and everything in it within 30 days. Technical backup copies may remain for a limited time.',
      ],
    },
    {
      title: '7. What is kept on your device',
      content: [
        'The CRM uses no advertising cookies. It keeps in your browser what it needs to work: your session, your theme and language choice, whether the daily reminder is on, and the application files. Signing out clears the session.',
        'The sign-in page of the thespace.academy website has its own cookies, described in the website’s privacy policy.',
      ],
    },
    {
      title: '8. Your rights',
      content: [
        'Under Organic Law No. 2004-63 of 27 July 2004 on the protection of personal data, you can at any time:',
        [
          'access the personal data that concerns you and ask for a copy;',
          'have it corrected or completed;',
          'object to its use;',
          'ask for its deletion.',
        ],
        'These rights remain valid even if you no longer have access to the CRM. Write to hello@thespace.academy: we answer within 30 days. You can also contact the National Authority for the Protection of Personal Data (INPDP). If you or your contacts live in the European Union, the GDPR may also apply.',
        'If a person saved in your CRM asks you to access or delete their data, it is up to you to answer them. We can help you if needed.',
      ],
    },
    {
      title: '9. Security',
      content: [
        'Exchanges with the CRM go through an encrypted connection (HTTPS) and the database checks on every request that you only access your own data. As no service is completely secure, do not save passwords or sensitive data in your notes.',
      ],
    },
    {
      title: '10. Changes',
      content: [
        'We may update this page. The date at the top shows the latest version; if there is an important change, we will let you know.',
      ],
    },
  ],
}

const notice: LegalDocument = {
  title: 'Legal notice',
  intro: 'CRM Freelance is created and offered by Space Academy.',
  sections: [
    {
      title: 'Publisher',
      content: [
        'The Space Academy, a brand operated by ETIKKS LAB, a limited liability company (SARL) with a capital of 1,000 DT, registered in the National Business Register under the unique identifier 1692156A.',
        'Registered office: No. 2, rue Julnar, cité El Mhiri, L’Aouina, 2045 La Marsa, Tunis.',
        'Email: hello@thespace.academy · Phone and WhatsApp: +216 28 138 281.',
      ],
    },
    {
      title: 'Hosting',
      content: [
        [
          'Application: Vercel Inc., United States (vercel.com).',
          'Database: Supabase (supabase.com), data stored in Ireland.',
        ],
      ],
    },
    {
      title: 'Intellectual property',
      content: [
        'The CRM Freelance code is published under the MIT open source license, © 2026 Space Academy. The Space Academy name and logo remain the property of their owner.',
      ],
    },
    {
      title: 'Personal data',
      content: ['The privacy policy explains how your data is processed.'],
    },
  ],
}

export const legalEn: LegalTexts = {
  updatedAt: 'Last updated: December 17, 2026',
  back: 'Back to the CRM',
  navigation: 'Legal information',
  question: 'A question?',
  contactEmail: 'hello@thespace.academy',
  acceptTerms: 'By signing in, you accept the terms of use.',
  translationNotice:
    'This page is a translation provided for convenience. Only the French version is legally binding.',
  terms,
  privacy,
  notice,
}
