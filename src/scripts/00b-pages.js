/* Les anciennes publicités et favoris restent valables après la séparation. */
function benkaPagePourAncre(hash){
  const anchor=String(hash||'').replace(/^#/,'');
  if(['modeles','as-by-benka','oslo','packs'].includes(anchor)||/^(opus-(beige|taupe|marron|tabac|burgundy|gris|marine|noir)|as-(camel|cognac|noir|chocolat)|oslo-(noir|gris|bleu-marine|burgundy|marron|tabac|beige|taupe))(?:\/\d{2})?$/.test(anchor))return '/collection/';
  if(anchor==='visite')return '/showroom/';
  if(['liege','atelier'].includes(anchor))return '/maison/';
  if(['tailles','commander','faq'].includes(anchor))return '/aide/';
  return null;
}
function redirigerAncienneAncre(){
  const destination=benkaPagePourAncre(location.hash);
  const ici=location.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/');
  if(destination&&ici!==destination){
    // La redirection ferait oublier d'où vient le visiteur.
    try{if(document.referrer)sessionStorage.setItem('benka.referent',document.referrer);}catch(e){}
    location.replace(destination+location.search+location.hash);return true;}
  return false;
}
redirigerAncienneAncre();
