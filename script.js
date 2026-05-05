
(function(){
"use strict";

const STORAGE_HISTORY = "onepage_final_history_v1";
const SCHEMA_VERSION = "onepage.v10.final";
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

function uid(prefix="id"){ return prefix + "_" + Math.random().toString(36).slice(2,9) + Date.now().toString(36); }
function clamp(n,min,max){ return Math.max(min, Math.min(max, Number(n)||0)); }
function deepClone(obj){ return JSON.parse(JSON.stringify(obj)); }
function notify(msg){
  const old = $(".notice"); if(old) old.remove();
  const el = document.createElement("div"); el.className = "notice"; el.textContent = msg;
  document.body.appendChild(el); setTimeout(()=>el.remove(), 1800);
}
function readFile(file){
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=reject;
    reader.readAsDataURL(file);
  });
}
function downloadText(filename, text){
  const blob = new Blob([text], {type:"application/json;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href=url; a.download=filename; a.click();
  URL.revokeObjectURL(url);
}
function safeFileName(s){ return (s||"onepage").replace(/[\\/:*?"<>|]/g,"_").slice(0,60); }

function defaultImage(){ return { src:"", fit:"contain", scale:1, x:0, y:0 }; }
function makeComponent(type="text", area="middle", title="新组件"){
  const base = {
    id: uid("comp"),
    type, area, title,
    body:"补充说明内容，可在左侧编辑。",
    widthMode:"normal",
    minHeight:120,
    cardBg:"#ffffff",
    cardOpacity:0.9,
    borderColor:"#e6e8ef",
    titleColor:"",
    bodyColor:"",
    titleSize:0,
    bodySize:0,
    radius:18,
    images:[defaultImage(), defaultImage(), defaultImage()],
    imageCount:3,
    imageLayout:type==="image" ? "phone" : "grid",
    metrics:[{label:"曝光量", value:"1200w+"},{label:"互动量", value:"80w+"}]
  };
  if(type==="result"){
    base.body = "用数据证明项目价值，支持新增和编辑指标。";
    base.metrics=[{label:"直播表现", value:"峰值明显提升"},{label:"现场协同", value:"高强度稳定交付"},{label:"项目价值", value:"模板可复制"}];
  }
  if(type==="image"){
    base.body = "上传活动执行图、直播截图或品牌素材，可单独调整每张图的位置与缩放。";
  }
  return base;
}

function createInitialState(template="stacked"){
  return {
    schemaVersion: SCHEMA_VERSION,
    template,
    mode:"quick",
    canvasMode:"auto",
    selectedId:null,
    brand:{
      preset:"herborist",
      logoText:"HERBORIST 佰草集",
      logoImage:"",
      name:"佰草集",
      title:"佰草集新七白快闪项目一图流",
      subtitle:"品牌焕新 · 线下快闪 · 全域种草",
      platform:"小红书 / 抖音 / 微信生态",
      slogan:"以东方草本美学，重塑年轻化品牌体验",
      summary:"围绕“新七白”核心产品与品牌东方美学资产，通过快闪体验、达人内容、社媒传播与线下打卡形成完整营销链路。"
    },
    style:{
      primary:"#9B7A43",
      secondary:"#F4EBDD",
      accent:"#C9974A",
      titleColor:"#30261b",
      bodyColor:"#5c5144",
      titleSize:30,
      bodySize:13,
      bgMode:"gradient",
      bgImage:"",
      bgFit:"cover",
      bgOpacity:0.22,
      bgBlur:0,
      left:24,
      middle:52,
      right:24,
      gap:12,
      pad:15,
      cardMin:110,
      cardRadius:18,
      cardBg:"#ffffff",
      cardOpacity:0.88,
      cardBorder:"#e6d8c6"
    },
    components:[
      Object.assign(makeComponent("text","left","项目背景"), {
        body:"以佰草集品牌草本东方美学为基础，围绕新七白系列打造具备沉浸感、传播感与社交打卡属性的线下快闪体验。",
        minHeight:150
      }),
      Object.assign(makeComponent("result","left","全平台表现"), {
        metrics:[{label:"内容曝光",value:"1200w+"},{label:"互动声量",value:"80w+"},{label:"达人内容",value:"300+"}],
        minHeight:180
      }),
      Object.assign(makeComponent("image","middle","线上线下整合打法"), {
        body:"通过快闪现场、达人探店、平台话题与产品卖点共振，形成“体验—内容—种草—转化”的完整链路。",
        imageCount:3,
        imageLayout:"grid",
        minHeight:320
      }),
      Object.assign(makeComponent("image","middle","快闪体验内容展示"), {
        body:"预留多图模块，可放置现场打卡、产品陈列、用户体验与社媒截图。",
        imageCount:4,
        imageLayout:"grid",
        minHeight:300
      }),
      Object.assign(makeComponent("image","right","线下执行展示"), {
        body:"适合放置主视觉大图或现场执行照片，支持完整显示和裁切填满两种模式。",
        imageCount:1,
        imageLayout:"single",
        minHeight:280
      }),
      Object.assign(makeComponent("result","right","项目价值"), {
        metrics:[{label:"品牌认知",value:"东方草本心智强化"},{label:"内容资产",value:"可二次传播沉淀"},{label:"场景价值",value:"线下体验带动种草"}],
        minHeight:210
      })
    ]
  };
}

let state = createInitialState("stacked");
state.selectedId = state.components[0].id;

const app = $("#app");

function normalizeConfig(input){
  if(!input || typeof input !== "object") throw new Error("文件内容不是有效配置");
  const base = createInitialState(input.template || "stacked");
  const out = Object.assign(base, input);
  out.brand = Object.assign(base.brand, input.brand || {});
  out.style = Object.assign(base.style, input.style || {});
  if(Array.isArray(input.components)){
    out.components = input.components.map((c,idx)=>{
      const merged = Object.assign(makeComponent(c.type||"text", c.area||"middle", c.title||`组件${idx+1}`), c);
      merged.images = Array.isArray(c.images) ? c.images.map(img=>Object.assign(defaultImage(), img||{})) : [defaultImage()];
      const count = Number(merged.imageCount || merged.images.length || 1);
      merged.imageCount = [1,2,3,4,6].includes(count) ? count : 3;
      while(merged.images.length < merged.imageCount) merged.images.push(defaultImage());
      return merged;
    });
  }
  if(!out.selectedId || !out.components.some(c=>c.id===out.selectedId)) out.selectedId = out.components[0]?.id || null;
  out.schemaVersion = SCHEMA_VERSION;
  return out;
}

function setState(patch){
  state = typeof patch === "function" ? patch(deepClone(state)) : Object.assign(deepClone(state), patch);
  render();
}
function update(path, value){
  const keys = path.split(".");
  const next = deepClone(state);
  let cur = next;
  keys.slice(0,-1).forEach(k=>{ cur[k]=cur[k] ?? {}; cur=cur[k]; });
  cur[keys[keys.length-1]] = value;
  state = next; render();
}
function selectedComponent(){
  return state.components.find(c=>c.id===state.selectedId) || state.components[0] || null;
}
function updateComponent(id, patch){
  const next = deepClone(state);
  const comp = next.components.find(c=>c.id===id);
  if(comp) Object.assign(comp, patch);
  state = next; render();
}
function updateComponentAt(id, fn){
  const next = deepClone(state);
  const comp = next.components.find(c=>c.id===id);
  if(comp) fn(comp);
  state = next; render();
}
function moveComponent(id, dir){
  const list = deepClone(state.components);
  const idx = list.findIndex(c=>c.id===id);
  if(idx<0) return;
  const nextIdx = idx + dir;
  if(nextIdx<0 || nextIdx>=list.length) return;
  [list[idx], list[nextIdx]] = [list[nextIdx], list[idx]];
  setState(s=>{s.components=list; return s;});
}
function duplicateComponent(id){
  const next = deepClone(state);
  const idx = next.components.findIndex(c=>c.id===id);
  if(idx<0) return;
  const copy = deepClone(next.components[idx]);
  copy.id = uid("comp");
  copy.title = copy.title + " 副本";
  next.components.splice(idx+1,0,copy);
  next.selectedId = copy.id;
  state = next; render();
}
function deleteComponent(id){
  const next = deepClone(state);
  next.components = next.components.filter(c=>c.id!==id);
  next.selectedId = next.components[0]?.id || null;
  state = next; render();
}
function addComponent(type,area){
  const next = deepClone(state);
  const title = type==="text" ? "新文本信息卡" : type==="result" ? "新结果数据卡" : "新图文卡片";
  const comp = makeComponent(type,area,title);
  next.components.push(comp);
  next.selectedId = comp.id;
  state = next; render();
}

function colorWithAlpha(hex, alpha){
  const clean = (hex || "#ffffff").replace("#","");
  const bigint = parseInt(clean.length===3 ? clean.split("").map(x=>x+x).join("") : clean,16);
  const r=(bigint>>16)&255, g=(bigint>>8)&255, b=bigint&255;
  return `rgba(${r},${g},${b},${alpha ?? 1})`;
}
function bgLayerStyle(){
  const s = state.style;
  const b = state.brand;
  if(s.bgMode==="solid") return `background:${s.primary};`;
  if(s.bgMode==="gradient") return `background:linear-gradient(135deg, ${s.secondary} 0%, #fff 44%, ${s.primary} 100%);`;
  if((s.bgMode==="imageOverlay" || s.bgMode==="pureImage") && s.bgImage){
    const size = s.bgFit==="contain" ? "contain" : s.bgFit==="repeat" ? "auto" : "cover";
    const repeat = s.bgFit==="repeat" ? "repeat" : "no-repeat";
    const opacity = s.bgMode==="pureImage" ? 1 : s.bgOpacity;
    return `background-image:url('${s.bgImage}');background-size:${size};background-position:center;background-repeat:${repeat};opacity:${opacity};--blur:${s.bgBlur}px;`;
  }
  return `background:linear-gradient(135deg, ${s.secondary}, #fff);`;
}
function overlayStyle(){
  const s=state.style;
  if(s.bgMode==="imageOverlay" && s.bgImage) return `background:${colorWithAlpha(s.secondary, .78)};`;
  return "";
}
function imageCSS(img, defaultFit){
  const fit = img.fit || defaultFit || "contain";
  const scale = img.scale ?? 1;
  const x = img.x ?? 0;
  const y = img.y ?? 0;
  // contain really keeps the entire source visible by default; scale can intentionally zoom it.
  return `transform:translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${scale}); object-fit:${fit==="cover"?"cover":"contain"};`;
}

function fieldText(label, value, oninput, type="text"){
  return `<div class="field"><label>${label}</label><input type="${type}" value="${escapeAttr(value ?? "")}" data-change="${oninput}"></div>`;
}
function fieldNum(label, value, path, min=-999, max=999, step=1){
  return `<div class="field"><label>${label}</label><div class="num-row"><input type="number" min="${min}" max="${max}" step="${step}" value="${value}" data-num="${path}"><button class="stepper" data-step="${path}" data-delta="${-step}">-</button><button class="stepper" data-step="${path}" data-delta="${step}">+</button></div></div>`;
}
function escapeHTML(str){
  return String(str ?? "").replace(/[&<>"']/g, m=>({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" }[m]));
}
function escapeAttr(str){ return escapeHTML(str).replace(/`/g,"&#096;"); }

function render(){
  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="side-head">
          <div class="side-title">一图流生成器 <span class="version">FINAL</span></div>
          <div class="side-sub">稳定版 · 组件化编辑 · 数字控制</div>
          <div class="action-row">
            <button class="btn" id="saveHistory">存档</button>
            <button class="btn secondary" id="exportConfig">导出配置</button>
            <label class="btn secondary">导入配置<input id="importConfig" type="file" accept=".json,application/json" class="hidden"></label>
            <button class="btn" id="downloadPng">下载 PNG</button>
          </div>
        </div>
        <div class="tabs">
          <button class="tab active" data-tab="global">全局</button>
          <button class="tab" data-tab="component">组件</button>
          <button class="tab" data-tab="history">历史</button>
        </div>
        <div class="side-scroll" id="sideContent"></div>
      </aside>
      <main class="preview-wrap">
        <div class="preview-toolbar">
          <div>
            <div class="preview-title">实时预览</div>
            <div class="preview-sub">点击右侧卡片可编辑对应组件 · 当前：${escapeHTML(state.canvasMode==="fixed" ? "16:9 导出模式" : "自适应高度")}</div>
          </div>
          <div class="action-row">
            <button class="btn secondary" id="toggleMode">${state.canvasMode==="fixed" ? "切到自适应" : "切到16:9"}</button>
            <button class="btn secondary" id="quickAdd">+ 中间图文</button>
          </div>
        </div>
        <div class="canvas-stage">
          ${renderCanvas()}
        </div>
      </main>
    </div>
  `;
  renderSide("global");
  bindEvents();
}

function renderSide(tab){
  $$(".tab").forEach(t=>t.classList.toggle("active", t.dataset.tab===tab));
  const side=$("#sideContent");
  if(tab==="global") side.innerHTML = renderGlobalPanel();
  if(tab==="component") side.innerHTML = renderComponentPanel();
  if(tab==="history") side.innerHTML = renderHistoryPanel();
  bindSideEvents();
}
function renderGlobalPanel(){
  const s=state.style,b=state.brand;
  return `
    <details class="section" open>
      <summary>基础</summary>
      <div class="section-body">
        <div class="grid-2">
          <div class="field"><label>模板</label><select data-global="template"><option value="stacked" ${state.template==="stacked"?"selected":""}>内容堆叠型</option><option value="strategy" ${state.template==="strategy"?"selected":""}>横向策略型</option><option value="ip" ${state.template==="ip"?"selected":""}>IP运营型</option></select></div>
          <div class="field"><label>编辑模式</label><select data-global="mode"><option value="quick" ${state.mode==="quick"?"selected":""}>快速模式</option><option value="pro" ${state.mode==="pro"?"selected":""}>专业模式</option></select></div>
        </div>
        <div class="field"><label>品牌预设</label><select data-preset><option value="herborist">佰草集米金</option><option value="biostime">合生元蓝白</option><option value="tech">科技深色</option><option value="white">纯白商务</option></select></div>
      </div>
    </details>
    <details class="section" open>
      <summary>品牌与标题</summary>
      <div class="section-body">
        <label class="upload">Logo 上传<input type="file" accept="image/*" data-upload-logo></label>
        ${fieldText("品牌名（无 Logo 时显示）", b.logoText, "brand.logoText")}
        ${fieldText("项目标题", b.title, "brand.title")}
        ${fieldText("副标题", b.subtitle, "brand.subtitle")}
        ${fieldText("平台信息", b.platform, "brand.platform")}
        ${fieldText("品牌口号", b.slogan, "brand.slogan")}
        <div class="field"><label>顶部摘要</label><textarea data-textarea="brand.summary">${escapeHTML(b.summary)}</textarea></div>
      </div>
    </details>
    <details class="section" open>
      <summary>背景</summary>
      <div class="section-body">
        <div class="field"><label>背景模式</label><select data-style="bgMode"><option value="solid" ${s.bgMode==="solid"?"selected":""}>品牌纯色</option><option value="gradient" ${s.bgMode==="gradient"?"selected":""}>品牌渐变</option><option value="imageOverlay" ${s.bgMode==="imageOverlay"?"selected":""}>背景图+蒙版</option><option value="pureImage" ${s.bgMode==="pureImage"?"selected":""}>纯品牌图片 / KV</option></select></div>
        <div class="grid-3">
          <div class="field"><label>主色</label><input type="color" value="${s.primary}" data-color="style.primary"></div>
          <div class="field"><label>辅色</label><input type="color" value="${s.secondary}" data-color="style.secondary"></div>
          <div class="field"><label>强调色</label><input type="color" value="${s.accent}" data-color="style.accent"></div>
        </div>
        <label class="upload">背景图上传<input type="file" accept="image/*" data-upload-bg></label>
        <div class="grid-2">
          <div class="field"><label>背景图模式</label><select data-style="bgFit"><option value="contain" ${s.bgFit==="contain"?"selected":""}>完整显示</option><option value="cover" ${s.bgFit==="cover"?"selected":""}>裁切填满</option><option value="repeat" ${s.bgFit==="repeat"?"selected":""}>平铺</option></select></div>
          ${fieldNum("背景透明度", s.bgOpacity, "style.bgOpacity", 0, 1, 0.05)}
        </div>
        ${fieldNum("模糊(px)", s.bgBlur, "style.bgBlur", 0, 20, 1)}
      </div>
    </details>
    <details class="section" open>
      <summary>布局与全局字体</summary>
      <div class="section-body">
        <div class="grid-3">${fieldNum("左栏(%)", s.left, "style.left", 10, 60, 1)}${fieldNum("中栏(%)", s.middle, "style.middle", 20, 80, 1)}${fieldNum("右栏(%)", s.right, "style.right", 10, 60, 1)}</div>
        <div class="grid-2">${fieldNum("卡片间距(px)", s.gap, "style.gap", 4, 40, 1)}${fieldNum("卡片内边距(px)", s.pad, "style.pad", 6, 40, 1)}</div>
        <div class="grid-2">${fieldNum("标题字号(px)", s.titleSize, "style.titleSize", 12, 60, 1)}${fieldNum("正文字号(px)", s.bodySize, "style.bodySize", 10, 32, 1)}</div>
        <div class="grid-2"><div class="field"><label>标题颜色</label><input type="color" value="${s.titleColor}" data-color="style.titleColor"></div><div class="field"><label>正文颜色</label><input type="color" value="${s.bodyColor}" data-color="style.bodyColor"></div></div>
        ${state.mode==="pro" ? `<div class="grid-2">${fieldNum("卡片最小高度", s.cardMin, "style.cardMin", 0, 600, 10)}${fieldNum("卡片圆角", s.cardRadius, "style.cardRadius", 0, 40, 1)}</div><div class="grid-2"><div class="field"><label>默认卡片色</label><input type="color" value="${s.cardBg}" data-color="style.cardBg"></div>${fieldNum("卡片透明度", s.cardOpacity, "style.cardOpacity", 0, 1, .05)}</div>` : `<div class="help">高级布局、卡片透明度等已收起。可切换到“专业模式”。</div>`}
      </div>
    </details>
    <details class="section" open>
      <summary>组件列表</summary>
      <div class="section-body">
        <div class="grid-3">
          <button class="btn secondary small" data-add="text:left">加左栏文本</button>
          <button class="btn secondary small" data-add="image:middle">加中间图文</button>
          <button class="btn secondary small" data-add="result:right">加右栏结果</button>
        </div>
        <div class="component-list">${state.components.map(renderComponentListItem).join("")}</div>
      </div>
    </details>
  `;
}
function renderComponentListItem(c){
  return `<div class="comp-item ${c.id===state.selectedId?"active":""}" data-select="${c.id}">
    <div class="comp-title-row"><div><div class="comp-title">${escapeHTML(c.title)}</div><div class="comp-meta">${c.area} · ${c.type}</div></div></div>
    <div class="comp-actions">
      <button class="btn ghost small" data-move="${c.id}:-1">↑</button>
      <button class="btn ghost small" data-move="${c.id}:1">↓</button>
      <button class="btn ghost small" data-dup="${c.id}">复制</button>
      <button class="btn danger small" data-del="${c.id}">删</button>
    </div>
  </div>`;
}
function renderComponentPanel(){
  const c=selectedComponent();
  if(!c) return `<div class="help">暂无组件，去“全局”里新增组件。</div>`;
  return `
    <details class="section" open>
      <summary>当前组件：${escapeHTML(c.title)}</summary>
      <div class="section-body">
        <div class="field"><label>所在区域</label><select data-comp="area"><option value="left" ${c.area==="left"?"selected":""}>左栏</option><option value="middle" ${c.area==="middle"?"selected":""}>中栏</option><option value="right" ${c.area==="right"?"selected":""}>右栏</option></select></div>
        <div class="field"><label>组件类型</label><select data-comp="type"><option value="text" ${c.type==="text"?"selected":""}>文本</option><option value="image" ${c.type==="image"?"selected":""}>图文</option><option value="result" ${c.type==="result"?"selected":""}>结果数据</option></select></div>
        ${fieldText("标题", c.title, "component.title")}
        <div class="field"><label>正文 / 说明</label><textarea data-component-textarea="body">${escapeHTML(c.body)}</textarea></div>
      </div>
    </details>
    ${c.type==="result" ? renderMetricEditor(c) : ""}
    ${c.type==="image" ? renderImagesEditor(c) : ""}
    <details class="section" open>
      <summary>组件样式</summary>
      <div class="section-body">
        <div class="grid-2">${fieldNum("最小高度", c.minHeight, "component.minHeight", 0, 700, 10)}${fieldNum("圆角", c.radius, "component.radius", 0, 40, 1)}</div>
        <div class="grid-2"><div class="field"><label>卡片背景</label><input type="color" value="${c.cardBg || state.style.cardBg}" data-component-color="cardBg"></div>${fieldNum("透明度", c.cardOpacity ?? .9, "component.cardOpacity", 0, 1, .05)}</div>
        <div class="grid-2"><div class="field"><label>标题颜色</label><input type="color" value="${c.titleColor || state.style.titleColor}" data-component-color="titleColor"></div><div class="field"><label>正文颜色</label><input type="color" value="${c.bodyColor || state.style.bodyColor}" data-component-color="bodyColor"></div></div>
        <div class="grid-2">${fieldNum("标题字号", c.titleSize || state.style.titleSize, "component.titleSize", 10, 60, 1)}${fieldNum("正文字号", c.bodySize || state.style.bodySize, "component.bodySize", 10, 32, 1)}</div>
        <div class="field"><label>边框颜色</label><input type="color" value="${c.borderColor || state.style.cardBorder}" data-component-color="borderColor"></div>
      </div>
    </details>
  `;
}
function renderMetricEditor(c){
  return `<details class="section" open><summary>数据项</summary><div class="section-body">
    ${(c.metrics||[]).map((m,i)=>`<div class="grid-2"><div class="field"><label>指标名</label><input value="${escapeAttr(m.label)}" data-metric="${i}:label"></div><div class="field"><label>指标值</label><input value="${escapeAttr(m.value)}" data-metric="${i}:value"></div><button class="btn danger small" data-remove-metric="${i}">删除</button></div>`).join("")}
    <button class="btn secondary" data-add-metric>新增指标</button>
  </div></details>`;
}
function renderImagesEditor(c){
  const countOptions = [1,2,3,4,6].map(n=>`<option value="${n}" ${c.imageCount===n?"selected":""}>${n} 张</option>`).join("");
  return `<details class="section" open><summary>图片设置</summary><div class="section-body">
    <div class="grid-2"><div class="field"><label>图片数量</label><select data-comp="imageCount">${countOptions}</select></div><div class="field"><label>布局方式</label><select data-comp="imageLayout"><option value="single" ${c.imageLayout==="single"?"selected":""}>单图/大图</option><option value="grid" ${c.imageLayout==="grid"?"selected":""}>宫格</option><option value="phone" ${c.imageLayout==="phone"?"selected":""}>竖屏手机</option></select></div></div>
    ${Array.from({length:c.imageCount}).map((_,i)=>renderImageEditor(c,i)).join("")}
  </div></details>`;
}
function renderImageEditor(c,i){
  const img = c.images[i] || defaultImage();
  return `<div class="image-editor">
    <div class="comp-title-row"><strong>图片 ${i+1}</strong><button class="btn ghost small" data-reset-image="${i}">重置</button></div>
    <label class="upload">上传图片 ${i+1}<input type="file" accept="image/*" data-upload-image="${i}"></label>
    <div class="image-thumb">${img.src ? `<img src="${img.src}">` : "暂无图片"}</div>
    <div class="grid-2"><div class="field"><label>显示模式</label><select data-image="${i}:fit"><option value="contain" ${img.fit!=="cover"?"selected":""}>完整显示</option><option value="cover" ${img.fit==="cover"?"selected":""}>裁切填满</option></select></div>${fieldNum("缩放", img.scale ?? 1, `image.${i}.scale`, .2, 4, .1)}</div>
    <div class="grid-2">${fieldNum("X位置", img.x ?? 0, `image.${i}.x`, -300, 300, 5)}${fieldNum("Y位置", img.y ?? 0, `image.${i}.y`, -300, 300, 5)}</div>
  </div>`;
}
function renderHistoryPanel(){
  const list = loadHistory();
  return `<details class="section" open><summary>历史记录</summary><div class="section-body">
    <div class="help">历史记录保存在当前浏览器。换电脑或清缓存会丢失，重要版本请导出配置。</div>
    ${list.length ? list.map(h=>`<div class="comp-item"><div class="comp-title">${escapeHTML(h.name)}</div><div class="comp-meta">${new Date(h.time).toLocaleString("zh-CN")}</div><div class="comp-actions"><button class="btn secondary small" data-load-history="${h.id}">恢复</button><button class="btn danger small" data-delete-history="${h.id}">删除</button></div></div>`).join("") : `<div class="help">还没有存档。</div>`}
  </div></details>`;
}
function loadHistory(){ try{return JSON.parse(localStorage.getItem(STORAGE_HISTORY)||"[]")}catch{return[]} }
function saveHistory(){
  const list = loadHistory();
  list.unshift({id:uid("his"), name:state.brand.title||"未命名", time:Date.now(), payload:deepClone(state)});
  localStorage.setItem(STORAGE_HISTORY, JSON.stringify(list.slice(0,20)));
  notify("已存档");
}
function renderCanvas(){
  const s=state.style,b=state.brand;
  const fixed = state.canvasMode==="fixed";
  const cols = `${s.left}fr ${s.middle}fr ${s.right}fr`;
  return `<section id="onepageCanvas" class="canvas ${fixed ? "fixed" : ""}">
    <div class="bg-layer ${s.bgBlur ? "bg-blur" : ""}" style="${bgLayerStyle()}"></div>
    <div class="bg-layer" style="${overlayStyle()}"></div>
    <div class="canvas-inner">
      <div class="header-card">
        <div class="header-top">
          <div>
            <div class="logo-box">${b.logoImage ? `<img src="${b.logoImage}">` : `<div class="logo-fallback">${escapeHTML(b.logoText)}</div>`}</div>
            <div class="project-title" style="font-size:${s.titleSize+4}px;color:${s.titleColor}">${escapeHTML(b.title)}</div>
            <div class="subtitle-pill" style="background:${s.primary}">${escapeHTML(b.subtitle)}</div>
          </div>
          <div class="header-right">
            <div class="platform">${escapeHTML(b.platform)}</div>
            <div class="slogan" style="color:${s.primary};font-size:${Math.max(16,s.titleSize-10)}px">${escapeHTML(b.slogan)}</div>
          </div>
        </div>
        <div class="summary-bar" style="background:linear-gradient(90deg, ${s.primary}, ${s.accent})">${escapeHTML(b.summary)}</div>
      </div>
      <div class="columns" style="grid-template-columns:${cols};gap:${s.gap}px;--gap:${s.gap}px;--card-pad:${s.pad}px;--card-radius:${s.cardRadius}px;--card-min:${s.cardMin}px">
        <div class="col">${renderArea("left")}</div>
        <div class="col">${renderArea("middle")}</div>
        <div class="col">${renderArea("right")}</div>
      </div>
    </div>
  </section>`;
}
function renderArea(area){
  return state.components.filter(c=>c.area===area).map(renderComponent).join("");
}
function renderComponent(c){
  const titleSize = c.titleSize || state.style.titleSize;
  const bodySize = c.bodySize || state.style.bodySize;
  const titleColor = c.titleColor || state.style.titleColor;
  const bodyColor = c.bodyColor || state.style.bodyColor;
  const bg = colorWithAlpha(c.cardBg || state.style.cardBg, c.cardOpacity ?? state.style.cardOpacity);
  const border = c.borderColor || state.style.cardBorder;
  return `<article class="card ${c.id===state.selectedId?"selected":""}" data-select-preview="${c.id}" style="--card-bg:${bg};--card-border:${border};--card-radius:${c.radius}px;--card-min:${c.minHeight}px">
    <div class="card-head">
      <h3 style="font-size:${titleSize}px;color:${titleColor}">${escapeHTML(c.title)}</h3>
    </div>
    <div class="card-body">
      ${c.body ? `<p style="font-size:${bodySize}px;color:${bodyColor}">${escapeHTML(c.body)}</p>` : ""}
      ${c.type==="image" ? renderMedia(c) : ""}
      ${c.type==="result" ? renderMetrics(c) : ""}
    </div>
  </article>`;
}
function renderMetrics(c){
  return `<div class="metrics-grid">${(c.metrics||[]).map(m=>`<div class="metric"><div class="metric-label">${escapeHTML(m.label)}</div><div class="metric-value" style="color:${state.style.primary}">${escapeHTML(m.value)}</div></div>`).join("")}</div>`;
}
function renderMedia(c){
  const count = c.imageCount || 1;
  const layout = c.imageLayout || "grid";
  const cls = layout==="single" ? "count-1" : `count-${count}`;
  return `<div class="media-grid ${cls}">${Array.from({length:count}).map((_,i)=>{
    const img = c.images[i] || defaultImage();
    const boxCls = layout==="phone" ? "phone" : layout==="single" || count===1 ? "wide" : "square";
    return `<div class="media-box ${boxCls}">
      ${img.src ? `<img class="media-img ${img.fit==="cover"?"cover":"contain"}" src="${img.src}" style="${imageCSS(img)}">` : `<div class="media-placeholder">图片 ${i+1}</div>`}
    </div>`;
  }).join("")}</div>`;
}

function bindEvents(){
  $$(".tab").forEach(tab=>tab.onclick=()=>renderSide(tab.dataset.tab));
  $("#saveHistory").onclick=saveHistory;
  $("#exportConfig").onclick=()=>downloadText(`${safeFileName(state.brand.title)}.json`, JSON.stringify(state,null,2));
  $("#toggleMode").onclick=()=>update("canvasMode", state.canvasMode==="fixed" ? "auto" : "fixed");
  $("#quickAdd").onclick=()=>addComponent("image","middle");
  $("#downloadPng").onclick=downloadPNG;
  $("#importConfig").onchange=async(e)=>{
    const file=e.target.files[0]; if(!file) return;
    try{
      const text=await file.text();
      state = normalizeConfig(JSON.parse(text));
      render();
      notify("配置导入成功");
    }catch(err){
      alert("配置导入失败：" + err.message);
    }
  };
  $$("[data-select-preview]").forEach(el=>el.onclick=(e)=>{ e.stopPropagation(); state.selectedId=el.dataset.selectPreview; render(); renderSide("component"); });
}
function bindSideEvents(){
  $$("[data-change]").forEach(el=>el.oninput=()=>update(el.dataset.change, el.value));
  $$("[data-textarea]").forEach(el=>el.oninput=()=>update(el.dataset.textarea, el.value));
  $$("[data-color]").forEach(el=>el.oninput=()=>update(el.dataset.color, el.value));
  $$("[data-style]").forEach(el=>el.onchange=()=>update(`style.${el.dataset.style}`, el.value));
  $$("[data-global]").forEach(el=>el.onchange=()=>update(el.dataset.global, el.value));
  $$("[data-num]").forEach(el=>el.onchange=()=>updateNumberPath(el.dataset.num, Number(el.value)));
  $$("[data-step]").forEach(btn=>btn.onclick=()=>{ const path=btn.dataset.step; const delta=Number(btn.dataset.delta); updateNumberPath(path, getPath(path)+delta); });
  $$("[data-add]").forEach(btn=>btn.onclick=()=>{ const [type,area]=btn.dataset.add.split(":"); addComponent(type,area); renderSide("component"); });
  $$("[data-select]").forEach(el=>el.onclick=(e)=>{ if(e.target.closest("button")) return; state.selectedId=el.dataset.select; render(); renderSide("component"); });
  $$("[data-move]").forEach(btn=>btn.onclick=()=>{ const [id,d]=btn.dataset.move.split(":"); moveComponent(id,Number(d)); });
  $$("[data-dup]").forEach(btn=>btn.onclick=()=>duplicateComponent(btn.dataset.dup));
  $$("[data-del]").forEach(btn=>btn.onclick=()=>{ if(confirm("确认删除这个组件？")) deleteComponent(btn.dataset.del); });
  $$("[data-comp]").forEach(el=>el.onchange=()=>componentChange(el.dataset.comp, el.value));
  $$("[data-component-textarea]").forEach(el=>el.oninput=()=>updateComponent(selectedComponent().id, { [el.dataset.componentTextarea]: el.value }));
  $$("[data-component-color]").forEach(el=>el.oninput=()=>updateComponent(selectedComponent().id, { [el.dataset.componentColor]: el.value }));
  $$("[data-metric]").forEach(el=>el.oninput=()=>{ const [idx,key]=el.dataset.metric.split(":"); updateComponentAt(selectedComponent().id, c=>{c.metrics[idx][key]=el.value}); });
  $$("[data-add-metric]").forEach(btn=>btn.onclick=()=>updateComponentAt(selectedComponent().id, c=>{c.metrics.push({label:"新指标",value:"内容"})}));
  $$("[data-remove-metric]").forEach(btn=>btn.onclick=()=>updateComponentAt(selectedComponent().id, c=>{c.metrics.splice(Number(btn.dataset.removeMetric),1)}));
  $$("[data-upload-logo]").forEach(el=>el.onchange=async(e)=>{ const f=e.target.files[0]; if(f) update("brand.logoImage", await readFile(f)); });
  $$("[data-upload-bg]").forEach(el=>el.onchange=async(e)=>{ const f=e.target.files[0]; if(f) update("style.bgImage", await readFile(f)); });
  $$("[data-upload-image]").forEach(el=>el.onchange=async(e)=>{ const f=e.target.files[0]; if(!f) return; const idx=Number(el.dataset.uploadImage); updateComponentAt(selectedComponent().id, c=>{ while(c.images.length<=idx)c.images.push(defaultImage()); c.images[idx].src = ""; c.images[idx].srcPromise = undefined; }); const src=await readFile(f); updateComponentAt(selectedComponent().id, c=>{ while(c.images.length<=idx)c.images.push(defaultImage()); c.images[idx]=Object.assign(defaultImage(), c.images[idx], {src, fit:"contain", scale:1, x:0, y:0}); });});
  $$("[data-reset-image]").forEach(btn=>btn.onclick=()=>updateComponentAt(selectedComponent().id, c=>{ c.images[Number(btn.dataset.resetImage)] = defaultImage(); }));
  $$("[data-image]").forEach(el=>el.onchange=()=>{ const [idx,key]=el.dataset.image.split(":"); updateComponentAt(selectedComponent().id, c=>{ c.images[idx][key]=el.value; }); });
  $$("[data-preset]").forEach(el=>el.onchange=()=>applyPreset(el.value));
  $$("[data-load-history]").forEach(btn=>btn.onclick=()=>{ const h=loadHistory().find(x=>x.id===btn.dataset.loadHistory); if(h){ state=normalizeConfig(h.payload); render(); notify("已恢复历史版本"); }});
  $$("[data-delete-history]").forEach(btn=>btn.onclick=()=>{ const list=loadHistory().filter(x=>x.id!==btn.dataset.deleteHistory); localStorage.setItem(STORAGE_HISTORY,JSON.stringify(list)); renderSide("history"); });
}
function getPath(path){
  const keys=path.split(".");
  let cur=state;
  for(const k of keys) cur=cur?.[k];
  if(path.startsWith("component.")) return selectedComponent()?.[path.split(".")[1]] ?? 0;
  if(path.startsWith("image.")){
    const [,idx,key]=path.split(".");
    return selectedComponent()?.images?.[idx]?.[key] ?? 0;
  }
  return Number(cur)||0;
}
function updateNumberPath(path, value){
  if(path.startsWith("component.")){
    const key=path.split(".")[1]; updateComponent(selectedComponent().id,{[key]:value}); return;
  }
  if(path.startsWith("image.")){
    const [,idx,key]=path.split(".");
    updateComponentAt(selectedComponent().id, c=>{ while(c.images.length<=idx)c.images.push(defaultImage()); c.images[idx][key]=Number(value); });
    return;
  }
  update(path, value);
}
function componentChange(key,value){
  const c=selectedComponent(); if(!c) return;
  const patch = {[key]: key==="imageCount" ? Number(value) : value};
  updateComponentAt(c.id, comp=>{
    Object.assign(comp, patch);
    if(key==="imageCount"){
      while(comp.images.length < Number(value)) comp.images.push(defaultImage());
      comp.images = comp.images.slice(0, Number(value));
    }
  });
}
function applyPreset(name){
  const presets = {
    herborist:{primary:"#9B7A43",secondary:"#F4EBDD",accent:"#C9974A",titleColor:"#30261b",bodyColor:"#5c5144",cardBg:"#ffffff",cardBorder:"#e6d8c6"},
    biostime:{primary:"#2146D0",secondary:"#EEF3FF",accent:"#FF9A2A",titleColor:"#172033",bodyColor:"#475467",cardBg:"#ffffff",cardBorder:"#d7e2ff"},
    tech:{primary:"#14213D",secondary:"#E5E7EB",accent:"#00A6FB",titleColor:"#101828",bodyColor:"#344054",cardBg:"#ffffff",cardBorder:"#cbd5e1"},
    white:{primary:"#111827",secondary:"#F8FAFC",accent:"#667085",titleColor:"#101828",bodyColor:"#475467",cardBg:"#ffffff",cardBorder:"#e6e8ef"}
  };
  const p=presets[name]; if(!p) return;
  state.style = Object.assign(state.style, p);
  state.brand.preset = name;
  render(); notify("已套用品牌预设");
}
async function downloadPNG(){
  const target = $("#onepageCanvas");
  if(!target) return;
  try{
    if(typeof html2canvas==="undefined") throw new Error("导出库未加载，请稍后重试或刷新页面");
    const canvas = await html2canvas(target, {backgroundColor:null, scale:2, useCORS:true});
    const a=document.createElement("a");
    a.download=`${safeFileName(state.brand.title)}.png`;
    a.href=canvas.toDataURL("image/png");
    a.click();
    notify("PNG 已开始下载");
  }catch(err){ alert("PNG 导出失败：" + err.message); }
}

render();
})();
