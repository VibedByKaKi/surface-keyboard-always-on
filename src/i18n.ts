// Strings ported from SurfaceBacklightPit (Localization.cs / MainWindow.cs). Keyed by English text; order: de, fr, es, hi.
export const LANGUAGES = [
  { code: 'de', name: 'Deutsch' }, { code: 'en', name: 'English' }, { code: 'fr', name: 'Français' },
  { code: 'es', name: 'Español' }, { code: 'hi', name: 'हिन्दी' },
];
export const LANGUAGE_CODES = LANGUAGES.map(l => l.code);

const TEXT: Record<string, [string, string, string, string]> = {
  'Enable backlight control': ['Beleuchtungssteuerung aktivieren', 'Activer la gestion du rétroéclairage', 'Activar el control de retroiluminación', 'बैकलाइट नियंत्रण चालू करें'],
  'Plugged in': ['Netzbetrieb', 'Sur secteur', 'Con corriente', 'बिजली से जुड़ा'],
  'On battery': ['Akkubetrieb', 'Sur batterie', 'Con batería', 'बैटरी पर'],
  'Low battery profile': ['Profil bei niedrigem Akkustand', 'Profil batterie faible', 'Perfil de batería baja', 'कम बैटरी प्रोफ़ाइल'],
  'Battery at or below': ['Akkustand bei oder unter', 'Batterie à ou sous', 'Batería igual o inferior a', 'बैटरी इस स्तर पर या कम'],
  'Low battery duration': ['Leuchtdauer bei niedrigem Akku', 'Durée sur batterie faible', 'Duración con batería baja', 'कम बैटरी पर अवधि'],
  'Use system energy saver': ['Energiesparmodus des Systems berücksichtigen', 'Utiliser l’économiseur d’énergie du système', 'Usar el ahorro de energía del sistema', 'सिस्टम ऊर्जा बचत मोड का उपयोग करें'],
  'Energy saver duration': ['Leuchtdauer im Energiesparmodus', 'Durée en économie d’énergie', 'Duración en ahorro de energía', 'ऊर्जा बचत में अवधि'],
  'System energy saver': ['Energiesparmodus des Systems', 'Économiseur d’énergie du système', 'Ahorro de energía del sistema', 'सिस्टम ऊर्जा बचत मोड'],
  'Low battery': ['Niedriger Akkustand', 'Batterie faible', 'Batería baja', 'कम बैटरी'],
  'Active profile: ': ['Aktives Profil: ', 'Profil actif : ', 'Perfil activo: ', 'सक्रिय प्रोफ़ाइल: '],
  'Control off · profile when enabled: ': ['Steuerung aus · Profil bei Aktivierung: ', 'Gestion désactivée · profil à l’activation : ', 'Control desactivado · perfil al activar: ', 'नियंत्रण बंद · चालू करने पर प्रोफ़ाइल: '],
  'System energy saver: ': ['Energiesparmodus des Systems: ', 'Économiseur d’énergie du système : ', 'Ahorro de energía del sistema: ', 'सिस्टम ऊर्जा बचत मोड: '],
  'not used': ['nicht berücksichtigt', 'non utilisé', 'no utilizado', 'उपयोग नहीं'],
  'active': ['aktiv', 'actif', 'activo', 'सक्रिय'],
  'inactive': ['inaktiv', 'inactif', 'inactivo', 'निष्क्रिय'],
  'status unknown · battery threshold still applies': ['Status unbekannt · Akkugrenze bleibt maßgeblich', 'état inconnu · le seuil de batterie reste applicable', 'estado desconocido · se mantiene el umbral de batería', 'स्थिति अज्ञात · बैटरी सीमा अभी भी लागू है'],
  'Appearance': ['Darstellung', 'Apparence', 'Apariencia', 'दिखावट'],
  'System default': ['Systemdarstellung', 'Paramètre système', 'Predeterminado del sistema', 'सिस्टम डिफ़ॉल्ट'],
  'Light': ['Hell', 'Clair', 'Claro', 'हल्का'],
  'Dark': ['Dunkel', 'Sombre', 'Oscuro', 'गहरा'],
  'Language': ['Sprache', 'Langue', 'Idioma', 'भाषा'],
  'Start at login (tray)': ['Beim Anmelden starten (Infobereich)', 'Démarrer à la connexion (zone de notification)', 'Iniciar al iniciar sesión (área de notificación)', 'लॉगिन पर शुरू करें (ट्रे)'],
  'Times are approximate. Low battery profile applies only on battery. The light test ends after 60 s or via the button.': ['Zeiten sind ungefähr. Das Niedrigakku-Profil gilt nur im Akkubetrieb. Der Lichttest endet nach 60 s oder per Schaltfläche.', 'Durées approximatives. Le profil de batterie faible s’applique uniquement sur batterie. Le test s’arrête après 60 s ou via le bouton.', 'Tiempos aproximados. El perfil de batería baja solo se aplica con batería. La prueba termina tras 60 s o con el botón.', 'समय अनुमानित हैं। कम बैटरी प्रोफ़ाइल केवल बैटरी पर लागू है। लाइट परीक्षण 60 सेकंड में या बटन से समाप्त होगा।'],
  'Find device': ['Gerät suchen', 'Rechercher le périphérique', 'Buscar dispositivo', 'डिवाइस खोजें'],
  'Hide': ['Minimieren', 'Masquer', 'Ocultar', 'छिपाएँ'],
  'Open': ['Öffnen', 'Ouvrir', 'Abrir', 'खोलें'],
  'Exit': ['Beenden', 'Quitter', 'Salir', 'बंद करें'],
  'System default (timeout)': ['Systemstandard', 'Paramètre système', 'Predeterminado del sistema', 'सिस्टम डिफ़ॉल्ट'],
  'Always on': ['Dauerhaft an', 'Toujours allumé', 'Siempre encendida', 'हमेशा चालू'],
  'Ready · find device manually': ['Bereit · Gerätesuche manuell starten', 'Prêt · lancer la recherche manuellement', 'Listo · buscar dispositivo manualmente', 'तैयार · डिवाइस मैन्युअल रूप से खोजें'],
  'Pause': ['Pausieren', 'Suspendre', 'Pausar', 'रोकें'],
  'Enable': ['Aktivieren', 'Activer', 'Activar', 'चालू करें'],
  'Type Cover detected · light command OK': ['Type Cover erkannt · Lichtbefehl OK', 'Type Cover détecté · commande OK', 'Type Cover detectado · comando OK', 'Type Cover मिला · लाइट कमांड सफल'],
  'Compatible Type Cover detected (045E:09C0)': ['Kompatibles Type Cover erkannt (045E:09C0)', 'Type Cover compatible détecté (045E:09C0)', 'Type Cover compatible detectado (045E:09C0)', 'संगत Type Cover मिला (045E:09C0)'],
  'No light command: ': ['Kein Lichtbefehl: ', 'Aucune commande : ', 'Sin comando de luz: ', 'लाइट कमांड नहीं भेजा: '],
  'Stop light test': ['Lichttest beenden', 'Arrêter le test', 'Detener prueba', 'लाइट परीक्षण रोकें'],
  'Start light test': ['Lichttest starten', 'Démarrer le test', 'Iniciar prueba', 'लाइट परीक्षण शुरू करें'],
  'Light test ended · normal operation': ['Lichttest beendet · Normalbetrieb', 'Test terminé · fonctionnement normal', 'Prueba finalizada · modo normal', 'परीक्षण समाप्त · सामान्य मोड'],
  'Power: unknown (battery profile)': ['Stromquelle: unbekannt (Akkuprofil)', 'Alimentation : inconnue (profil batterie)', 'Alimentación: desconocida (perfil batería)', 'पावर: अज्ञात (बैटरी प्रोफ़ाइल)'],
  'Power: plugged in': ['Stromquelle: Netzbetrieb', 'Alimentation : secteur', 'Alimentación: corriente', 'पावर: बिजली से जुड़ा'],
  'Power: battery': ['Stromquelle: Akku', 'Alimentation : batterie', 'Alimentación: batería', 'पावर: बैटरी'],
  'Unsupported platform': ['Nicht unterstützte Plattform', 'Plateforme non prise en charge', 'Plataforma no compatible', 'असमर्थित प्लेटफ़ॉर्म'],
};

const ORDER = ['de', 'fr', 'es', 'hi'];

export function t(lang: string, en: string): string {
  const i = ORDER.indexOf(lang);
  return i >= 0 ? (TEXT[en]?.[i] ?? en) : en;
}
