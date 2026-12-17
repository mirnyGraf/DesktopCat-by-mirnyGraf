"use strict";
window.CatTheme=(function(){
  const state={coat:"ginger",eyes:"auto",keyboard:"cream",mouse:"cream",accessory:"none",prop:"none"};
  const subscribers=[],cache=new Map();
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function parseHex(color){
    if(typeof color!=="string"||color[0]!=="#")return null;
    let s=color.slice(1);
    if(s.length===3||s.length===4)s=s.split("").map(ch=>ch+ch).join("");
    if(s.length!==6&&s.length!==8)return null;
    const n=parseInt(s.slice(0,6),16);
    if(Number.isNaN(n))return null;
    return {r:(n>>16)&255,g:(n>>8)&255,b:n&255,a:s.length===8?s.slice(6,8):null};
  }
  const hex2=n=>Math.round(clamp(n,0,255)).toString(16).padStart(2,"0");
  function rgbToHsl(r,g,b){
    r/=255;g/=255;b/=255;
    const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2;
    if(max===min)return [0,0,l];
    const d=max-min,s=l>.5?d/(2-max-min):d/(max+min);
    let h=max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4;
    return [h*60,s,l];
  }
  function hslToRgb(h,s,l){
    if(s===0){const v=l*255;return [v,v,v]}
    const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;
    const hue=t=>{
      if(t<0)t+=1;if(t>1)t-=1;
      if(t<1/6)return p+(q-p)*6*t;
      if(t<1/2)return q;
      if(t<2/3)return p+(q-p)*(2/3-t)*6;
      return p;
    };
    return [hue(h+1/3)*255,hue(h)*255,hue(h-1/3)*255];
  }
  const coatDefs={
    ginger:{name:"Рыжий",hueShift:0,satScale:1,lightScale:1,lightOffset:0},
    gray:{name:"Серый",hueShift:192,satScale:.28,lightScale:1,lightOffset:.03},
    chocolate:{name:"Шоколадный",hueShift:-5,satScale:.86,lightScale:.72,lightOffset:-.015},
    cream:{name:"Кремовый",hueShift:3,satScale:.5,lightScale:.35,lightOffset:.55},
    tortie:{name:"Черепаховый",hueShift:2,satScale:.76,lightScale:1.06,lightOffset:.05},
    black:{name:"Угольно-чёрный",hueShift:214,satScale:.16,lightScale:.22,lightOffset:.008},
    white:{name:"Белый",hueShift:0,satScale:.04,lightScale:.12,lightOffset:.84}
  };
  const earPalette={
    "#b16b50":{gray:"#b998a1",cream:"#e4b6a4",white:"#efbcc5",black:"#b56b61",tortie:"#c98b7d"},
    "#ffc5ad":{gray:"#d7b4bf",cream:"#ffe0d4",white:"#ffd7df",black:"#d99a8c",tortie:"#ffd1be"},
    "#ffd6bd":{gray:"#e8cfd8",cream:"#fff0e8",white:"#ffedf0",black:"#f1bbaf",tortie:"#ffeadf"},
    "#de8680":{gray:"#b892a3",cream:"#d99b91",white:"#e8a5b6",black:"#cf7d70",tortie:"#de9286"},
    "#ac505d":{gray:"#8a6173",cream:"#b2706d",white:"#c7768d",black:"#a6534e",tortie:"#b05f5c"},
    "#ec8484":{gray:"#c59eae",cream:"#e2aaa2",white:"#f2adb9",black:"#d7847a",tortie:"#e89a92"}
  };
  const eyePresets={
    green:{ink:["#355b46","#5a8f5a","#8fbd6b","#a7c97e"],anime:["#123b2d","#1f6a4b","#46a66e","#b7f0c4"],pixel:{eyeDark:"#2b5036",eyeShade:"#3f7045",eyeIris:"#83b75c",eyeShine:"#fff6c9",eyeGlint:"#d5edb0"}},
    amber:{ink:["#7a4a1d","#b8792a","#e0a945","#c99a57"],anime:["#4a2c12","#8f5a1e","#d6932e","#ffe0a0"],pixel:{eyeDark:"#62481b",eyeShade:"#8f6b25",eyeIris:"#d9ad45",eyeShine:"#fff5c4",eyeGlint:"#f3dc8e"}},
    blue:{ink:["#254f6a","#3e88a8","#62b9cf","#9fdce6"],anime:["#102d44","#1b576f","#269eaa","#a6ebc5"],pixel:{eyeDark:"#264e66",eyeShade:"#36728f",eyeIris:"#69b9d1",eyeShine:"#effcff",eyeGlint:"#bdeef5"}},
    gray:{ink:["#4b5560","#7b8794","#a9b4be","#d0d8de"],anime:["#26343e","#506777","#8299a8","#d3e1e8"],pixel:{eyeDark:"#39444e",eyeShade:"#52616b",eyeIris:"#91a2ae",eyeShine:"#f4fbff",eyeGlint:"#d5e3eb"}},
    copper:{ink:["#7a3b22","#b55b2d","#dd8242","#efb070"],anime:["#3d1c12","#7e3e1f","#c66d2d","#ffc38a"],pixel:{eyeDark:"#6a351c",eyeShade:"#964d25",eyeIris:"#d77e3b",eyeShine:"#fff2c9",eyeGlint:"#f5c793"}}
  };
  const eyeAutoByCoat={ginger:null,gray:"green",chocolate:"amber",cream:"blue",tortie:"amber",black:"amber",white:"blue"};
  const inkEyeBase=["#625a32","#b58b3e","#d9ae51","#878648"];
  const animeEyeBase=["#102d44","#1b576f","#269eaa","#a6ebc5"];
  const protectedColors=new Set([
    "#2a211d","#291e18","#2b211c","#532d30","#64332e","#4b2b30",
    "#bd7464","#cd926f","#625a32","#b58b3e","#d9ae51","#878648",
    "#b16b50","#ffc5ad","#ffd6bd","#de8680","#ac505d","#ec8484",
    "#f5dfb1","#e58072","#c96570"
  ]);
  function mapFur(color){
    if(typeof color!=="string"||color[0]!=="#")return color;
    if(state.coat==="ginger"&&state.eyes==="auto")return color;
    const key=state.coat+"|"+state.eyes+"|"+color;
    if(cache.has(key))return cache.get(key);
    const p=parseHex(color);
    if(!p)return color;
    const base="#"+hex2(p.r)+hex2(p.g)+hex2(p.b);
    const earSet=earPalette[base];
    if(earSet&&earSet[state.coat]){const out=earSet[state.coat]+(p.a!==null?p.a:"");cache.set(key,out);return out}
    const eyeKey=state.eyes==="auto"?eyeAutoByCoat[state.coat]:state.eyes;
    const eyeSet=eyePresets[eyeKey];
    if(eyeSet){
      let idx=inkEyeBase.indexOf(base);
      if(idx>=0){const out=eyeSet.ink[idx]+(p.a!==null?p.a:"");cache.set(key,out);return out}
      idx=animeEyeBase.indexOf(base);
      if(idx>=0){const out=eyeSet.anime[idx]+(p.a!==null?p.a:"");cache.set(key,out);return out}
      if(base==="#bffce8"||base==="#baffec"){const out=eyeSet.anime[3]+(p.a!==null?p.a:"");cache.set(key,out);return out}
      if(base==="#102e40"){const out=eyeSet.anime[0]+(p.a!==null?p.a:"");cache.set(key,out);return out}
    }
    if(protectedColors.has(base)){cache.set(key,color);return color}
    const [h,s,l]=rgbToHsl(p.r,p.g,p.b),def=coatDefs[state.coat];
    let out=color;
    if(def&&h>=5&&h<=58&&s>.25&&l>=.23&&l<=.87){
      const h2=((h+def.hueShift)%360+360)%360;
      const s2=clamp(s*def.satScale,0,1);
      const l2=clamp(l*def.lightScale+def.lightOffset,.02,.98);
      const rgb=hslToRgb(h2/360,s2,l2);
      out="#"+hex2(rgb[0])+hex2(rgb[1])+hex2(rgb[2])+(p.a!==null?p.a:"");
    }
    cache.set(key,out);return out;
  }
  const pixelCoats={
    ginger:{ink:"#281b29",brown:"#743522",rust:"#ad4e27",red:"#d97030",orange:"#ef9442",gold:"#ffbb5c",cream:"#ffdf9d",white:"#fff2cf",shade:"#d79765",earDark:"#a34c51",earLight:"#d97767",earGlint:"#ffd0b5",eyeDark:"#3d5446",eyeShade:"#4b6d55",eyeIris:"#b4cb66",eyeShine:"#fff4c4",eyeGlint:"#dbe5a0",nose:"#e58072",noseLight:"#ffc2a3"},
    gray:{ink:"#2a2733",brown:"#4e4c60",rust:"#787689",red:"#9996a8",orange:"#b8b5c2",gold:"#dfdde0",cream:"#f5f1eb",white:"#fffdf7",shade:"#cbc5be",earDark:"#8f667c",earLight:"#b98aa2",earGlint:"#f0d2de",eyeDark:"#3c665a",eyeShade:"#4d7a6a",eyeIris:"#a8d69b",eyeShine:"#fff6c9",eyeGlint:"#dcefb6",nose:"#d48f94",noseLight:"#f2c0c0"},
    chocolate:{ink:"#2b1916",brown:"#4f2c1f",rust:"#7a4630",red:"#9c6042",orange:"#b97b56",gold:"#e3b183",cream:"#f8e6cd",white:"#fff5e5",shade:"#d6b492",earDark:"#995e5e",earLight:"#c88783",earGlint:"#f2c9bd",eyeDark:"#3f5d42",eyeShade:"#52764e",eyeIris:"#c7c56b",eyeShine:"#fff5c4",eyeGlint:"#e3dd9c",nose:"#b97d6e",noseLight:"#e3b2a1"},
    cream:{ink:"#4a352f",brown:"#9b765e",rust:"#c39a7c",red:"#dcb698",orange:"#efd1b3",gold:"#ffe6c4",cream:"#fff6e7",white:"#fffdf8",shade:"#d9c0a8",earDark:"#c68f96",earLight:"#e7b3b5",earGlint:"#ffe0d8",eyeDark:"#3e6270",eyeShade:"#527e8e",eyeIris:"#8ec6d4",eyeShine:"#fff8d1",eyeGlint:"#cde8ee",nose:"#d89a95",noseLight:"#f5cac4"},
    black:{ink:"#08080c",brown:"#15151b",rust:"#20212a",red:"#2f313d",orange:"#404352",gold:"#616575",cream:"#f7f2eb",white:"#fffdf8",shade:"#c9c3bc",earDark:"#6e455c",earLight:"#96627f",earGlint:"#d6a5bf",eyeDark:"#6b5a26",eyeShade:"#8e7a34",eyeIris:"#f0c952",eyeShine:"#fff8d0",eyeGlint:"#ffe9a3",nose:"#a8828d",noseLight:"#d7b0b5"},
    white:{ink:"#3a3238",brown:"#c3bbb4",rust:"#d7d0ca",red:"#e7e1da",orange:"#f4efe9",gold:"#fffdf9",cream:"#fffdf8",white:"#ffffff",shade:"#e1d9d2",earDark:"#d79aa6",earLight:"#f0b6bd",earGlint:"#fff0f2",eyeDark:"#264e66",eyeShade:"#36728f",eyeIris:"#69b9d1",eyeShine:"#effcff",eyeGlint:"#bdeef5",nose:"#e59aa0",noseLight:"#ffd0d4"},
    tortie:{ink:"#302326",brown:"#7e4428",rust:"#b86537",red:"#d47e44",orange:"#e99b55",gold:"#ffd08b",cream:"#fff0d0",white:"#fff8e8",shade:"#e0b68e",earDark:"#b86b6b",earLight:"#df938a",earGlint:"#ffe0d0",eyeDark:"#5a4520",eyeShade:"#8c6a2a",eyeIris:"#d6b14b",eyeShine:"#fff6c9",eyeGlint:"#f0d98c",nose:"#d48f84",noseLight:"#f2c0b5"}
  };
  const surfaces={
    cream:{name:"Сливочная",hi:"#fffaef",light:"#f5e7ce",mid:"#d9c5a5",dark:"#b09a7a",deep:"#75654f",ink:"#33271f",label:"#4a372a",active:"#ee9851",activeDark:"#c66a35",activeLight:"#ffd08b",activeText:"#6b3216"},
    graphite:{name:"Графит",hi:"#9b9eaa",light:"#6d7281",mid:"#555a68",dark:"#3e424f",deep:"#292c36",ink:"#171922",label:"#f0ecf2",active:"#ff9650",activeDark:"#c95d2c",activeLight:"#ffd29a",activeText:"#4b2415"},
    mint:{name:"Мята",hi:"#f5fff9",light:"#d5efe2",mid:"#add7c5",dark:"#82b29f",deep:"#567c6e",ink:"#223b33",label:"#2f5146",active:"#f29b4d",activeDark:"#c46a32",activeLight:"#ffd393",activeText:"#693316"},
    rose:{name:"Розовая",hi:"#fff8f9",light:"#f7dfe4",mid:"#e1bcc5",dark:"#bd96a1",deep:"#876774",ink:"#462c35",label:"#5c3541",active:"#f29b4d",activeDark:"#c46a32",activeLight:"#ffd393",activeText:"#693316"},
    sky:{name:"Голубая",hi:"#fcfeff",light:"#dbeefa",mid:"#b2d2e6",dark:"#85aaca",deep:"#597a96",ink:"#273b4c",label:"#2d465b",active:"#f29b4d",activeDark:"#c46a32",activeLight:"#ffd393",activeText:"#693316"},
    festive:{name:"Праздничная",hi:"#ffe9a8",light:"#cf3e49",mid:"#a12432",dark:"#761a26",deep:"#480f19",ink:"#2e0913",label:"#fff1c4",active:"#ffd05a",activeDark:"#c68b28",activeLight:"#fff2b5",activeText:"#4a2608"},
    pine:{name:"Хвойная",hi:"#d9f0df",light:"#3d8462",mid:"#2b6148",dark:"#1c4532",deep:"#103021",ink:"#0b1d15",label:"#fff0c2",active:"#ffd05a",activeDark:"#c68b28",activeLight:"#fff2b5",activeText:"#4a2608"},
    snow:{name:"Снежная",hi:"#ffffff",light:"#e6f4fb",mid:"#bdd9ea",dark:"#8db3cc",deep:"#5b8099",ink:"#253b4b",label:"#29465b",active:"#e7525c",activeDark:"#b53442",activeLight:"#ffb8bd",activeText:"#5e151d"}
  };
  function alpha(hex,opacity){
    const p=parseHex(hex);
    return p?`rgba(${Math.round(p.r)},${Math.round(p.g)},${Math.round(p.b)},${opacity})`:hex;
  }
  function set(key,value){
    if(!(key in state)||state[key]===value)return;
    state[key]=value;
    if(key==="coat"||key==="eyes")cache.clear();
    subscribers.forEach(fn=>fn(key,value));
  }
  function eyeTone(style){
    const key=state.eyes==="auto"?(eyeAutoByCoat[state.coat]||"amber"):state.eyes;
    const set=eyePresets[key]||eyePresets.amber;
    if(style==="pixel"){
      return {outline:set.pixel.eyeDark,dark:set.pixel.eyeShade,main:set.pixel.eyeIris,mid:set.pixel.eyeGlint,light:set.pixel.eyeShine};
    }
    const arr=style==="anime"?set.anime:set.ink;
    return {dark:arr[0],main:arr[1],light:arr[2],pale:arr[3]};
  }
  function pixelPalette(id){
    const base=Object.assign({},pixelCoats[id||state.coat]||pixelCoats.ginger);
    const eyeKey=state.eyes==="auto"?eyeAutoByCoat[id||state.coat]:state.eyes;
    if(eyeKey&&eyePresets[eyeKey])Object.assign(base,eyePresets[eyeKey].pixel);
    return base;
  }
  return {
    state,coatDefs,surfaces,eyePresets,
    set,
    get:key=>state[key],
    subscribe:fn=>subscribers.push(fn),
    mapFur,
    eyeTone,
    pixelPalette,
    surface:role=>(surfaces[role==="keyboard"?state.keyboard:state.mouse]||surfaces.cream),
    alpha
  };
})();
