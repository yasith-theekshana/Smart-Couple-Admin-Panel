import { ArrowDown, CalendarDays, CheckSquare, Download, ShoppingBasket, Smartphone, Wallet } from 'lucide-react';
import { LanguageSelect, useLocale } from '@/locales';

const apkUrl =
  'https://pub-3e20f5bc016549e7903a9ea4744a9ac6.r2.dev/SmartCouple_Mobile_App_1.0.0.apk';

const features = [
  {
    icon: CheckSquare,
    en: ['Shared tasks', 'Keep track of what needs doing and see what your partner has already checked off.'],
    fr: ['Tâches partagées', 'Suivez les tâches à faire et voyez ce que votre partenaire a déjà coché.'],
  },
  {
    icon: ShoppingBasket,
    en: ['Shopping lists', 'Add what you need as you think of it, then take your shared list to the store.'],
    fr: ['Listes de courses', 'Ajoutez les produits au fil de la journée et retrouvez la liste commune en magasin.'],
  },
  {
    icon: CalendarDays,
    en: ['Shared calendar', 'Keep appointments, plans and important dates in the same calendar.'],
    fr: ['Calendrier partagé', 'Retrouvez vos rendez-vous, sorties et dates importantes dans le même calendrier.'],
  },
  {
    icon: Wallet,
    en: ['Expense tracking', 'Record everyday expenses so you both have a clear view of shared spending.'],
    fr: ['Suivi des dépenses', 'Notez les dépenses du quotidien pour suivre votre budget commun à deux.'],
  },
];

const copy = {
  en: {
    headline: 'Make everyday life easier together.',
    intro: 'SmartCouple brings your tasks, shopping, calendar and expenses into one Android app for two.',
    features: 'Features',
    featureTitle: 'A shared place for everyday plans',
    download: 'Download',
    downloadTitle: 'Get SmartCouple for Android',
    install: 'Installation instructions',
    steps: [
      'On your Android phone, tap Download Android APK.',
      'Open Downloads and tap the SmartCouple APK file.',
      'If Android asks for permission, tap Settings and enable “Allow from this source” only if you trust the download. Then go back.',
      'Tap Install, then Open. If you changed the permission, turn it off again in Settings.',
    ],
    apk: 'Download Android APK',
    faqTitle: 'Frequently asked questions',
    faq: [
      ['How do I install the APK?', 'Open the downloaded file on your Android phone. If Android asks for permission, allow installation from the app you used to open the file and follow the prompts.'],
      ['How do we use SmartCouple together?', 'Install SmartCouple on both phones, create your accounts and connect to the same couple workspace in the app.'],
      ['How do I install an update?', 'Download the latest APK from this page and open it on the same phone. Android will prompt you to update your existing installation.'],
    ],
    admin: 'Admin panel',
    privacy: 'Privacy policy',
    terms: 'Terms of use',
    navigation: 'Main navigation',
    skip: 'Skip to content',
  },
  fr: {
    headline: 'Simplifiez votre quotidien à deux.',
    intro: 'SmartCouple réunit vos tâches, vos courses, votre calendrier et vos dépenses dans une application Android pour deux.',
    features: 'Fonctionnalités',
    featureTitle: 'Un espace commun pour le quotidien',
    download: 'Télécharger',
    downloadTitle: 'Installez SmartCouple sur Android',
    install: 'Instructions d’installation',
    steps: [
      'Sur votre téléphone Android, appuyez sur Télécharger l’APK Android.',
      'Dans Téléchargements, ouvrez le fichier APK de SmartCouple.',
      'Si Android demande une autorisation, ouvrez les paramètres et activez « Autoriser cette source » uniquement si vous faites confiance au téléchargement. Revenez ensuite en arrière.',
      'Appuyez sur Installer, puis sur Ouvrir. Si vous avez activé cette autorisation, désactivez-la ensuite dans les paramètres.',
    ],
    apk: 'Télécharger l’APK Android',
    faqTitle: 'Questions fréquentes',
    faq: [
      ['Comment installer le fichier APK ?', 'Ouvrez le fichier téléchargé sur votre téléphone Android. Si Android le demande, autorisez l’installation depuis l’application utilisée pour ouvrir le fichier, puis suivez les instructions.'],
      ['Comment utiliser SmartCouple à deux ?', 'Installez SmartCouple sur vos deux téléphones, créez vos comptes et rejoignez le même espace de couple dans l’application.'],
      ['Comment installer une mise à jour ?', 'Téléchargez le dernier APK depuis cette page et ouvrez-le sur le même téléphone. Android vous proposera de mettre à jour votre installation.'],
    ],
    admin: 'Administration',
    privacy: 'Politique de confidentialité',
    terms: 'Conditions d’utilisation',
    navigation: 'Navigation principale',
    skip: 'Aller au contenu',
  },
};

export function PublicAppPage() {
  const { lang } = useLocale();
  const text = copy[lang];

  return (
    <div className="public-app" id="top">
      <a className="skip" href="#app-content">{text.skip}</a>
      <header className="public-app-header">
        <a className="public-app-brand" href="#top">
          <img src="/assets/smartcouple-icon.png" alt="" width="34" height="34" />
          SmartCouple
        </a>
        <nav aria-label={text.navigation}>
          <a href="#features">{text.features}</a>
          <a href={apkUrl} download>{text.download}</a>
          <a href="#faq">FAQ</a>
        </nav>
        <LanguageSelect />
      </header>

      <main id="app-content" className="public-app-main" tabIndex={-1}>
        <section className="public-app-hero" aria-labelledby="public-app-title">
          <div className="public-app-intro">
            <h1 id="public-app-title">{text.headline}</h1>
            <p>{text.intro}</p>
            <a className="button public-app-cta" href={apkUrl} download>
              {text.download} <Download size={17} aria-hidden="true" />
            </a>
            <a className="install-link" href="#download">
              {text.install} <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
          <div className="public-app-art" aria-hidden="true">
            <img className="public-app-photo" src="/assets/couple.jpg" alt="" width="200" height="300" />
            <img className="public-app-icon" src="/assets/smartcouple-icon.png" alt="" width="88" height="88" />
          </div>
        </section>

        <section className="public-app-section" id="features" aria-labelledby="app-features-title">
          <h2 id="app-features-title">{text.featureTitle}</h2>
          <ul className="public-app-features">
            {features.map((feature) => {
              const { icon: Icon } = feature;
              const [title, description] = feature[lang];
              return (
                <li key={feature.en[0]}>
                  <span className="public-app-feature-icon"><Icon size={22} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="public-app-download" id="download" aria-labelledby="app-download-title">
          <div>
            <Smartphone size={26} aria-hidden="true" />
            <h2 id="app-download-title">{text.downloadTitle}</h2>
            <ol className="install-steps" aria-label={text.install}>
              {text.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </div>
          <div className="public-app-release">
            <a className="button public-app-cta" href={apkUrl} download>
              <Download size={19} aria-hidden="true" />
              {text.apk}
            </a>
            <span>Version 1.0.0</span>
          </div>
        </section>

        <section className="public-app-section public-app-faq" id="faq" aria-labelledby="app-faq-title">
          <h2 id="app-faq-title">{text.faqTitle}</h2>
          <div>
            {text.faq.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="public-app-footer">
        <strong>SmartCouple</strong>
        <div>
          <a href="/legal/privacy">{text.privacy}</a>
          <a href="/legal/terms">{text.terms}</a>
          <a href="/admin">{text.admin}</a>
        </div>
      </footer>
    </div>
  );
}
