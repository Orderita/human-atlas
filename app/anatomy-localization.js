import {HRA_ARABIC_LABELS,HRA_AR_SOURCE_NODE_LABELS} from './hra-ar-labels.js';

/*
 * Arabic display terminology for the original BodyParts3D English labels.
 * This is an editorial terminology layer, not a clinically reviewed ontology.
 * Exact common names and deterministic compositions are reported separately.
 * No transliteration, invented Latin names, network requests, or model identity
 * changes occur here. Unknown labels fail visibly and retain the source label.
 */

export const ANATOMY_SYSTEM_NAMES = Object.freeze({
  skeletal: 'الهيكل العظمي', muscular: 'العضلات', cardiac: 'القلب', sensory: 'أعضاء الحس',
  arterial: 'الشرايين', venous: 'الأوردة', nervous: 'الجهاز العصبي', respiratory: 'الجهاز التنفسي',
  digestive: 'الجهاز الهضمي', urinary: 'الجهاز البولي', lymphatic: 'الجهاز اللمفاوي',
  endocrine: 'الغدد الصماء', reproductive: 'الجهاز التناسلي', integumentary: 'سطح الجسم', connective: 'الأنسجة الضامة',
});
const ownValue = (dictionary, key) => typeof key === 'string' && Object.hasOwn(dictionary, key) ? dictionary[key] : undefined;

export function getAnatomySystemName(id) {
  return ownValue(ANATOMY_SYSTEM_NAMES, typeof id === 'object' && id ? id.id : id) || 'جهاز غير معروف';
}

const terms = new Map();
function register(lines, defaultGender = 'm') {
  for (const line of lines.trim().split('\n')) {
    const [key, ar, gender = defaultGender] = line.split('|');
    if (!key || !ar || terms.has(key)) throw new Error('INVALID_ARABIC_ANATOMY_TERM: ' + key);
    terms.set(key, Object.freeze({ar, gender}));
  }
}

// Authored Arabic terminology. Multiword entries take precedence over grammar.
register(`
heart|القلب
liver|الكبد
brain|الدماغ
lung|الرئة|f
kidney|الكلية|f
skin|الجلد
stomach|المعدة|f
pancreas|البنكرياس
spleen|الطحال
gallbladder|المرارة|f
urinary bladder|المثانة البولية|f
thyroid gland|الغدة الدرقية|f
adrenal gland|الغدة الكظرية|f
pituitary gland|الغدة النخامية|f
sublingual gland|الغدة تحت اللسان|f
submandibular gland|الغدة تحت الفك السفلي|f
lacrimal gland|الغدة الدمعية|f
lacrimal sac|الكيس الدمعي
lacrimal lake|البحيرة الدمعية|f
lacrimal canaliculus|القنيّة الدمعية|f
nasolacrimal duct|القناة الأنفية الدمعية|f
deferent duct|الأسهر
seminal vesicle|الحويصلة المنوية|f
testis|الخصية|f
epididymis|البربخ
prostate|البروستاتا|f
ureter|الحالب
urethra|الإحليل
appendix|الزائدة الدودية|f
duodenum|الاثنا عشر
ileum|اللفائفي
jejunum|الصائم
esophagus|المريء
colon|القولون
rectum|المستقيم
small intestine|الأمعاء الدقيقة|f
mesentery|المسراق
mesoappendix|مسراق الزائدة الدودية
mesocolon|مسراق القولون
ileocecal junction|الوصل اللفائفي الأعوري
taenia libera|الشريط الحر
taenia mesocolica|الشريط المسراقي
taenia omentalis|الشريط الثربي
linea alba|الخط الأبيض
tongue|اللسان
lip|الشفة|f
gingiva|اللثة|f
hair|الشعر
pubic hair|شعر العانة
eyebrow|الحاجب
external ear|الأذن الخارجية|f
epiglottis|لسان المزمار
trachea|الرغامى|f
bronchus|الشعبة الهوائية|f
main bronchus|الشعبة الهوائية الرئيسية|f
main bronchus proper|الشعبة الهوائية الرئيسية ذاتها|f
bronchial tree|الشجرة القصبية|f
hepatic biliary tree|الشجرة الصفراوية الكبدية|f
pancreatic duct tree|شجرة القنوات البنكرياسية|f
pancreatic duct|القناة البنكرياسية|f
hepatic duct|القناة الكبدية|f
cystic duct|القناة المرارية|f
eyeball|مقلة العين|f
cornea|القرنية|f
sclera|الصلبة|f
choroid|المشيمية|f
iris|القزحية|f
lens|العدسة|f
retina|الشبكية|f
vitreous body|الجسم الزجاجي
corona ciliaris|الإكليل الهدبي
eyelid|الجفن
conus elasticus|المخروط المرن
common tendinous ring|الحلقة الوترية المشتركة|f
check ligament|الرباط الكابح
flexor retinaculum|قيد العضلات القابضة
tarsal plate|الصفيحة الرصغية|f
penis|القضيب
glans penis|حشفة القضيب|f
corpus cavernosum|الجسم الكهفي
corpus spongiosum|الجسم الإسفنجي
thymus|الغدة الزعترية|f
atrium|الأذين
ventricle|البطين
aortic valve|الصمام الأبهري
pulmonary valve|الصمام الرئوي
mitral valve|الصمام التاجي
tricuspid valve|الصمام ثلاثي الشرفات
papillary muscle|العضلة الحليمية|f
parenchyma|المتن
chamber|الحجرة|f
cusp|الشرفة|f
leaflet|الوريقة|f
cavity|التجويف
wall|الجدار
fossa|الحفرة|f
interpeduncular fossa|الحفرة بين السويقتين|f
interventricular foramen|الثقبة بين البطينين|f
foramen|الثقبة|f
arteria princeps pollicis|الشريان الرئيسي للإبهام
arteria radialis indicis|الشريان الكعبري للسبابة
aorta|الأبهر
artery|الشريان
arteries|الشرايين|f
dorsalis pedis artery|الشريان الظهري للقدم
vein|الوريد
veins|الأوردة|f
vena cava|الوريد الأجوف
azygos vein|الوريد الفرد
hemiazygos vein|الوريد نصف الفرد
hepatic portal vein|الوريد البابي الكبدي
portal vein|الوريد البابي
great saphenous vein|الوريد الصافن الكبير
small saphenous vein|الوريد الصافن الصغير
cephalic vein|الوريد الرأسي
basilic vein|الوريد البازلي
coronary sinus|الجيب التاجي
arterial arch|القوس الشريانية|f
venous arch|القوس الوريدية|f
arch|القوس|f
venous network|الشبكة الوريدية|f
network|الشبكة|f
branch|الفرع
branches|الفروع|f
tributary|الرافد
trunk|الجذع
division|القسم
part|الجزء
body|الجسم
duct|القناة|f
segment|القطعة|f
lobe branch|الفرع الفصي
caudate lobe branch|فرع الفص المذنب
caudate lobe tributary|رافد الفص المذنب
lobe|الفص
lobule|الفصيص
head|الرأس
limb|الساق|f
nerve|العصب
ganglion|العقدة|f
tract|السبيل
commissure|الصوار
cerebellum|المخيخ
cerebral aqueduct|المسال الدماغي
central canal|القناة المركزية|f
spinal cord|النخاع الشوكي
choroid plexus|الضفيرة المشيمية|f
cerebral hemisphere|نصف الكرة المخية
forebrain|الدماغ الأمامي
fornix|القبو
corpus callosum|الجسم الثفني
habenula|العنان
hypothalamus|تحت المهاد
lamina terminalis|الصفيحة الانتهائية|f
amygdala|اللوزة الدماغية|f
caudate nucleus|النواة المذنبة|f
globus pallidus|الكرة الشاحبة|f
hippocampus|الحصين
insula|الجزيرة|f
internal capsule|المحفظة الداخلية|f
geniculate body|الجسم الركبي
colliculus|الأكيمة|f
gyrus|التلفيف
angular gyrus|التلفيف الزاوي
cingulate gyrus|التلفيف الحزامي
fusiform gyrus|التلفيف المغزلي
parahippocampal gyrus|التلفيف المجاور للحصين
postcentral gyrus|التلفيف خلف المركزي
precentral gyrus|التلفيف أمام المركزي
supramarginal gyrus|التلفيف فوق الهامشي
orbital gyrus|التلفيف الحجاجي
putamen|البطامة|f
stria medullaris|الخط النخاعي
stria terminalis|الخط الانتهائي
thalamus|المهاد
mammillary body|الجسم الحلمي
medulla oblongata|النخاع المستطيل
midbrain|الدماغ المتوسط
optic chiasm|التصالب البصري
peduncle|السويقة|f
pineal body|الجسم الصنوبري
pons|الجسر
septum|الحاجز
telencephalon|الدماغ الانتهائي
tentorium cerebelli|خيمة المخيخ|f
tuber cinereum|الحدبة الرمادية|f
white matter|المادة البيضاء|f
brachium|الذراع|f
oculomotor nerve|العصب المحرك للعين
optic nerve|العصب البصري
optic tract|السبيل البصري
trochlear nerve|العصب البكري
nasociliary nerve|العصب الأنفي الهدبي
ophthalmic nerve|العصب العيني
infratrochlear nerve|العصب تحت البكري
supratrochlear nerve|العصب فوق البكري
supra-orbital nerve|العصب فوق الحجاج
sulcus|الثلم
postcentral sulcus|الثلم خلف المركزي
precentral sulcus|الثلم أمام المركزي
atlas|الأطلس
axis|المحور
sternum|القص
ethmoid|العظم الغربالي
vomer|العظم الميكعي
sacrum|العجز
mandible|الفك السفلي
maxilla|الفك العلوي
manubrium|قبضة القص|f
xiphoid process|الناتئ الرهابي
femur|عظم الفخذ
humerus|عظم العضد
tibia|عظم الظنبوب
fibula|عظم الشظية
ulna|عظم الزند
radius|عظم الكعبرة
clavicle|الترقوة|f
scapula|لوح الكتف
patella|الرضفة|f
calcaneus|عظم العقب
talus|عظم الكاحل
capitate|العظم الكبير
hamate|العظم الخطافي
lunate|العظم الهلالي
pisiform|العظم الحمصي
scaphoid|العظم الزورقي
trapezium|العظم شبه المنحرف
trapezoid|العظم شبه المنحرف الصغير
triquetral|العظم المثلثي
hip bone|عظم الورك
bone|العظم
metacarpal bone|عظم مشط اليد
metatarsal bone|عظم مشط القدم
cuneiform bone|العظم الإسفيني
cuboid bone|العظم المكعبي
navicular bone|العظم الزورقي
sesamoid bone|العظم السمسماني
hyoid bone|العظم اللامي
phalanx|السلامية|f
rib|الضلع
vertebra|الفقرة|f
intervertebral disk|القرص بين الفقرات
interosseous membrane|الغشاء بين العظمين
membrane|الغشاء
cartilage|الغضروف
arytenoid cartilage|الغضروف الطرجهالي
cricoid cartilage|الغضروف الحلقي
corniculate cartilage|الغضروف القريني
cuneiform cartilage|الغضروف الإسفيني
thyroid cartilage|الغضروف الدرقي
nasal concha|المحارة الأنفية|f
alar cartilage|الغضروف الجناحي
ligament|الرباط
stylohyoid ligament|الرباط الإبري اللامي
thyrohyoid ligament|الرباط الدرقي اللامي
cricothyroid ligament|الرباط الحلقي الدرقي
hyo-epiglottic ligament|الرباط اللامي لسان المزماري
thyro-epiglottic ligament|الرباط الدرقي لسان المزماري
thyrohyoid membrane|الغشاء الدرقي اللامي
calcaneal tendon|الوتر العقبي
tendon|الوتر
trochlea|البكرة|f
foot|القدم|f
hand|اليد|f
wrist|الرسغ
leg|الساق|f
forearm|الساعد
jaw|الفك
thumb|الإبهام
index finger|السبابة|f
middle finger|الإصبع الوسطى|f
ring finger|البنصر
little finger|الخنصر
big toe|إبهام القدم
little toe|خنصر القدم
toe|إصبع القدم
incisor tooth|السن القاطعة|f
molar tooth|الضرس
premolar tooth|الضاحك
canine tooth|الناب
diaphragm|الحجاب الحاجز
muscle|العضلة|f
raphe|الرفاء
pharyngeal raphe|الرفاء البلعومي
pterygomandibular raphe|الرفاء الجناحي الفكي
iliotibial tract|السبيل الحرقفي الظنبوبي
`);

// Muscle names are whole anatomical terms, including the source's Latin-script
// muscle terminology. They are not generated by phonetic transliteration.
register(`
abductor digiti minimi|العضلة المبعدة للخنصر
abductor hallucis|العضلة المبعدة لإبهام القدم
abductor pollicis brevis|العضلة المبعدة القصيرة للإبهام
abductor pollicis longus|العضلة المبعدة الطويلة للإبهام
adductor brevis|العضلة المقربة القصيرة
adductor longus|العضلة المقربة الطويلة
adductor magnus|العضلة المقربة الكبيرة
adductor minimus|العضلة المقربة الصغرى
adductor hallucis|العضلة المقربة لإبهام القدم
adductor pollicis|العضلة المقربة للإبهام
anconeus|العضلة المرفقية
aryepiglotticus|العضلة الطرجهالية لسان المزمارية
biceps brachii|العضلة ذات الرأسين العضدية
biceps femoris|العضلة ذات الرأسين الفخذية
brachialis|العضلة العضدية
brachioradialis|العضلة العضدية الكعبرية
cervical rotator|العضلة المدورة العنقية
lumbar rotator|العضلة المدورة القطنية
thoracic rotator|العضلة المدورة الصدرية
coccygeus|العضلة العصعصية
coracobrachialis|العضلة الغرابية العضدية
cricothyroid|العضلة الحلقية الدرقية
deltoid|العضلة الدالية
digastric|العضلة ذات البطنين
extensor carpi radialis brevis|العضلة الباسطة الكعبرية القصيرة للرسغ
extensor carpi radialis longus|العضلة الباسطة الكعبرية الطويلة للرسغ
extensor carpi ulnaris|العضلة الباسطة الزندية للرسغ
extensor digiti minimi|العضلة الباسطة للخنصر
extensor digitorum|العضلة الباسطة للأصابع
extensor digitorum longus|العضلة الباسطة الطويلة للأصابع
extensor hallucis brevis|العضلة الباسطة القصيرة لإبهام القدم
extensor hallucis longus|العضلة الباسطة الطويلة لإبهام القدم
extensor indicis|العضلة الباسطة للسبابة
extensor pollicis brevis|العضلة الباسطة القصيرة للإبهام
extensor pollicis longus|العضلة الباسطة الطويلة للإبهام
external oblique|العضلة المائلة الخارجية
fibularis brevis|العضلة الشظوية القصيرة
fibularis longus|العضلة الشظوية الطويلة
fibularis tertius|العضلة الشظوية الثالثة
flexor accessorius|العضلة المثنية الإضافية
flexor carpi radialis|العضلة المثنية الكعبرية للرسغ
flexor carpi ulnaris|العضلة المثنية الزندية للرسغ
flexor digiti minimi brevis|العضلة المثنية القصيرة للخنصر
flexor digitorum brevis|العضلة المثنية القصيرة للأصابع
flexor digitorum longus|العضلة المثنية الطويلة للأصابع
flexor digitorum profundus|العضلة المثنية العميقة للأصابع
flexor digitorum superficialis|العضلة المثنية السطحية للأصابع
flexor hallucis brevis|العضلة المثنية القصيرة لإبهام القدم
flexor hallucis longus|العضلة المثنية الطويلة لإبهام القدم
flexor pollicis brevis|العضلة المثنية القصيرة للإبهام
flexor pollicis longus|العضلة المثنية الطويلة للإبهام
gastrocnemius|العضلة التوأمية
gemellus inferior|العضلة التوأمية السفلية
gemellus superior|العضلة التوأمية العلوية
genioglossus|العضلة الذقنية اللسانية
geniohyoid|العضلة الذقنية اللامية
gluteus maximus|العضلة الألوية الكبرى
gluteus medius|العضلة الألوية الوسطى
gluteus minimus|العضلة الألوية الصغرى
gracilis|العضلة الرشيقة
hyoglossus|العضلة اللامية اللسانية
iliacus|العضلة الحرقفية
iliococcygeus|العضلة الحرقفية العصعصية
iliocostalis cervicis|العضلة الحرقفية الضلعية العنقية
iliocostalis lumborum|العضلة الحرقفية الضلعية القطنية
iliocostalis thoracis|العضلة الحرقفية الضلعية الصدرية
inferior oblique|العضلة المائلة السفلية
superior oblique|العضلة المائلة العلوية
inferior rectus|العضلة المستقيمة السفلية
superior rectus|العضلة المستقيمة العلوية
lateral rectus|العضلة المستقيمة الوحشية
medial rectus|العضلة المستقيمة الإنسية
infraspinatus muscle|العضلة تحت الشوكة
interspinalis thoracis|العضلة بين الشوكية الصدرية
interspinales cervicis|العضلات بين الشوكية العنقية
interspinales lumborum|العضلات بين الشوكية القطنية
anterior cervical intertransversarii|العضلات بين المستعرضة العنقية الأمامية
posterior cervical intertransversarii|العضلات بين المستعرضة العنقية الخلفية
lateral lumbar intertransversarius|العضلة بين المستعرضة القطنية الوحشية
medial lumbar intertransversarius|العضلة بين المستعرضة القطنية الإنسية
lateral crico-arytenoid|العضلة الحلقية الطرجهالية الوحشية
posterior crico-arytenoid|العضلة الحلقية الطرجهالية الخلفية
levator ani|العضلة الرافعة للشرج
levator palpebrae superioris|العضلة الرافعة للجفن العلوي
levator scapulae|العضلة الرافعة للكتف
levator veli palatini|العضلة الرافعة لشراع الحنك
levatores costarum breves|العضلات الرافعة القصيرة للأضلاع
levatores costarum longi|العضلات الرافعة الطويلة للأضلاع
longissimus capitis|العضلة الأطول للرأس
longissimus cervicis|العضلة الأطول للعنق
longissimus thoracis|العضلة الأطول للصدر
longus capitis|العضلة الطويلة للرأس
longus colli|العضلة الطويلة للعنق
lumbrical|العضلة الدودية
lumbricals|العضلات الدودية
plantar interosseous|العضلة بين العظمية الأخمصية
dorsal interossei|العضلات بين العظمية الظهرية
palmar interossei|العضلات بين العظمية الراحية
inferior pharyngeal constrictor|العضلة المضيقة السفلية للبلعوم
middle pharyngeal constrictor|العضلة المضيقة الوسطى للبلعوم
superior pharyngeal constrictor|العضلة المضيقة العلوية للبلعوم
mylohyoid|العضلة الضرسية اللامية
oblique arytenoid|العضلة الطرجهالية المائلة
transverse arytenoid|العضلة الطرجهالية المستعرضة
obliquus capitis inferior|العضلة المائلة السفلية للرأس
obliquus capitis superior|العضلة المائلة العلوية للرأس
obturator externus|العضلة السدادية الخارجية
obturator internus|العضلة السدادية الداخلية
omohyoid|العضلة الكتفية اللامية
opponens pollicis|العضلة المقابلة للإبهام
opponens digiti minimi|العضلة المقابلة للخنصر
palatopharyngeus|العضلة الحنكية البلعومية
palmaris longus|العضلة الراحية الطويلة
pectineus|العضلة المشطية
pectoralis major|العضلة الصدرية الكبرى
pectoralis minor|العضلة الصدرية الصغرى
piriformis|العضلة الكمثرية
plantaris|العضلة الأخمصية
platysma|العضلة الجلدية للعنق
popliteus|العضلة المأبضية
pronator quadratus|العضلة الكابة المربعة
pronator teres|العضلة الكابة المدورة
psoas major|العضلة القطنية الكبرى
pubococcygeus|العضلة العانية العصعصية
puborectalis|العضلة العانية المستقيمية
quadratus femoris|العضلة المربعة الفخذية
rectus capitis anterior|العضلة المستقيمة الأمامية للرأس
rectus capitis lateralis|العضلة المستقيمة الوحشية للرأس
rectus capitis posterior major|العضلة المستقيمة الخلفية الكبرى للرأس
rectus capitis posterior minor|العضلة المستقيمة الخلفية الصغرى للرأس
rectus femoris|العضلة المستقيمة الفخذية
rhomboid major|العضلة المعينية الكبرى
rhomboid minor|العضلة المعينية الصغرى
salpingopharyngeus|العضلة النفيرية البلعومية
sartorius|العضلة الخياطية
scalenus anterior|العضلة الأخمعية الأمامية
scalenus medius|العضلة الأخمعية الوسطى
scalenus posterior|العضلة الأخمعية الخلفية
semimembranosus|العضلة نصف الغشائية
semispinalis capitis|العضلة نصف الشوكية للرأس
semispinalis cervicis|العضلة نصف الشوكية للعنق
semispinalis thoracis|العضلة نصف الشوكية للصدر
semitendinosus|العضلة نصف الوترية
serratus anterior|العضلة المنشارية الأمامية
serratus posterior inferior|العضلة المنشارية الخلفية السفلية
serratus posterior superior|العضلة المنشارية الخلفية العلوية
soleus|العضلة النعلية
spinalis|العضلة الشوكية
spinalis thoracis|العضلة الشوكية الصدرية
splenius capitis|العضلة الشريطية للرأس
splenius cervicis|العضلة الشريطية للعنق
sternocleidomastoid|العضلة القصية الترقوية الخشائية
sternohyoid|العضلة القصية اللامية
sternothyroid|العضلة القصية الدرقية
stylohyoid|العضلة الإبرية اللامية
stylopharyngeus|العضلة الإبرية البلعومية
subclavius|العضلة تحت الترقوة
subscapularis|العضلة تحت الكتف
supinator|العضلة الاستلقائية
supraspinatus|العضلة فوق الشوكة
tensor fasciae latae|العضلة الموترة للفافة العريضة
tensor veli palatini|العضلة الموترة لشراع الحنك
teres major|العضلة المدورة الكبرى
teres minor|العضلة المدورة الصغرى
thyro-arytenoid|العضلة الدرقية الطرجهالية
thyrohyoid|العضلة الدرقية اللامية
tibialis anterior|العضلة الظنبوبية الأمامية
tibialis posterior|العضلة الظنبوبية الخلفية
transversus thoracis|العضلة المستعرضة للصدر
trapezius|العضلة شبه المنحرفة
triceps brachii|العضلة ثلاثية الرؤوس العضدية
uvular muscle|عضلة اللهاة
vastus intermedius|العضلة الواسعة المتوسطة
vastus lateralis|العضلة الواسعة الوحشية
vastus medialis|العضلة الواسعة الإنسية
vocalis|العضلة الصوتية
external anal sphincter|العضلة العاصرة الشرجية الخارجية
`, 'f');

// Additional source-ontology terms in Human Atlas's combined ISA/PART-OF
// catalogue. Descriptive ontology wording is retained as editorial Arabic;
// these entries are not a claim of clinical terminology review.
register(`
subdivision|التقسيم الفرعي
zone|المنطقة|f
neuraxis|المحور العصبي
region|الناحية|f
fascia|اللفافة|f
investing fascia|اللفافة المغلفة|f
subsegmental part|الجزء تحت القطعي
nose|الأنف
myocardium|عضلة القلب|f
abdomen|البطن
content|المحتوى
compartment|الحيز
musculature|المجموعة العضلية|f
intrinsic muscle|العضلة الداخلية|f
extrinsic muscle|العضلة الخارجية|f
side|الجانب
organ|العضو
skeleton|الهيكل العظمي
thorax|الصدر
large intestine|الأمعاء الغليظة|f
larynx|الحنجرة|f
thigh|الفخذ
ventricular system|الجهاز البطيني
sector|القطاع
subsector|القطاع الفرعي
chest|الصدر
cortex|القشرة|f
diencephalon|الدماغ البيني
free wall|الجدار الحر
inflow part|الجزء الوارد
outflow part|الجزء الصادر
pectoral girdle|الحزام الكتفي
neck|العنق
shoulder|الكتف
lobe part|الجزء الفصي
arm|الذراع|f
back|الظهر
pelvis|الحوض
face|الوجه
fascia lata|اللفافة العريضة|f
gray matter|المادة الرمادية|f
knee|الركبة|f
muscle organ|العضو العضلي
nucleus|النواة|f
organ component|المكون العضوي
osseous skeleton|الهيكل العظمي
pharynx|البلعوم
rib cage|القفص الصدري
skeletal system|الجهاز الهيكلي
tracheobronchial tree|الشجرة الرغامية القصبية|f
vascular layer|الطبقة الوعائية|f
mediastinum|المنصف
anastomosis|المفاغرة|f
biliary tree|الشجرة الصفراوية|f
bone organ|العضو العظمي
cardiac valve|الصمام القلبي
cartilaginous skeleton|الهيكل الغضروفي
cavernous organ|العضو الكهفي
cell part cluster|تجمع أجزاء خلوية
cerebral arterial circle|الدائرة الشريانية المخية|f
cranial nerve|العصب القحفي
dorsum|الظهر
upper limb|الطرف العلوي
lower limb|الطرف السفلي
hindbrain|الدماغ الخلفي
intervertebral symphysis|الارتفاق بين الفقرات
lamina|الصفيحة|f
layer|الطبقة|f
eye|العين|f
metencephalon|الدماغ التالي
midbrain tectum|سقف الدماغ المتوسط
muscle layer|الطبقة العضلية|f
nervous system|الجهاز العصبي
neural tree organ|عضو عصبي شجري
pelvic girdle|الحزام الحوضي
perineum|العجان
peritoneum|الصفاق
portion|القسم
liver (in-vivo)|الكبد في الجسم الحي
stria|الخط
subcortex|المنطقة تحت القشرية|f
subendocardial layer|الطبقة تحت الشغاف|f
systemic artery|الشريان الجهازي
systemic vein|الوريد الجهازي
venous tree organ|عضو وريدي شجري
vertebral column|العمود الفقري
visceral peritoneum|الصفاق الحشوي
alimentary system|الجهاز الهضمي
anatomical boundary entity|كيان حدودي تشريحي
anatomical cavity|التجويف التشريحي
anatomical cluster|تجمع تشريحي
anatomical compartment space|حيز تشريحي مقسمي
anatomical conduit space|حيز قناة تشريحية
anatomical entity|كيان تشريحي
anatomical junction|الوصل التشريحي
anatomical line|الخط التشريحي
anatomical lobe|الفص التشريحي
anatomical set|مجموعة تشريحية|f
anatomical space|الحيز التشريحي
anatomical structure|البنية التشريحية|f
bronchopulmonary segment|القطعة القصبية الرئوية|f
arterial tree organ|عضو شرياني شجري
articular disk|القرص المفصلي
autonomic ganglion|العقدة العصبية الذاتية|f
axial skeletal system|الجهاز الهيكلي المحوري
axial skeleton|الهيكل المحوري
basicranium|قاعدة القحف|f
bile duct|القناة الصفراوية|f
body cavity content|محتوى تجويف الجسم
body compartment|حيز الجسم
body wall|جدار الجسم
brainstem|جذع الدماغ
capsule|المحفظة|f
cardinal body part|الجزء الأساسي من الجسم
cardinal organ part|الجزء الأساسي من العضو
cardinal segment|القطعة الأساسية|f
cardinal tissue part|الجزء الأساسي من النسيج
cardiovascular system|الجهاز القلبي الوعائي
cartilage organ|عضو غضروفي
cartilage organ component|مكون عضو غضروفي
cavitated organ|عضو مجوف
cavitated organ parts|أجزاء عضو مجوف|f
cecum|الأعور
cerebral cortex|القشرة المخية|f
vertebrae|الفقرات|f
chest wall|جدار الصدر
circumventricular organ|عضو حول بطيني
coeliac artery|الشريان البطني
connective tissue|النسيج الضام
constrictor muscle|العضلة المضيقة|f
continuity|الاستمرارية|f
coronary sinus tree|شجرة الجيب التاجي|f
corticomedullary organ|عضو قشري نخاعي
dura mater|الأم الجافية|f
decussation|التصالب
deep fascial system|الجهاز اللفافي العميق
endocrine system|جهاز الغدد الصماء
epidermis|البشرة|f
epithalamus|فوق المهاد
epithelium|الظهارة|f
extra-ocular muscle|العضلة خارج المقلة|f
facial hairs|شعر الوجه
fibrous ring|الحلقة الليفية|f
fibrous skeleton|الهيكل الليفي
finger|الإصبع|f
gastrointestinal tract|السبيل المعدي المعوي
gemellus|العضلة التوأمية|f
genital system|الجهاز التناسلي
hairs|الشعر
heterogeneous cluster|تجمع غير متجانس
heterogeneous clusters|تجمعات غير متجانسة|f
hollow tree organ|عضو شجري أجوف
human body|جسم الإنسان
hypothenar muscle|عضلة رانفة الخنصر|f
iliocostalis|العضلة الحرقفية الضلعية|f
immaterial anatomical entity|كيان تشريحي غير مادي
systemic venous tree|الشجرة الوريدية الجهازية|f
vena caval tree|شجرة الوريد الأجوف|f
infrahyoid muscle|العضلة تحت اللامية|f
infraspinatus|العضلة تحت الشوكة|f
integument|اللحاف
integumentary system|الجهاز اللحافي
postvertebral muscle|العضلة خلف الفقرات|f
prevertebral muscle|العضلة أمام الفقرات|f
internal gray matter component|مكون المادة الرمادية الداخلية
interosseous|العضلة بين العظمية|f
interspinalis muscle|العضلة بين الشوكية|f
intertransversarius muscle|العضلة بين المستعرضة|f
intrinsic ligament|الرباط الداخلي
extrinsic ligament|الرباط الخارجي
laryngeal cartilage|الغضروف الحنجري
laryngopharynx|البلعوم الحنجري
leaf|الوريقة|f
archicortex|القشرة القديمة|f
cheek|الخد
hemiliver|نصف الكبد
hip|الورك
hippocampal formation|التكوين الحصيني
lacrimal apparatus|الجهاز الدمعي
limbic lobe|الفص الحوفي
orbit|الحجاج
pulmopleural compartment|الحيز الرئوي الجنبي
urinary tract|السبيل البولي
ligament organ|عضو رباطي
ligament organ component|مكون عضو رباطي
lobular organ|عضو فصيصي
lobular organ component|مكون عضو فصيصي
lobular segment|القطعة الفصيصية|f
longissimus|العضلة الأطول|f
loose connective tissue|النسيج الضام الرخو
lumbar intertransversarius|العضلة بين المستعرضة القطنية|f
salivary gland|الغدة اللعابية|f
major salivary gland|الغدة اللعابية الكبرى|f
material anatomical entity|كيان تشريحي مادي
membrane organ|عضو غشائي
membrane organ component|مكون عضو غشائي
mons pubis|جبل العانة
mucoid tissue|النسيج المخاطاني
musculoskeletal system|الجهاز العضلي الهيكلي
neurocranium|القحف العصبي
nonparenchymatous organ|عضو غير متني
nonskeletal ligament|رباط خارج الهيكل
nuclear complex|المركب النووي
organ cavity|التجويف العضوي
organ cavity subdivision|التقسيم الفرعي للتجويف العضوي
organ chamber|الحجرة العضوية|f
organ component cluster|تجمع مكونات عضوية
organ component gland|غدة من مكونات عضو|f
organ component layer|طبقة من مكونات عضو|f
organ part|جزء العضو
organ part cluster|تجمع أجزاء عضوية
organ parts|أجزاء العضو|f
organ region|ناحية العضو|f
organ regions|نواحي العضو|f
organ segment|قطعة العضو|f
organ zone|منطقة العضو|f
organs|الأعضاء|f
palate|الحنك
pancreaticobiliary system|الجهاز البنكرياسي الصفراوي
parasympathetic ganglion|العقدة نظيرة الودية|f
parasympathetic nervous system|الجهاز العصبي نظير الودي
parenchymatous organ|عضو متني
pelvic skeleton|الهيكل الحوضي
pelvic wall|جدار الحوض
perineal muscle|عضلة العجان|f
peritoneal mesentery|المسراق الصفاقي
peritoneal sac|الكيس الصفاقي
physical anatomical entity|كيان تشريحي فيزيائي
pneumatized bone|عظم مهوى
portal venous system|الجهاز الوريدي البابي
portal venous tree|الشجرة الوريدية البابية|f
process|الناتئ
pulmonary arterial tree|الشجرة الشريانية الرئوية|f
pulmonary vascular system|الجهاز الوعائي الرئوي
pulmonary venous tree organ|عضو شجري وريدي رئوي
quadriceps femoris|العضلة رباعية الرؤوس الفخذية|f
respiratory system|الجهاز التنفسي
respiratory tract|السبيل التنفسي
retinaculum|القيد
root|الجذر
rotator muscle|العضلة المدورة|f
scalene muscle|العضلة الأخمعية|f
semispinalis|العضلة نصف الشوكية|f
serous membrane|الغشاء المصلي
serratus posterior|العضلة المنشارية الخلفية|f
skeletal ligament|الرباط الهيكلي
skeleton (in vivo)|الهيكل العظمي في الجسم الحي
skin appendage|ملحق جلدي
skull|الجمجمة|f
soft palate|الحنك الرخو
solid organ|عضو مصمت
space|الحيز
splenius|العضلة الشريطية|f
subaortic curtain|الستار تحت الأبهري
subarachnoid incisure|الثلمة تحت العنكبوتية|f
subarachnoid space|الحيز تحت العنكبوتي
subdivisionof autonomic nervous system|التقسيم الفرعي للجهاز العصبي الذاتي
suboccipital muscle|العضلة تحت القذالية|f
suprahyoid muscle|العضلة فوق اللامية|f
supreme intercostal artery|الشريان الوربي الأعلى
taenia coli|شريط القولون
thenar muscle|عضلة رانفة الإبهام|f
tissue|النسيج
tooth|السن|f
trigeminal nerve|العصب ثلاثي التوائم
uvula|اللهاة|f
vascular tree|الشجرة الوعائية|f
vascular tree organ|عضو شجري وعائي
vasculature|المجموعة الوعائية|f
viscerocranium|القحف الحشوي
mouth|الفم
anal part|الجزء الشرجي
anterior cardiac venous tree|الشجرة الوريدية القلبية الأمامية|f
nerve trunk|الجذع العصبي
symphysis|الارتفاق
systemic arterial system|الجهاز الشرياني الجهازي
systemic arterial tree|الشجرة الشريانية الجهازية|f
systemic venous system|الجهاز الوريدي الجهازي
urinary system|الجهاز البولي
`);

const modifiers = new Map();
for (const line of `
left|الأيسر|اليسرى
right|الأيمن|اليمنى
anterior|الأمامي|الأمامية
posterior|الخلفي|الخلفية
superior|العلوي|العلوية
inferior|السفلي|السفلية
upper|العلوي|العلوية
lower|السفلي|السفلية
middle|الأوسط|الوسطى
medial|الإنسي|الإنسية
lateral|الوحشي|الوحشية
median|الناصف|الناصفة
central|المركزي|المركزية
intermediate|المتوسط|المتوسطة
proximal|القريب|القريبة
distal|البعيد|البعيدة
first|الأول|الأولى
second|الثاني|الثانية
third|الثالث|الثالثة
fourth|الرابع|الرابعة
fifth|الخامس|الخامسة
sixth|السادس|السادسة
seventh|السابع|السابعة
eighth|الثامن|الثامنة
ninth|التاسع|التاسعة
tenth|العاشر|العاشرة
eleventh|الحادي عشر|الحادية عشرة
twelfth|الثاني عشر|الثانية عشرة
abdominal|البطني|البطنية
acromial|الأخرمي|الأخرمية
accessory|الإضافي|الإضافية
apical|القمي|القمية
basal|القاعدي|القاعدية
basilar|القاعدي|القاعدية
ascending|الصاعد|الصاعدة
descending|النازل|النازلة
common|المشترك|المشتركة
proper|الخاص|الخاصة
great|الكبير|الكبيرة
small|الصغير|الصغيرة
major|الكبير|الكبيرة
circumflex|المنعطف|المنعطفة
ventricular|البطيني|البطينية
long|الطويل|الطويلة
short|القصير|القصيرة
deep|العميق|العميقة
superficial|السطحي|السطحية
external|الخارجي|الخارجية
internal|الداخلي|الداخلية
innermost|الأعمق|الأعمق
straight|المستقيم|المستقيمة
oblique|المائل|المائلة
transverse|المستعرض|المستعرضة
vertical|العمودي|العمودية
diagonal|القطري|القطرية
recurrent|الراجع|الراجعة
collateral|الجانبي|الجانبية
communicating|الموصل|الموصلة
perforating|الثاقب|الثاقبة
segmental|القطعي|القطعية
terminal|الانتهائي|الانتهائية
arterial|الشرياني|الشريانية
venous|الوريدي|الوريدية
hepatic|الكبدي|الكبدية
hepatovenous|الكبدي الوريدي|الكبدية الوريدية
renal|الكلوي|الكلوية
ureteric|الحالبي|الحالبية
suprarenal|الكظري|الكظرية
pulmonary|الرئوي|الرئوية
bronchial|القصبي|القصبية
lingular|اللسيني|اللسينية
lobar|الفصي|الفصية
cardiac|القلبي|القلبية
coronary|التاجي|التاجية
conus|المخروطي|المخروطية
aortic|الأبهري|الأبهرية
gastric|المعدي|المعدية
gastro-epiploic|المعدي الثربي|المعدية الثربية
gastroepiploic|المعدي الثربي|المعدية الثربية
gastroduodenal|المعدي الاثنا عشري|المعدية الاثنا عشرية
pancreatic|البنكرياسي|البنكرياسية
pancreaticoduodenal|البنكرياسي الاثنا عشري|البنكرياسية الاثنا عشرية
splenic|الطحالي|الطحالية
ileal|اللفائفي|اللفائفية
ileocolic|اللفائفي القولوني|اللفائفية القولونية
colic|القولوني|القولونية
cecal|الأعوري|الأعورية
appendicular|الزائدي|الزائدية
mesenteric|المساريقي|المساريقية
sigmoid|السيني|السينية
rectal|المستقيمي|المستقيمية
celiac|البطني|البطنية
esophageal|المريئي|المريئية
oesophageal|المريئي|المريئية
phrenic|الحجابي|الحجابية
musculophrenic|العضلي الحجابي|العضلية الحجابية
epigastric|الشرسوفي|الشرسوفية
testicular|الخصوي|الخصوية
pudendal|الفرجي|الفرجية
femoral|الفخذي|الفخذية
brachial|العضدي|العضدية
humeral|العضدي|العضدية
brachiocephalic|العضدي الرأسي|العضدية الرأسية
axillary|الإبطي|الإبطية
carotid|السباتي|السباتية
jugular|الوداجي|الوداجية
radial|الكعبري|الكعبرية
ulnar|الزندي|الزندية
tibial|الظنبوبي|الظنبوبية
fibular|الشظوي|الشظوية
iliac|الحرقفي|الحرقفية
iliolumbar|الحرقفي القطني|الحرقفية القطنية
obturator|السدادي|السدادية
gluteal|الألوي|الألوية
popliteal|المأبضي|المأبضية
genicular|الركبي|الركبية
calcaneal|العقبي|العقبية
arcuate|المقوس|المقوسة
plantar|الأخمصي|الأخمصية
palmar|الراحي|الراحية
dorsal|الظهري|الظهرية
tarsal|الرصغي|الرصغية
carpal|الرسغي|الرسغية
digital|الإصبعي|الإصبعية
metacarpal|المشطي لليد|المشطية لليد
metatarsal|المشطي للقدم|المشطية للقدم
antebrachial|الساعدي|الساعدية
cubital|المرفقي|المرفقية
interosseous|بين العظمي|بين العظمية
intercostal|بين الضلعي|بين الضلعية
interventricular|بين البطيني|بين البطينية
cervical|العنقي|العنقية
lumbar|القطني|القطنية
thoracic|الصدري|الصدرية
sacral|العجزي|العجزية
costal|الضلعي|الضلعية
costocervical|الضلعي العنقي|الضلعية العنقية
thyrocervical|الدرقي العنقي|الدرقية العنقية
thyroid|الدرقي|الدرقية
subclavian|تحت الترقوي|تحت الترقوية
subcostal|تحت الضلعي|تحت الضلعية
subscapular|تحت الكتفي|تحت الكتفية
scapular|الكتفي|الكتفية
suprascapular|فوق الكتفي|فوق الكتفية
thoracodorsal|الصدري الظهري|الصدرية الظهرية
thoraco-acromial|الصدري الأخرمي|الصدرية الأخرمية
pectoral|الصدري|الصدرية
deltoid|الدالي|الدالية
clavicular|الترقوي|الترقوية
sternocostal|القصي الضلعي|القصية الضلعية
spinal|الشوكي|الشوكية
vertebral|الفقري|الفقرية
nasal|الأنفي|الأنفية
lacrimal|الدمعي|الدمعية
ethmoidal|الغربالي|الغربالية
frontal|الجبهي|الجبهية
parietal|الجداري|الجدارية
occipital|القذالي|القذالية
temporal|الصدغي|الصدغية
sphenoid|الوتدي|الوتدية
palatine|الحنكي|الحنكية
zygomatic|الوجني|الوجنية
septal|الحاجزي|الحاجزية
suspensory|المعلق|المعلقة
tendinous|الوتري|الوترية
vocal|الصوتي|الصوتية
optic|البصري|البصرية
ophthalmic|العيني|العينية
ciliary|الهدبي|الهدبية
orbital|الحجاجي|الحجاجية
prefrontal|أمام الجبهي|أمام الجبهية
cerebral|المخي|المخية
cerebellar|المخيخي|المخيخية
pontine|الجسري|الجسرية
choroidal|المشيمي|المشيمية
hypothalamic|الوطائي|الوطائية
pericallosal|حول الثفني|حول الثفنية
callosomarginal|الثفني الهامشي|الثفنية الهامشية
splenial|الثفني الخلفي|الثفنية الخلفية
thalamogeniculate|المهادي الركبي|المهادية الركبية
thalamoperforating|الثاقب للمهاد|الثاقبة للمهاد
frontobasal|الجبهي القاعدي|الجبهية القاعدية
polar temporal|القطبي الصدغي|القطبية الصدغية
caudal|الذيلي|الذيلية
caudate|المذنب|المذنبة
marginal|الهامشي|الهامشية
anterolateral|الأمامي الوحشي|الأمامية الوحشية
posteromedial|الخلفي الإنسي|الخلفية الإنسية
paracentral|المجاور للمركزي|المجاورة للمركزي
precuneal|الخاص بما قبل الإسفين|الخاصة بما قبل الإسفين
intermediomedial|المتوسط الإنسي|المتوسطة الإنسية
laterobasal|الوحشي القاعدي|الوحشية القاعدية
mediobasal|الإنسي القاعدي|الإنسية القاعدية
temporo-occipital|الصدغي القذالي|الصدغية القذالية
vermian|الدودي|الدودية
insular|الجزيري|الجزيرية
precommunicating|قبل المواصل|قبل المواصل
postcommunicating|بعد المواصل|بعد المواصل
pre-hepatic|قبل الكبدي|قبل الكبدية
subsuperior|تحت العلوي|تحت العلوية
secondary|الدائم|الدائمة
investing|المغلف|المغلفة
intrapulmonary|داخل الرئوي|داخل الرئوية
free|الحر|الحرة
bony|العظمي|العظمية
fibrous|الليفي|الليفية
cranial|القحفي|القحفية
apicoposterior|القمي الخلفي|القمية الخلفية
antero-medial|الأمامي الإنسي|الأمامية الإنسية
atypical|غير النموذجي|غير النموذجية
auriculotemporal|الأذني الصدغي|الأذنية الصدغية
basicranial|القاعدي القحفي|القاعدية القحفية
cartilaginous|الغضروفي|الغضروفية
extrahepatic|خارج الكبدي|خارج الكبدية
faucial|البرزخي البلعومي|البرزخية البلعومية
false|الكاذب|الكاذبة
flat|المسطح|المسطحة
floating|العائم|العائمة
inferomedial|السفلي الإنسي|السفلية الإنسية
hypothalamic|الوطائي|الوطائية
intracranial|داخل القحفي|داخل القحفية
intrahepatic|داخل الكبدي|داخل الكبدية
irregular|غير المنتظم|غير المنتظمة
mandibular|الفكي السفلي|الفكية السفلية
maxillary|الفكي العلوي|الفكية العلوية
membranous|الغشائي|الغشائية
myocardial|العضلي القلبي|العضلية القلبية
patellar|الرضفي|الرضفية
sternal|القصي|القصية
subsegmental|تحت القطعي|تحت القطعية
systemic|الجهازي|الجهازية
true|الحقيقي|الحقيقية
typical|النموذجي|النموذجية
variant|المتغير|المتغيرة
vascular|الوعائي|الوعائية
`.trim().split('\n')) {
  const [key, m, f] = line.split('|');
  modifiers.set(key, Object.freeze({m, f}));
}

const normalizeSource = (text) => String(text || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const composed = (ar, gender, children = []) => ({ar, gender, composed: true, unresolved: children.flatMap((x) => x.unresolved || [])});
const unknown = (text) => ({ar: '', gender: 'm', composed: true, unresolved: [text]});
const preposition = (ar) => ar.startsWith('ال') ? 'ل' + ar.slice(1) : 'ل' + ar;
const modifierKeys = [...modifiers.keys()].sort((a, b) => b.length - a.length);
const simpleConstructHeads = new Set(['body', 'trunk', 'wall', 'cavity', 'tendon', 'duct', 'lobe', 'head', 'brachium', 'peduncle', 'commissure', 'septum', 'parenchyma', 'mesentery', 'gingiva', 'hair', 'trochlea']);

function translate(source, depth = 0) {
  if (!source || depth > 32) return unknown(source || '(empty)');
  const exact = terms.get(source);
  if (exact) return {...exact, composed: false, unresolved: []};
  if (source.startsWith('component of ')) {
    const next = translate(source.slice(13), depth + 1);
    return composed('جزء من ' + next.ar, 'm', [next]);
  }
  if (source.startsWith('set of ')) {
    const next = translate(source.slice(7), depth + 1);
    return composed('مجموعة من ' + next.ar, 'f', [next]);
  }
  const roman = source.match(/^hepatovenous segment (ii|iii|iv|v|vi|vii|viii|ix)$/);
  if (roman) return composed('القطعة الكبدية الوريدية ' + ({ii:'٢',iii:'٣',iv:'٤',v:'٥',vi:'٦',vii:'٧',viii:'٨',ix:'٩'})[roman[1]], 'f');
  const numbered = source.match(/^(.+) ([0-9]+)$/);
  if (numbered) {
    const next = translate(numbered[1], depth + 1);
    return composed(next.ar + ' ' + numbered[2].replace(/[0-9]/g, digit => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]), next.gender, [next]);
  }
  // Relation boundaries are parsed before modifiers, preserving the scope of
  // left/right (e.g. branch OF RIGHT coronary artery versus RIGHT branch OF ...).
  for (const [joiner, arJoiner] of [[' to ', ' إلى '], [' with ', ' مع ']]) {
    const at = source.indexOf(joiner);
    if (at >= 0) {
      const a = translate(source.slice(0, at), depth + 1), b = translate(source.slice(at + joiner.length), depth + 1);
      return composed(a.ar + arJoiner + b.ar, a.gender, [a, b]);
    }
  }
  const ofAt = source.indexOf(' of ');
  if (ofAt >= 0) {
    const head = source.slice(0, ofAt);
    const a = translate(head, depth + 1), b = translate(source.slice(ofAt + 4), depth + 1);
    if (simpleConstructHeads.has(head)) return composed(a.ar.replace(/^ال/, '') + ' ' + b.ar, a.gender, [a, b]);
    // Parts and represented components retain their partial nature explicitly.
    const relation = /(?:^| )part$/.test(head) ? ' من ' : ' ';
    return composed(a.ar + relation + (relation === ' ' ? preposition(b.ar) : b.ar), a.gender, [a, b]);
  }
  // Match longest modifier first. Recursive composition reverses English
  // premodifiers to Arabic noun + adjectives, with head-gender agreement.
  for (const word of modifierKeys) {
    if (!source.startsWith(word + ' ')) continue;
    const rest = translate(source.slice(word.length + 1), depth + 1);
    if (rest.unresolved.length) continue;
    return composed(rest.ar + ' ' + modifiers.get(word)[rest.gender], rest.gender, [rest]);
  }
  // The source uses a small number of postmodifiers ("artery proper").
  if (source.endsWith(' proper')) {
    const rest = translate(source.slice(0, -7), depth + 1);
    return composed(rest.ar + ' ' + modifiers.get('proper')[rest.gender], rest.gender, [rest]);
  }
  return unknown(source);
}

const nameCache = new Map();
export function resolveAnatomyName(structure) {
  const original = typeof structure === 'string' ? structure : String(structure?.name || structure?.englishName || structure?.conceptName || structure?.sourceName || '');
  const exactHra = original.trim() !== '-' && ((typeof structure === 'object' && structure && ownValue(HRA_AR_SOURCE_NODE_LABELS, structure.sourceNode)) || ownValue(HRA_ARABIC_LABELS, original));
  if (exactHra) return {nameAr:exactHra,primary:exactHra,secondary:original,status:'curated',clinicallyReviewed:false,origin:'hra-editorial',unresolvedTerms:Object.freeze([])};
  const source = normalizeSource(original);
  if (nameCache.has(source)) return {...nameCache.get(source), secondary: original};
  const term = translate(source);
  const complete = term.unresolved.length === 0 && /[\u0621-\u064a]/.test(term.ar);
  const primary = complete ? term.ar : 'بنية تشريحية تحتاج إلى تعريب';
  const result = Object.freeze({
    nameAr: primary, primary, secondary: original,
    status: complete ? (term.composed ? 'composed' : 'curated') : 'untranslated',
    clinicallyReviewed: false,
    unresolvedTerms: Object.freeze([...new Set(term.unresolved)]),
  });
  // Bound this cache for arbitrary external labels as well as this model pack.
  if (nameCache.size >= 5000) nameCache.clear();
  nameCache.set(source, result);
  return {...result};
}

/** Fold spelling variants for retrieval only; never alter the displayed name. */
export function normalizeAnatomySearch(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/[ؤ]/g, 'و').replace(/[ئىيی]/g, 'ي').replace(/ة/g, 'ه').replace(/ک/g, 'ك')
    .replace(/[٠-٩]/g, (n) => String(n.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (n) => String(n.charCodeAt(0) - 0x6f0))
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
}

// Search-only family aliases. They broaden discovery of modeled components;
// they never claim the corresponding whole organ exists as a selectable mesh.
const familyAliases = Object.freeze([
  [/\bleft\b/, 'يسار أيسر يسرى اليسار'],
  [/\bright\b/, 'يمين أيمن يمنى اليمين'],
  // Cardiac and cerebral ventricles share source vocabulary. Match cardiac
  // context explicitly; a lateral/third/fourth ventricle is not a heart alias.
  [/\b(?:heart|atrium|cardiac|coronary|aorta|aortic|mitral|tricuspid|papillary)\b|\b(?:left|right) ventricle\b|\bwall of ventricle\b|\binterventricular (?:artery|vein|branch)\b/, 'قلب القلب قلبي'],
  [/lung|bronch|pulmonary|lingular/, 'رئة رئه الرئة رئتين الرئتين رئوي قصبات'],
  [/liver|hepatic|hepatovenous/, 'كبد الكبد كبدي'],
  // Whole English terms prevent adrenal/suprarenal from becoming kidney hits.
  [/\b(?:kidney|renal)\b/, 'كلية كليه الكلية كليتين الكليتين كلوي'],
  [/brain|cerebr|gyrus|gyri|colliculus|thalam|pons|hippocamp|amygdala|callos|putamen|geniculate|hypothalam|\b(?:third|fourth|lateral) ventricle\b|\binterventricular foramen\b/, 'دماغ الدماغ مخ المخ'],
  [/stomach|gastric|gastro/, 'معدة معده المعدة'],
  [/pancrea/, 'بنكرياس البنكرياس معثكلة'],
  [/splen/, 'طحال الطحال'],
  [/\bbladder\b/, 'مثانة مثانه المثانة'],
  [/gallbladder|biliary|cystic duct/, 'مرارة مراره المرارة صفراوي'],
  [/eye|cornea|sclera|iris|retina|lens|ciliar|lacrimal|vitreous|oculomotor/, 'عين العين عيون'],
  [/femur|femoral|femoris/, 'فخذ الفخذ'],
  [/humerus|humeral/, 'عضد العضد'],
  [/tibia/, 'ظنبوب الظنبوب قصبة الساق'],
  [/fibula/, 'شظية شظيه الشظية'],
  [/skin/, 'جلد الجلد'],
]);

export function buildAnatomySearchText(structure, systemId = '') {
  const result = resolveAnatomyName(structure);
  const source = normalizeSource(result.secondary);
  const family = familyAliases.filter(([pattern]) => pattern.test(source)).map(([, aliases]) => aliases);
  const system = systemId || (typeof structure === 'object' && structure ? structure.system || structure.systemId || String(structure.id || '').split(':')[0] : '');
  const identifiers = typeof structure === 'object' && structure ? [structure.sourceId, structure.sourceName, structure.id, structure.conceptName] : [];
  return normalizeAnatomySearch([result.primary, result.secondary, ownValue(ANATOMY_SYSTEM_NAMES, system), ...identifiers, ...family].filter(Boolean).join(' '));
}

export function matchesAnatomySearch(structure, query, systemId = '') {
  const tokens = normalizeAnatomySearch(query).split(' ').filter(Boolean);
  if (!tokens.length) return true;
  const haystack = buildAnatomySearchText(structure, systemId);
  return tokens.every((token) => haystack.includes(token));
}

/** Coverage is syntactic terminology coverage, explicitly NOT clinical review. */
export function auditAnatomyLocalization(structures) {
  const entries = Array.from(structures || []);
  const statuses = {curated: 0, composed: 0, untranslated: 0};
  const unknown = new Map();
  for (const entry of entries) {
    const result = resolveAnatomyName(entry);
    statuses[result.status] += 1;
    for (const term of result.unresolvedTerms) unknown.set(term, (unknown.get(term) || 0) + 1);
  }
  return {
    total: entries.length, ...statuses, clinicallyReviewed: 0,
    unknownTerms: [...unknown].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([term, count]) => ({term, count})),
    noteAr: 'تغطية المصطلحات لا تعني اعتمادًا طبيًا؛ تحتاج الترجمات إلى مراجعة مختص قبل استخدامها للتعليم السريري.',
  };
}

export const normalizeArabicSearch = normalizeAnatomySearch;
export const getSystemNameAr = getAnatomySystemName;

const systemDescriptions = Object.freeze({
  skeletal: 'تدعم العظام الجسم وتحمي الأعضاء وتوفر مواضع ارتباط العضلات. تسهم أنسجتها أيضًا في تخزين المعادن وإنتاج خلايا الدم.',
  muscular: 'تولد العضلات الهيكلية الحركة بشد مواضع ارتباطها. وتعمل مع الأوتار على تحريك المفاصل وتثبيت وضعية الجسم وإنتاج الحرارة.',
  cardiac: 'القلب مضخة عضلية ذات أربع حجرات. توجه صماماته جريان الدم عبر الدوران الرئوي والدوران الجهازي.',
  sensory: 'تسهم هذه البنى في الحواس الخاصة، ومنها البصر والسمع والتوازن. تلتقط أنسجتها المتخصصة المنبهات وتنقل المعلومات بالتعاون مع الجهاز العصبي.',
  arterial: 'تحمل الشرايين الدم بعيدًا عن القلب إلى الأنسجة، أو إلى الرئتين عبر الدوران الرئوي.',
  venous: 'تعيد الأوردة الدم نحو القلب. تجمع الشبكات السطحية والعميقة الدم من الأنسجة، وتحمل الأوردة الرئوية الدم المؤكسج من الرئتين.',
  nervous: 'يعالج الدماغ والنخاع الشوكي والأعصاب الإشارات وينقلونها. يسهم الجهاز العصبي في الإحساس والحركة والتناسق وتنظيم وظائف الجسم اللاإرادية.',
  respiratory: 'توصل المسالك التنفسية الهواء إلى الرئتين حيث يتبادل الهواء والدم الأكسجين وثاني أكسيد الكربون. يعتمد التنفس على تغيرات الضغط التي تنتجها عضلات التنفس.',
  digestive: 'يفكك السبيل الهضمي الطعام ويمتص المغذيات والماء وينقل الفضلات. وتسهم الأعضاء الملحقة بالصفراء والإنزيمات الهاضمة.',
  urinary: 'ترشح الكليتان الدم وتنظمان السوائل والشوارد والتوازن الحمضي القاعدي. يمر البول عبر الحالبين إلى المثانة، ثم يخرج عبر الإحليل.',
  lymphatic: 'تعيد الأوعية اللمفاوية فائض السائل النسيجي إلى الدوران. وتسهم العقد والأعضاء اللمفاوية في المراقبة والاستجابة المناعيتين.',
  endocrine: 'تفرز الغدد الصماء هرمونات في الدم لتنسيق عمليات تشمل الاستقلاب والنمو والاستجابة للإجهاد والتكاثر.',
  reproductive: 'تسهم البنى التناسلية الذكرية الممثلة هنا في إنتاج الحيوانات المنوية ونضجها ونقلها، وفي إنتاج الهرمونات الجنسية.',
  integumentary: 'يوفر سطح الجسم مرجعًا تشريحيًا خارجيًا. ويشكل الجهاز اللحافي حاجزًا واقيًا ويسهم في الإحساس وتنظيم الحرارة.',
  connective: 'تدعم الغضاريف والأربطة والأنسجة الضامة الأخرى البنى وتصل بينها وتفصلها. وتشمل وظائفها تثبيت المفاصل وتوزيع الأحمال الميكانيكية.',
});

const organDescriptions = Object.freeze({
  heart: 'مضخة عضلية في الصدر. يرسل الجانب الأيمن الدم إلى الرئتين، ويرسله الجانب الأيسر عبر الدوران الجهازي إلى الجسم.',
  liver: 'عضو كبير أسفل الجانب الأيمن من الحجاب الحاجز. يعالج المغذيات الممتصة وينتج الصفراء ويصنع كثيرًا من البروتينات المحمولة في الدم.',
  brain: 'العضو المركزي للجهاز العصبي. تدعم مناطقه المترابطة الإدراك والحركة والذاكرة واللغة وتنظيم وظائف الجسم.',
  stomach: 'حجرة عضلية بين المريء والأمعاء الدقيقة. تختزن الطعام وتمزجه بالحمض والإنزيمات قبل إمراره إلى الاثني عشر.',
  spleen: 'عضو لمفاوي في أعلى يسار البطن. يرشح الدم ويزيل خلايا الدم المتقدمة في العمر ويسهم في الاستجابات المناعية.',
  pancreas: 'عضو بطني له دور هضمي ودور صماوي. يمد الأمعاء الدقيقة بالإنزيمات ويفرز هرمونات، منها الإنسولين والغلوكاغون.',
  'urinary bladder': 'خزان عضلي في الحوض يختزن البول القادم من الكليتين عبر الحالبين.',
  trachea: 'المجرى الهوائي الذي يصل الحنجرة بالشعب الهوائية. تساعد دعاماته الغضروفية على بقاء المجرى مفتوحًا أثناء التنفس.',
  diaphragm: 'عضلة عريضة تفصل الصدر عن البطن. يزيد انقباضها حجم الصدر ويساعد على دخول الهواء إلى الرئتين.',
});

export function hasOrganDescription(name) { return Object.hasOwn(organDescriptions, normalizeSource(name)); }
export function getDescriptionAr(name, system) {
  return ownValue(organDescriptions, normalizeSource(name)) || ownValue(systemDescriptions, system) || 'بنية تشريحية مسماة في بيانات المصدر. لا تتوفر لها هنا فقرة تعليمية مستقلة.';
}

export function getCoverageNoteAr(concept, referenceId = 'bodyparts3d') {
  if (referenceId === 'bodyparts3d' && /^(?:left |right )?lung$/.test(normalizeSource(concept?.name))) return 'تمثل هذه المجموعة الشعب والأوعية الرئوية المتاحة في المصدر؛ ولا تعني وجود مجسم كامل للنسيج الرئوي.';
  return concept?.elements?.length > 1 ? 'اسم مركب يجمع قطعًا ممثلة في المصدر. عدد القطع لا يثبت اكتمال العضو أو جميع أجزائه.' : '';
}

const conceptSearchCache = new WeakMap();
function conceptSearchRecord(concept) {
  let record = conceptSearchCache.get(concept);
  if (!record) {
    const name = resolveAnatomyName(concept);
    record = {primary: normalizeAnatomySearch(name.primary), original: normalizeAnatomySearch(concept.name), id: normalizeAnatomySearch(concept.id), haystack: buildAnatomySearchText(concept)};
    conceptSearchCache.set(concept, record);
  }
  return record;
}

/** Rank direct names before family aliases, preserving the source objects/IDs. */
export function searchAnatomyConcepts(concepts, query, limit = 80) {
  const term = normalizeAnatomySearch(query), tokens = term.split(' ').filter(Boolean);
  if (!term) {
    const defaults = ['heart', 'brain', 'liver', 'left lung', 'right lung', 'left kidney', 'right kidney', 'stomach', 'spleen', 'pancreas', 'urinary bladder', 'trachea'];
    const preferred = defaults.map(name => concepts.find(c => normalizeSource(c.name) === name)).filter(Boolean);
    return (preferred.length ? preferred : concepts).slice(0, limit);
  }
  return concepts.map(concept => {
    const r = conceptSearchRecord(concept);
    if (!tokens.every(token => r.haystack.includes(token))) return null;
    const direct = tokens.every(token => r.primary.includes(token) || r.original.includes(token));
    const score = r.id === term || r.primary === term || r.original === term ? 0 : r.primary.startsWith(term) || r.original.startsWith(term) ? 1 : direct ? 2 : 3;
    return {concept, score, length: r.primary.length};
  }).filter(Boolean).sort((a, b) => a.score - b.score || a.length - b.length || a.concept.id.localeCompare(b.concept.id)).slice(0, limit).map(result => result.concept);
}

export function localizeViewerError(message) {
  if (/[\u0621-\u064a]/.test(message)) return message;
  if (/incomplete/i.test(message)) return 'لم يكتمل تحميل أحد ملفات التشريح. أعد تحميل العارض.';
  if (/WebGL|3D viewer/i.test(message)) return 'تعذر تشغيل العارض ثلاثي الأبعاد في هذا المتصفح. تحقق من دعم WebGL ثم أعد المحاولة.';
  if (/paused|context/i.test(message)) return 'أوقف الجهاز جلسة العرض ثلاثي الأبعاد. أعد التحميل للمتابعة.';
  return 'تعذر تحميل بيانات التشريح. تحقق من الاتصال وأعد تحميل العارض.';
}
