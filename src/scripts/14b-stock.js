/* Stock et Stock Oslo sont lus ensemble par le service de commandes.
   Les onglets masqués reçoivent le cache partagé sans interroger le service. */
function suivreStockTableur(){
  if(!SHOP.tableur||document.querySelector('meta[name="benka-api"]'))return;
  let enCours=false;
  async function actualiser(){
    if(enCours||document.hidden||S.envoi)return;
    enCours=true;
    const controller=new AbortController();
    const limite=setTimeout(()=>controller.abort(),15000);
    try{
      const r=await fetch(SHOP.tableur,{method:'GET',cache:'no-store',signal:controller.signal});
      if(!r.ok)return;
      const data=await r.json();
      if(S.envoi||document.hidden||controller.signal.aborted)return;
      const frais=nettoyerCatalogue(data).stock;
      if(!Object.keys(frais).length)return;
      const tarif=S.prixOsloConfirme;
      confirmerTarifOslo(data.catalogue?.oslo?.prix,frais,data.catalogue?.oslo?.pointures);
      // Un modèle incomplet ne doit pas écraser son dernier inventaire valide.
      const change=Object.keys(frais).some(id=>JSON.stringify(frais[id])!==JSON.stringify(S.ov.stock[id]));
      if(change){
        Object.assign(S.ov.stock,frais);
        S.stockCacheSignature=JSON.stringify(S.ov.stock);
        lsSet('benkashoes.stock',{stock:S.ov.stock});
      }
      if(change||tarif!==S.prixOsloConfirme)afficherStockActuel();
    }catch(e){/* Hors ligne ou réponse illisible : conserver le dernier stock. */}
    finally{clearTimeout(limite);enCours=false;}
  }
  document.addEventListener('visibilitychange',actualiser);
  window.addEventListener('online',actualiser);
  window.addEventListener('pageshow',event=>{if(event.persisted)actualiser();});
  setInterval(actualiser,30000);
  actualiser();
}
