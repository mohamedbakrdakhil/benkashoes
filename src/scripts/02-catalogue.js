/* ======================= données ======================= */
const SIZES=[37,38,39,40,41];
const sizesOf=product=>product.sizes||SIZES;
const colorName=(product,key)=>product.colorNames?.[key]||COLORS[key].n;
const MM={37:238,38:245,39:251,40:258,41:264};
function footRangeMM(size){
  const index=SIZES.indexOf(size);
  const next=SIZES[index+1];
  return [MM[size],next?MM[next]-1:MM[size]+6];
}
const COLORS={
  camel:{ref:'010',n:'Camel',c:'#a17a40',d:'#79582d'},
  cognac:{ref:'011',n:'Cognac',c:'#824a2a',d:'#582e19'},
  chocolat:{ref:'012',n:'Chocolat',c:'#47302c',d:'#291b19'},
  noir:{ref:'001',n:'Noir',c:'#272421',d:'#131211'},
  beige:{ref:'002',n:'Beige',c:'#cdb595',d:'#a48c6c'},
  marron:{ref:'003',n:'Marron',c:'#6b4529',d:'#45290f'},
  taupe:{ref:'004',n:'Marron taupe',c:'#837567',d:'#5e5347'},
  tabac:{ref:'005',n:'Tabac',c:'#9a6433',d:'#6c4318'},
  burgundy:{ref:'006',n:'Burgundy',c:'#8e3b40',d:'#5e2126'},
  gris:{ref:'007',n:'Gris',c:'#7e8389',d:'#575c61'},
  'bleu-marine':{ref:'009',n:'Bleu marine',c:'#27374f',d:'#16202f'},
  marine:{ref:'008',n:'Marine',c:'#27374f',d:'#16202f'}
};
// Les références imprimées sont permanentes, indépendamment du stock et de l’ordre du catalogue.
function articleReference(product,color,size=null){
  if(!product.colors.includes(color))return null;
  const reference=product.ref+'/'+COLORS[color].ref;
  if(size==null)return reference;
  return sizesOf(product).includes(Number(size))?reference+'/'+Number(size):null;
}
const FAMS=[['tous','Tous les coloris']];
/* Les coloris listés sous chaque modèle sont exactement ceux dont l'atelier a
   envoyé les photos. Un coloris annoncé sans photo s'afficherait en dessin au
   milieu des autres : une boutique à moitié photographiée fait plus de mal que
   sept coloris bien montrés. */
const CATALOG=[
  {id:'opus',ref:'4101',hold:4,use:'Tous les jours',name:'Opus',sub:'Mocassin-mule à bride penny',fam:'penny',style:'penny',price:279,
   colors:['beige','taupe','marron','tabac','burgundy','gris','marine','noir'],
   /* Repli du 3 décembre 2026 pour le premier affichage, du 37 au 41.
      La boutique relit le stock du tableur et chaque commande y est vérifiée. */
   stock:{noir:     [5,9,10,9,5],
          marron:   [4,12,11,12,7],
          marine:   [8,9,8,8,4],
          gris:     [3,9,10,10,5],
          burgundy: [1,3,3,3,2],
          taupe:    [4,0,7,10,6],
          beige:    [8,12,12,12,3],
          tabac:    [5,1,3,2,1]},
   flag:'Le plus porté',
   /* Le coloris qui porte le bandeau « Le plus porté ». Sans lui le bandeau
      tombait sur la première vignette de la grille, c'est-à-dire sur le
      premier coloris listé — un hasard d'ordre, pas une information. */
   vedette:'tabac',
   blurb:"La bride penny ajourée, posée sur un daim souple monté à la main sur forme. Talon ouvert : on l’enfile d’un geste, il tient par le cou-de-pied. Huit daims au choix, du beige au noir, c’est le modèle sur lequel l’atelier a bâti sa réputation.",
   spec:[['Tige','Daim de veau, monté sur forme'],['Bride','Penny ajourée, surpiquée main'],['Semelle','EVA souple']]},
  {id:'as',ref:'4102',hold:4,use:'Tous les jours',name:'AS by BENKA',sub:'Mule à boucle et clous argentés',fam:'boucle',style:'boucle',price:299,
   colors:['camel','cognac','noir','chocolat'],
   // Stock initial corrigé le 22 novembre 2026, avant déduction des commandes.
   // Pointures 37 à 41 : 12 par pointure en Noir, 6 pour les trois autres coloris.
   stock:{camel:[6,6,6,6,6],cognac:[6,6,6,6,6],noir:[12,12,12,12,12],chocolat:[6,6,6,6,6]},
   blurb:"Une boucle affirmée, une bride ponctuée de clous argentés et un bout fermé aux lignes arrondies. AS by BENKA se décline en quatre teintes : Camel, Cognac, Noir et Chocolat.",
   spec:[['Modèle','Mule à bout fermé'],['Bride','Boucle et clous argentés'],['Coloris','Camel, Cognac, Noir et Chocolat']]},
  {id:'oslo',ref:'4103',name:'Oslo',sub:'Mule à boucle carrée',fam:'boucle',style:'boucle',price:299,regularPrice:349,
   colors:['noir','gris','bleu-marine','burgundy','marron','tabac','beige','taupe'],
   colorNames:{tabac:'Tabac cognac',taupe:'Taupe'},sizes:[36,37,38,39,40],
   stock:{noir:[10,10,10,10,10],gris:[5,5,5,5,5],'bleu-marine':[5,5,5,5,5],burgundy:[5,5,5,5,5],
          marron:[5,5,5,5,5],tabac:[5,5,5,5,5],beige:[5,5,5,4,4],taupe:[5,5,5,5,5]},
   blurb:'Une mule à bout arrondi et talon ouvert, avec une large bride et sa boucle carrée en métal. Choisissez votre coloris, du beige au bleu marine.',
   spec:[['Modèle','Mule à talon ouvert'],['Bride','Boucle carrée en métal'],['Coloris','8 teintes']]}
];
const FAQ=[
 ['Comment choisir ma pointure ?',
  "Mesurez les deux pieds debout, du talon à l’orteil le plus long. Comparez la plus grande mesure au guide des pointures de la fiche produit. Si vous hésitez, écrivez à l’atelier en précisant le modèle et la longueur mesurée."],
 ['La mule tient-elle vraiment au pied ?',
  "Oui, parce que la tige est montée sur forme : elle épouse le cou-de-pied au lieu de pincer les orteils. Les premiers jours on a le réflexe de crisper le pied, puis le daim se fait et la mule suit la marche toute seule. Ce n\u2019est pas une chaussure de course, c\u2019est une chaussure de journée."],
 ['Comment entretenir le daim ?',
  "Brosse en crêpe à sec, jamais d\u2019eau. Une tache fraîche part à la gomme à daim, une auréole se traite à la vapeur puis au brossage. Passez un spray imperméabilisant deux fois par an : le daim boit tout, mieux vaut le protéger avant la pluie qu\u2019après."],
 ['La première en mousse change-t-elle avec le temps ?',
  "C\u2019est même le principe. La mousse épouse la forme du pied sous l\u2019appui et finit par en garder le creux. Au bout de deux ou trois semaines, la première n\u2019est plus plate : elle est à vous. C\u2019est l\u2019empreinte du logo."],
 ['Puis-je payer en ligne ?',
  "Pas encore. Vous composez votre panier et vous le validez : la commande arrive directement à l\u2019atelier avec une référence. On vous rappelle pour confirmer la disponibilité dans votre pointure, puis vous réglez à la livraison ou par virement."],
 ['Livrez-vous en dehors du Maroc ?',
  "Oui, sur demande. L\u2019expédition sous 48 h et la livraison offerte ne valent que pour le Maroc. Pour l\u2019étranger, contactez-nous par e-mail avant de commander pour obtenir un devis de livraison."]
];
const STATUS={nouvelle:'Nouvelle',confirmee:'Confirmée',expediee:'Expédiée',livree:'Livrée',annulee:'Annulée'};
// Livraison offerte partout au Maroc, sans montant minimum : le seuil de
// 400 DH n'a plus lieu d'être puisque le port est inclus dans le prix.
const SHIPFREE=0, SHIPCOST=0;

