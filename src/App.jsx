import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import { ADHKAR_MALIKITES, EMBEDDED_VERSES } from "./appData";
import { motion, AnimatePresence, useMotionValue, useTransform } from "framer-motion";
import {
  BookOpen, Bookmark, Activity, ArrowRight, Star, Heart,
  Timer, X, Clock, Award, Copy, CheckCircle,
  RotateCcw, ChevronLeft, ChevronRight, Play, Pause,
  Plus, Trash2, Target, TrendingUp, Calendar, Zap, Volume2
} from "lucide-react";
import LearnScreen from "./LearnScreen";
import HomeScreen from "./HomeScreen";
import SettingsSheet from "./components/SettingsSheet";
import StatsPanel from "./components/StatsPanel";
import RecognizeVerse from "./components/RecognizeVerse";
import DailyProgram from "./components/DailyProgram";
import ProgramEditor from "./components/ProgramEditor";
import { RdvFlow, RdvSetup, RdvCard, SoirFlow, SoirCard } from "./components/Rdv";
import { soirGateDue } from "./lib/rdvSoir";
import { gateDue as rdvGateDue } from "./lib/rdv";
import { getProgram, todayItems, getManualDone, setManualDone } from "./lib/program";
import { getPlay, formsMastered } from "./lib/play";
import { doneToday as cursusDoneToday, currentDay as cursusDay, progress as cursusProgress } from "./lib/cursus";
import TasbihCounter from "./components/TasbihCounter";
import AdhkarSession from "./components/AdhkarSession";
import ADHKAR_EXTRA from "./data/adhkarExtra";
import { localDayKey, logActivity, useProgress, applyArabicScale } from "./lib/progress";
import { normalizeAr } from "./lib/arabic";
import { isKahfTime } from "./lib/memorize";

// ════════════════════════════════════════════════════════════════════
// DONNÉES — 30 JUZ avec durées de lecture moyennes (minutes)
// Basé sur la pratique malikite : tartil modéré (~1 page/min)
// ════════════════════════════════════════════════════════════════════
const JUZ_DATA = Array.from({ length: 30 }, (_, i) => ({
  number: i + 1,
  name: `Juz ${i + 1}`,
  arabicName: ["الم", "سَيَقُولُ", "تِلْكَ الرُّسُلُ", "لَن تَنَالُوا", "وَالْمُحْصَنَاتُ", "لَا يُحِبُّ اللَّهُ", "وَإِذَا سَمِعُوا", "وَلَوْ أَنَّنَا", "قَالَ الْمَلأُ", "وَاعْلَمُوا", "يَعْتَذِرُونَ", "وَمَا مِن دَابَّةٍ", "وَمَا أُبَرِّئُ", "رُبَمَا", "سُبْحَانَ الَّذِي", "قَالَ أَلَمْ", "اقْتَرَبَ", "قَدْ أَفْلَحَ", "وَقَالَ الَّذِينَ", "أَمَّنْ خَلَقَ", "اتْلُ مَا أُوحِيَ", "وَمَن يَقْنُتْ", "وَمَا لِيَ", "فَمَن أَظْلَمُ", "إِلَيْهِ يُرَدُّ", "حم", "قَالَ فَمَا خَطْبُكُمْ", "قَدْ سَمِعَ اللَّهُ", "تَبَارَكَ الَّذِي", "عَمَّ"][i],
  pages: 20,
  readingMinutes: [47, 45, 48, 46, 44, 43, 45, 47, 46, 44, 43, 45, 44, 43, 46, 45, 44, 43, 42, 41, 40, 39, 38, 37, 36, 35, 30, 28, 25, 22][i],
  surahs: getSurahsForJuz(i + 1),
  encouragement: getEncouragement(i + 1),
}));

function getSurahsForJuz(juz) {
  const map = {
    1:[1,2],2:[2],3:[2,3],4:[3,4],5:[4,5],6:[4,5,6],7:[5,6,7],8:[6,7],9:[7,8],10:[8,9],
    11:[9,10,11],12:[11,12],13:[12,13,14],14:[15,16],15:[17,18],16:[18,19,20],17:[21,22],
    18:[23,24,25],19:[25,26,27],20:[27,28,29],21:[29,30,31,32,33],22:[33,34,35,36],
    23:[36,37,38,39],24:[39,40,41],25:[41,42,43,44,45],26:[46,47,48,49,50,51],
    27:[51,52,53,54,55,56,57],28:[58,59,60,61,62,63,64,65,66],
    29:[67,68,69,70,71,72,73,74,75,76,77],30:[78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114]
  };
  return map[juz] || [];
}

function getEncouragement(juz) {
  const messages = [
    { arabic: "مَا شَاءَ اللَّهُ", fr: "Masha'Allah ! Premier Juz complété — tu as posé la première pierre de ton Khatm.", hadith: "Le Prophète ﷺ dit : « Récitez le Coran, car il intercédera pour ses compagnons au Jour du Jugement. » — Muslim", verse: "إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ", verseFr: "Ce Coran guide vers ce qui est le plus droit — Al-Isrā 9", emoji: "🌱" },
    { arabic: "بَارَكَ اللَّهُ فِيكَ", fr: "Barakallāhu fīk ! Deux Juz — tu avances sur le chemin des Ahl al-Qur'an.", hadith: "« Celui qui récite le Coran et le maîtrise sera avec les nobles anges vertueux. » — Bukhāri & Muslim", verse: "وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ", verseFr: "Nous avons facilité le Coran pour la méditation — Al-Qamar 17", emoji: "✨" },
    { arabic: "اللَّهُ أَكْبَرُ", fr: "Allāhu Akbar ! 3 Juz — Imam Mālik récitait chaque nuit avec recueillement. Tu suis ses pas.", hadith: "Imam Mālik رحمه الله : « La science la plus noble est la parole d'Allah. »", verse: "كِتَابٌ أَنزَلْنَاهُ إِلَيْكَ مُبَارَكٌ لِّيَدَّبَّرُوا آيَاتِهِ", verseFr: "Un Livre béni que Nous t'avons révélé pour qu'on médite Ses versets — Ṣād 29", emoji: "🌿" },
    { arabic: "تَبَارَكَ اللَّهُ", fr: "Tabārakallāh ! 4 Juz terminés — la régularité est l'essence du madhhab malikite.", hadith: "« L'acte le plus aimé d'Allah est celui fait régulièrement, même petit. » — Bukhāri", verse: "وَاتَّبِعُوا أَحْسَنَ مَا أُنزِلَ إِلَيْكُم مِّن رَّبِّكُمْ", verseFr: "Suivez ce qui vous a été révélé de meilleur par votre Seigneur — Az-Zumar 55", emoji: "💎" },
    { arabic: "سُبْحَانَ اللَّهِ", fr: "Subḥānallāh ! Juz 5 — tu es à 1/6 du Khatm. Continue avec confiance.", hadith: "« Chaque lettre du Coran vaut dix bonnes œuvres. » — Tirmidhī", verse: "إِنَّ الَّذِينَ يَتْلُونَ كِتَابَ اللَّهِ وَأَقَامُوا الصَّلَاةَ", verseFr: "Ceux qui récitent le Livre d'Allah… espèrent un commerce qui ne périra pas — Fāṭir 29", emoji: "⭐" },
    { arabic: "الْحَمْدُ لِلَّهِ", fr: "Al-ḥamdu lillāh ! 6 Juz — un cinquième du Coran dans ta poitrine.", hadith: "Ibn Abī Zayd al-Qayrawānī : « La récitation du Coran purifie le cœur. »", verse: "يَا أَيُّهَا النَّاسُ قَدْ جَاءَتْكُم مَّوْعِظَةٌ مِّن رَّبِّكُمْ وَشِفَاءٌ لِّمَا فِي الصُّدُورِ", verseFr: "Une exhortation et une guérison pour ce qui est dans les poitrines — Yūnus 57", emoji: "💫" },
    { arabic: "مَا شَاءَ اللَّهُ", fr: "7 Juz ! Imam Mālik récitait avec lenteur et recueillement — tu honores son héritage.", hadith: "« Récite le Coran avec tristesse, car c'est son état naturel. » — Ibn Māja", verse: "وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا", verseFr: "Récite le Coran lentement et distinctement — Al-Muzzammil 4", emoji: "🌙" },
    { arabic: "اللَّهُ وَلِيُّنَا", fr: "8 Juz — tu progresses magnifiquement. Que Allah te facilite la suite.", hadith: "« La meilleure d'entre vous est celui qui apprend le Coran et l'enseigne. » — Bukhāri", verse: "الَّذِينَ آتَيْنَاهُمُ الْكِتَابَ يَتْلُونَهُ حَقَّ تِلَاوَتِهِ", verseFr: "Ceux à qui Nous avons donné le Livre le récitent comme il se doit — Al-Baqara 121", emoji: "🌟" },
    { arabic: "بِسْمِ اللَّهِ", fr: "9 Juz ! Presque un tiers du chemin. Istiqāma — la constance est la clé !", hadith: "Imam Mālik lisait le Coran entier chaque semaine de sa vie entière.", verse: "فَاسْتَمِسْكْ بِالَّذِي أُوحِيَ إِلَيْكَ إِنَّكَ عَلَىٰ صِرَاطٍ مُّسْتَقِيمٍ", verseFr: "Tiens-toi fermement à ce qui t'est révélé — Az-Zukhruf 43", emoji: "🔥" },
    { arabic: "الْحَمْدُ لِلَّهِ", fr: "10 Juz ! Un tiers du Khatm accompli — les anges se réjouissent avec toi.", hadith: "« Allah élève les gens par ce Livre et abaisse d'autres par lui. » — Muslim", verse: "إِنَّ هَٰذَا الْقُرْآنَ يَقُصُّ عَلَىٰ بَنِي إِسْرَائِيلَ أَكْثَرَ الَّذِي هُمْ فِيهِ يَخْتَلِفُونَ", verseFr: "Ce Coran expose aux enfants d'Israël l'essentiel de leurs divergences — An-Naml 76", emoji: "🏅" },
    { arabic: "مَاشَاءَاللَّه", fr: "11 Juz — chaque page lue est une lumière sur ton visage au Jour dernier.", hadith: "« Celui dont la poitrine est vide du Coran est comme une maison en ruine. » — Tirmidhī", verse: "قُلْ لَّئِنِ اجْتَمَعَتِ الْإِنسُ وَالْجِنُّ عَلَىٰ أَن يَأْتُوا بِمِثْلِ هَٰذَا الْقُرْآنِ لَا يَأْتُونَ بِمِثْلِهِ", verseFr: "Jamais hommes et djinns réunis ne pourraient produire pareil Coran — Al-Isrā 88", emoji: "💡" },
    { arabic: "اللَّهُ أَكْبَرُ", fr: "12 Juz terminés ! 40% du chemin. Ta discipline est une forme d'ibāda.", hadith: "Ibn Abī Zayd al-Qayrawānī : « Fais du Coran ton compagnon de vie. »", verse: "وَإِذَا قُرِئَ الْقُرْآنُ فَاسْتَمِعُوا لَهُ وَأَنصِتُوا لَعَلَّكُمْ تُرْحَمُونَ", verseFr: "Quand on récite le Coran, écoutez-le et restez silencieux — Al-A'rāf 204", emoji: "🎯" },
    { arabic: "سُبْحَانَ اللَّهِ", fr: "13 Juz — presque la moitié ! Tu touches au cœur du Coran.", hadith: "« Le Coran est la corde d'Allah — accroche-toi à elle. » — Hakim", verse: "وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِّلْمُؤْمِنِينَ", verseFr: "Nous faisons descendre du Coran ce qui est guérison et miséricorde — Al-Isrā 82", emoji: "💚" },
    { arabic: "تَبَارَكَ اللَّهُ", fr: "14 Juz ! Un pas de plus vers la moitié du Khatm — waAllāhi c'est immense.", hadith: "« Récite le Coran en 7 nuits au minimum. » — Muwatta Mālik", verse: "إِنَّ الَّذِينَ يَتْلُونَ كِتَابَ اللَّهِ وَأَقَامُوا الصَّلَاةَ وَأَنفَقُوا مِمَّا رَزَقْنَاهُمْ", verseFr: "Ceux qui récitent le Livre d'Allah… espèrent un commerce impérissable — Fāṭir 29", emoji: "🌈" },
    { arabic: "الْحَمْدُ لِلَّهِ", fr: "🏆 MOITIÉ DU KHATM ! Juz 15 accompli — tu es au cœur du Coran. Ya Rabb !", hadith: "« Il n'est pas de jalousie permise sauf deux : celui à qui Allah a donné le Coran et il le récite nuit et jour. » — Bukhāri", verse: "أَفَلَا يَتَدَبَّرُونَ الْقُرْآنَ وَلَوْ كَانَ مِنْ عِندِ غَيْرِ اللَّهِ لَوَجَدُوا فِيهِ اخْتِلَافًا كَثِيرًا", verseFr: "Ne méditent-ils pas sur le Coran ? S'il venait d'un autre qu'Allah, ils y trouveraient beaucoup de contradictions — An-Nisā 82", emoji: "🏆" },
    { arabic: "مَا شَاءَ اللَّهُ", fr: "16 Juz — la seconde moitié commence. Tu es lancé(e), ne t'arrête plus !", hadith: "Imam Mālik : « Persévère, car la régularité efface toutes les lacunes. »", verse: "وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ", verseFr: "Celui qui craint Allah, Il lui trouvera une issue et le pourvoira d'où il ne s'y attend pas — At-Ṭalāq 2-3", emoji: "🚀" },
    { arabic: "اللَّهُ وَلِيُّنَا", fr: "17 Juz ! Plus qu'à moitié. Chaque page rapproche du Khatm.", hadith: "« Réciter le Coran dans la prière de nuit vaut 70 fois mieux en dehors. » — Dāraquṭnī", verse: "وَلَقَدْ ضَرَبْنَا لِلنَّاسِ فِي هَٰذَا الْقُرْآنِ مِن كُلِّ مَثَلٍ لَّعَلَّهُمْ يَتَذَكَّرُونَ", verseFr: "Nous avons proposé aux hommes dans ce Coran toutes sortes d'exemples — Az-Zumar 27", emoji: "⚡" },
    { arabic: "بَارَكَ اللَّهُ", fr: "18 Juz — 60% du Coran dans ta vie. MāshāAllāh, quelle baraka !", hadith: "Ibn Abī Zayd al-Qayrawānī recommandait de lire le Coran entier chaque mois.", verse: "سَنُرِيهِمْ آيَاتِنَا فِي الْآفَاقِ وَفِي أَنفُسِهِمْ حَتَّىٰ يَتَبَيَّنَ لَهُمْ أَنَّهُ الْحَقُّ", verseFr: "Nous leur montrerons Nos signes dans l'univers et en eux-mêmes — Fuṣṣilat 53", emoji: "🌙" },
    { arabic: "سُبْحَانَ اللَّهِ", fr: "19 Juz ! Deux tiers bientôt atteints. La fin se rapproche avec certitude.", hadith: "« Le Coran est un remède à ce qui est dans les poitrines. » — Coran 10:57", verse: "وَلَوْ أَنَّ قُرْآنًا سُيِّرَتْ بِهِ الْجِبَالُ أَوْ قُطِّعَتْ بِهِ الْأَرْضُ", verseFr: "Si un Coran pouvait déplacer des montagnes ou fendre la terre… c'est celui-ci — Ar-Ra'd 31", emoji: "🌊" },
    { arabic: "اللَّهُ أَكْبَرُ", fr: "20 Juz ! Deux tiers du Coran accomplis — les portes du Ciel s'ouvrent pour toi.", hadith: "« Lis le Coran, car il t'intercédera. » — Muslim", verse: "إِنَّ هَٰذَا لَهُوَ الْقَصَصُ الْحَقُّ ۚ وَمَا مِنْ إِلَٰهٍ إِلَّا اللَّهُ", verseFr: "Ceci est le récit vrai — il n'y a de divinité qu'Allah — Āl 'Imrān 62", emoji: "🎯" },
    { arabic: "تَبَارَكَ اللَّهُ", fr: "21 Juz — 70% du parcours. Tu fais partie des Ahl al-Qur'ān désormais.", hadith: "Imam Mālik pleurait lors de la récitation — laisse le Coran toucher ton cœur.", verse: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", verseFr: "C'est par l'invocation d'Allah que les cœurs se tranquillisent — Ar-Ra'd 28", emoji: "💎" },
    { arabic: "الْحَمْدُ لِلَّهِ", fr: "22 Juz ! Plus que 8 — l'élan de la fin est ta plus grande force.", hadith: "« Beautifie ta voix pour le Coran. » — Abū Dāwūd", verse: "وَإِذَا تُلِيَتْ عَلَيْهِمْ آيَاتُهُ زَادَتْهُمْ إِيمَانًا", verseFr: "Quand Ses versets leur sont récités, cela accroît leur foi — Al-Anfāl 2", emoji: "✨" },
    { arabic: "مَا شَاءَ اللَّهُ", fr: "23 Juz — 77% du Khatm. Tu vois la lumière au bout du tunnel.", hadith: "Ibn Abī Zayd : « La récitation du Coran est le dhikr suprême. »", verse: "وَنَزَّلْنَا عَلَيْكَ الْكِتَابَ تِبْيَانًا لِّكُلِّ شَيْءٍ", verseFr: "Nous avons fait descendre sur toi le Livre comme clarification de toute chose — An-Naḥl 89", emoji: "🌟" },
    { arabic: "بِسْمِ اللَّهِ", fr: "24 Juz ! Plus que 6 — concentre-toi, la victoire est à portée de main !", hadith: "« Complète le Coran, c'est la plus grande réussite du croyant. »", verse: "وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا", verseFr: "Ceux qui luttent pour Nous, Nous les guiderons sur Nos voies — Al-'Ankabūt 69", emoji: "🔥" },
    { arabic: "اللَّهُ وَلِيُّنَا", fr: "25 Juz — 5 restants. Chaque Juz maintenant est une couronne de lumière.", hadith: "« Les parents de celui qui a mémorisé le Coran seront couronnés au Paradis. » — Abū Dāwūd", verse: "وَمَن يُعَظِّمْ شَعَائِرَ اللَّهِ فَإِنَّهَا مِن تَقْوَى الْقُلُوبِ", verseFr: "Quiconque respecte les rites d'Allah, cela procède de la piété des cœurs — Al-Ḥajj 32", emoji: "👑" },
    { arabic: "سُبْحَانَ اللَّهِ", fr: "26 Juz ! Quatre seulement. Tu es dans les derniers rangs — la récompense est immense.", hadith: "Imam Mālik : « Finir le Khatm est parmi les actes les plus méritoires. »", verse: "فَأَمَّا مَن أُوتِيَ كِتَابَهُ بِيَمِينِهِ فَيَقُولُ هَاؤُمُ اقْرَءُوا كِتَابِيَهْ", verseFr: "Celui qui recevra son livre en la droite dira : Tenez, lisez mon livre ! — Al-Ḥāqqa 19", emoji: "🌠" },
    { arabic: "اللَّهُ أَكْبَرُ", fr: "27 Juz — 3 restants ! La volonté d'Allah est avec celui qui persévère.", hadith: "« Allah ne gaspille pas la récompense de celui qui fait du bien. » — Coran 12:90", verse: "إِنَّ مَعَ الْعُسْرِ يُسْرًا", verseFr: "Certes, avec la difficulté vient la facilité — Ash-Sharḥ 6", emoji: "💫" },
    { arabic: "تَبَارَكَ اللَّهُ", fr: "28 Juz ! Deux derniers. Ce que tu vis maintenant, tes ancêtres en rêvaient.", hadith: "Ibn Abī Zayd al-Qayrawānī a terminé des centaines de Khatm — tu marches sur ses pas.", verse: "وَمَا خَلَقْتُ الْجِنَّ وَالْإِنسَ إِلَّا لِيَعْبُدُونِ", verseFr: "Je n'ai créé les djinns et les hommes que pour qu'ils M'adorent — Adh-Dhāriyāt 56", emoji: "🌙" },
    { arabic: "الْحَمْدُ لِلَّهِ", fr: "29 Juz ! Plus qu'UN ! La du'ā de fin de Khatm t'attend — Allah est témoin.", hadith: "« La du'ā à la fin du Khatm est exaucée. » — Authentifié par ad-Dārimī", verse: "فَإِذَا قَرَأْتَ الْقُرْآنَ فَاسْتَعِذْ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ", verseFr: "Lorsque tu lis le Coran, cherche refuge auprès d'Allah contre le Shayṭān — An-Naḥl 98", emoji: "⭐" },
    { arabic: "خَتَمْتَ الْقُرْآنَ", fr: "KHATM ACCOMPLI ! Al-ḥamdu lillāh Rabbil-'ālamīn ! Tu as complété le Livre d'Allah. Que cette récitation soit lumière dans ta tombe, intercession au Jugement, et baraka en ce monde et dans l'au-delà.", hadith: "« Celui qui complète le Coran, les anges font du'ā pour lui. » — Imam Ahmad. Lis maintenant la du'ā de Khatm : اللَّهُمَّ ارْحَمْنِي بِالْقُرْآنِ", verse: "إِنَّ الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ لَهُمْ جَنَّاتُ النَّعِيمِ", verseFr: "Ceux qui ont cru et accompli les bonnes œuvres auront les jardins du Délice — Luqmān 8", emoji: "🏆" },
  ];
  return messages[juz - 1] || messages[0];
}

// ════════════════════════════════════════════════════════════════════
// DONNÉES ADHKAR MALIKITES — Muwatta + Cabinet Maher
// ════════════════════════════════════════════════════════════════════

const QURAN_SURAHS = Array.from({ length: 114 }, (_, i) => ({
  number: i + 1,
  name: ["Al-Fātiḥa","Al-Baqara","Āl 'Imrān","An-Nisā","Al-Mā'ida","Al-An'ām","Al-A'rāf","Al-Anfāl","At-Tawba","Yūnus","Hūd","Yūsuf","Ar-Ra'd","Ibrāhīm","Al-Ḥijr","An-Naḥl","Al-Isrā","Al-Kahf","Maryam","Ṭā-Hā","Al-Anbiyā","Al-Ḥajj","Al-Mu'minūn","An-Nūr","Al-Furqān","Ash-Shu'arā","An-Naml","Al-Qaṣaṣ","Al-'Ankabūt","Ar-Rūm","Luqmān","As-Sajda","Al-Aḥzāb","Saba","Fāṭir","Yā-Sīn","Aṣ-Ṣāffāt","Ṣād","Az-Zumar","Ghāfir","Fuṣṣilat","Ash-Shūrā","Az-Zukhruf","Ad-Dukhān","Al-Jāthiya","Al-Aḥqāf","Muḥammad","Al-Fatḥ","Al-Ḥujurāt","Qāf","Adh-Dhāriyāt","Aṭ-Ṭūr","An-Najm","Al-Qamar","Ar-Raḥmān","Al-Wāqi'a","Al-Ḥadīd","Al-Mujādila","Al-Ḥashr","Al-Mumtaḥina","Aṣ-Ṣaff","Al-Jumu'a","Al-Munāfiqūn","At-Taghābun","Aṭ-Ṭalāq","At-Taḥrīm","Al-Mulk","Al-Qalam","Al-Ḥāqqa","Al-Ma'ārij","Nūḥ","Al-Jinn","Al-Muzzammil","Al-Muddaththir","Al-Qiyāma","Al-Insān","Al-Mursalāt","An-Naba","An-Nāzi'āt","'Abasa","At-Takwīr","Al-Infiṭār","Al-Muṭaffifīn","Al-Inshiqāq","Al-Burūj","Aṭ-Ṭāriq","Al-A'lā","Al-Ghāshiya","Al-Fajr","Al-Balad","Ash-Shams","Al-Layl","Aḍ-Ḍuḥā","Ash-Sharḥ","At-Tīn","Al-'Alaq","Al-Qadr","Al-Bayyina","Az-Zalzala","Al-'Ādiyāt","Al-Qāri'a","At-Takāthur","Al-'Aṣr","Al-Humaza","Al-Fīl","Quraysh","Al-Mā'ūn","Al-Kawthar","Al-Kāfirūn","An-Naṣr","Al-Masad","Al-Ikhlāṣ","Al-Falaq","An-Nās"][i],
  arabic: ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"][i],
  verses: [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6][i],
  juz: [1,1,3,4,6,7,8,9,10,11,11,12,13,13,14,14,15,15,16,16,17,17,18,18,18,19,19,20,20,21,21,21,21,22,22,22,23,23,23,24,24,25,25,25,25,26,26,26,26,26,26,27,27,27,27,27,27,28,28,28,28,28,28,28,28,28,29,29,29,29,29,29,29,29,29,29,29,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30][i],
}));

// ════════════════════════════════════════════════════════════════════
// STORAGE HELPERS
// ════════════════════════════════════════════════════════════════════
// Liseré dégradé de la charte (rouge → orange → jaune → vert → bleu)
function GradientBar() {
  return <div className="h-1 shrink-0" style={{ background: "linear-gradient(90deg,#E30613 0%,#F58220 25%,#FFD100 50%,#00A19A 75%,#0F4C9B 100%)" }} aria-hidden="true"/>;
}

function storage(key, defaultVal) {
  try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : defaultVal; }
  catch { return defaultVal; }
}
function storageSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

// ════════════════════════════════════════════════════════════════════
// HELPERS — Planning quotidien
// ════════════════════════════════════════════════════════════════════
const SURAH_STARTS = (() => {
  let c = 0, a = [];
  for (const s of QURAN_SURAHS) { a.push(c); c += s.verses; }
  return a;
})();
const TOTAL_VERSES = 6236;

function verseFromGlobal(n) {
  let lo = 0, hi = 113;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (SURAH_STARTS[mid] + QURAN_SURAHS[mid].verses < n) lo = mid + 1;
    else hi = mid;
  }
  return { surah: lo + 1, verse: n - SURAH_STARTS[lo] };
}

function generateDailyPlan(startISO, endISO) {
  const totalDays = Math.max(1, Math.ceil((new Date(endISO) - new Date(startISO)) / 86400000));
  return Array.from({ length: totalDays }, (_, d) => {
    const sPos = Math.floor((d / totalDays) * TOTAL_VERSES) + 1;
    const ePos = d === totalDays - 1 ? TOTAL_VERSES : Math.floor(((d + 1) / totalDays) * TOTAL_VERSES);
    const date = new Date(startISO); date.setDate(date.getDate() + d);
    const sv = verseFromGlobal(sPos), ev = verseFromGlobal(ePos);
    return {
      day: d + 1,
      date: localDayKey(date),
      startSurah: sv.surah, startVerse: sv.verse,
      endSurah: ev.surah, endVerse: ev.verse,
      verseCount: ePos - sPos + 1,
    };
  });
}

// ════════════════════════════════════════════════════════════════════
// HOOKS
// ════════════════════════════════════════════════════════════════════
function useBookmarks(type) {
  const KEY = `bookmarks_${type}_v3`;
  const [bookmarks, setBookmarks] = useState(() => storage(KEY, []));
  const save = useCallback((bm) => {
    setBookmarks(prev => {
      const now = new Date();
      const date = now.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
      const time = now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
      const next = [{ ...bm, id: now.getTime(), date, time, datetime: `${date} à ${time}`, type }, ...prev].slice(0, 50);
      storageSet(KEY, next);
      return next;
    });
  }, [KEY, type]);
  const remove = useCallback((id) => {
    setBookmarks(prev => { const next = prev.filter(b => b.id !== id); storageSet(KEY, next); return next; });
  }, [KEY]);
  const resetAll = useCallback(() => { storageSet(KEY, []); setBookmarks([]); }, [KEY]);
  return { bookmarks, save, remove, resetAll };
}

function useFridayKahf() {
  const KEY = "kahf_fridays_v1";
  const [readFridays, setReadFridays] = useState(() => storage(KEY, []));
  const today = new Date();
  const startOfYear = new Date(today.getFullYear(), 0, 1);
  const weekNum = Math.ceil(((today - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
  const yearWeek = `${today.getFullYear()}-W${String(weekNum).padStart(2,'0')}`;
  const isReadThisWeek = readFridays.includes(yearWeek);
  const markRead = useCallback(() => {
    setReadFridays(prev => {
      if (prev.includes(yearWeek)) return prev;
      const next = [...prev, yearWeek].slice(-52);
      storageSet(KEY, next);
      return next;
    });
  }, [yearWeek]);
  return { readFridays, isReadThisWeek, markRead, totalFridays: readFridays.length };
}

function useJuzProgram() {
  const [program, setProgram] = useState(() => storage("juz_program_v3", {
    active: false, startDate: null, endDate: null, completed: {},
  }));
  const [dailyCompleted, setDailyCompleted] = useState(() => storage("daily_plan_v1", {}));
  const markDayDone = useCallback((dateStr) => {
    if (!storage("daily_plan_v1", {})[dateStr]) logActivity("reading");
    setDailyCompleted(prev => {
      const next = { ...prev, [dateStr]: !prev[dateStr] };
      storageSet("daily_plan_v1", next);
      return next;
    });
  }, []);
  const start = useCallback(({ startDateISO, endDateISO }) => {
    storageSet("daily_plan_v1", {}); setDailyCompleted({});
    const p = { active: true, startDate: startDateISO, endDate: endDateISO, completed: {} };
    setProgram(p); storageSet("juz_program_v3", p);
  }, []);
  const reset = useCallback(() => {
    storageSet("daily_plan_v1", {}); setDailyCompleted({});
    const p = { active: false, startDate: null, endDate: null, completed: {} };
    setProgram(p); storageSet("juz_program_v3", p);
  }, []);
  const manualComplete = useCallback((juzNum) => {
    setProgram(prev => {
      const already = prev.completed[juzNum];
      const updated = { ...prev.completed };
      if (already) { delete updated[juzNum]; }
      else { updated[juzNum] = { date: new Date().toISOString(), manual: true }; }
      const next = { ...prev, completed: updated };
      storageSet("juz_program_v3", next); return next;
    });
  }, []);
  const completedCount = Object.keys(program.completed).length;
  const remaining = 30 - completedCount;
  const now = Date.now();
  const startMs = program.startDate ? new Date(program.startDate).getTime() : now;
  const endMs   = program.endDate   ? new Date(program.endDate).getTime()   : now + 30 * 86400000;
  const daysPassed   = Math.max(1, Math.floor((now - startMs) / 86400000) + 1);
  const daysTotal    = Math.max(1, Math.ceil((endMs - startMs) / 86400000));
  const daysLeft     = Math.max(1, Math.ceil((endMs - now) / 86400000));
  const dailyGoalJuz = Math.max(1, Math.ceil(remaining / daysLeft));
  // Juz qui devraient être terminés à la FIN de la veille (le jour 1, on n'est pas « en retard »)
  const expectedJuz  = Math.min(30, Math.floor(((daysPassed - 1) / daysTotal) * 30));
  const onTrack      = completedCount >= expectedJuz;
  const progressPct  = Math.round((completedCount / 30) * 100);
  const behindBy = Math.max(0, expectedJuz - completedCount);
  return {
    program, start, reset, manualComplete,
    completedCount, remaining, daysPassed, daysTotal, daysLeft,
    dailyGoalJuz, expectedJuz, onTrack, progressPct, behindBy,
    dailyCompleted, markDayDone,
  };
}

function useSurahProgress() {
  const [checked, setChecked] = useState(() => storage("surah_checked_v2", {}));
  const toggle = useCallback((id) => {
    if (!storage("surah_checked_v2", {})[id]) logActivity("reading");
    setChecked(prev => { const next = { ...prev, [id]: !prev[id] }; storageSet("surah_checked_v2", next); return next; });
  }, []);
  const counts = useMemo(() => ({ surahChecked: Object.values(checked).filter(Boolean).length }), [checked]);
  const resetChecked = useCallback(() => { setChecked({}); storageSet("surah_checked_v2", {}); }, []);
  return { checked, toggle, counts, resetChecked };
}

// ════════════════════════════════════════════════════════════════════
// COMPOSANT — Modal Encouragement
// ════════════════════════════════════════════════════════════════════
const CONFETTI_COLORS = ["#F59E0B","#10B981","#3B82F6","#EC4899","#A78BFA","#B45309"];
const confettiParticles = Array.from({ length: 20 }, (_, i) => ({
  id: i, x: Math.random() * 100, y: Math.random() * 100,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  size: 4 + Math.random() * 6, delay: Math.random() * 0.8,
  duration: 1.2 + Math.random() * 0.8,
}));

function EncouragementModal({ juz, onClose }) {
  if (!juz) return null;
  const enc = juz.encouragement;
  const isKhatm = juz.number === 30;
  const isMilestone = [10, 15, 20, 25, 30].includes(juz.number);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/42 backdrop-blur-lg"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.75, y: 50, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: "spring", damping: 20, stiffness: 300 }}
        className={`relative w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border ${
          isKhatm ? "border-yellow-500/50" : isMilestone ? "border-purple-500/40" : "border-emerald-500/30"
        }`}
        onClick={e => e.stopPropagation()}
      >
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className={`absolute inset-0 ${
            isKhatm ? "bg-gradient-to-br from-yellow-50 via-amber-50 to-orange-50"
            : isMilestone ? "bg-gradient-to-br from-purple-50 via-indigo-50 to-slate-50"
            : "bg-gradient-to-br from-emerald-50 via-teal-50 to-slate-50"
          }`} />
          {confettiParticles.map(p => (
            <motion.div key={p.id} className="absolute rounded-full"
              style={{ width: p.size, height: p.size, background: p.color, left: `${p.x}%`, top: `${p.y}%` }}
              animate={{ y: [0,-30,30,-15,0], x: [0,10,-10,5,0], opacity: [0.8,1,0.5,0.9,0.3], scale: [1,1.5,0.8,1.2,0] }}
              transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, repeatDelay: 1.5 }}
            />
          ))}
          <motion.div className={`absolute -top-20 -right-20 w-64 h-64 rounded-full border ${isKhatm ? "border-yellow-500/20" : "border-emerald-500/15"}`}
            animate={{ scale: [1,1.3,1], opacity: [0.3,0.6,0.3] }} transition={{ duration: 3, repeat: Infinity }}
          />
          <motion.div className={`absolute -bottom-20 -left-20 w-48 h-48 rounded-full border ${isKhatm ? "border-amber-400/15" : "border-teal-500/15"}`}
            animate={{ scale: [1.2,1,1.2], opacity: [0.2,0.5,0.2] }} transition={{ duration: 4, repeat: Infinity }}
          />
        </div>
        <div className="relative z-10 p-7">
          <div className="flex justify-between items-center mb-5">
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
              isKhatm ? "bg-yellow-500/20 border-yellow-500/40 text-yellow-700" : "bg-emerald-500/20 border-emerald-500/30 text-emerald-700"
            }`}>Juz {juz.number} / 30</span>
            <motion.span animate={{ rotate: [0,15,-15,10,0], scale: [1,1.3,1.1,1.2,1] }}
              transition={{ duration: 1, repeat: Infinity, repeatDelay: 2 }} className="text-4xl">
              {enc.emoji || (isKhatm ? "🏆" : "✨")}
            </motion.span>
          </div>
          <div className={`p-4 rounded-2xl mb-4 border text-center ${isKhatm ? "bg-yellow-50 border-yellow-600/20" : "bg-slate-50 border-slate-200"}`}>
            <p className="text-xs uppercase tracking-widest text-slate-500 mb-2 font-semibold">Verset du Coran</p>
            <p className="text-xl font-serif leading-loose mb-2 text-encre" dir="rtl" lang="ar">{enc.verse}</p>
            <p className="text-xs text-slate-500 italic">{enc.verseFr}</p>
          </div>
          <div className="text-center mb-4">
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className={`text-2xl font-serif mb-2 ${isKhatm ? "text-yellow-700" : isMilestone ? "text-purple-700" : "text-emerald-700"}`} dir="rtl">
              {enc.arabic}
            </motion.p>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
              className="text-encre font-semibold leading-relaxed text-sm">{enc.fr}
            </motion.p>
          </div>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
            className={`p-4 rounded-2xl text-xs italic text-left border mb-5 ${
              isKhatm ? "bg-amber-50 border-amber-700/25 text-amber-700" : "bg-emerald-50 border-emerald-700/20 text-emerald-700"
            }`}>
            <p className="font-semibold text-xs uppercase tracking-wider mb-1.5 not-italic opacity-60">Hadith & Tradition malikite</p>
            {enc.hadith}
          </motion.div>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={onClose}
            className={`w-full py-3.5 rounded-2xl font-bold text-encre shadow-lg transition-all ${
              isKhatm ? "bg-gradient-to-r from-yellow-500 to-amber-500 hover:shadow-yellow-500/30"
              : isMilestone ? "bg-gradient-to-r from-purple-600 to-indigo-600 hover:shadow-purple-500/30"
              : "bg-gradient-to-r from-emerald-600 to-teal-600 hover:shadow-emerald-500/30"
            } hover:shadow-xl`}>
            {isKhatm ? "🤲 Allāhumma taqabbal — Āmīn" : "Al-ḥamdu lillāh — Continuer"}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ════════════════════════════════════════════════════════════════════
// COMPOSANT — Programme Juz
// ════════════════════════════════════════════════════════════════════
function DayReader({ day, onClose, onMarkDone, onNavigateToRange }) {
  const SAVE_KEY = `day_progress_${day.date}`;
  const [checkedVerses, setCheckedVerses] = useState(() => {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY) || "[]"); } catch { return []; }
  });
  const [elapsed, setElapsed] = useState(0);
  const [showTranslit, setShowTranslit] = useState(false);
  const timerRef = useRef(null);
  const verseRefs = useRef({});
  const scrollRef = useRef(null);

  // Inject tajweed CSS once
  useEffect(() => {
    if (!document.getElementById("tajweed-css")) {
      const s = document.createElement("style");
      s.id = "tajweed-css";
      s.textContent = `
        tajweed[class*="ham_wasl"],tajweed[class*="slnt"],tajweed[class*="laam_shamsiyya"]{color:#8A94A6}
        tajweed[class*="madda_normal"]{color:#2563EB}
        tajweed[class*="madda_permissible"]{color:#0E7490}
        tajweed[class*="madda_necessary"]{color:#2B4FBB}
        tajweed[class*="madda_obligatory"]{color:#1D4ED8}
        tajweed[class*="qalaqah"]{color:#B45309}
        tajweed[class*="ikhafa"]{color:#BE185D}
        tajweed[class*="idgham_ghunnah"]{color:#15803D}
        tajweed[class*="idgham_wo_ghunnah"]{color:#2E8B57}
        tajweed[class*="idgham_mutajanisayn"]{color:#1F7A3F}
        tajweed[class*="idgham_mutaqaribayn"]{color:#2F855A}
        tajweed[class*="iqlab"]{color:#C2410C}
        tajweed[class*="ghunnah"]{color:#15803D}
      `;
      document.head.appendChild(s);
    }
  }, []);

  // Build list of surahs to show with verse ranges
  const surahsToRead = useMemo(() => {
    const result = [];
    for (let s = day.startSurah; s <= day.endSurah; s++) {
      const surah = QURAN_SURAHS[s - 1];
      const startV = s === day.startSurah ? day.startVerse : 1;
      const endV   = s === day.endSurah   ? day.endVerse   : surah.verses;
      result.push({ surahNum: s, surah, startV, endV });
    }
    return result;
  }, [day]);

  const allVerseKeys = useMemo(() => {
    const keys = [];
    for (const { surahNum, startV, endV } of surahsToRead) {
      for (let v = startV; v <= endV; v++) keys.push(`${surahNum}:${v}`);
    }
    return keys;
  }, [surahsToRead]);

  const total = allVerseKeys.length;
  const readCount = checkedVerses.length;
  const pct = total > 0 ? Math.min(100, Math.round((readCount / total) * 100)) : 0;
  const done = readCount >= total;

  // Save progress
  const saveProgress = useCallback((newChecked) => {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(newChecked)); } catch {}
  }, [SAVE_KEY]);

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  const fmtTime = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const toggleVerse = useCallback((key) => {
    setCheckedVerses(prev => {
      const next = prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key];
      saveProgress(next);
      return next;
    });
  }, [saveProgress]);

  // Auto-scroll to next unchecked verse
  const markAndAdvance = useCallback((key) => {
    setCheckedVerses(prev => {
      if (prev.includes(key)) return prev;
      const next = [...prev, key];
      saveProgress(next);
      // Scroll to next unchecked
      const idx = allVerseKeys.indexOf(key);
      if (idx < allVerseKeys.length - 1) {
        const nextKey = allVerseKeys[idx + 1];
        setTimeout(() => {
          const el = verseRefs.current[nextKey];
          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 150);
      }
      return next;
    });
  }, [allVerseKeys, saveProgress]);

  return (
    <div className="flex flex-col" style={{ height: "100%" }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-creme border-b border-slate-200 shrink-0">
        <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-all text-slate-500 hover:text-encre">
          <ChevronLeft className="w-5 h-5"/>
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-encre font-bold text-sm truncate">Jour {day.day} — {new Date(day.date + "T00:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })}</p>
          <p className="text-slate-500 text-xs">{total} versets · ~{Math.round(total / 10.3)} pages</p>
        </div>
        <button onClick={() => setShowTranslit(s => !s)}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 mr-1 ${showTranslit ? "bg-blue-500/25 text-blue-700 border border-blue-500/40" : "bg-slate-100 text-slate-500 border border-slate-200"}`}>
          ABC
        </button>
        <span className="text-emerald-700 font-mono font-black text-lg shrink-0">{fmtTime(elapsed)}</span>
      </div>

      {/* Tajweed color legend */}
      <div className="flex items-center gap-1.5 px-4 py-2 bg-white border-b border-slate-200 shrink-0 overflow-x-auto">
        {[["#B45309","Qalqala"],["#2563EB","Madd"],["#15803D","Ghunna"],["#BE185D","Ikhfāʾ"],["#C2410C","Iqlāb"],["#8A94A6","Silence"]].map(([color,label]) => (
          <span key={label} className="flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200 whitespace-nowrap shrink-0">
            <span className="w-2 h-2 rounded-full" style={{background:color}}/>
            <span className="text-slate-500">{label}</span>
          </span>
        ))}
      </div>

      {/* Progress bar sticky */}
      <div className="px-4 py-2.5 bg-white border-b border-slate-200 shrink-0">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-slate-500">{readCount} / {total} versets</span>
          <span className={`font-bold ${done ? "text-emerald-700" : "text-blue-700"}`}>{pct}%</span>
          <span className="text-slate-500">{total - readCount} restants</span>
        </div>
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            className={`h-full rounded-full ${done ? "bg-gradient-to-r from-emerald-500 to-teal-400" : "bg-gradient-to-r from-blue-500 to-cyan-400"}`}
            animate={{ width: `${pct}%` }} transition={{ duration: 0.3 }}
          />
        </div>
        {done && (
          <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            onClick={() => { onMarkDone(day.date); try { localStorage.removeItem(SAVE_KEY); } catch {} onClose(); }}
            className="w-full mt-2 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold rounded-xl text-xs shadow-lg">
            ✅ Terminer — Jour {day.day} accompli
          </motion.button>
        )}
      </div>

      {/* Verse list */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {surahsToRead.map(({ surahNum, surah, startV, endV }) => (
          <SurahBlock key={surahNum} surahNum={surahNum} surah={surah} startV={startV} endV={endV}
            checkedVerses={checkedVerses} markAndAdvance={markAndAdvance} toggleVerse={toggleVerse} verseRefs={verseRefs} showTranslit={showTranslit}/>
        ))}
        {/* Bottom action */}
        <div className="px-4 py-6 space-y-3">
          <button onClick={() => onNavigateToRange(day.startSurah, day.startVerse, day.endSurah, day.endVerse)}
            className="w-full py-3 bg-slate-50 border border-slate-200 text-slate-700 font-semibold rounded-2xl text-sm hover:bg-slate-100 transition-all">
            📖 Ouvrir dans le lecteur Coran
          </button>
          {!done && (
            <button onClick={() => { onMarkDone(day.date); try { localStorage.removeItem(SAVE_KEY); } catch {} onClose(); }}
              className="w-full py-2.5 bg-slate-50 border border-slate-200 text-slate-400 rounded-2xl text-xs hover:bg-slate-100 transition-all">
              Marquer comme lu quand même
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function SurahBlock({ surahNum, surah, startV, endV, checkedVerses, markAndAdvance, toggleVerse, verseRefs, showTranslit }) {
  const { verses, loading } = useVerses(surahNum);
  const rangeVerses = useMemo(() => {
    if (verses.length === 0) return [];
    return verses.filter(v => v.number >= startV && v.number <= endV);
  }, [verses, startV, endV]);

  return (
    <div className="px-4 py-4">
      {/* Surah header */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-encre font-bold text-sm">{surah.name}</p>
        <p className="font-serif text-slate-500 text-lg" dir="rtl">{surah.arabic}</p>
      </div>
      {surahNum !== 9 && startV === 1 && (
        <p className="text-center text-lg font-serif text-emerald-700 mb-4" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
      )}

      {loading && (
        <div className="flex items-center gap-2 p-3 text-slate-400 text-xs">
          <motion.div className="w-3 h-3 border-2 border-slate-300 border-t-slate-400 rounded-full" animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}/>
          Chargement des versets…
        </div>
      )}

      <div className="space-y-2">
        {rangeVerses.map(v => {
          const key = `${surahNum}:${v.number}`;
          const checked = checkedVerses.includes(key);
          return (
            <div key={v.number} ref={el => { verseRefs.current[key] = el; }}
              className={`flex gap-3 p-3 rounded-2xl border transition-all ${checked ? "bg-emerald-50 border-emerald-500/20 opacity-60" : "bg-slate-50 border-slate-200"}`}>
              {/* Check button */}
              <button onClick={() => checked ? toggleVerse(key) : markAndAdvance(key)}
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-black text-xl transition-all mt-1 active:scale-90 ${
                  checked ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30" : "bg-blue-600 text-white shadow-md shadow-blue-600/40 hover:bg-blue-500"
                }`}>
                {checked ? <CheckCircle className="w-5 h-5"/> : "+"}
              </button>
              {/* Verse text */}
              <div className="flex-1">
                {v.tajweed ? (
                  <p className="text-right text-encre leading-[2.6]" dir="rtl" lang="ar"
                    style={{ fontFamily: "'Amiri Quran','Scheherazade New',serif", fontSize: "clamp(1.1rem,3.5vw,1.5rem)", color:"#1A1A1A" }}
                    dangerouslySetInnerHTML={{ __html: v.tajweed }}/>
                ) : (
                  <p className="text-right text-encre leading-[2.6]" dir="rtl" lang="ar"
                    style={{ fontFamily: "'Amiri Quran','Scheherazade New',serif", fontSize: "clamp(1.1rem,3.5vw,1.5rem)" }}>
                    {v.arabic}
                  </p>
                )}
                {showTranslit && v.transliteration && (
                  <p className="text-blue-700 text-xs italic leading-relaxed mt-1 text-right" dir="ltr">{v.transliteration}</p>
                )}
                {v.french && (
                  <p className="text-slate-500 text-xs italic leading-relaxed mt-1">{v.french}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function JuzProgram({ onNavigateToRange, juzProgram: juz }) {
  const { program, start, reset, dailyCompleted, markDayDone } = juz;

  const isValid = program.active && program.startDate && program.endDate
    && new Date(program.endDate) > new Date(program.startDate);

  const [readingDay, setReadingDay] = useState(() => {
    // Restore in-progress reading session
    try {
      const saved = localStorage.getItem("current_reading_day");
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  const todayISO = localDayKey();

  const dailyPlan = useMemo(() =>
    isValid ? generateDailyPlan(program.startDate, program.endDate) : [],
    [isValid, program.startDate, program.endDate]
  );

  const todayPlan = dailyPlan.find(d => d.date === todayISO) || null;
  const doneDaysCount = dailyPlan.filter(d => dailyCompleted[d.date]).length;

  const openDay = useCallback((d) => {
    try { localStorage.setItem("current_reading_day", JSON.stringify(d)); } catch {}
    setReadingDay(d);
  }, []);

  const closeDay = useCallback(() => {
    try { localStorage.removeItem("current_reading_day"); } catch {}
    setReadingDay(null);
  }, []);

  // ── ÉCRAN DE LECTURE ───────────────────────────────────────────────
  if (readingDay) {
    return (
      <DayReader
        day={readingDay}
        onClose={closeDay}
        onMarkDone={(dateStr) => { markDayDone(dateStr); closeDay(); }}
        onNavigateToRange={onNavigateToRange}
      />
    );
  }

  // ── SETUP ──────────────────────────────────────────────────────────
  if (!isValid) {
    return (
      <div className="max-w-lg mx-auto px-4 py-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="text-5xl">📅</div>
          <h2 className="text-2xl font-black text-encre">Programme de lecture</h2>
          <p className="text-slate-500 text-sm leading-relaxed">Choisis ta durée — le planning se génère automatiquement avec les versets exacts à lire chaque jour.</p>
        </div>
        <div className="space-y-3">
          {[
            { days: 30,  label: "30 jours",  icon: "⚡", desc: "~207 versets/jour · ~20 pages/jour", color: "from-orange-600 to-red-600" },
            { days: 60,  label: "60 jours",  icon: "🌿", desc: "~104 versets/jour · ~10 pages/jour", color: "from-emerald-600 to-teal-600" },
            { days: 90,  label: "90 jours",  icon: "🌊", desc: "~70 versets/jour · ~7 pages/jour",   color: "from-blue-600 to-indigo-600" },
            { days: 180, label: "6 mois",    icon: "🌙", desc: "~35 versets/jour · ~3 pages/jour",   color: "from-violet-600 to-purple-600" },
            { days: 365, label: "1 an",      icon: "⭐", desc: "~17 versets/jour · ~2 pages/jour",   color: "from-amber-600 to-yellow-600" },
          ].map(opt => {
            const endDate = new Date(); endDate.setDate(endDate.getDate() + opt.days);
            return (
              <motion.button key={opt.days} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={() => start({ startDateISO: new Date().toISOString(), endDateISO: endDate.toISOString() })}
                className={`w-full p-5 rounded-3xl bg-gradient-to-r ${opt.color} text-white text-left shadow-lg`}>
                <div className="flex items-center gap-4">
                  <span className="text-4xl">{opt.icon}</span>
                  <div>
                    <p className="font-black text-xl">{opt.label}</p>
                    <p className="text-white/75 text-sm mt-0.5">{opt.desc}</p>
                    <p className="text-white/50 text-xs mt-1">Fin : {endDate.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    );
  }

  // ── PLANNING ACTIF ─────────────────────────────────────────────────
  const totalDays = dailyPlan.length;
  const progressPct = totalDays > 0 ? Math.round((doneDaysCount / totalDays) * 100) : 0;
  const daysLeft = Math.max(0, Math.ceil((new Date(program.endDate) - new Date()) / 86400000));

  return (
    <div className="max-w-2xl mx-auto px-4 py-5 space-y-4">
      {/* Stats */}
      <div className="bg-slate-50 border border-slate-200 rounded-3xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-encre font-bold">{doneDaysCount} / {totalDays} jours</p>
            <p className="text-slate-500 text-xs">{daysLeft} jours restants · Fin le {new Date(program.endDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</p>
          </div>
          <span className="text-emerald-700 font-black text-2xl">{progressPct}%</span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <motion.div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
            animate={{ width: `${progressPct}%` }} transition={{ duration: 0.8 }}/>
        </div>
      </div>

      {/* Aujourd'hui */}
      {todayPlan && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className={`rounded-3xl p-5 border ${dailyCompleted[todayPlan.date] ? "bg-emerald-50 border-emerald-500/30" : "bg-blue-50 border-blue-500/30"}`}>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-700 mb-2">📖 Aujourd'hui — Jour {todayPlan.day}</p>
          <p className="text-encre font-black text-sm leading-snug mb-1">
            {QURAN_SURAHS[todayPlan.startSurah - 1].name} v.{todayPlan.startVerse}
            <span className="text-slate-500 font-normal"> → </span>
            {QURAN_SURAHS[todayPlan.endSurah - 1].name} v.{todayPlan.endVerse}
          </p>
          <p className="text-slate-500 text-xs mb-4">{todayPlan.verseCount} versets · ~{Math.round(todayPlan.verseCount / 10.3)} pages</p>
          {!dailyCompleted[todayPlan.date] ? (
            <button onClick={() => openDay(todayPlan)}
              className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-2xl shadow-lg text-sm">
              ▶ Lire et cocher verset par verset
            </button>
          ) : (
            <p className="text-center text-emerald-700 font-bold text-sm py-2">✅ Jour {todayPlan.day} accompli — Al-ḥamdu lillāh</p>
          )}
        </motion.div>
      )}

      {/* Liste planning */}
      <div>
        <p className="text-sm font-bold text-encre mb-2">Planning complet</p>
        <div className="space-y-1.5 max-h-[50vh] overflow-y-auto pr-1">
          {dailyPlan.map(d => {
            const isToday = d.date === todayISO;
            const isPast  = d.date < todayISO;
            const done    = !!dailyCompleted[d.date];
            const hasSaved = (() => { try { return !!localStorage.getItem(`day_progress_${d.date}`); } catch { return false; } })();
            const dateStr = new Date(d.date + "T00:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
            return (
              <div key={d.day} className={`flex items-center gap-3 p-3 rounded-2xl border ${
                isToday ? "bg-blue-50 border-blue-500/30" : done ? "bg-emerald-50 border-emerald-500/15" : isPast ? "bg-orange-50 border-orange-500/12" : "bg-slate-50 border-slate-200"
              }`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                  done ? "bg-emerald-500 text-white" : isToday ? "bg-blue-500 text-white" : isPast ? "bg-orange-50 text-orange-700" : "bg-slate-100 text-slate-500"
                }`}>
                  {done ? "✓" : d.day}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-semibold ${isToday ? "text-blue-700" : done ? "text-emerald-700" : isPast ? "text-orange-700" : "text-slate-500"}`}>
                    {isToday ? "Aujourd'hui" : dateStr}
                    {hasSaved && !done && <span className="ml-1.5 text-amber-700">● en cours</span>}
                  </p>
                  <p className="text-encre text-xs font-medium truncate">
                    {QURAN_SURAHS[d.startSurah - 1].name} <span className="text-slate-400">{d.startVerse}</span>
                    <span className="text-slate-400"> → </span>
                    {QURAN_SURAHS[d.endSurah - 1].name} <span className="text-slate-400">{d.endVerse}</span>
                  </p>
                </div>
                {!done && (
                  <button onClick={() => openDay(d)} className="p-2 bg-blue-500/12 text-blue-700 rounded-xl hover:bg-blue-500/25 transition-all shrink-0">
                    <Play className="w-3.5 h-3.5"/>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="pb-6 text-center">
        <button onClick={reset} className="flex items-center gap-2 text-slate-700 hover:text-red-700 transition-colors text-xs mx-auto">
          <RotateCcw className="w-3.5 h-3.5"/> Changer de programme
        </button>
      </div>
    </div>
  );
}
function BookmarksPage() {
  const quranBM = useBookmarks("quran");
  const khatmBM = useBookmarks("khatm");
  const [activeTab, setActiveTab] = useState("quran");
  const [confirmReset, setConfirmReset] = useState(false);
  const current = activeTab === "quran" ? quranBM : khatmBM;
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-encre">🔖 Marque-pages</h2>
          <p className="text-slate-400 text-xs mt-0.5">Coran et Khatm sont séparés et indépendants</p>
        </div>
        {current.bookmarks.length > 0 && !confirmReset && (
          <button onClick={() => setConfirmReset(true)} className="flex items-center gap-1.5 px-3 py-2 text-xs text-slate-500 hover:text-red-700 hover:bg-red-500/10 border border-slate-200 hover:border-red-500/20 rounded-xl transition-all">
            <RotateCcw className="w-3.5 h-3.5"/> Tout effacer
          </button>
        )}
        {confirmReset && (
          <div className="flex gap-2">
            <button onClick={() => { current.resetAll(); setConfirmReset(false); }} className="px-3 py-1.5 text-xs font-bold text-encre bg-red-500/25 border border-red-500/40 rounded-xl hover:bg-red-500/40 transition-all">Confirmer</button>
            <button onClick={() => setConfirmReset(false)} className="px-3 py-1.5 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-all">Annuler</button>
          </div>
        )}
      </div>
      <div className="flex bg-slate-50 rounded-2xl p-1 border border-slate-200">
        {[{ key: "quran", label: "📖 Coran", count: quranBM.bookmarks.length },{ key: "khatm", label: "📅 Khatm", count: khatmBM.bookmarks.length }].map(tab => (
          <button key={tab.key} onClick={() => { setActiveTab(tab.key); setConfirmReset(false); }}
            className={`flex-1 py-2.5 px-3 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${activeTab === tab.key ? "bg-gradient-to-r from-amber-600 to-yellow-600 text-white shadow-lg" : "text-slate-500 hover:text-encre"}`}>
            {tab.label}
            {tab.count > 0 && <span className={`text-xs font-black px-1.5 py-0.5 rounded-full ${activeTab === tab.key ? "bg-slate-200 text-encre" : "bg-slate-100 text-slate-500"}`}>{tab.count}</span>}
          </button>
        ))}
      </div>
      <div className="flex items-start gap-3 p-3.5 bg-amber-500/8 border border-amber-500/15 rounded-2xl">
        <span className="text-lg shrink-0">💡</span>
        <div>
          {activeTab === "quran" ? (
            <div style={{display:"contents"}}><p className="text-amber-700 font-semibold text-xs">Marque-pages Coran</p><p className="text-slate-500 text-xs mt-0.5">Dans <strong className="text-encre">📖 Coran</strong>, appuie sur n'importe quel verset pour l'enregistrer ici instantanément.</p></div>
          ) : (
            <div style={{display:"contents"}}><p className="text-amber-700 font-semibold text-xs">Marque-pages Khatm</p><p className="text-slate-500 text-xs mt-0.5">Dans <strong className="text-encre">📅 Programme</strong>, utilise le bouton "Sauvegarder ma position" pour marquer où tu en es dans ton Khatm.</p></div>
          )}
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          {current.bookmarks.length === 0 ? (
            <div className="text-center py-14 space-y-2"><p className="text-5xl">🔖</p><p className="text-slate-500 text-sm">Aucun marque-page {activeTab === "quran" ? "Coran" : "Khatm"}</p></div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-slate-700 text-xs">{current.bookmarks.length} marque-page{current.bookmarks.length > 1 ? "s" : ""}</p>
              <AnimatePresence>
                {current.bookmarks.map(bm => (
                  <motion.div key={bm.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}
                    className="flex items-center gap-3 p-4 bg-slate-50 border border-amber-500/15 rounded-2xl group hover:border-amber-500/30 transition-all">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/12 border border-amber-500/20 flex flex-col items-center justify-center shrink-0">
                      {activeTab === "quran" ? (<div style={{display:"contents"}}><span className="text-amber-700 font-black text-base leading-none">{bm.surah}</span><span className="text-amber-600/80 text-[10px] font-semibold">v.{bm.verse}</span></div>) : (<span className="text-amber-700 text-xl">📅</span>)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-encre text-sm">{bm.surahName}</p>
                      {bm.note && <p className="text-xs text-amber-600/60 italic truncate">"{bm.note}"</p>}
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5"><Clock className="w-3 h-3 shrink-0"/>{bm.datetime}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      {activeTab === "quran" && <p className="font-serif text-slate-500 text-base" dir="rtl">{bm.surahArabic}</p>}
                      <button onClick={() => current.remove(bm.id)} className="p-1.5 text-slate-700 hover:text-red-700 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"><Trash2 className="w-3.5 h-3.5"/></button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
// COMPOSANT — Adhkar
// ════════════════════════════════════════════════════════════════════
const TAB_LABELS = {
  matin: "🌅 Matin", soir: "🌇 Soir", priere: "🕌 Prière",
  sommeil: "🌙 Sommeil", repas: "🍽️ Repas", voyage: "🚗 Sorties", detresse: "💚 Détresse",
};
const ALL_ADHKAR = [...ADHKAR_MALIKITES, ...ADHKAR_EXTRA];

// Compteurs d'adhkar du JOUR (remis à zéro automatiquement à minuit, heure locale)
const RECITED_KEY = "adhkar_recited_v2";
function loadRecitedToday() {
  const saved = storage(RECITED_KEY, null);
  return saved && saved.day === localDayKey() ? saved.counts || {} : {};
}
function saveRecitedToday(counts) { storageSet(RECITED_KEY, { day: localDayKey(), counts }); }
// Les adhkar « matin et soir » se récitent DEUX fois par jour : le soir, ils ont leur propre
// compteur (identifiant « soir:N »), distinct de celui du matin (identifiant N).
function adhkarOfTab(tab) {
  return ALL_ADHKAR.filter(d => {
    const cat = d.category.toLowerCase();
    if (tab === "matin") return cat === "matin" || cat === "matin_soir";
    if (tab === "soir")  return cat === "soir"  || cat === "matin_soir";
    return cat === tab;
  }).map(d => (tab === "soir" && d.category.toLowerCase() === "matin_soir") ? { ...d, id: `soir:${d.id}`, baseId: d.id, slot: "soir" } : d);
}
// tous les « créneaux » d'adhkar de la journée (un matin_soir compte deux fois)
const ADHKAR_SLOTS = (() => {
  const seen = new Map();
  ["matin", "soir", "priere", "sommeil", "repas", "voyage", "detresse"].forEach(t => adhkarOfTab(t).forEach(d => seen.set(d.id, d)));
  ALL_ADHKAR.forEach(d => { if (!seen.has(d.id)) seen.set(d.id, d); });
  return [...seen.values()];
})();

function useArabicSpeech() {
  const [speaking, setSpeaking] = useState(null);
  const [voices, setVoices] = useState([]);
  const utterRef = useRef(null);
  useEffect(() => {
    const load = () => { const v = window.speechSynthesis?.getVoices() || []; if (v.length > 0) setVoices(v); };
    load();
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = load;
    return () => { if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = null; };
  }, []);
  const speak = useCallback((dhikr) => {
    if (!("speechSynthesis" in window)) { alert("La synthèse vocale n'est pas supportée sur ce navigateur."); return; }
    if (speaking === dhikr.id) { window.speechSynthesis.cancel(); setSpeaking(null); return; }
    window.speechSynthesis.cancel();
    const doSpeak = (voiceList) => {
      const utter = new SpeechSynthesisUtterance(dhikr.arabic);
      utter.lang = "ar-SA"; utter.rate = 0.75; utter.pitch = 1;
      const arabicVoice = voiceList.find(v => v.lang === "ar-SA") || voiceList.find(v => v.lang === "ar-EG") || voiceList.find(v => v.lang.startsWith("ar")) || null;
      if (arabicVoice) utter.voice = arabicVoice;
      utter.onstart = () => setSpeaking(dhikr.id); utter.onend = () => setSpeaking(null); utter.onerror = () => setSpeaking(null);
      utterRef.current = utter; window.speechSynthesis.speak(utter);
    };
    const currentVoices = window.speechSynthesis.getVoices();
    if (currentVoices.length > 0) { doSpeak(currentVoices); }
    else {
      window.speechSynthesis.onvoiceschanged = () => { const v = window.speechSynthesis.getVoices(); setVoices(v); doSpeak(v); window.speechSynthesis.onvoiceschanged = null; };
      setTimeout(() => { if (speaking !== dhikr.id) doSpeak([]); }, 300);
    }
  }, [speaking]);
  const stop = useCallback(() => { window.speechSynthesis.cancel(); setSpeaking(null); }, []);
  useEffect(() => () => { window.speechSynthesis?.cancel(); }, []);
  return { speaking, speak, stop, voicesLoaded: voices.length > 0 };
}

function DhikrCard({ dhikr, favorites, toggleFav, copied, handleCopy, recited, setRecited, speaking, speak, onOpenTasbih }) {
  const [expanded, setExpanded] = useState(false);
  const isPlaying = speaking === dhikr.id;
  const count = recited[dhikr.id] || 0;
  const done = count >= dhikr.repetition;
  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className={`rounded-3xl border transition-all overflow-hidden shadow-sm ${
        done ? "bg-vert/5 border-vert/30" : "bg-white border-slate-200 hover:border-vert/30"
      }`}>
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <p className="font-bold text-encre text-sm leading-snug mb-2">{dhikr.title}</p>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 bg-vert/10 text-vert rounded-lg text-xs font-bold border border-vert/20">{dhikr.repetition}×</span>
              {done && <span className="px-2 py-1 bg-vert text-white rounded-lg text-xs font-bold">✓ Terminé</span>}
            </div>
          </div>
          <div className="flex gap-1 shrink-0">
            <button onClick={() => speak(dhikr)} title={isPlaying ? "Arrêter" : "Écouter en arabe"}
              className={`p-2 rounded-xl transition-all border ${isPlaying ? "bg-bleu text-white border-bleu animate-pulse" : "bg-slate-50 border-slate-200 text-slate-500 hover:text-bleu hover:border-bleu/30"}`}>
              {isPlaying ? <span className="text-base leading-none">⏸</span> : <span className="text-base leading-none">🔊</span>}
            </button>
            <button onClick={() => handleCopy(dhikr)} className="p-2 hover:bg-slate-100 rounded-xl transition-all text-slate-500 hover:text-encre border border-transparent">
              {copied[dhikr.id] ? <CheckCircle className="w-4 h-4 text-vert"/> : <Copy className="w-4 h-4"/>}
            </button>
            <button onClick={() => toggleFav(dhikr.id)} className={`p-2 rounded-xl transition-all border border-transparent ${favorites[dhikr.id] ? "text-rouge" : "text-slate-500 hover:text-rouge"}`}>
              {favorites[dhikr.id] ? "♥" : "♡"}
            </button>
          </div>
        </div>
        <div className={`p-4 rounded-2xl mb-3 border transition-all cursor-pointer ${isPlaying ? "bg-bleu/5 border-bleu/25" : "bg-creme border-slate-200 hover:border-bleu/20"}`} onClick={() => speak(dhikr)}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">النص العربي</p>
            <span className={`text-xs ${isPlaying ? "text-bleu font-semibold" : "text-slate-500"}`}>{isPlaying ? "⏸ Arrêter" : "🔊 Écouter"}</span>
          </div>
          <p className="text-right text-encre leading-[2.4] select-text whitespace-pre-line" dir="rtl" lang="ar" style={{ fontFamily: "'Amiri Quran','Scheherazade New',serif", fontSize: "clamp(1.15rem, 4.2vw, 1.55rem)", wordBreak: "keep-all" }}>{dhikr.arabic}</p>
          {isPlaying && (
            <div className="flex items-center gap-1 justify-center mt-3">
              {[...Array(4)].map((_, i) => (<motion.div key={i} className="w-1 rounded-full bg-bleu" animate={{ height: ["6px","16px","6px"] }} transition={{ duration: 0.6, delay: i*0.15, repeat: Infinity }}/>))}
              <span className="text-bleu text-xs ml-2 font-semibold">Récitation en cours…</span>
            </div>
          )}
        </div>
        <div className="bg-vert/5 border border-vert/15 rounded-2xl p-4 mb-3">
          <p className="text-xs text-vert uppercase tracking-wider font-semibold mb-1.5">Traduction</p>
          <p className="text-slate-700 text-sm leading-relaxed select-text">{dhikr.french}</p>
        </div>
        {dhikr.benefice && (
          <div className="bg-jaune/10 border border-jaune/40 rounded-2xl p-4 mb-3">
            <p className="text-xs font-bold text-amber-700 uppercase tracking-wider mb-1.5">📜 Vertu & bénéfice</p>
            <p className="text-amber-900/80 text-sm leading-relaxed italic select-text">{dhikr.benefice}</p>
          </div>
        )}
        <div className={`p-4 rounded-2xl mb-3 border transition-all ${isPlaying ? "bg-bleu/5 border-bleu/20" : "bg-slate-50 border-slate-200"}`}>
          <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1.5">Translittération</p>
          <p className="font-bold text-encre text-base leading-relaxed break-words select-text">{dhikr.transliteration}</p>
        </div>
        <button onClick={() => setExpanded(e => !e)} className="w-full text-left text-slate-500 hover:text-encre text-xs italic transition-all flex items-center justify-between gap-2">
          <span className={expanded ? "" : "truncate"}>{dhikr.source}</span>
          <span className="shrink-0 text-slate-500">{expanded ? "▲" : "▼"}</span>
        </button>
      </div>
      <div className="px-5 pb-5">
        {dhikr.repetition > 1 && (
          <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden mb-3">
            <motion.div className={`h-full rounded-full transition-all ${done ? "bg-vert" : "bg-gradient-to-r from-vert to-emerald-400"}`}
              animate={{ width: `${Math.min(100, (count / dhikr.repetition) * 100)}%` }}
            />
          </div>
        )}
        <div className="flex items-center gap-3">
          {count > 0 && (
            <button onClick={() => setRecited(p => ({ ...p, [dhikr.id]: 0 }))} className="p-2 text-slate-500 hover:text-encre hover:bg-slate-100 rounded-xl transition-all" title="Remettre à zéro"><RotateCcw className="w-3.5 h-3.5"/></button>
          )}
          {!done && (
            <button onClick={() => setRecited(p => ({ ...p, [dhikr.id]: dhikr.repetition }))} title="Je l'ai déjà fait"
              className="px-3 py-3 rounded-2xl text-xs font-bold bg-white border border-slate-300 text-slate-600 hover:border-vert hover:text-vert transition-all">
              ✓ Fait
            </button>
          )}
          {dhikr.repetition > 1 && !done && (
            <button onClick={() => onOpenTasbih(dhikr)} className="px-3 py-3 rounded-2xl text-xs font-bold bg-white border border-vert/30 text-vert hover:bg-vert/5 transition-all" title="Compteur plein écran">
              📿 Tasbih
            </button>
          )}
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }}
            onClick={() => !done && setRecited(p => ({ ...p, [dhikr.id]: (p[dhikr.id] || 0) + 1 }))}
            className={`flex-1 py-3 rounded-2xl font-bold text-sm transition-all ${done ? "bg-vert/10 text-vert border border-vert/25 cursor-default" : "bg-vert text-white shadow-lg hover:bg-vert/90"}`}>
            {done ? `✓ Complété (${dhikr.repetition}/${dhikr.repetition})` : dhikr.repetition === 1 ? "Récité ✓" : `Réciter — ${count} / ${dhikr.repetition}`}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

function AdhkarPage({ fridayKahf: fridayKahfProp, initialTab = "matin", onReadKahf }) {
  const [favorites, setFavorites] = useState(() => storage("adhkar_favs", {}));
  const [copied,    setCopied]    = useState({});
  const [recited,   setRecited]   = useState(loadRecitedToday);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [tasbih,    setTasbih]    = useState(null);
  // affichage : "session" (un dhikr à la fois) ou "list" (toutes les cartes)
  const [view, setView] = useState(() => storage("adhkar_view", "session"));
  const changeView = (v) => { setView(v); storageSet("adhkar_view", v); };
  const recitedRef = useRef(recited);
  // si l'app reste ouverte après minuit, on repart de zéro
  useEffect(() => {
    const id = setInterval(() => {
      const fresh = loadRecitedToday();
      if (Object.keys(fresh).length === 0 && Object.keys(recitedRef.current).length > 0) { recitedRef.current = {}; setRecited({}); }
    }, 60000);
    return () => clearInterval(id);
  }, []);
  const [confirmReset, setConfirmReset] = useState(false);
  const { speaking, speak, voicesLoaded } = useArabicSpeech();
  const { isReadThisWeek, markRead, totalFridays } = fridayKahfProp || useFridayKahf();
  const today = new Date();
  const isFriday = isKahfTime(today); // vendredi (dès jeudi soir)
  const handleResetRecited = () => { saveRecitedToday({}); recitedRef.current = {}; setRecited({}); setConfirmReset(false); };
  const handleCopy = useCallback((dhikr) => {
    navigator.clipboard.writeText(`${dhikr.arabic}\n\n${dhikr.transliteration}\n\n${dhikr.french}\n\nSource : ${dhikr.source}`);
    setCopied(p => ({ ...p, [dhikr.id]: true }));
    setTimeout(() => setCopied(p => ({ ...p, [dhikr.id]: false })), 2000);
  }, []);
  const toggleFav = useCallback((id) => {
    setFavorites(prev => { const next = { ...prev, [id]: !prev[id] }; storageSet("adhkar_favs", next); return next; });
  }, []);
  const handleSetRecited = useCallback((updater) => {
    const prev = recitedRef.current;
    const next = typeof updater === "function" ? updater(prev) : updater;
    // +1 activité pour chaque dhikr qui vient d'être complété
    ADHKAR_SLOTS.forEach(d => {
      if ((prev[d.id] || 0) < d.repetition && (next[d.id] || 0) >= d.repetition) logActivity("adhkar");
    });
    recitedRef.current = next;
    saveRecitedToday(next);
    setRecited(next);
  }, []);
  const filtered = adhkarOfTab(activeTab);
  const totalDone = filtered.filter(d => (recited[d.id] || 0) >= d.repetition).length;
  return (
    <div className={`max-w-2xl mx-auto px-4 bg-white text-encre min-h-full ${view === "session" ? "py-4 space-y-3" : "py-6 space-y-5"}`}>
      <div className="flex items-center justify-between">
        <div>
          {view === "list" && <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-vert/10 text-vert text-xs font-bold border border-vert/25 uppercase tracking-wider">📿 Madhhab Malikite — Muwatta Mālik</div>}
          <h2 className="text-2xl font-display font-black text-encre mt-2">الأذكار اليومية</h2>
          {view === "list" && <p className="text-slate-500 text-xs mt-0.5">{voicesLoaded ? "🔊 Voix arabe prête" : "🔊 Appuie sur le texte arabe pour écouter"}</p>}
        </div>
        <div className="flex flex-col items-end gap-2">
          {!confirmReset ? (
            <button onClick={() => setConfirmReset(true)} className="flex items-center gap-1.5 px-3 py-2 text-xs text-slate-500 hover:text-rouge hover:bg-rouge/5 border border-slate-200 hover:border-rouge/30 rounded-xl transition-all"><RotateCcw className="w-3 h-3"/> Réinitialiser</button>
          ) : (
            <div className="flex flex-col gap-1.5 items-end">
              <p className="text-xs text-slate-500 text-right">Effacer tous les compteurs ?</p>
              <div className="flex gap-2">
                <button onClick={handleResetRecited} className="px-3 py-1.5 text-xs font-bold text-white bg-rouge rounded-xl hover:bg-rouge/90 transition-all">Confirmer</button>
                <button onClick={() => setConfirmReset(false)} className="px-3 py-1.5 text-xs text-slate-500 bg-slate-100 border border-slate-200 rounded-xl hover:bg-slate-200 transition-all">Annuler</button>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="flex bg-slate-100 rounded-2xl p-1 border border-slate-200 gap-1 overflow-x-auto">
        {Object.entries(TAB_LABELS).map(([key, label]) => {
          const tabDhikr = adhkarOfTab(key);
          const tabDone  = tabDhikr.filter(d => (recited[d.id] || 0) >= d.repetition).length;
          return (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`flex-shrink-0 py-2 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${activeTab === key ? "bg-vert text-white shadow-sm" : "text-slate-500 hover:text-encre"}`}>
              {label}
              {tabDhikr.length > 0 && <span className={`ml-1.5 text-[10px] ${activeTab === key ? "text-white/70" : "text-slate-500"}`}>{tabDone}/{tabDhikr.length}</span>}
            </button>
          );
        })}
      </div>
      {view === "list" && <div className="flex items-center gap-2 px-3 py-2.5 bg-bleu/5 border border-bleu/15 rounded-2xl">
        <span className="text-lg">🔊</span>
        <p className="text-bleu/80 text-xs">Appuie sur <strong className="text-bleu">🔊</strong> ou le texte arabe pour entendre la récitation. Vitesse lente pour faciliter le suivi.</p>
      </div>}
      {isFriday && view === "session" && (
        <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${isReadThisWeek ? "bg-vert/5 border-vert/30 text-vert" : "bg-jaune/10 border-jaune/40 text-amber-800"}`}>
          <span>🕌</span>
          <span className="flex-1 font-semibold">{isReadThisWeek ? "Al-Kahf lu ce vendredi ✅" : "C'est vendredi : lis la sourate Al-Kahf"}</span>
          {onReadKahf && <button onClick={onReadKahf} className="rounded-lg bg-vert px-2 py-1 font-bold text-white">📖 Lire</button>}
          {!isReadThisWeek && <button onClick={markRead} className="rounded-lg bg-white px-2 py-1 font-bold border border-jaune/40">Marquer lu</button>}
        </div>
      )}
      {isFriday && view === "list" && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          className={`flex items-start gap-3 p-4 rounded-2xl border ${isReadThisWeek ? "bg-vert/5 border-vert/30" : "bg-jaune/10 border-jaune/40"}`}>
          <span className="text-2xl shrink-0">🕌</span>
          <div className="flex-1">
            <p className={`font-bold text-sm mb-0.5 ${isReadThisWeek ? "text-vert" : "text-amber-700"}`}>
              {isReadThisWeek ? "✅ Al-Kahf lu ce vendredi !" : "Aujourd'hui c'est vendredi — Lis la Sourate Al-Kahf !"}
            </p>
            <p className="text-slate-500 text-xs leading-relaxed">« Celui qui lit Al-Kahf le vendredi, une lumière l'illuminera jusqu'au vendredi suivant. » — Ṣaḥīḥ al-Jāmi'</p>
            {totalFridays > 0 && <p className="text-slate-500 text-xs mt-1">📊 Tu as lu Al-Kahf {totalFridays} vendredi{totalFridays > 1 ? "s" : ""}</p>}
          </div>
          <div className="flex shrink-0 flex-col gap-1.5">
            {onReadKahf && <button onClick={onReadKahf} className="px-3 py-1.5 bg-vert text-white rounded-xl text-xs font-bold">📖 Lire</button>}
            {!isReadThisWeek && (
              <button onClick={markRead} className="px-3 py-1.5 bg-jaune/20 text-amber-800 border border-jaune/40 rounded-xl text-xs font-bold hover:bg-jaune/30 transition-all">Marquer lu</button>
            )}
          </div>
        </motion.div>
      )}
      {view === "list" && filtered.length > 1 && (
        <div className="flex items-center gap-3 px-1">
          <div className="flex-1 h-1 bg-slate-200 rounded-full overflow-hidden">
            <motion.div className="h-full bg-gradient-to-r from-vert to-emerald-400 rounded-full"
              animate={{ width: `${(totalDone / filtered.length) * 100}%` }} transition={{ duration: 0.5 }}
            />
          </div>
          <span className="text-xs text-slate-500 shrink-0">{totalDone}/{filtered.length} adhkār</span>
        </div>
      )}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
        {[["session", "▶ Mode séance"], ["list", "☰ Liste complète"]].map(([k, l]) => (
          <button key={k} onClick={() => changeView(k)}
            className={`rounded-lg py-2 text-xs font-bold ${view === k ? "bg-white text-vert shadow-sm" : "text-slate-500"}`}>{l}</button>
        ))}
      </div>
      {view === "session" ? (
        <div className="pb-6">
          <AdhkarSession key={activeTab} list={filtered} recited={recited} onSet={handleSetRecited}
            speak={speak} speaking={speaking} favorites={favorites} toggleFav={toggleFav}
            tabLabel={TAB_LABELS[activeTab]?.replace(/^\S+\s/, "")}
            nextTab={(() => {
              const keys = Object.keys(TAB_LABELS);
              const k = keys.slice(keys.indexOf(activeTab) + 1).find(t => adhkarOfTab(t).some(d => (recited[d.id] || 0) < d.repetition));
              return k ? { key: k, label: TAB_LABELS[k] } : null;
            })()}
            onGoTab={setActiveTab} onOpenTasbih={setTasbih}/>
        </div>
      ) : (
      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4 pb-6">
          {filtered.length === 0 && <p className="text-center text-slate-500 py-10">Aucun dhikr dans cet onglet.</p>}
          {filtered.map(dhikr => (
            <DhikrCard key={dhikr.id} dhikr={dhikr} favorites={favorites} toggleFav={toggleFav} copied={copied} handleCopy={handleCopy} recited={recited} setRecited={handleSetRecited} speaking={speaking} speak={speak} onOpenTasbih={setTasbih}/>
          ))}
        </motion.div>
      </AnimatePresence>
      )}
      <AnimatePresence>
        {tasbih && (
          <TasbihCounter dhikr={tasbih} count={recited[tasbih.id] || 0}
            onIncrement={() => handleSetRecited(p => ({ ...p, [tasbih.id]: Math.min(tasbih.repetition, (p[tasbih.id] || 0) + 1) }))}
            onReset={() => handleSetRecited(p => ({ ...p, [tasbih.id]: 0 }))}
            onDone={() => handleSetRecited(p => ({ ...p, [tasbih.id]: tasbih.repetition }))}
            onClose={() => setTasbih(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
// cdn.islamic.network — seul CDN avec CORS ouvert (Access-Control-Allow-Origin: *)
// Format : numéro de verset global (1-6236)
const SURAH_OFF = [0,7,293,493,669,789,954,1160,1235,1364,1473,1596,1707,1750,1802,1901,2029,2140,2250,2348,2483,2595,2673,2791,2855,2932,3159,3252,3340,3409,3469,3503,3533,3606,3660,3705,3788,3970,4058,4133,4218,4272,4325,4414,4473,4510,4545,4583,4612,4630,4675,4735,4784,4846,4901,4979,5075,5104,5126,5150,5163,5177,5188,5199,5217,5229,5241,5271,5323,5375,5419,5447,5475,5495,5551,5591,5622,5672,5712,5758,5800,5829,5848,5884,5909,5931,5948,5967,5993,6023,6043,6058,6079,6090,6098,6106,6125,6130,6138,6146,6157,6168,6176,6179,6188,6193,6197,6204,6207,6213,6216,6221,6225,6230,6236];
const gv = (s,v) => SURAH_OFF[s-1] + v;

const RECITERS = [
  { id:"alafasy", name:"Alafasy",  slug:"ar.alafasy" },
  { id:"husary",  name:"Al-Husary",slug:"ar.husary" },
  { id:"sudais",  name:"Al-Sudais",slug:"ar.abdurrahmaansudais" },
  { id:"ghamdi",  name:"Al-Ghamdi",slug:"ar.saoodshuraym" },
  { id:"minshawi",name:"Al-Minshawi",slug:"ar.minshawi" },
];
const recUrl = (slug,s,v) => `/api/audio?slug=${slug}&v=${gv(s,v)}`;

// Lecteur audio global — 1 seul élément dans le DOM, jamais détruit
// Approche identique au HTML de référence : getElementById + src= + play()
const AUDIO_ID = "quran-global-lecteur";
function ensureAudio() {
  let a = document.getElementById(AUDIO_ID);
  if (!a) {
    a = document.createElement("audio");
    a.id = AUDIO_ID;
    a.preload = "none";
    document.body.appendChild(a);
  }
  return a;
}

function ImamAudioButton({ surah, verses, autoScroll, setAutoScroll, scrollRef, scrollSpeed, setScrollSpeed }) {
  const [reciterId, setReciterId] = useState("alafasy");
  const [showPicker, setShowPicker] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | loading | playing | paused
  const [speed, setSpeed] = useState(1.0);
  const reciter = RECITERS.find(r => r.id === reciterId) || RECITERS[0];

  const ctxRef   = useRef(null);  // AudioContext
  const srcRef   = useRef(null);  // AudioBufferSourceNode en cours
  const stopRef  = useRef(false);

  // Reset quand on change de sourate
  useEffect(() => { stopAll(); }, [surah?.number]);

  const getCtx = () => {
    if (!ctxRef.current || ctxRef.current.state === "closed") {
      ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    return ctxRef.current;
  };

  const stopAll = () => {
    stopRef.current = true;
    if (srcRef.current) { try { srcRef.current.stop(); } catch(e) {} srcRef.current = null; }
    setStatus("idle"); setAutoScroll(false);
  };

  const playChain = async (rec, surahNum, verseList, idx) => {
    if (stopRef.current || idx >= verseList.length) {
      setStatus("idle"); setAutoScroll(false); return;
    }
    const v = verseList[idx];
    const proxyUrl = window.location.origin + "/api/audio?slug=" + rec.slug + "&v=" + gv(surahNum, v.number);
    setStatus("loading");
    try {
      const ctx = getCtx();
      if (ctx.state === "suspended") await ctx.resume();

      const resp = await fetch(proxyUrl, { cache: "no-store" });
      if (!resp.ok) throw new Error("Proxy HTTP " + resp.status);

      const ct = resp.headers.get("content-type") || "";
      if (!ct.includes("audio")) throw new Error("Type invalide: " + ct + " (SW actif?)");

      const buf = await resp.arrayBuffer();
      if (stopRef.current) return;

      const audioBuf = await ctx.decodeAudioData(buf);
      if (stopRef.current) return;

      const src = ctx.createBufferSource();
      src.buffer = audioBuf;
      src.playbackRate.value = speed;
      src.connect(ctx.destination);
      src.onended = () => { if (!stopRef.current) playChain(rec, surahNum, verseList, idx + 1); };

      if (srcRef.current) { try { srcRef.current.stop(); } catch(e) {} }
      srcRef.current = src;
      src.start(0);

      setStatus("playing"); setAutoScroll(true);
    } catch(e) {
      if (!stopRef.current) { setStatus("idle"); alert("Erreur: " + e.message); }
    }
  };

  const handlePlay = () => {
    if (!verses?.length) return;
    // Débloquer AudioContext dans le geste utilisateur (synchrone)
    try { getCtx().resume(); } catch(e) {}
    stopRef.current = false;
    playChain(reciter, surah.number, verses, 0);
  };

  const handlePause = () => {
    stopRef.current = true;
    if (srcRef.current) { try { srcRef.current.stop(); } catch(e) {} srcRef.current = null; }
    if (ctxRef.current) ctxRef.current.suspend();
    setStatus("paused"); setAutoScroll(false);
  };

  const handleStop = () => stopAll();

  const handleSpeed = (v) => {
    setSpeed(v);
    if (srcRef.current) srcRef.current.playbackRate.value = v;
    setScrollSpeed(Math.round(v * 2));
  };

  const changeReciter = (id) => {
    setReciterId(id); setShowPicker(false);
    stopAll();
  };

  const btnStyle = (bg, active) => ({
    flex:1, padding:"9px 4px", borderRadius:"10px", border:"none",
    background: active ? bg : bg + "88",
    color:"#1A1A1A", fontWeight:"bold", fontSize:"0.82rem", cursor:"pointer",
  });

  const statusLabel = status === "loading" ? "⏳ Chargement…" : status === "playing" ? "▶ En lecture" : status === "paused" ? "⏸ En pause" : "";

  return (
    <div style={{width:"100%", display:"flex", flexDirection:"column", gap:"6px"}}>
      {/* Récitateur */}
      <div style={{position:"relative", display:"inline-block"}}>
        <button onClick={() => setShowPicker(p => !p)}
          style={{background:"rgba(15,23,42,0.12)", border:"1px solid rgba(15,23,42,0.12)", borderRadius:"10px", padding:"6px 12px", color:"#1A1A1A", fontSize:"0.8rem", fontWeight:"bold", cursor:"pointer"}}>
          🎙️ {reciter.name} ▾
        </button>
        {showPicker && <div style={{position:"fixed",top:0,left:0,right:0,bottom:0,zIndex:40}} onClick={() => setShowPicker(false)}/>}
        {showPicker && (
          <div style={{position:"absolute",top:"calc(100% + 4px)",left:0,zIndex:50,background:"#ffffff",border:"1px solid rgba(15,23,42,0.12)",borderRadius:"12px",padding:"6px",minWidth:"180px",boxShadow:"0 8px 32px rgba(15,23,42,0.15)"}}>
            <p style={{color:"#64748b",fontSize:"0.65rem",fontWeight:"bold",padding:"3px 10px 6px",borderBottom:"1px solid rgba(15,23,42,0.08)",marginBottom:"4px"}}>Récitateur</p>
            {RECITERS.map(r => (
              <button key={r.id} onClick={() => changeReciter(r.id)}
                style={{display:"block",width:"100%",textAlign:"left",padding:"9px 10px",borderRadius:"8px",border:"none",background:r.id===reciterId?"rgba(16,185,129,0.2)":"transparent",color:r.id===reciterId?"#047857":"white",fontSize:"0.85rem",fontWeight:"bold",cursor:"pointer"}}>
                {r.id===reciterId ? "▶ " : "   "}{r.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Statut */}
      {statusLabel && <p style={{color:"#64748b",fontSize:"0.7rem",margin:0,fontStyle:"italic"}}>{statusLabel}</p>}

      {/* Play / Pause / Stop */}
      <div style={{display:"flex", gap:"6px"}}>
        <button onClick={handlePlay}  style={btnStyle("#16a34a", status !== "playing")}>▶ PLAY</button>
        <button onClick={handlePause} style={btnStyle("#d97706", status === "playing")}>⏸ PAUSE</button>
        <button onClick={handleStop}  style={btnStyle("#dc2626", status !== "idle")}>⏹ STOP</button>
      </div>

      {/* Vitesse */}
      <div style={{background:"rgba(15,23,42,0.05)",borderRadius:"10px",padding:"7px 10px",display:"flex",alignItems:"center",gap:"8px"}}>
        <span style={{color:"#64748b",fontSize:"0.7rem",whiteSpace:"nowrap"}}>Vitesse : <strong style={{color:"#1A1A1A"}}>{speed.toFixed(1)}x</strong></span>
        <input type="range" min="0.5" max="2.0" step="0.1" value={speed}
          onChange={e => handleSpeed(parseFloat(e.target.value))}
          style={{flex:1, accentColor:"#10b981"}}/>
      </div>
    </div>
  );
}







// ════════════════════════════════════════════════════════════════════
// COMPOSANT — QuranReader
// ════════════════════════════════════════════════════════════════════
function QuranReader({ initialSurahNum, initialVerseNum, onNavConsumed, juzBounds, checked, toggle, counts }) {
  const quranBM = useBookmarks("quran");
  const [currentSurah, setCurrentSurah] = useState(() =>
    initialSurahNum ? QURAN_SURAHS[initialSurahNum - 1] : null
  );
  const [filter, setFilter] = useState("");
  const [autoScroll, setAutoScroll] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(3);
  const [targetVerse, setTargetVerse] = useState(initialVerseNum || null);
  const [bookmarkToast, setBookmarkToast] = useState(null);
  const [dlStatus, setDlStatus] = useState(() => {
    const s = {};
    Object.keys(EMBEDDED_VERSES).forEach(n => { s[Number(n)] = "done"; });
    return s;
  });
  const [activeJuzBounds, setActiveJuzBounds] = useState(juzBounds || null);
  const verseRefs = useRef({});
  const scrollRef = useRef(null);
  const touchRef = useRef({ startX: 0, startY: 0 });
  const { verses, loading: versesLoading, error: versesError } = useVerses(currentSurah?.number);

  useEffect(() => {
    if (initialSurahNum) setCurrentSurah(QURAN_SURAHS[initialSurahNum - 1]);
    if (initialVerseNum) setTargetVerse(initialVerseNum);
    if (juzBounds) setActiveJuzBounds(juzBounds);
  }, [initialSurahNum, initialVerseNum, juzBounds]);

  const autoScrollRef = useRef(null);
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      const speed = [0, 0.3, 0.5, 0.8, 1.2, 1.8, 2.5][scrollSpeed] || 0.8;
      autoScrollRef.current = setInterval(() => {
        if (scrollRef.current) scrollRef.current.scrollTop += speed;
      }, 16);
    } else if (autoScrollRef.current) { clearInterval(autoScrollRef.current); }
    return () => { if (autoScrollRef.current) clearInterval(autoScrollRef.current); };
  }, [autoScroll, scrollSpeed]);

  const handleTouchStart = (e) => {
    touchRef.current = { startX: e.touches[0].clientX, startY: e.touches[0].clientY };
  };
  const handleTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touchRef.current.startX;
    const dy = Math.abs(e.changedTouches[0].clientY - touchRef.current.startY);
    if (Math.abs(dx) > 60 && dy < 40) {
      if (dx < 0 && currentSurah && currentSurah.number < 114) setCurrentSurah(QURAN_SURAHS[currentSurah.number]);
      else if (dx > 0 && currentSurah && currentSurah.number > 1) setCurrentSurah(QURAN_SURAHS[currentSurah.number - 2]);
    }
  };

  const downloadSurah = async (surah, e) => {
    if (e) e.stopPropagation();
    setDlStatus(s => ({ ...s, [surah.number]: "loading" }));
    try {
      await fetchSurahFromAPI(surah.number);
      setDlStatus(s => ({ ...s, [surah.number]: "done" }));
    } catch {
      setDlStatus(s => ({ ...s, [surah.number]: "error" }));
    }
  };



  useEffect(() => {
    if (!targetVerse) return;
    const attempt = (tries = 0) => {
      const el = verseRefs.current[targetVerse];
      if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); setTargetVerse(null); setTimeout(() => onNavConsumed?.(), 1500); }
      else if (tries < 20) { setTimeout(() => attempt(tries + 1), 300); }
    };
    const t = setTimeout(() => attempt(), 500);
    return () => clearTimeout(t);
  }, [targetVerse, currentSurah, verses]);
  useEffect(() => {
    if (bookmarkToast) { const t = setTimeout(() => setBookmarkToast(null), 2500); return () => clearTimeout(t); }
  }, [bookmarkToast]);
  const handleVerseBookmark = useCallback((verseNum) => {
    if (!currentSurah) return;
    quranBM.save({ surah: currentSurah.number, verse: verseNum, surahName: currentSurah.name, surahArabic: currentSurah.arabic, note: "" });
    setBookmarkToast({ verse: verseNum, surahName: currentSurah.name });
  }, [currentSurah, quranBM]);
  const filtered = QURAN_SURAHS.filter(s => s.name.toLowerCase().includes(filter.toLowerCase()) || s.arabic.includes(filter) || String(s.number).includes(filter));
  const getJuzFilteredVerses = (rawVerses) => {
    if (!activeJuzBounds || !currentSurah) return rawVerses;
    const { startSurah, startVerse, endSurah, endVerse } = activeJuzBounds;
    return rawVerses.filter(v => {
      const sn = currentSurah.number;
      if (sn === startSurah && sn === endSurah) return v.number >= startVerse && v.number <= endVerse;
      if (sn === startSurah) return v.number >= startVerse;
      if (sn === endSurah)   return v.number <= endVerse;
      return true;
    });
  };

  if (currentSurah) {
    return (
      <div className="flex flex-col" style={{ height: "100%" }} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <AnimatePresence>
          {bookmarkToast && (
            <motion.div initial={{ opacity: 0, y: -40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 bg-amber-500 text-white text-sm font-bold rounded-2xl shadow-xl shadow-amber-500/30 whitespace-nowrap">
              🔖 Verset {bookmarkToast.verse} sauvegardé !
            </motion.div>
          )}
        </AnimatePresence>
        <div className="px-4 py-3 bg-creme backdrop-blur-xl border-b border-slate-200 shrink-0 space-y-2">
          {/* Ligne titre */}
          <div className="flex items-center gap-2">
            <button onClick={() => { setCurrentSurah(null); setAutoScroll(false); }} className="p-2 hover:bg-slate-100 rounded-xl transition-all text-slate-500 hover:text-encre"><ChevronLeft className="w-5 h-5"/></button>
            <div className="flex-1 text-center">
              <p className="font-bold text-encre text-sm">{currentSurah.name}</p>
              <p className="text-slate-500 text-xs">{versesLoading ? "⏳ Chargement…" : verses.length > 0 ? `${verses.length} versets · Juz ${currentSurah.juz}` : `${currentSurah.verses} versets · Juz ${currentSurah.juz}`}</p>
            </div>
            <div className="flex gap-1">
              <button onClick={() => currentSurah.number > 1 && setCurrentSurah(QURAN_SURAHS[currentSurah.number - 2])} disabled={currentSurah.number === 1} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-encre disabled:opacity-30"><ChevronLeft className="w-4 h-4"/></button>
              <span className="text-xs text-slate-400 self-center px-1">{currentSurah.number}/114</span>
              <button onClick={() => currentSurah.number < 114 && setCurrentSurah(QURAN_SURAHS[currentSurah.number])} disabled={currentSurah.number === 114} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-encre disabled:opacity-30"><ChevronRight className="w-4 h-4"/></button>
              <button onClick={() => toggle(currentSurah.number)} className={`p-2 rounded-xl transition-all ${checked[currentSurah.number] ? "text-emerald-700 bg-emerald-500/15" : "text-slate-500 hover:text-emerald-700 hover:bg-slate-100"}`}><CheckCircle className="w-5 h-5"/></button>
            </div>
          </div>
          {/* Lecteur Imam — lecture + auto-scroll combinés */}
          <ImamAudioButton surah={currentSurah} verses={verses} autoScroll={autoScroll} setAutoScroll={setAutoScroll} scrollRef={scrollRef} scrollSpeed={scrollSpeed} setScrollSpeed={setScrollSpeed}/>
        </div>
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-6 space-y-4">
          <div className="text-center mb-8">
            <p className="text-5xl font-serif text-encre mb-2" dir="rtl" lang="ar">{currentSurah.arabic}</p>
            <p className="text-slate-500 text-sm">{currentSurah.name} · {currentSurah.verses} versets</p>
            {currentSurah.number !== 9 && <p className="text-2xl font-serif text-emerald-700 mt-4" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>}
          </div>
          {versesLoading && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-blue-500/10 border border-blue-500/20 rounded-2xl">
                <div className="flex gap-1">{[...Array(3)].map((_,i) => (<motion.div key={i} className="w-2 h-2 bg-blue-400 rounded-full" animate={{ y: [0,-6,0] }} transition={{ duration: 0.6, delay: i * 0.15, repeat: Infinity }}/>))}</div>
                <div><p className="text-blue-700 text-sm font-semibold">Chargement en cours…</p><p className="text-slate-400 text-xs">Récupération des versets (arabe · phonétique · français)</p></div>
              </div>
              {Array.from({ length: 4 }, (_, i) => (<div key={i} className="p-4 rounded-2xl bg-slate-50 animate-pulse space-y-3"><div className="h-8 bg-slate-100 rounded-xl"/><div className="h-3 bg-blue-500/10 rounded-lg w-3/4"/><div className="h-3 bg-slate-50 rounded-lg w-2/3"/></div>))}
            </div>
          )}
          {versesError === "not_embedded" && (
            <div className="text-center py-10 space-y-4 px-4">
              <p className="text-4xl">⬇️</p>
              <p className="text-encre font-bold text-sm">Sourate non téléchargée</p>
              <p className="text-slate-500 text-xs leading-relaxed max-w-xs mx-auto">Cette sourate doit être téléchargée avant d'être lue. Reviens à la liste et appuie sur ⬇ à côté de son nom.</p>
              <button onClick={() => setCurrentSurah(null)} className="px-5 py-2.5 bg-blue-500/15 text-blue-700 border border-blue-500/25 rounded-2xl text-sm font-bold hover:bg-blue-500/25 transition-all">← Retour à la liste</button>
            </div>
          )}
          {versesError === "api_error" && (
            <div className="text-center py-8 space-y-3 px-4">
              <p className="text-4xl">⚠️</p>
              <p className="text-orange-700 text-sm font-semibold">Erreur de chargement</p>
              <p className="text-slate-500 text-xs">Vérifie ta connexion et réessaie.</p>
              <button onClick={() => { if (!currentSurah) return; const n = currentSurah.number; _versesMemCache.delete(n); setCurrentSurah(null); setTimeout(() => setCurrentSurah(QURAN_SURAHS[n - 1]), 100); }}
                className="px-5 py-2.5 bg-emerald-500/15 text-emerald-700 border border-emerald-500/25 rounded-2xl text-sm font-bold hover:bg-emerald-500/25 transition-all">🔄 Réessayer</button>
              <button onClick={() => setCurrentSurah(null)} className="block mx-auto px-4 py-2 bg-slate-100 text-slate-500 rounded-xl text-xs hover:bg-slate-200 transition-all">← Retour à la liste</button>
            </div>
          )}
          {!versesLoading && !versesError && verses.length > 0 && (
            <div className="space-y-3">
              {getJuzFilteredVerses(verses).map((v, i) => (
                <motion.div key={v.number} ref={el => { verseRefs.current[v.number] = el; }}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.015, 0.5) }}
                  onClick={() => handleVerseBookmark(v.number)}
                  className={`group relative p-4 rounded-2xl cursor-pointer select-none hover:bg-amber-500/6 active:bg-amber-500/15 border transition-all duration-150 ${targetVerse === v.number ? "border-emerald-500/50 bg-emerald-500/8" : "border-transparent hover:border-amber-500/15"}`}>
                  <div className="absolute right-3 top-3 opacity-0 group-hover:opacity-40 transition-all"><Bookmark className="w-4 h-4 text-amber-700"/></div>
                  <div className="flex items-start gap-3 mb-2">
                    <span className="w-7 h-7 rounded-full bg-emerald-500/15 border border-emerald-500/20 text-emerald-700 text-xs font-bold flex items-center justify-center shrink-0 mt-1 select-none">{v.number}</span>
                    {v.tajweed ? (
                      <p className="text-right text-encre leading-[2.5] flex-1 select-text" dir="rtl" lang="ar"
                        style={{ fontSize: "clamp(1.2rem, 4.5vw, 1.7rem)", fontFamily: "'Amiri Quran','Scheherazade New',serif", color:"#1A1A1A" }}
                        dangerouslySetInnerHTML={{ __html: v.tajweed }}/>
                    ) : (
                      <p className="text-right font-serif text-encre leading-[2.4] flex-1 select-text" dir="rtl" lang="ar" style={{ fontSize: "clamp(1.2rem, 4.5vw, 1.6rem)" }}>{v.arabic}</p>
                    )}
                  </div>
                  {v.transliteration && <p className="ml-10 text-xs text-slate-500 italic leading-relaxed mb-1.5 select-text" dir="ltr">{v.transliteration}</p>}
                  {v.french && <p className="ml-10 text-sm text-slate-500 italic leading-relaxed bg-slate-50 rounded-xl px-3 py-2 select-text">{v.french}</p>}
                </motion.div>
              ))}
            </div>
          )}
          <div className="mt-8 pt-8 border-t border-slate-200 text-center space-y-4">
            <p className="text-slate-500 text-sm">Fin de {currentSurah.name}</p>
            {!checked[currentSurah.number] && (
              <button onClick={() => toggle(currentSurah.number)} className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold rounded-2xl shadow-lg text-sm hover:shadow-emerald-500/25 transition-all">✅ Marquer comme lue</button>
            )}
            {currentSurah.number < 114 && (
              <button onClick={() => setCurrentSurah(QURAN_SURAHS[currentSurah.number])} className="block mx-auto text-slate-500 hover:text-encre text-sm transition-all">Sourate suivante : {QURAN_SURAHS[currentSurah.number].name} →</button>
            )}
          </div>
          <div className="h-10"/>
        </div>
      </div>
    );
  }

  const downloadedCount = Object.values(dlStatus).filter(v => v === "done").length;
  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">
      <div className="flex items-center gap-3">
        <input type="text" value={filter} onChange={e => setFilter(e.target.value)} placeholder="Rechercher une sourate..."
          className="flex-1 bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3 text-encre placeholder-slate-400 text-sm focus:outline-none focus:border-emerald-500/40 transition-all"/>
        <div className="text-right shrink-0">
          <p className="text-emerald-700 font-bold text-sm">{counts.surahChecked}/114 lues</p>
          {counts.surahChecked > 0 && (
            <button onClick={() => { if(window.confirm("Réinitialiser les sourates lues ?")) resetChecked(); }}
              className="text-slate-400 text-xs hover:text-red-700 transition-all mt-0.5 block">🗑️ Réinitialiser</button>
          )}
        </div>
      </div>
      <div className="p-3 bg-blue-500/8 border border-blue-500/20 rounded-2xl flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-blue-700 text-xs font-semibold">📥 {downloadedCount}/114 sourates disponibles hors-ligne</p>
          <p className="text-slate-400 text-xs mt-0.5">Appuie sur ⬇ pour télécharger une sourate avant de la lire</p>
        </div>
        <div className="w-16 shrink-0">
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-blue-400 rounded-full transition-all duration-500" style={{ width: `${(downloadedCount / 114) * 100}%` }}/></div>
          <p className="text-blue-700 text-xs text-center mt-1 font-bold">{Math.round((downloadedCount/114)*100)}%</p>
        </div>
      </div>
      <div className="space-y-2">
        {filtered.map((s, i) => {
          const status = dlStatus[s.number];
          const isDone = status === "done";
          const isLoading = status === "loading";
          const isError = status === "error";
          const isEmbedded = !!EMBEDDED_VERSES[s.number];
          return (
            <motion.div key={s.number} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.01, 0.3) }}
              className={`flex items-center gap-3 p-3.5 rounded-2xl border transition-all ${checked[s.number] ? "bg-emerald-500/10 border-emerald-500/25" : isDone ? "bg-slate-50 border-blue-500/15" : "bg-slate-50 border-slate-200"}`}>
              <div onClick={() => toggle(s.number)} className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 cursor-pointer transition-all ${checked[s.number] ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}>
                {checked[s.number] ? <CheckCircle className="w-5 h-5"/> : s.number}
              </div>
              <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setCurrentSurah(s)}>
                <p className="font-semibold text-encre text-sm">{s.name}</p>
                <p className="text-xs text-slate-400">{s.verses} versets · Juz {s.juz}</p>
              </div>
              <p className="text-xl font-serif text-slate-500 shrink-0 hidden sm:block" dir="rtl">{s.arabic}</p>
              {isDone ? (
                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" title={isEmbedded ? "Intégrée" : "Téléchargée"}><span className="text-sm">{isEmbedded ? "✨" : "✅"}</span></div>
              ) : isLoading ? (
                <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center shrink-0"><motion.div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full" animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}/></div>
              ) : (
                <button onClick={(e) => downloadSurah(s, e)} title="Télécharger pour lire hors-ligne"
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all ${isError ? "bg-red-500/20 text-red-700 hover:bg-red-500/30" : "bg-slate-100 text-slate-500 hover:bg-blue-500/20 hover:text-blue-700"}`}>
                  <span className="text-sm">{isError ? "↺" : "⬇"}</span>
                </button>
              )}
              <button onClick={() => setCurrentSurah(s)} className="p-2 text-slate-400 hover:text-encre hover:bg-slate-100 rounded-xl transition-all shrink-0"><ChevronRight className="w-4 h-4"/></button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
// DONNÉES VERSETS INTÉGRÉES
// ════════════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════════
// API & HOOKS VERSETS
// ════════════════════════════════════════════════════════════════════
const _versesMemCache = new Map();
const _fetchWithTimeout = (url, ms = 10000) => {
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { signal: ctrl.signal }).finally(() => clearTimeout(tid));
};

const TAJWEED_COLOR_MAP = {
  ham_wasl:"#8A94A6", slnt:"#8A94A6", laam_shamsiyya:"#8A94A6",
  madda_normal:"#2563EB", madda_permissible:"#0E7490",
  madda_necessary:"#2B4FBB", madda_obligatory:"#1D4ED8",
  qalaqah:"#B45309", ikhafa_shafawi:"#BE185D", ikhafa:"#BE185D",
  idgham_ghunnah:"#15803D", idgham_wo_ghunnah:"#2E8B57",
  idgham_mutajanisayn:"#1F7A3F", idgham_mutaqaribayn:"#2F855A",
  iqlab:"#C2410C", ghunnah:"#15803D", idghaam_shafawi:"#2F855A",
};

// ── Tajweed offline : détecte les règles directement dans le texte arabe ──
// Fonctionne sans API pour TOUTES les sourates
function applyOfflineTajweed(arabic) {
  if (!arabic) return arabic;
  const SUKUN  = "\u0652"; // ْ
  const SHADDA = "\u0651"; // ّ
  const FATHA  = "\u064E"; // َ
  const DAMMA  = "\u064F"; // ُ
  const KASRA  = "\u0650"; // ِ
  const SUPERALIF = "\u0670"; // ٰ
  const QALQALA = new Set(["ق","ط","ب","ج","د"]);
  const SUN_LETTERS = new Set(["ت","ث","د","ذ","ر","ز","س","ش","ص","ض","ط","ظ","ل","ن"]);

  const chars = [...arabic];
  let out = "";
  let i = 0;

  while (i < chars.length) {
    const ch    = chars[i];
    const next1 = chars[i+1] || "";
    const next2 = chars[i+2] || "";
    const next3 = chars[i+3] || "";

    // 1. Qalqala : lettre ق ط ب ج د + sukun
    if (QALQALA.has(ch) && next1 === SUKUN) {
      out += `<span style="color:#B45309">${ch}${SUKUN}</span>`;
      i += 2; continue;
    }

    // 2. Ghunna : ن ou م avec shadda
    if ((ch === "ن" || ch === "م") && next1 === SHADDA) {
      out += `<span style="color:#15803D">${ch}${SHADDA}</span>`;
      i += 2; continue;
    }

    // 3. Madd : ا après fatha, و après damma, ي après kasra
    //    Détecte le triplet voyelle+lettre_madd
    if (ch === FATHA && next1 === "ا") {
      out += `${FATHA}<span style="color:#2563EB">ا</span>`;
      i += 2; continue;
    }
    if (ch === DAMMA && next1 === "و") {
      out += `${DAMMA}<span style="color:#2563EB">و</span>`;
      i += 2; continue;
    }
    if (ch === KASRA && next1 === "ي") {
      out += `${KASRA}<span style="color:#2563EB">ي</span>`;
      i += 2; continue;
    }
    // Superalif madd (ٰ)
    if (ch === SUPERALIF) {
      out += `<span style="color:#0E7490">${ch}</span>`;
      i++; continue;
    }

    // 4. Laam shamsiyya : ل dans ال suivi d'une lettre solaire
    if (ch === "ل" && next1 === SUKUN && SUN_LETTERS.has(next2)) {
      out += `<span style="color:#8A94A6">ل${SUKUN}</span>`;
      i += 2; continue;
    }

    // 5. Hamza wasla ٱ
    if (ch === "ٱ") {
      out += `<span style="color:#8A94A6">ٱ</span>`;
      i++; continue;
    }

    // 6. Ikhfa / tanwin + lettre d'ikhfa
    const IKHFA_LETTERS = new Set(["ت","ث","ج","د","ذ","ز","س","ش","ص","ض","ط","ظ","ف","ق","ك"]);
    if ((ch === "ن" || (ch === "\u064B" || ch === "\u064C" || ch === "\u064D")) && IKHFA_LETTERS.has(next1)) {
      out += `<span style="color:#BE185D">${ch}</span>`;
      i++; continue;
    }

    out += ch;
    i++;
  }
  return out;
}

function getColorForClass(cls) {
  if (!cls) return null;
  if (TAJWEED_COLOR_MAP[cls]) return TAJWEED_COLOR_MAP[cls];
  for (const part of cls.split(/\s+/)) {
    if (TAJWEED_COLOR_MAP[part]) return TAJWEED_COLOR_MAP[part];
  }
  return null;
}

function parseTajweedHtml(str) {
  if (!str) return str;
  // If the string contains actual tajweed markup from the API — parse it
  if (str.includes("<tajweed")) {
    let result = str.replace(
      /<tajweed class="([^"]+)">([\s\S]*?)<\/tajweed>/g,
      (_, cls, text) => {
        const color = getColorForClass(cls);
        return color ? `<span style="color:${color}">${text}</span>` : text;
      }
    );
    result = result.replace(/<(?!\/?span[^>]*>)[^>]+>/g, "");
    return result;
  }
  // No API markup — apply offline tajweed detection
  return applyOfflineTajweed(str);
}

async function fetchFromQuranCom(surahNumber) {
  // Use verse-level tajweed field (more reliable than word-level)
  const pages = surahNumber <= 9 ? 1 : surahNumber <= 50 ? 2 : 3;
  let allVerses = [];
  for (let page = 1; page <= pages; page++) {
    const url = `https://api.quran.com/api/v4/verses/by_chapter/${surahNumber}` +
      `?words=true&word_fields=text_uthmani,text_uthmani_tajweed,transliteration&translations=136&per_page=300&page=${page}`;
    const r = await _fetchWithTimeout(url, 12000);
    if (!r.ok) throw new Error("quran.com indisponible");
    const d = await r.json();
    if (!d.verses?.length) break;
    allVerses = [...allVerses, ...d.verses];
    if (!d.pagination?.next_page) break;
  }
  if (!allVerses.length) throw new Error("Aucun verset");
  return allVerses.map(v => {
    const words = (v.words || []).filter(w => w.char_type_name !== "end");
    const arabic = words.map(w => w.text_uthmani || "").join(" ");
    // Build tajweed: use word tajweed if available, fallback to word arabic
    const tajweedParts = words.map(w => {
      const raw = w.text_uthmani_tajweed;
      if (raw && raw.includes("<tajweed")) return parseTajweedHtml(raw);
      return `<span style="color:white">${w.text_uthmani || ""}</span>`;
    });
    const tajweed = tajweedParts.join(" ");
    const translit = words.map(w => w.transliteration?.text || "").join(" ");
    return {
      number: v.verse_number,
      arabic,
      tajweed,
      transliteration: translit,
      french: v.translations?.[0]?.text?.replace(/<sup[^>]*>.*?<\/sup>/g, "") || "",
    };
  });
}

async function fetchSurahFromAPI(surahNumber) {
  try { const verses = await fetchFromQuranCom(surahNumber); if (verses.length > 0) return verses; } catch {}
  try {
    const [a, f] = await Promise.all([
      _fetchWithTimeout(`https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`),
      _fetchWithTimeout(`https://api.alquran.cloud/v1/surah/${surahNumber}/fr.hamidullah`)
    ]);
    if (a.ok && f.ok) {
      const [ad, fd] = await Promise.all([a.json(), f.json()]);
      if (ad.code === 200 && fd.code === 200) {
        return ad.data.ayahs.map((v, i) => ({ number: v.numberInSurah, arabic: v.text, tajweed: null, transliteration: "", french: fd.data.ayahs[i]?.text || "" }));
      }
    }
  } catch {}
  try {
    const base = `https://corsproxy.io/?https://api.alquran.cloud/v1/surah/${surahNumber}`;
    const [a, f] = await Promise.all([_fetchWithTimeout(`${base}/quran-uthmani`), _fetchWithTimeout(`${base}/fr.hamidullah`)]);
    if (a.ok && f.ok) {
      const [ad, fd] = await Promise.all([a.json(), f.json()]);
      if (ad.code === 200 && fd.code === 200) {
        return ad.data.ayahs.map((v, i) => ({ number: v.numberInSurah, arabic: v.text, tajweed: null, transliteration: "", french: fd.data.ayahs[i]?.text || "" }));
      }
    }
  } catch {}
  throw new Error("Toutes les sources ont échoué");
}

// ── Versets pour le professeur (114 sourates) : numérotation réelle conservée pour l'audio
function stripBasmalaPrefix(text, surahNum, verseNum) {
  if (surahNum === 1 || verseNum !== 1 || !text) return text;
  const words = text.trim().split(/\s+/);
  if (words.length > 4 && normalizeAr(words.slice(0, 4).join(" ")) === "بسم الله الرحمن الرحيم") return words.slice(4).join(" ");
  return text;
}
async function loadSurahForCoach(num) {
  const raw = EMBEDDED_VERSES[num] || await fetchSurahFromAPI(num);
  return raw
    .map(v => ({ n: v.number, ar: stripBasmalaPrefix(v.arabic, num, v.number), tr: v.transliteration || "", fr: v.french || "" }))
    .filter(v => v.ar);
}
const SURAH_INDEX = QURAN_SURAHS.map(x => ({ number: x.number, name: x.name, arabic: x.arabic, verses: x.verses }));

function cleanBasmala(verses, surahNumber) {
  if (!verses || verses.length === 0) return verses;
  if (surahNumber === 1) return verses;
  const first = verses[0];
  const isBasmala = first && (first.arabic?.includes('بِسْمِ اللَّهِ') || first.arabic?.includes('بِسْمِ ٱللَّهِ') || first.arabic?.includes('بسم الله') || (first.number === 1 && first.arabic?.startsWith('بِسْمِ')));
  if (!isBasmala) return verses;
  return verses.slice(1).map((v, i) => ({ ...v, number: i + 1 }));
}

function useVerses(surahNumber) {
  const embedded = surahNumber ? EMBEDDED_VERSES[surahNumber] : null;
  // Enrich embedded verses with offline tajweed if no tajweed field yet
  const enriched = useMemo(() => {
    if (!embedded) return null;
    return embedded.map(v => ({
      ...v,
      tajweed: v.tajweed || applyOfflineTajweed(v.arabic),
    }));
  }, [embedded]);
  const [state, setState] = useState(() => {
    if (!surahNumber) return { verses: [], loading: false, error: null };
    if (enriched) return { verses: cleanBasmala(enriched, surahNumber), loading: false, error: null };
    if (_versesMemCache.has(surahNumber)) return { verses: cleanBasmala(_versesMemCache.get(surahNumber), surahNumber), loading: false, error: null };
    return { verses: [], loading: true, error: null };
  });
  useEffect(() => {
    if (!surahNumber) return;
    if (enriched) { setState({ verses: cleanBasmala(enriched, surahNumber), loading: false, error: null }); return; }
    if (_versesMemCache.has(surahNumber)) { setState({ verses: cleanBasmala(_versesMemCache.get(surahNumber), surahNumber), loading: false, error: null }); return; }
    setState({ verses: [], loading: true, error: null });
    const tryLoad = async (attempts = 0) => {
      try {
        const raw = await fetchSurahFromAPI(surahNumber);
        // Apply offline tajweed to any verse that didn't get API tajweed
        const enrichedRaw = raw.map(v => ({
          ...v,
          tajweed: v.tajweed || applyOfflineTajweed(v.arabic),
        }));
        const verses = cleanBasmala(enrichedRaw, surahNumber);
        _versesMemCache.set(surahNumber, verses);
        setState({ verses, loading: false, error: null });
      } catch {
        if (attempts < 2) { setTimeout(() => tryLoad(attempts + 1), 1500); }
        else { setState({ verses: [], loading: false, error: "api_error" }); }
      }
    };
    tryLoad();
  }, [surahNumber]);
  return state;
}

function getVerseText(surah, verse) {
  return EMBEDDED_VERSES[surah]?.[verse - 1]?.arabic || "﴿ " + verse + " ﴾";
}

// ════════════════════════════════════════════════════════════════════
// COMPOSANT — Stats Drawer
// ════════════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════════
// ROOT APP — PAGES (avec Learn)
// ════════════════════════════════════════════════════════════════════
const PAGES = [
  { key: "home",    icon: "🏠", shortLabel: "Accueil"   },
  { key: "quran",   icon: "📖", shortLabel: "Coran"     },
  { key: "program", icon: "📅", shortLabel: "Khatm"     },
  { key: "adhkar",  icon: "📿", shortLabel: "Adhkar"    },
  { key: "learn",   icon: "🎓", shortLabel: "Apprendre" },
];
const PAGE_ACCENT = { home: "#E30613", quran: "#00A19A", program: "#0F4C9B", bookmarks: "#F58220", adhkar: "#00A19A", learn: "#0F4C9B" };

const JUZ_EXACT = [
  { juz:1,  startSurah:1,  startVerse:1,   endSurah:2,  endVerse:141 },
  { juz:2,  startSurah:2,  startVerse:142, endSurah:2,  endVerse:252 },
  { juz:3,  startSurah:2,  startVerse:253, endSurah:3,  endVerse:92  },
  { juz:4,  startSurah:3,  startVerse:93,  endSurah:4,  endVerse:23  },
  { juz:5,  startSurah:4,  startVerse:24,  endSurah:4,  endVerse:147 },
  { juz:6,  startSurah:4,  startVerse:148, endSurah:5,  endVerse:81  },
  { juz:7,  startSurah:5,  startVerse:82,  endSurah:6,  endVerse:110 },
  { juz:8,  startSurah:6,  startVerse:111, endSurah:7,  endVerse:87  },
  { juz:9,  startSurah:7,  startVerse:88,  endSurah:8,  endVerse:40  },
  { juz:10, startSurah:8,  startVerse:41,  endSurah:9,  endVerse:92  },
  { juz:11, startSurah:9,  startVerse:93,  endSurah:11, endVerse:5   },
  { juz:12, startSurah:11, startVerse:6,   endSurah:12, endVerse:52  },
  { juz:13, startSurah:12, startVerse:53,  endSurah:14, endVerse:52  },
  { juz:14, startSurah:15, startVerse:1,   endSurah:16, endVerse:128 },
  { juz:15, startSurah:17, startVerse:1,   endSurah:18, endVerse:74  },
  { juz:16, startSurah:18, startVerse:75,  endSurah:20, endVerse:135 },
  { juz:17, startSurah:21, startVerse:1,   endSurah:22, endVerse:78  },
  { juz:18, startSurah:23, startVerse:1,   endSurah:25, endVerse:20  },
  { juz:19, startSurah:25, startVerse:21,  endSurah:27, endVerse:55  },
  { juz:20, startSurah:27, startVerse:56,  endSurah:29, endVerse:45  },
  { juz:21, startSurah:29, startVerse:46,  endSurah:33, endVerse:30  },
  { juz:22, startSurah:33, startVerse:31,  endSurah:36, endVerse:27  },
  { juz:23, startSurah:36, startVerse:28,  endSurah:39, endVerse:31  },
  { juz:24, startSurah:39, startVerse:32,  endSurah:41, endVerse:46  },
  { juz:25, startSurah:41, startVerse:47,  endSurah:45, endVerse:37  },
  { juz:26, startSurah:46, startVerse:1,   endSurah:51, endVerse:30  },
  { juz:27, startSurah:51, startVerse:31,  endSurah:57, endVerse:29  },
  { juz:28, startSurah:58, startVerse:1,   endSurah:66, endVerse:12  },
  { juz:29, startSurah:67, startVerse:1,   endSurah:77, endVerse:50  },
  { juz:30, startSurah:78, startVerse:1,   endSurah:114,endVerse:6   },
];

function getJuzStart(juzNum) { return JUZ_EXACT.find(j => j.juz === juzNum); }

export default function App() {
  const [page, setPage] = useState("home");
  const [pageOpts, setPageOpts] = useState({});
  const [statsOpen, setStatsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [recognizeOpen, setRecognizeOpen] = useState(false);
  const [navTarget, setNavTarget] = useState(null);
  const [navConsumed, setNavConsumed] = useState(false);
  const juzProgram = useJuzProgram();
  const fridayKahf = useFridayKahf();
  const { checked, toggle, counts, resetChecked } = useSurahProgress();
  const { settings, today: todayActivity } = useProgress();
  // ── Programme du jour
  const [programItems, setProgramItems] = useState(getProgram);
  const [manualDone, setManualDoneState] = useState(getManualDone);
  const [programEdit, setProgramEdit] = useState(false);
  const [homeTasbih, setHomeTasbih] = useState(null);
  const [recitedTick, setRecitedTick] = useState(0);
  const [dayKey, setDayKey] = useState(localDayKey);
  // ── Rendez-vous quotidien : la « porte » se referme tant que les 5 minutes ne sont pas faites
  const [rdvTick, setRdvTick] = useState(0);
  const [rdvGate, setRdvGate] = useState(() => rdvGateDue());
  const [rdvSetup, setRdvSetup] = useState(false);
  const [rdvManual, setRdvManual] = useState(false);
  const [soirGate, setSoirGate] = useState(() => soirGateDue());
  const [soirManual, setSoirManual] = useState(false);
  // la porte, une fois ouverte, ne se referme que par onClose (pas dès que le quiz est validé)
  const rdvRefresh = useCallback(() => { setRdvTick((t) => t + 1); setRdvGate((g) => g || rdvGateDue()); setSoirGate((g) => g || soirGateDue()); }, []);
  useEffect(() => {
    const id = setInterval(rdvRefresh, 20000);
    document.addEventListener("visibilitychange", rdvRefresh);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", rdvRefresh); };
  }, [rdvRefresh]);
  useEffect(() => {
    const check = () => {
      const k = localDayKey();
      if (k !== dayKey) { setDayKey(k); setManualDoneState(getManualDone()); setRecitedTick(t => t + 1); }
    };
    const id = setInterval(check, 30000);
    document.addEventListener("visibilitychange", check); // au retour sur l'app
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", check); };
  }, [dayKey]);
  // modifie les compteurs d'adhkar du jour (et compte les adhkar complétés dans l'objectif)
  const updateRecited = useCallback((updater) => {
    const prev = loadRecitedToday();
    const next = typeof updater === "function" ? updater(prev) : updater;
    ADHKAR_SLOTS.forEach(d => { if ((prev[d.id] || 0) < d.repetition && (next[d.id] || 0) >= d.repetition) logActivity("adhkar"); });
    saveRecitedToday(next);
    setRecitedTick(t => t + 1);
  }, []);

  // taille du texte arabe (Réglages)
  useEffect(() => { applyArabicScale(settings.arabicScale); }, [settings.arabicScale]);

  const navigate = useCallback((key, opts = {}) => { setPageOpts(opts); setPage(key); }, []);

  // ── Résumé de la révision des 500 mots
  const wordsSummary = () => {
    const cards = Object.values(storage("anki_cards", {}) || {});
    const now = Date.now();
    const learned = cards.filter(c => c?.reps > 0).length;
    const due = cards.filter(c => c?.reps > 0 && c.nextReview <= now).length;
    return { learned, due };
  };
  // ── Données des statistiques (recalculées à l'ouverture)
  const statsData = useMemo(() => {
    if (!statsOpen) return { adhkarTabs: [], words: { learned: 0, due: 0 }, lessonsDone: 0 };
    const recited = loadRecitedToday();
    const adhkarTabs = Object.entries(TAB_LABELS).map(([key, label]) => {
      const list = adhkarOfTab(key);
      return { key, label, total: list.length, done: list.filter(d => (recited[d.id] || 0) >= d.repetition).length };
    });
    return { adhkarTabs, words: wordsSummary(), lessonsDone: Object.keys(storage("lessons_progress", {}) || {}).length };
  }, [statsOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Données résumées pour l'accueil (recalculées à chaque retour sur l'accueil)
  const homeData = useMemo(() => {
    if (page !== "home") return null;
    const recited = loadRecitedToday();
    const slot = (tab) => {
      const list = adhkarOfTab(tab);
      return { done: list.filter(d => (recited[d.id] || 0) >= d.repetition).length, total: list.length };
    };
    const anki = storage("anki_cards", {}) || {};
    const now = Date.now();
    const cards = Object.values(anki);
    const learned = cards.filter(c => c?.reps > 0).length;
    const dueReviews = cards.filter(c => c?.reps > 0 && c.nextReview <= now).length;
    let todayReading = null;
    const p = juzProgram.program;
    if (p.active && p.startDate && p.endDate) {
      const today = localDayKey();
      const d = generateDailyPlan(p.startDate, p.endDate).find(x => x.date === today);
      if (d) {
        const s1 = QURAN_SURAHS[d.startSurah - 1].name, s2 = QURAN_SURAHS[d.endSurah - 1].name;
        todayReading = {
          day: d.day, verseCount: d.verseCount, done: !!juzProgram.dailyCompleted[today],
          label: d.startSurah === d.endSurah ? `${s1} ${d.startVerse} → ${d.endVerse}` : `${s1} ${d.startVerse} → ${s2} ${d.endVerse}`,
        };
      }
    }
    const bookmarksCount = (storage("bookmarks_quran_v3", []) || []).length + (storage("bookmarks_khatm_v3", []) || []).length;
    return {
      adhkar: { matin: slot("matin"), soir: slot("soir") },
      // « à revoir » = mots arrivés à échéance, sinon les nouveaux mots de la prochaine session
      words: { learned, due: dueReviews, nextLesson: (() => { const d = storage("path_progress_v1", { done: {} }).done || {}; let i = 0; while (d[i]) i++; return i < 100 ? i + 1 : null; })() },
      todayReading, bookmarksCount,
    };
  }, [page, juzProgram.program, juzProgram.dailyCompleted, recitedTick, dayKey]);

  // Inject tajweed CSS globally once
  useEffect(() => {
    if (!document.getElementById("tajweed-css")) {
      const s = document.createElement("style");
      s.id = "tajweed-css";
      s.textContent = `
        tajweed[class*="ham_wasl"],tajweed[class*="slnt"],tajweed[class*="laam_shamsiyya"]{color:#8A94A6}
        tajweed[class*="madda_normal"]{color:#2563EB}
        tajweed[class*="madda_permissible"]{color:#0E7490}
        tajweed[class*="madda_necessary"]{color:#2B4FBB}
        tajweed[class*="madda_obligatory"]{color:#1D4ED8}
        tajweed[class*="qalaqah"]{color:#B45309}
        tajweed[class*="ikhafa"]{color:#BE185D}
        tajweed[class*="idgham_ghunnah"]{color:#15803D}
        tajweed[class*="idgham_wo_ghunnah"]{color:#2E8B57}
        tajweed[class*="idgham_mutajanisayn"]{color:#1F7A3F}
        tajweed[class*="idgham_mutaqaribayn"]{color:#2F855A}
        tajweed[class*="iqlab"]{color:#C2410C}
        tajweed[class*="ghunnah"]{color:#15803D}
      `;
      document.head.appendChild(s);
    }
  }, []);

  const handleNavigateToJuz = useCallback((juzNum) => {
    const juzInfo = getJuzStart(juzNum);
    if (!juzInfo) return;
    setNavTarget({ surahNum: juzInfo.startSurah, verseNum: juzInfo.startVerse, bounds: { startSurah: juzInfo.startSurah, startVerse: juzInfo.startVerse, endSurah: juzInfo.endSurah, endVerse: juzInfo.endVerse } });
    setNavConsumed(false);
    navigate("quran");
  }, []);

  // Ouvre directement une sourate dans le lecteur (ex. « Lire Al-Kahf »)
  const openSurah = useCallback((surahNum, verseNum = 1) => {
    setNavTarget({ surahNum, verseNum });
    setNavConsumed(false);
    navigate("quran");
  }, [navigate]);

  const handleNavigateToRange = useCallback((startSurah, startVerse, endSurah, endVerse) => {
    setNavTarget({ surahNum: startSurah, verseNum: startVerse, bounds: { startSurah, startVerse, endSurah, endVerse } });
    setNavConsumed(false);
    navigate("quran");
  }, []);

  const programRows = useMemo(() => {
    if (page !== "home" || !homeData) return [];
    const recited = loadRecitedToday();
    const todayKey = localDayKey();
    const path = storage("path_progress_v1", { done: {} }).done || {};
    const lessonToday = Object.values(path).some(d => d?.date === todayKey);
    return todayItems(programItems).map(item => {
      let done = false, sub = "";
      if (item.type === "adhkarTab") {
        const list = adhkarOfTab(item.ref);
        const n = list.filter(d => (recited[d.id] || 0) >= d.repetition).length;
        done = list.length > 0 && n === list.length; sub = `${n}/${list.length} récités`;
      } else if (item.type === "dhikr") {
        const d = ADHKAR_SLOTS.find(x => x.id === item.ref);
        const c = recited[item.ref] || 0;
        done = !!d && c >= d.repetition; sub = d ? `${Math.min(c, d.repetition)} / ${d.repetition}${done ? "" : " · toucher pour le chapelet"}` : "";
      } else if (item.type === "reading") {
        done = !!homeData.todayReading?.done; sub = homeData.todayReading ? homeData.todayReading.label : "Aucun programme Khatm en cours";
      } else if (item.type === "kahf") {
        done = fridayKahf.isReadThisWeek; sub = done ? "Lue cette semaine" : "À lire aujourd'hui";
      } else if (item.type === "lesson") {
        done = lessonToday; sub = homeData.words.nextLesson ? `Leçon ${homeData.words.nextLesson}` : "Parcours terminé";
      } else if (item.type === "revision") {
        done = (todayActivity.words || 0) > 0; sub = homeData.words.due ? `${homeData.words.due} mots à revoir` : "Rien à revoir pour l'instant";
      } else if (item.type === "cursus") {
        const d = cursusDay(); done = cursusDoneToday();
        sub = d > 7 ? "Alphabet terminé · phase 2 : lecture" : `Jour ${d} · ${cursusProgress().letters}/28 lettres · 25 min`;
      } else if (item.type === "forms") {
        done = !!getPlay().formsDay?.[todayKey]; sub = `${formsMastered()}/28 lettres maîtrisées · 10 questions`;
      } else if (item.type === "recite") {
        done = (todayActivity.recite || 0) > 0; sub = "Avec le professeur";
      }
      return { item, done: done || manualDone.includes(item.id), sub };
    });
  }, [page, homeData, programItems, manualDone, fridayKahf.isReadThisWeek, todayActivity, recitedTick, dayKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const programCatalog = useMemo(() => [
    ...Object.entries(TAB_LABELS).map(([k, l]) => ({ group: "Adhkar (catégories)", type: "adhkarTab", ref: k, icon: l.split(" ")[0], label: `Adhkar · ${l.split(" ").slice(1).join(" ")}` })),
    ...ADHKAR_SLOTS.filter(d => d.repetition >= 3).map(d => ({ group: "Dhikr précis (avec chapelet)", type: "dhikr", ref: d.id, icon: d.slot === "soir" ? "🌇" : d.category.toLowerCase() === "matin_soir" ? "🌅" : "📿",
      label: `${d.title.replace(/^\d+\.\s*/, "").replace(/\s*\(.*\)\s*$/, "")} ×${d.repetition}${d.category.toLowerCase() === "matin_soir" ? (d.slot === "soir" ? " (soir)" : " (matin)") : ""}` })),
    { group: "Coran", type: "reading", icon: "📅", label: "Lecture du jour (Khatm)" },
    { group: "Coran", type: "kahf", icon: "🕌", label: "Sourate Al-Kahf" },
    { group: "Apprendre", type: "lesson", icon: "🎓", label: "Leçon du parcours (5 mots)" },
    { group: "Apprendre", type: "revision", icon: "🃏", label: "Révision des mots" },
    { group: "Apprendre", type: "recite", icon: "🎙️", label: "Réciter avec le professeur" },
    { group: "Apprendre", type: "cursus", icon: "🧭", label: "Programme arabe du jour" },
    { group: "Apprendre", type: "forms", icon: "🔠", label: "Jeu des 4 formes des lettres" },
  ], []);

  const runProgramItem = (item) => {
    switch (item.type) {
      case "adhkarTab": return navigate("adhkar", { tab: item.ref });
      case "dhikr": { const d = ADHKAR_SLOTS.find(x => x.id === item.ref); return d && setHomeTasbih(d); }
      case "reading": return navigate("program");
      case "kahf": return openSurah(18, 1);
      case "lesson": return navigate("learn", { tab: "lesson" });
      case "revision": return navigate("learn", { tab: "revision" });
      case "recite": return navigate("learn", { tab: "prof" });
      case "forms": return navigate("learn", { tab: "formes" });
      case "cursus": return navigate("learn", { tab: "cursus" });
      default: return toggleProgramItem(item, !manualDone.includes(item.id));
    }
  };
  // cocher = « j'ai fait l'action » (même hors de l'app : chapelet physique, mosquée…)
  const toggleProgramItem = (item, value) => {
    if (item.type === "dhikr") {
      const d = ADHKAR_SLOTS.find(x => x.id === item.ref);
      if (d) updateRecited(p => ({ ...p, [d.id]: value ? d.repetition : 0 }));
    } else if (item.type === "adhkarTab") {
      const list = adhkarOfTab(item.ref);
      updateRecited(p => { const n = { ...p }; list.forEach(d => { n[d.id] = value ? d.repetition : 0; }); return n; });
    } else if (item.type === "kahf" && value && !fridayKahf.isReadThisWeek) {
      logActivity("reading"); fridayKahf.markRead();
    } else if (item.type === "reading" && value && juzProgram.program.active) {
      juzProgram.markDayDone(localDayKey());
    }
    setManualDoneState(setManualDone(item.id, value));
  };

  // « Tout réinitialiser » : décoche tout et remet à zéro les compteurs d'adhkar du programme
  const resetProgramToday = () => {
    const items = todayItems(programItems);
    updateRecited(p => {
      const n = { ...p };
      items.forEach(it => {
        if (it.type === "dhikr") n[it.ref] = 0;
        if (it.type === "adhkarTab") adhkarOfTab(it.ref).forEach(d => { n[d.id] = 0; });
      });
      return n;
    });
    items.forEach(it => setManualDone(it.id, false));
    setManualDoneState(getManualDone());
  };

  const accent = PAGE_ACCENT[page] || "#0F4C9B";
  return (
    <div className="bg-creme text-encre font-sans antialiased flex flex-col" style={{ height: "100dvh", overflow: "hidden" }}>
      <GradientBar />

      <main className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          <motion.div key={page} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
            className={`h-full overflow-y-auto ${page === "adhkar" ? "bg-white" : ""}`}>
            {page === "home" && homeData && (
              <HomeScreen onNavigate={navigate} onOpenSettings={() => setSettingsOpen(true)} onOpenStats={() => setStatsOpen(true)} onRecognize={() => setRecognizeOpen(true)} {...homeData}
                rdv={<><RdvCard tick={rdvTick} onSetup={() => setRdvSetup(true)} onStart={() => setRdvManual(true)}/><div className="mt-3"><SoirCard tick={rdvTick} onStart={() => setSoirManual(true)}/></div></>}
                program={<DailyProgram rows={programRows} onRun={runProgramItem} onToggle={toggleProgramItem} onEdit={() => setProgramEdit(true)} onReset={resetProgramToday}/>}
                kahf={{ isRead: fridayKahf.isReadThisWeek, markRead: () => { if (!fridayKahf.isReadThisWeek) logActivity("reading"); fridayKahf.markRead(); }, total: fridayKahf.totalFridays,
                  open: () => openSurah(18, 1), learn: () => navigate("learn", { tab: "prof", surah: 18, mode: "verse" }) }}/>
            )}
            {page === "quran" && (
              <QuranReader
                initialSurahNum={navTarget?.surahNum}
                initialVerseNum={navTarget?.verseNum}
                juzBounds={navTarget?.bounds}
                onNavConsumed={() => { setNavConsumed(true); setNavTarget(null); }}
                checked={checked}
                toggle={toggle}
                counts={counts}
                resetChecked={resetChecked}/>
            )}
            {page === "program" && <JuzProgram onNavigateToJuz={handleNavigateToJuz} onNavigateToRange={handleNavigateToRange} juzProgram={juzProgram}/>}
            {page === "bookmarks" && <BookmarksPage/>}
            {page === "adhkar" && <AdhkarPage fridayKahf={fridayKahf} initialTab={pageOpts.tab || "matin"} onReadKahf={() => openSurah(18, 1)}/>}
            {page === "learn" && <LearnScreen initialTab={pageOpts.tab} surahIndex={SURAH_INDEX} loadSurah={loadSurahForCoach} profSurah={pageOpts.surah} profMode={pageOpts.mode} onRecognize={() => setRecognizeOpen(true)}/>}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Barre de navigation en bas (à portée du pouce) */}
      <nav className="shrink-0 flex items-stretch bg-white border-t border-slate-200 px-1 pt-1" style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }} aria-label="Navigation principale">
        {PAGES.map(({ key, icon, shortLabel }) => {
          const active = page === key || (key === "home" && page === "bookmarks");
          return (
            <motion.button key={key} whileTap={{ scale: 0.9 }} onClick={() => navigate(key)} aria-current={active ? "page" : undefined}
              className="relative flex-1 flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5">
              {active && <motion.span layoutId="navpill" className="absolute inset-x-3 top-0 h-[3px] rounded-full" style={{ background: accent }}/>}
              <span className={`text-xl leading-none transition-all ${active ? "scale-110" : "opacity-60 grayscale"}`} aria-hidden="true">{icon}</span>
              <span className="text-[10px] font-bold leading-none" style={{ color: active ? accent : "#94A3B8" }}>{shortLabel}</span>
            </motion.button>
          );
        })}
      </nav>

      <StatsPanel isOpen={statsOpen} onClose={() => setStatsOpen(false)} onNavigate={navigate} onOpenSettings={() => setSettingsOpen(true)}
        counts={counts} fridayKahf={fridayKahf} juzProgram={juzProgram} resetChecked={resetChecked} {...statsData}/>
      {rdvGate && !rdvSetup && <RdvFlow gate onChange={rdvRefresh} onClose={() => { rdvRefresh(); setRdvGate(false); }}/>}
      {rdvManual && !rdvGate && <RdvFlow onChange={rdvRefresh} onClose={() => { setRdvManual(false); rdvRefresh(); }}/>}
      {soirGate && !rdvGate && !rdvSetup && <SoirFlow gate onChange={rdvRefresh} onClose={() => { rdvRefresh(); setSoirGate(false); }}/>}
      {soirManual && !soirGate && <SoirFlow onChange={rdvRefresh} onClose={() => { setSoirManual(false); rdvRefresh(); }}/>}
      {rdvSetup && <RdvSetup onChange={rdvRefresh} onClose={() => { setRdvSetup(false); rdvRefresh(); }}/>}
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)}/>
      {programEdit && <ProgramEditor open items={programItems} catalog={programCatalog} onClose={() => setProgramEdit(false)} onSave={setProgramItems}/>}
      <AnimatePresence>
        {homeTasbih && (
          <TasbihCounter dhikr={homeTasbih} count={loadRecitedToday()[homeTasbih.id] || 0}
            onIncrement={() => updateRecited(p => ({ ...p, [homeTasbih.id]: Math.min(homeTasbih.repetition, (p[homeTasbih.id] || 0) + 1) }))}
            onReset={() => updateRecited(p => ({ ...p, [homeTasbih.id]: 0 }))}
            onDone={() => updateRecited(p => ({ ...p, [homeTasbih.id]: homeTasbih.repetition }))}
            onClose={() => setHomeTasbih(null)}/>
        )}
      </AnimatePresence>
      <RecognizeVerse open={recognizeOpen} onClose={() => setRecognizeOpen(false)} surahIndex={SURAH_INDEX} embedded={EMBEDDED_VERSES}
        onOpenVerse={(sn, vn) => { setRecognizeOpen(false); openSurah(sn, vn); }}/>
    </div>
  );
}
