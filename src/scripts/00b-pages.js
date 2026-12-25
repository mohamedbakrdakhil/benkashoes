/* Les anciennes publicités et favoris restent valables après la séparation. */
function benkaPagePourAncre(hash){
  const anchor=String(hash||'').replace(/^#/,'');
  if(['modeles','as-by-benka','oslo','packs'].includes(anchor)||/^(opus-(beige|taupe|marron|tabac|burgundy|gris|marine|noir)|as-(camel|cognac|noir|chocolat)|oslo-(noir|gris|bleu-marine|burgundy|marron|tabac|beige|taupe))(?:\/\d{2})?$/.test(anchor))return '/collection/';
  if(anchor==='visite')return '/showroom/';
  if(['liege','atelier'].includes(anchor))return '/maison/';
  if(['tailles','commander','faq'].includes(anchor))return '/aide/';
  return null;
}
// Réserver la place du bandeau dès le premier rendu sans attendre les photos.
function decisionInitiale(){
  try{
    const v=JSON.parse(localStorage.getItem('benka.suivi'));
    const age=v&&Date.now()-v.t;
    if((v?.choix==='oui'||v?.choix==='non')&&Number.isFinite(v.t)&&age>=0&&age<182*864e5)return v.choix;
  }catch(e){}
  return '';
}
function redirigerAncienneAncre(){
  const destination=benkaPagePourAncre(location.hash);
  const ici=location.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/');
  if(destination&&ici!==destination){
    // La redirection ferait oublier d'où vient le visiteur.
    try{
      if(document.referrer&&decisionInitiale()==='oui'){
        const origine=new URL(document.referrer).origin;
        if(origine!=='null')sessionStorage.setItem('benka.referent',origine);
      }
    }catch(e){}
    location.replace(destination+location.search+location.hash);return true;}
  return false;
}
if(!redirigerAncienneAncre()&&typeof document!=='undefined'&&!decisionInitiale()&&location.hash!=='#admin'){
  document.documentElement?.setAttribute('data-choix-attendu','');
}
