"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const status = $("status");
  const palette = {
    "Air terjun": ["#247da1", "#e1f1f5", "≈"],
    "Air terjun panas": ["#a95449", "#f5e4df", "♨"],
    "Bukit dan paralayang": ["#527b3e", "#e9efdf", "▲"],
    "Danau": ["#2870a6", "#e4eff7", "≋"],
    "Desa wisata": ["#8b608f", "#f1e6f2", "✿"],
    "Pemandian air panas": ["#b66a2b", "#f7ebd9", "♨"]
  };
  const colors = ["#d0e0c5","#d8cfec","#f3dbad","#b5dbd4","#e6c8c1","#c7d8ec","#e4e4b9","#cde4d6"];
  // Foto referensi ditampilkan dari URL asal, tidak disalin ke dalam paket.
  // Gunakan foto milik sendiri pada foto/SGI-Wxxx.jpg untuk mengganti sumber.
  const photo = {
    "SGI-W001": {src:"https://cdn.digitaldesa.com/uploads/profil/72.10.01.2009/berita/18c3249d1e263e0892c9e1167e1d85ad.png", link:"https://kalukubula.digitaldesa.id/wisata/pemandian-air-panas-bora", credit:"Website Desa Kalukubula", caption:"Foto publikasi Pemandian Air Panas Bora"},
    "SGI-W002": {src:"https://upload.wikimedia.org/wikipedia/commons/4/46/Wera_1.jpg", link:"https://commons.wikimedia.org/wiki/File:Wera_1.jpg", credit:"Dinas Pariwisata Kabupaten Sigi (kredit Commons)", open:true},
    "SGI-W003": {src:"https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/Lukisan_Langit_di_Atas_Kota_Palu.jpg/960px-Lukisan_Langit_di_Atas_Kota_Palu.jpg",link:"https://commons.wikimedia.org/wiki/File:Lukisan_Langit_di_Atas_Kota_Palu.jpg",credit:"Gomair1991",caption:"Panorama Kota Palu dari Bukit Matantimali",open:true},
    "SGI-W004": {src:"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/02/Lindu_Lake.jpg/960px-Lindu_Lake.jpg",link:"https://commons.wikimedia.org/wiki/File:Lindu_Lake.jpg",credit:"Edwin Bertonimus",open:true},
    "SGI-W005": {src:"https://static.promediateknologi.id/crop/0x0%3A0x0/0x0/webp/photo/p2/260/2026/02/15/1-BOKS-TULISAN-ANGEL-2871749359.jpg",link:"https://radarpalu.jawapos.com/sulteng/2607197156/air-terjun-maima-jadi-andalan-wisata-sigi-miliki-dua-sumber-air-panas-dan-dingin",credit:"Radar Palu",caption:"Kawasan wisata Maima dalam publikasi Radar Palu"},
    "SGI-W006": {src:"https://ak-d.tripcdn.com/images/0HJ5n12000itk2xx01926_W_960_0_R5_Q50.webp?proc=source%2Ftrip",link:"https://my.trip.com/travel-guide/attraction/sigi-regency/rano-rompi-137755515?poiType=3",credit:"Listing Trip.com (fotografer tidak dicantumkan)",caption:"Foto pada listing Rano Rompi; belum diverifikasi melalui survei lapangan"},
    "SGI-W007": {src:"https://sulteng.jadesta.com/imgpost/100290.jpg",link:"https://jadesta.kemenpar.go.id/desa/anggrek_karunia",credit:"Jadesta / Desa Wisata Anggrek Karunia",caption:"Dokumentasi profil wisata anggrek Desa Karunia"},
    "SGI-W008": {src:"https://www.lorelindu.info/images/stories/bbtnll/objek_wisata_alam/wisata/7/kadidia1.jpg",link:"https://www.lorelindu.info/index.php/paket-wisata/wisata7",credit:"Balai Besar Taman Nasional Lore Lindu",caption:"Dokumentasi paket wisata Kadidia–Kamarora, foto Kadidia"},
    "SGI-W009": {satellite:true,link:"https://storymaps.arcgis.com/stories/908317f8816540109c2cbfc5931034ec",credit:"Esri World Imagery",caption:"Citra satelit sekitar titik Air Terjun Kamarora; bukan foto air terjun dari permukaan"}
  };
  const localPhotos = window.SIGI_LOCAL_PHOTOS || {};
  const licence = "https://creativecommons.org/licenses/by-sa/4.0/";
  function el(tag, cls, text) { const n = document.createElement(tag); if(cls) n.className=cls; if(text!==undefined) n.textContent=String(text); return n; }
  function link(label,url,cls="") { try { const parsed=new URL(url); if(!["https:","http:"].includes(parsed.protocol)) return null; const a=el("a",cls,label); a.href=parsed.href;a.target="_blank";a.rel="noopener noreferrer";return a; } catch{return null;} }
  const normalize = x=>String(x??"").toLowerCase().trim();
  const name = p=>p.nama||p.name||p.kecamatan||p.WADMKC||p.NAMOBJ||p.shapeName||p.fclass||"Tanpa nama";
  const theme = cat=>palette[cat]||["#3d7660","#e4eee8","✦"];
  let travelData=null;
  let all=[], selected=null, userPosition=null, gpsLayer=null, boundaryBounds=null, townBounds=null, ready=false;
  const health = {};
  if(typeof L==="undefined"){status.textContent="Pustaka Leaflet tidak ditemukan. Pastikan folder vendor ikut disalin."; $("list").textContent="Peta tidak dapat dimuat."; $("list").setAttribute("aria-busy","false"); return;}
  const map = L.map("map",{zoomControl:true,preferCanvas:false,minZoom:5}).setView([-1.25,119.95],9);
  const maps = {
    osm:L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"&copy; OpenStreetMap contributors"}),
    satellite:L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,attribution:"Tiles &copy; Esri, Maxar, Earthstar Geographics and GIS community"})
  };
  maps.osm.addTo(map);
  let activeBase=maps.osm;
  $("basemap").addEventListener("change",()=>{map.removeLayer(activeBase);activeBase=maps[$("basemap").value]||maps.osm;activeBase.addTo(map);});
  L.control.scale({imperial:false,position:"bottomright"}).addTo(map);
  for(const [p,z] of Object.entries({district:410,boundary:415,water:420,roads:430,poi:440,travel:610,gps:620})) {map.createPane(p); map.getPane(p).style.zIndex=z;}
  const groups={
    wisata:L.layerGroup().addTo(map),
    kabupaten:L.layerGroup().addTo(map),
    kecamatan:L.layerGroup(),
    jalan:L.layerGroup(),
    sungai:L.layerGroup(),
    fasilitas:L.layerGroup()
  };
  const definitions=[
    ["wisata","Destinasi wisata","wisata_sigi.geojson"],
    ["kabupaten","Batas Kabupaten","kabupaten_sigi.geojson"],
    ["kecamatan","Batas Kecamatan","kecamatan_sigi.geojson"],
    ["jalan","Jaringan jalan","jalan_sigi.geojson"],
    ["sungai","Jaringan sungai","sungai_sigi.geojson"],
    ["fasilitas","Fasilitas umum","fasilitas_sigi.geojson"]
  ];
  const checkboxes={};
  for(const [key,label] of definitions){
    const check=el("input");check.type="checkbox";check.checked=map.hasLayer(groups[key]);check.id="layer-"+key;checkboxes[key]=check;
    const row=el("label","layer-check");row.append(check,el("span","",label));$("layerOptions").append(row);
    check.addEventListener("change",()=>{if(check.checked)groups[key].addTo(map);else map.removeLayer(groups[key]);});
  }
  function toggleLayer(key,on){checkboxes[key].checked=on;if(on&&!map.hasLayer(groups[key]))groups[key].addTo(map);if(!on&&map.hasLayer(groups[key]))map.removeLayer(groups[key]);}
  $("layerButton").addEventListener("click",()=>{$("layerPanel").hidden=!$("layerPanel").hidden;});
  $("closeLayers").addEventListener("click",()=>{$("layerPanel").hidden=true;});
  const dialogOpen=d=>{if(!d.open)d.showModal();};
  $("aboutButton").addEventListener("click",()=>dialogOpen($("aboutDialog")));
  $("dashboardButton").addEventListener("click",()=>{updateDashboard();dialogOpen($("dashboardDialog"));});
  $("closeDashboard").addEventListener("click",()=>$("dashboardDialog").close());
  $("downloadData").addEventListener("click",()=>{
    if(!travelData)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(travelData,null,2)],{type:"application/geo+json"}));
    const a=el("a");a.href=url;a.download="wisata_sigi.geojson";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  $("closeAbout").addEventListener("click",()=>$("aboutDialog").close());
  $("closeDetail").addEventListener("click",()=>$("detailDialog").close());
  for(const d of [$("detailDialog"),$("aboutDialog"),$("dashboardDialog")])d.addEventListener("click",e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
  function setStatus(){
    const loaded=definitions.filter(([key])=>health[key]?.ok).length;
    const failed=definitions.filter(([key])=>health[key]&&!health[key].ok).map(([,label])=>label);
    status.textContent= ready ? (failed.length?"Data "+loaded+"/6 · belum tersedia: "+failed.join(", "):"6 layer data tersedia · WGS 84") : "Memuat data geografis…";
    $("dataHealth").replaceChildren(...definitions.map(([key,label])=>el("li","",label+": "+(health[key]?.ok?health[key].count+" fitur":health[key]?.error||"memuat"))));
  }
  async function fetchData(file){
    // Live Server dari folder SIGI_EXPLORE menggunakan ../geojson.
    // Cloudflare Pages atau server folder webgis menggunakan ./geojson.
    const paths=[new URL("../geojson/"+file,location.href).href,new URL("./geojson/"+file,location.href).href];
    const errors=[];
    for(const url of new Set(paths)){
      try{
        const response=await fetch(url);
        if(!response.ok)throw Error("HTTP "+response.status);
        const data=await response.json();
        if(data.type!=="FeatureCollection"||!Array.isArray(data.features))throw Error("Format bukan FeatureCollection");
        return data;
      }catch(e){errors.push(e.message);}
    }
    throw Error(file+" belum dapat dibaca ("+errors.join("; ")+")");
  }
  function popupSupporting(p,type){
    const node=el("div");node.append(el("h3","",name(p)),el("p","",type+(p.fclass?" · "+p.fclass:"")));return node;
  }
  function ordinary(data,key){
    const config={
      kabupaten:{pane:"boundary",interactive:false,style:{color:"#265b40",weight:2.5,fillColor:"#b8d3a3",fillOpacity:.08}},
      kecamatan:{pane:"district",style:f=>({color:"#59725f",weight:1.2,fillColor:colors[[...String(name(f.properties||{}))].reduce((a,c)=>a+c.charCodeAt(0),0)%colors.length],fillOpacity:.33})},
      jalan:{pane:"roads",style:{color:"#64716b",weight:1.1,opacity:.75}},
      sungai:{pane:"water",style:{color:"#328eb5",weight:1.5,opacity:.8}},
      fasilitas:{pane:"poi",pointToLayer:(_f,latlng)=>L.circleMarker(latlng,{pane:"poi",radius:4,fillColor:"#d28d36",fillOpacity:.9,color:"white",weight:1})}
    }[key];
    const type=definitions.find(d=>d[0]===key)[1];
    const layer=L.geoJSON(data,{...config,onEachFeature:(f,l)=>{
      if(key==="kabupaten")return;
      l.bindPopup(popupSupporting(f.properties||{},type));
      if(key==="kecamatan")l.bindTooltip(el("span","",name(f.properties||{})),{sticky:true,className:"label-kecamatan"});
    }}).addTo(groups[key]);
    if(key==="kabupaten"&&layer.getBounds().isValid())boundaryBounds=layer.getBounds();
    if(key==="kecamatan"&&layer.getBounds().isValid())townBounds=layer.getBounds();
  }
  function markerIcon(item,selectedFlag){
    const [color,,symbol]=theme(item.cat);
    return L.divIcon({className: selectedFlag?"travel-icon pin-selected":"travel-icon",html:'<div class="map-pin" style="--pin:'+color+'"><span>'+symbol+'</span></div>',iconSize:[34,34],iconAnchor:[17,31],popupAnchor:[0,-30]});
  }
  function popupTravel(item){
    const wrap=el("div");wrap.append(el("h3","",item.title),el("p","",item.cat+" · "+(item.p.kecamatan||"Sigi")));
    const btn=el("button","primary","Lihat detail");btn.type="button";btn.addEventListener("click",()=>showDetail(item));wrap.append(btn);return wrap;
  }
  function loadTravel(data){
    travelData=data;
    all=data.features.flatMap((f,i)=>{
      const p=f.properties||{},c=f.geometry?.coordinates;
      if(f.geometry?.type!=="Point"||!Array.isArray(c)||!Number.isFinite(c[0])||!Number.isFinite(c[1])||Math.abs(c[0])>180||Math.abs(c[1])>90)return [];
      const item={id:String(p.id||f.id||i),p,title:String(name(p)),cat:String(p.kategori||"Wisata lainnya"),lat:c[1],lng:c[0]};
      item.marker=L.marker([item.lat,item.lng],{pane:"travel",icon:markerIcon(item,false),title:item.title,alt:item.title,riseOnHover:true}).bindPopup(popupTravel(item));
      item.marker.on("click",()=>{setSelected(item);});
      return [item];
    });
    const cats=[...new Set(all.map(x=>x.cat))].sort((a,b)=>a.localeCompare(b,"id"));
    for(const cat of cats){const option=el("option","",cat);option.value=cat;$("category").append(option);}
    for(const district of [...new Set(all.map(x=>x.p.kecamatan).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"id"))){const option=el("option","",district);option.value=district;$("district").append(option);}
    $("legend").replaceChildren(...cats.map(cat=>{const row=el("div","legend-line"),sw=el("span","legend-dot");sw.style.background=theme(cat)[0];row.append(sw,el("span","",cat));return row;}));
    render();
    updateDashboard();
    return all.length;
  }
  const filtered=()=>{
    const q=normalize($("searchInput").value),cat=$("category").value,district=$("district").value;
    const items=all.filter(x=>(!cat||x.cat===cat)&&(!district||x.p.kecamatan===district)&&(!q||normalize([x.title,x.cat,x.p.alamat,x.p.kecamatan,x.p.desa,x.p.deskripsi].join(" ")).includes(q)));
    const sort=$("sortBy").value;
    if(sort==="name")items.sort((a,b)=>a.title.localeCompare(b.title,"id"));
    if(sort==="nearest"&&userPosition)items.sort((a,b)=>distance(a)-distance(b));
    return items;
  };
  function distance(item){return userPosition?map.distance(userPosition,[item.lat,item.lng]):null;}
  function updateDashboard(){
    const countBy=key=>{const counts=new Map();for(const item of all){const label=key(item)||"Belum diketahui";counts.set(label,(counts.get(label)||0)+1);}return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"id"));};
    const cats=countBy(x=>x.cat), districts=countBy(x=>x.p.kecamatan);
    const metrics=[["Destinasi",all.length],["Kategori",cats.length],["Kecamatan tercakup",districts.length]];
    $("statsSummary").replaceChildren(...metrics.map(([label,n])=>{const c=el("div","stat-card");c.append(el("strong","",n),el("span","",label));return c;}));
    function bars(id,entries,category){
      $(id).replaceChildren(...entries.map(([label,n])=>{
        const wrap=el("button","stat-row");wrap.type="button";wrap.title="Tampilkan "+label+" pada peta";
        const head=el("span","stat-label");head.append(el("span","",label),el("strong","",n));
        const track=el("span","bar-track"),bar=el("span","bar-fill");bar.style.width=(100*n/Math.max(1,all.length))+"%";bar.style.background=category?theme(label)[0]:"#39785c";track.append(bar);wrap.append(head,track);
        wrap.addEventListener("click",()=>{$("dashboardDialog").close();$("searchInput").value="";$("category").value=category?label:"";$("district").value=category?"":label;toggleLayer("wisata",true);render();const matches=filtered();if(matches.length===1)focusItem(matches[0]);else if(matches.length)map.fitBounds(L.latLngBounds(matches.map(x=>[x.lat,x.lng])),{padding:[45,45],maxZoom:13});});
        return wrap;
      }));
    }
    bars("statsCategories",cats,true);bars("statsDistricts",districts,false);
    $("dashboardNote").textContent=all.length?"Ringkasan inventaris wisata SIGI EXPLORE. Klik baris untuk menelusuri peta.":ready?"Data wisata tidak tersedia. Periksa file wisata_sigi.geojson.":"Memuat data wisata…";
    $("downloadData").disabled=!travelData||!all.length;
  }
  function satelliteUrl(item){
    const d=.003,bbox=[item.lng-d,item.lat-d,item.lng+d,item.lat+d].map(n=>n.toFixed(6)).join(",");
    return "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox="+bbox+"&bboxSR=4326&imageSR=4326&size=600,600&format=jpg&f=image";
  }
  // Dengan foto lokal, pengguna dapat mengganti sumber tanpa mengubah GeoJSON.
  // Urutan fallback: foto lokal jika didaftarkan, foto sumber, citra satelit, ikon.
  function renderPhoto(item,wrap,detail=false){
    const ph=photo[item.id]||{satellite:true};
    const local=localPhotos[item.id];
    const options=[];
    if(local)options.push({src:local.src,credit:local.credit||"Dokumentasi pengguna",caption:"Foto lokal "+item.title,local:true});
    if(ph.src)options.push(ph);
    options.push({src:satelliteUrl(item),satellite:true,credit:"Esri, Maxar, Earthstar Geographics dan komunitas GIS",caption:"Citra satelit sekitar titik wisata — bukan foto dari permukaan"});
    const img=el("img",detail?"detail-photo":"");img.loading=detail?"eager":"lazy";img.decoding="async";img.referrerPolicy="no-referrer";
    const tag=el("span","photo-tag"),credit=detail?el("div","credit"):null;
    let index=0;
    function next(){
      const itemPhoto=options[index++];
      if(!itemPhoto){img.remove();tag.textContent="Foto gagal dimuat";if(credit){credit.replaceChildren(el("span","","Foto/citra tidak dapat dimuat. "));if(ph.link)credit.append(link("Buka sumber ↗",ph.link));}return;}
      img.alt=detail?(itemPhoto.caption||"Foto "+item.title):"";
      tag.textContent=itemPhoto.satellite?"Citra satelit":itemPhoto.local?"Foto lokal":"Foto sumber";
      if(credit){
        credit.replaceChildren(el("span","",(itemPhoto.caption||"Foto "+item.title)+" · "+itemPhoto.credit+" · "));
        if(itemPhoto.link)credit.append(link("Sumber foto ↗",itemPhoto.link));
        if(itemPhoto.open)credit.append(" · ",link("CC BY-SA 4.0",licence));
        else if(itemPhoto.satellite){credit.append(link("Sumber citra ↗","https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer")," · bukan foto objek dari permukaan. ");if(ph.link)credit.append(link("Informasi destinasi ↗",ph.link));}
        else if(itemPhoto.local)credit.append(" · Gunakan hanya foto yang Anda miliki atau mendapat izin.");
        else credit.append(" · Lisensi penggunaan ulang belum terverifikasi; konfirmasi sebelum publikasi.");
      }
      img.src=itemPhoto.src;
    }
    img.addEventListener("error",next);wrap.append(img,tag);if(credit)wrap.append(credit);next();
  }
  function makeCard(item){
    const [color,tint,symbol]=theme(item.cat),card=el("article","place"+(selected===item?" active":""));card.dataset.id=item.id;card.style.setProperty("--color",color);card.style.setProperty("--tint",tint);
    const thumb=el("div","thumb",symbol);thumb.setAttribute("aria-hidden","true");
    renderPhoto(item,thumb);
    const body=el("div");body.append(el("span","category",item.cat),el("h3","",item.title),el("p","",item.p.kecamatan||"Kabupaten Sigi"));
    const d=distance(item);if(d!==null)body.append(el("p","",(d/1000).toLocaleString("id-ID",{maximumFractionDigits:1})+" km garis lurus"));
    const actions=el("div","card-buttons"),open=el("button","text-button","Lihat di peta"),detail=el("button","text-button","Detail →");
    open.type=detail.type="button";open.addEventListener("click",()=>focusItem(item));detail.addEventListener("click",()=>showDetail(item));actions.append(open,detail);body.append(actions);card.append(thumb,body);return card;
  }
  function render(){
    const items=filtered();$("count").textContent=items.length+" dari "+all.length;
    $("list").replaceChildren(...items.map(makeCard));
    if(!items.length)$("list").append(el("div","empty",health.wisata&&!health.wisata.ok?"Data wisata belum tersedia. Periksa file GeoJSON.":"Tidak ada destinasi yang cocok. Coba kata kunci atau kategori lain."));
    $("list").setAttribute("aria-busy","false");
    const visible=new Set(items);
    for(const item of all){if(visible.has(item)){if(!groups.wisata.hasLayer(item.marker))groups.wisata.addLayer(item.marker);}else if(groups.wisata.hasLayer(item.marker))groups.wisata.removeLayer(item.marker);}
    if(selected&&!visible.has(selected)){selected.marker.setIcon(markerIcon(selected,false));selected=null;map.closePopup();}
  }
  function setSelected(item){
    if(selected&&selected!==item)selected.marker.setIcon(markerIcon(selected,false));
    selected=item;item.marker.setIcon(markerIcon(item,true));
    for(const card of $("list").children)card.classList.toggle("active",card.dataset.id===item.id);
  }
  function focusItem(item){
    toggleLayer("wisata",true);setSelected(item);
    if(window.innerWidth<=700)$("map").scrollIntoView({block:"start",behavior:"smooth"});
    map.setView([item.lat,item.lng],14,{animate:false});item.marker.openPopup();
  }
  function mapsUrl(item){
    // Titik danau atau lokasi representatif bukan akhir rute: gunakan pencarian nama.
    const caution=/danau|desa wisata/i.test(item.cat);
    const target=caution?item.title+", "+(item.p.kecamatan||"Sigi")+", Kabupaten Sigi":item.lat+","+item.lng;
    return "https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(target);
  }
  function showDetail(item){
    $("detailTitle").textContent=item.title;
    const body=el("div","dialog-body"),p=item.p;
    const cover=el("div","detail-cover");renderPhoto(item,cover,true);body.append(cover);
    body.append(el("p","",p.deskripsi||"Deskripsi belum tersedia."),el("p","",p.alamat||"Kabupaten Sigi"));
    const meta=el("div","detail-meta");
    for(const [label,value] of [["Kategori",item.cat],["Kecamatan",p.kecamatan||"—"],["Latitude",item.lat.toFixed(6)],["Longitude",item.lng.toFixed(6)]]){const cell=el("div");cell.append(el("small","",label),el("strong","",value));meta.append(cell);}
    body.append(meta);
    const actions=el("div","detail-actions"),mapButton=el("button","secondary","Lihat di peta");mapButton.type="button";mapButton.addEventListener("click",()=>{$("detailDialog").close();focusItem(item);});actions.append(mapButton,link("Petunjuk arah ↗",mapsUrl(item),"primary"));body.append(actions);
    body.append(el("div","notice",(p.catatan_lokasi||"Periksa kondisi akses.")+" Jam buka dan tiket belum diverifikasi."));
    const source=el("div");source.append(el("h3","","Sumber data"));
    for(const [label,url] of [[p.sumber_informasi,p.url_informasi],[p.sumber_koordinat,p.url_koordinat]]){const a=link(label||"Sumber",url);if(a){const line=el("p");line.append(a);source.append(line);}}
    source.append(el("p","",p.metode_koordinat||""),el("p","",p.status_verifikasi||""));body.append(source);
    $("detailBody").replaceChildren(body);dialogOpen($("detailDialog"));
  }
  $("searchInput").addEventListener("input",render);
  $("sortBy").addEventListener("change",render);
  $("district").addEventListener("change",()=>{toggleLayer("wisata",true);render();});
  $("category").addEventListener("change",()=>{toggleLayer("wisata",true);render();});
  $("searchForm").addEventListener("submit",e=>{e.preventDefault();toggleLayer("wisata",true);render();const matches=filtered();if(matches.length===1)focusItem(matches[0]);else if(matches.length>1)map.fitBounds(L.latLngBounds(matches.map(x=>[x.lat,x.lng])),{padding:[45,45],maxZoom:13});});
  function resetView(){
    const bounds=boundaryBounds||townBounds||(all.length?L.latLngBounds(all.map(x=>[x.lat,x.lng])):null);
    if(bounds&&bounds.isValid())map.fitBounds(bounds,{padding:[28,28],maxZoom:11});else map.setView([-1.25,119.95],9);
  }
  $("resetMap").addEventListener("click",()=>{
    $("searchInput").value="";$("category").value="";$("district").value="";$("sortBy").value="default";$("sortBy").querySelector('option[value="nearest"]').disabled=true;if(selected)selected.marker.setIcon(markerIcon(selected,false));selected=null;map.closePopup();if(gpsLayer){map.removeLayer(gpsLayer);gpsLayer=null;}userPosition=null;
    for(const key of Object.keys(groups))toggleLayer(key,key==="wisata"||key==="kabupaten");
    if(activeBase!==maps.osm){map.removeLayer(activeBase);activeBase=maps.osm;activeBase.addTo(map);$("basemap").value="osm";}
    render();resetView();setStatus();
  });
  let gpsRequest=0;
  $("locate").addEventListener("click",()=>{
    if(!navigator.geolocation){status.textContent="GPS tidak tersedia pada browser ini.";return;}
    const request=++gpsRequest;const button=$("locate");button.disabled=true;status.textContent="Meminta izin lokasi…";
    navigator.geolocation.getCurrentPosition(pos=>{
      if(request!==gpsRequest)return;
      button.disabled=false;userPosition=[pos.coords.latitude,pos.coords.longitude];$("sortBy").querySelector('option[value="nearest"]').disabled=false;if(gpsLayer)map.removeLayer(gpsLayer);
      gpsLayer=L.layerGroup([L.circle(userPosition,{pane:"gps",radius:Math.max(0,pos.coords.accuracy||0),color:"#2563eb",weight:1,fillOpacity:.08}),L.circleMarker(userPosition,{pane:"gps",radius:7,color:"#fff",weight:2,fillColor:"#2563eb",fillOpacity:1}).bindPopup("Lokasi Anda")]).addTo(map);
      map.setView(userPosition,13);render();status.textContent="Lokasi aktif · jarak ditampilkan sebagai garis lurus.";
    },err=>{if(request!==gpsRequest)return;button.disabled=false;status.textContent=err.code===1?"Izin lokasi ditolak. Aktifkan izin browser jika diinginkan.":"Lokasi belum ditemukan. Coba lagi.";},{enableHighAccuracy:false,timeout:12000,maximumAge:60000});
  });
  $("resetMap").addEventListener("click",()=>{gpsRequest++;$("locate").disabled=false;});
  if("ResizeObserver" in window)new ResizeObserver(()=>map.invalidateSize({pan:false})).observe($("map"));
  async function load(key,label,file){
    try{const data=await fetchData(file);const count=key==="wisata"?loadTravel(data):(ordinary(data,key),data.features.length);health[key]={ok:true,count};if(key==="wisata"&&count===0)throw Error("Tidak ada titik valid");}
    catch(e){console.warn(label,e.message);health[key]={ok:false,error:e.message};if(key==="wisata")render();checkboxes[key].disabled=true;if(key!=="wisata")toggleLayer(key,false);}
    finally{setStatus();}
  }
  Promise.all(definitions.map(d=>load(...d))).then(()=>{ready=true;setStatus();render();updateDashboard();resetView();});
})();
