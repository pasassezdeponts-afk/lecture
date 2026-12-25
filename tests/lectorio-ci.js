const fs=require('fs');
const path=require('path');
const vm=require('vm');
const assert=require('assert');
class ClassList{
  constructor(){this.values=new Set();}
  add(...names){names.forEach(name=>this.values.add(name));}
  remove(...names){names.forEach(name=>this.values.delete(name));}
  toggle(name,force){if(force===undefined){if(this.values.has(name)){this.values.delete(name);return false;}this.values.add(name);return true;}if(force)this.values.add(name);else this.values.delete(name);return Boolean(force);}
  contains(name){return this.values.has(name);}
}
class Element{
  constructor(id=""){
    this.id=id;this.innerHTML="";this.textContent="";this.value="";this.checked=false;this.disabled=false;this.dataset={};this.style={};this.classList=new ClassList();this.attributes={};this.children=[];this.listeners={};this._choices=[];this._choiceHTML="";
  }
  addEventListener(type,callback){(this.listeners[type]||(this.listeners[type]=[])).push(callback);}
  setAttribute(name,value){this.attributes[name]=String(value);}
  getAttribute(name){return this.attributes[name];}
  appendChild(child){this.children.push(child);return child;}
  remove(){}
  focus(){}
  showModal(){this.open=true;}
  close(){this.open=false;}
  querySelectorAll(selector){
    if(selector==="[data-action='quiz-choix']"){
      if(this._choiceHTML!==this.innerHTML){
        this._choiceHTML=this.innerHTML;this._choices=[];
        const regex=/data-action="quiz-choix" data-index="(\d+)"/g;
        let match;
        while((match=regex.exec(this.innerHTML)))this._choices[Number(match[1])]=new Element();
      }
      return this._choices.filter(Boolean);
    }
    return [];
  }
  closest(){return null;}
}
const elements=new Map();
const document={
  body:new Element("body"),
  hidden:false,
  getElementById(id){if(!elements.has(id))elements.set(id,new Element(id));return elements.get(id);},
  createElement(){return new Element();},
  addEventListener(){},
  querySelectorAll(){return [];}
};
document.getElementById("selNiveau").value="CP";
document.getElementById("selMode").value="sons";
document.getElementById("chkAudio").checked=true;
document.getElementById("chkAnimations").checked=true;
class LocalStorage{
  getItem(key){return Object.prototype.hasOwnProperty.call(this,key)?this[key]:null;}
  setItem(key,value){this[key]=String(value);}
  removeItem(key){delete this[key];}
}
const localStorage=new LocalStorage();
const window={matchMedia:()=>({matches:true}),scrollTo(){},confirm:()=>true,addEventListener(){}};
const context={console,assert,document,window,localStorage,WebAssembly,TextEncoder,TextDecoder,Uint8Array,Array,Object,Number,String,Boolean,Set,Map,JSON,Math,Date,performance,atob,setTimeout,clearTimeout,setInterval:()=>1,clearInterval(){}};
vm.createContext(context);
const html=fs.readFileSync(path.join(__dirname,"..","lectorio-reunion.html"),"utf8");
const htmlStatique=html.split("<script>",1)[0];
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.strictEqual(scripts.length,1);
let source=scripts[0][1];
new vm.Script(source);
const demarrage=/UI\.demarrer\(\)\.catch\(\(\)=>notifier\([^\n]+\)\);\s*$/;
assert.ok(demarrage.test(source));
source=source.replace(demarrage,"");
const ids=[...htmlStatique.matchAll(/\sid="([^"]+)"/g)].map(match=>match[1]);
assert.strictEqual(new Set(ids).size,ids.length,"Les identifiants HTML doivent être uniques");
const ressourcesExternes=[...htmlStatique.matchAll(/(?:src|href)="([^"]+)"/g)].map(match=>match[1]).filter(url=>/^(?:https?:|\/\/)/.test(url));
assert.deepStrictEqual(ressourcesExternes,[],"Le fichier doit rester autonome");
assert.ok(!/(?:fetch\s*\(|XMLHttpRequest|cloudflare|beacon)/i.test(html),"Aucun appel réseau explicite ne doit être ajouté");
const actionsUtilisees=new Set([...html.matchAll(/data-action="([a-z-]+)"/g)].map(match=>match[1]));
const blocActions=source.split("const actions={")[1].split("\n      };")[0];
const actionsGerees=new Set([...blocActions.matchAll(/^\s*(?:"([a-z-]+)"|([a-z]+)):/gm)].map(match=>match[1]||match[2]));
assert.deepStrictEqual([...actionsUtilisees].filter(action=>!actionsGerees.has(action)),[],"Toutes les actions doivent être gérées");
const tests=`
globalThis.testPromise=(async()=>{
  const niveaux={};
  const positions=new Set();
  for(const mission of MISSIONS){
    assert.ok(mission.titre&&mission.contenu&&mission.fait&&mission.defi&&mission.vocab.length);
    assert.ok(CENTRES[mission.centre]&&REGIONS[mission.region]);
    niveaux[mission.niveau]=(niveaux[mission.niveau]||0)+1;
    mission.quiz.forEach(question=>{
      assert.ok(question.q&&question.explication&&COMPS[question.comp]);
      assert.ok(question.choix.length>=3&&new Set(question.choix).size===question.choix.length);
      assert.ok(Number.isInteger(question.bonne)&&question.bonne>=0&&question.bonne<question.choix.length);
      positions.add(question.bonne);
    });
  }
  assert.strictEqual(MISSIONS.length,25);
  assert.strictEqual(MISSIONS.reduce((total,mission)=>total+mission.quiz.length,0),70);
  assert.strictEqual(JSON.stringify(Object.values(niveaux)),JSON.stringify([5,5,5,5,5]));
  assert.strictEqual(positions.size,3);
  assert.strictEqual(SONS.length,36);
  assert.strictEqual(new Set(SONS.map(carte=>carte.g)).size,36);
  for(const groupe of [1,2,3])assert.strictEqual(SONS.filter(carte=>carte.groupe===groupe).length,12);
  assert.strictEqual(MOTS_SYLLABES.length,8);
  assert.strictEqual(Object.keys(RECOMPENSES).length,12);
  for(const mot of MOTS_SYLLABES)assert.strictEqual(mot.parties.join(""),mot.mot);
  await UI.demarrer();
  assert.strictEqual(moteurPret,true);
  assert.strictEqual(etat.reglages.simple,true);
  assert.strictEqual(etat.bienvenueVue,false);
  assert.strictEqual($("dlgBienvenue").open,true);
  assert.strictEqual($("accueilSimple").classList.contains("cache"),false);
  assert.strictEqual($("zoneConfiguration").classList.contains("cache"),true);
  assert.strictEqual($("navProg").classList.contains("cache"),true);
  assert.strictEqual($("carteConfigurationSons").classList.contains("cache"),true);
  assert.strictEqual($("consigneSonsSimple").classList.contains("cache"),false);
  assert.strictEqual($("carteRevisionsSons").classList.contains("cache"),true);
  for(const mission of MISSIONS){
    UI.ouvrir(mission.id);
    for(const mode of ["sons","syllabes","muettes","plain"]){
      for(const ligne of mission.contenu.split("\\n"))assert.strictEqual(typeof coloriserLigne(ligne,mode),"string");
    }
  }
  etat=etatInitial();
  sauvegarder();
  UI.ouvrir(101);
  Lecture.demarrer();
  await new Promise(resolve=>setTimeout(resolve,15));
  Lecture.arreter();
  Lecture.valider("seul");
  assert.strictEqual(fiche(101).lu,true);
  assert.strictEqual(etapeLecture,"comprendre");
  assert.strictEqual($("carteQuiz").classList.contains("cache"),false);
  assert.strictEqual($("carteDefiLecture").classList.contains("cache"),true);
  const xpLecture=etat.xp;
  Lecture.valider("seul");
  assert.strictEqual(etat.xp,xpLecture);
  async function repondreQuiz(correct){
    let securite=0;
    while(!Quiz.termine&&securite++<10){
      const question=texte.quiz[Quiz.index];
      Quiz.cocher(correct?question.bonne:(question.bonne+1)%question.choix.length);
      Quiz.verifier();
      assert.strictEqual(Quiz.verifie,true);
      Quiz.suivant();
    }
    assert.strictEqual(Quiz.termine,true);
  }
  await repondreQuiz(true);
  assert.strictEqual(fiche(101).quizBest.score,texte.quiz.length);
  assert.strictEqual(etapeLecture,"decouvrir");
  assert.strictEqual($("carteDefiIle").classList.contains("cache"),false);
  assert.strictEqual($("carteQuiz").classList.contains("cache"),true);
  Defi.valider();
  assert.strictEqual(fiche(101).defi,true);
  assert.strictEqual(missionsTerminees(),1);
  UI.ouvrir(101);
  assert.strictEqual(etapeLecture,"decouvrir","Une mission terminée doit rouvrir sur sa découverte");
  etat=etatInitial();
  sauvegarder();
  UI.ouvrir(102);
  await repondreQuiz(false);
  assert.strictEqual(etapeLecture,"comprendre");
  assert.strictEqual($("carteQuiz").classList.contains("cache"),false);
  assert.strictEqual($("carteDefiIle").classList.contains("cache"),true);
  etat=etatInitial();
  etat.age=11;
  etat.niveauSons=1;
  AssociationSons.demarrer();
  assert.strictEqual(AssociationSons.session.length,4);
  assert.strictEqual(AssociationSons.choix.length,2);
  assert.ok(cartesAccessibles().every(carte=>carte.groupe===1));
  const egal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  assert.ok(egal(normaliserMotsLecture("L’île à La Réunion"),["lile","a","la","reunion"]));
  assert.ok(egal(normaliserMotsLecture("Cœur et æther"),["coeur","et","aether"]));
  assert.ok(egal(normaliserMotsLecture("tuit-tuit"),["tuit","tuit"]));
  let comparaison=comparerLecture("a b c","a b c");
  assert.strictEqual(comparaison.correct,3);
  assert.strictEqual(comparaison.score,100);
  comparaison=comparerLecture("a b c","a x c");
  assert.strictEqual(comparaison.correct,2);
  assert.strictEqual(comparaison.substitutions,1);
  assert.strictEqual(comparaison.distance,1);
  comparaison=comparerLecture("a b c","a c");
  assert.strictEqual(comparaison.manquants,1);
  comparaison=comparerLecture("a b c","a x b c");
  assert.strictEqual(comparaison.enPlus,1);
  comparaison=comparerLecture("a b c","");
  assert.strictEqual(comparaison.manquants,3);
  assert.strictEqual(comparaison.score,0);
  assert.strictEqual(comparerLecture("","").score,0);
  etat.age=5;
  ControleLecture.afficherResultat(comparerLecture("un deux","un deux"));
  assert.ok($("microResultat").innerHTML.includes("2 mot"));
  assert.ok(!$("microResultat").innerHTML.includes("%"));
  etat=etatInitial();
  etat.age=9;
  sauvegarder();
  UI.ouvrir(101);
  ControleLecture.reinit();
  const instances=[];
  class FakeRecognition{
    constructor(){this.started=false;this.stopped=false;this.aborted=false;instances.push(this);}
    start(){this.started=true;if(this.onstart)this.onstart();}
    stop(){this.stopped=true;}
    abort(){this.aborted=true;}
  }
  window.SpeechRecognition=FakeRecognition;
  let permissionDemandee=0;
  let pisteArretee=0;
  window.navigator={mediaDevices:{getUserMedia:async()=>{permissionDemandee++;return {getTracks:()=>[{stop:()=>{pisteArretee++;}}]};}}};
  const resultat=(contenu,final)=>{const item=[{transcript:contenu}];item.isFinal=final;return item;};
  await ControleLecture.demarrer();
  assert.strictEqual(instances.length,0,"Le micro doit être désactivé par défaut");
  ControleLecture.ouvrirConsentement();
  $("microPin").value="123";
  ControleLecture.confirmerConsentement();
  assert.strictEqual(etat.reglages.micro,false);
  $("microPin").value="1234";
  ControleLecture.confirmerConsentement();
  assert.strictEqual(etat.reglages.micro,true);
  assert.strictEqual(etat.microConsent,true);
  assert.notStrictEqual(etat.microPinHash,"1234");
  assert.strictEqual($("cardMicro").classList.contains("cache"),false);
  const hash=etat.microPinHash;
  ControleLecture.revoquer();
  assert.strictEqual(etat.reglages.micro,false);
  assert.strictEqual(etat.microPinHash,hash);
  ControleLecture.ouvrirConsentement();
  $("microPin").value="0000";
  ControleLecture.confirmerConsentement();
  assert.strictEqual(etat.reglages.micro,false);
  $("microPin").value="1234";
  ControleLecture.confirmerConsentement();
  assert.strictEqual(etat.reglages.micro,true);
  texte={...texte,contenu:"un deux trois"};
  const xpAvant=etat.xp;
  const rewardsAvant=etat.recompenses.length;
  await ControleLecture.demarrer();
  assert.strictEqual(instances.length,1);
  const micro=instances[0];
  assert.strictEqual(micro.lang,"fr-FR");
  assert.strictEqual(micro.continuous,true);
  assert.strictEqual(micro.interimResults,true);
  assert.strictEqual(micro.maxAlternatives,1);
  assert.strictEqual(permissionDemandee,1);
  assert.strictEqual(pisteArretee,1);
  micro.onresult({results:[resultat("un deux",false)]});
  micro.onresult({results:[resultat("un deux trois",true)]});
  ControleLecture.arreter();
  assert.strictEqual(micro.stopped,true);
  micro.onend();
  assert.strictEqual(ControleLecture.session,null);
  assert.ok($("microResultat").innerHTML.includes("3/3"));
  assert.strictEqual(etat.xp,xpAvant);
  assert.strictEqual(etat.recompenses.length,rewardsAvant);
  assert.strictEqual(instances.length,1,"Il ne doit pas y avoir de redémarrage automatique");
  texte={...texte,contenu:"un deux"};
  await ControleLecture.demarrer();
  const microSecret=instances[1];
  microSecret.onresult({results:[resultat("un secret",true)]});
  ControleLecture.arreter();
  microSecret.onend();
  sauvegarder();
  const sauvegardeBrute=Object.keys(localStorage).map(cle=>localStorage.getItem(cle)).join("\\n");
  assert.ok(!sauvegardeBrute.includes("secret"),"Le texte reconnu ne doit pas être persisté");
  assert.ok(!$("microResultat").innerHTML.includes("secret"),"Le transcript brut ne doit pas être affiché");
  for(const code of ["not-allowed","audio-capture","network","no-speech"]){
    await ControleLecture.demarrer();
    const microErreur=instances[instances.length-1];
    microErreur.onerror({error:code});
    assert.strictEqual(ControleLecture.session,null);
    assert.ok($("microStatut").textContent.length>20);
    assert.strictEqual(microErreur.aborted,true);
  }
  await ControleLecture.demarrer();
  const microEtape=instances[instances.length-1];
  etapeLecture="comprendre";
  UI.afficherEtapes();
  assert.strictEqual(ControleLecture.session,null);
  assert.strictEqual(microEtape.aborted,true);
  assert.strictEqual($("microStatut").textContent,"");
  etapeLecture="lire";
  UI.afficherEtapes();
  assert.ok($("microStatut").textContent.includes("Facultatif"));
  await ControleLecture.demarrer();
  const microNavigation=instances[instances.length-1];
  UI.vue("accueil");
  assert.strictEqual(ControleLecture.session,null);
  assert.strictEqual(microNavigation.aborted,true);
  UI.ouvrir(101);
  texte={...texte,contenu:"un deux"};
  await ControleLecture.demarrer();
  const microRevocation=instances[instances.length-1];
  ControleLecture.revoquer();
  assert.strictEqual(ControleLecture.session,null);
  assert.strictEqual(microRevocation.aborted,true);
  assert.strictEqual(etat.reglages.micro,false);
  etat.reglages.micro=true;
  etat.microConsent=true;
  window.navigator.mediaDevices.getUserMedia=async()=>{throw {name:"NotAllowedError"};};
  const nombreAvantRefus=instances.length;
  await ControleLecture.demarrer();
  assert.strictEqual(instances.length,nombreAvantRefus);
  assert.strictEqual(ControleLecture.session,null);
  assert.ok($("microStatut").textContent.includes("refusé"));
  const reconnaissance=window.SpeechRecognition;
  delete window.SpeechRecognition;
  await ControleLecture.demarrer();
  assert.ok($("microStatut").textContent.includes("pas disponible"));
  window.SpeechRecognition=reconnaissance;
  etat=etatInitial();
  etat.niveauSons=1;
  sauvegarder();
  UI.vue("accueil");
  UI.bienvenue();
  assert.strictEqual($("dlgBienvenue").open,true);
  $("bienvenueAge").value="11";
  UI.bienvenueCommencer();
  assert.strictEqual(etat.bienvenueVue,true);
  assert.strictEqual(etat.age,11);
  assert.strictEqual(etat.niveauSons,1,"L’âge ne doit pas imposer le niveau de sons");
  assert.strictEqual(vueActive,"texte");
  assert.strictEqual(etapeLecture,"lire");
  assert.strictEqual($("carteDefiLecture").classList.contains("cache"),false);
  assert.strictEqual($("carteQuiz").classList.contains("cache"),true);
  UI.vue("accueil");
  assert.strictEqual($("carteMissions").classList.contains("cache"),true);
  UI.choisirMission();
  assert.strictEqual($("carteMissions").classList.contains("cache"),false);
  UI.choisirMission();
  assert.strictEqual($("carteMissions").classList.contains("cache"),true);
  UI.ouvrir(101);
  etapeLecture="comprendre";
  UI.afficherEtapes();
  assert.strictEqual($("carteQuiz").classList.contains("cache"),false);
  assert.strictEqual($("carteDefiLecture").classList.contains("cache"),true);
  UI.etapePrecedente();
  assert.strictEqual(etapeLecture,"lire");
  assert.strictEqual($("carteDefiLecture").classList.contains("cache"),false);
  etapeLecture="decouvrir";
  UI.afficherEtapes();
  assert.strictEqual($("carteVocab").classList.contains("cache"),false);
  assert.strictEqual($("carteCulture").classList.contains("cache"),false);
  assert.strictEqual($("carteDefiIle").classList.contains("cache"),false);
  assert.strictEqual($("carteQuiz").classList.contains("cache"),true);
  etat.reglages.simple=false;
  UI.appliquerMode();
  assert.strictEqual($("zoneConfiguration").classList.contains("cache"),false);
  assert.strictEqual($("navProg").classList.contains("cache"),false);
  assert.strictEqual($("carteQuiz").classList.contains("cache"),false);
  assert.strictEqual($("outilsLectureComplets").classList.contains("cache"),false);
  assert.strictEqual($("carteConfigurationSons").classList.contains("cache"),false);
  assert.strictEqual($("consigneSonsSimple").classList.contains("cache"),true);
  assert.strictEqual($("carteRevisionsSons").classList.contains("cache"),false);
  assert.strictEqual($("accueilSimple").classList.contains("cache"),true);
  store.set("reunion-v2",{reglages:{micro:true},microConsent:true,microPinHash:""});
  const migration=chargerEtat();
  assert.strictEqual(migration.reglages.micro,false);
  assert.strictEqual(migration.microConsent,false);
  return {missions:MISSIONS.length,questions:MISSIONS.reduce((total,mission)=>total+mission.quiz.length,0),sons:SONS.length,motsSyllabes:MOTS_SYLLABES.length,recompenses:Object.keys(RECOMPENSES).length,niveaux,positions:[...positions].sort(),moteur:moteurPret,comparaison:"OK",micro:"OK",consentement:"OK",interface:"OK",tests:"OK"};
})();
`;
async function main(){
  vm.runInContext(source+tests,context,{timeout:120000});
  const resultat=await context.testPromise;
  console.log(JSON.stringify({...resultat,auditHTML:{ids:ids.length,actions:actionsUtilisees.size,ressourcesExternes:0}},null,2));
}
main().catch(erreur=>{console.error(erreur);process.exitCode=1;});
