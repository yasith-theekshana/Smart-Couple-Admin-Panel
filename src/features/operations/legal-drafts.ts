const privacy = {
  title_fr: 'Politique de confidentialité',
  title_en: 'Privacy policy',
  body_fr: `## Données et finalités
SmartCouple utilise l’adresse e-mail, les informations de connexion et la langue préférée pour gérer les comptes et l’accès. Un espace de couple peut contenir des informations partagées par ses membres, notamment des enregistrements financiers saisis par les utilisateurs, des listes de courses, des tâches et des événements du calendrier. Les utilisateurs peuvent aussi fournir des images de profil ou d’espace selon les fonctionnalités disponibles.

## Partage et hébergement
Les données de l’espace sont utilisées pour fournir les fonctions partagées aux membres autorisés. Les services d’authentification et de stockage utilisent Supabase. Les conditions de partage avec les prestataires et les lieux de stockage doivent être confirmés par le responsable.

## Conservation, suppression et droits
Les durées de conservation et la procédure applicable à la suppression d’un compte restent à confirmer avant publication. Contactez le support pour demander l’accès, la correction ou la suppression de vos données et pour toute question de confidentialité.

## Contact
[Adresse e-mail et identité du responsable à compléter avant publication.]`,
  body_en: `## Information and use
SmartCouple uses email, sign-in information and language preference to manage accounts and access. A couple workspace can contain information entered by its members, including recorded finances, shopping lists, tasks and calendar entries. Users may also provide profile or workspace images where those features are available.

## Sharing and storage
Workspace data supports shared features for authorized members. Authentication and storage use Supabase. Provider sharing terms and storage locations require owner confirmation.

## Retention, account deletion and rights
Retention periods and the applicable account deletion process require confirmation before publication. Contact support to request access, correction or deletion of personal information or to ask a privacy question.

## Contact
[Add the support email and operator details before publication.]`,
};
const terms = {
  title_fr: 'Conditions d’utilisation',
  title_en: 'Terms and conditions',
  body_fr: `## Objet
SmartCouple aide les couples à organiser un espace partagé, notamment leurs tâches, courses, événements et enregistrements financiers.

## Responsabilités
Utilisez des informations de compte exactes et protégez vos identifiants. Partagez uniquement les informations que vous êtes autorisé à saisir. Respectez les autres membres et évitez tout accès abusif ou non autorisé à un espace partagé.

## Limites et mises à jour
Les enregistrements financiers sont des outils d’organisation. SmartCouple ne fournit ni services bancaires, ni conseils financiers, ni traitement de paiements. Les mises à jour Android sont proposées par fichier APK. Vérifiez la provenance du fichier avant de l’installer.

## Fin du compte et contact
[Le responsable doit confirmer les conditions de fermeture de compte et ajouter ses coordonnées avant publication.]`,
  body_en: `## Purpose
SmartCouple helps couples organize shared tasks, shopping, events and financial records.

## Responsibilities
Provide accurate account information and protect your credentials. Share only information you are authorized to enter. Respect other workspace members and avoid abusive or unauthorized access.

## Limitations and updates
Financial records are organizational tools. SmartCouple does not provide banking, financial advice or payment processing. Android updates are distributed as APK files. Verify the source before installing.

## Account termination and contact
[The operator should confirm account termination terms and add contact information before publication.]`,
};
export function legalDraft(kind: string) {
  return kind === 'terms' ? terms : privacy;
}
