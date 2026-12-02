import{s as q,u as le,O as he}from"./supabase-client-D1s0TOWb.js";import{b as it,p as $t,C as ue}from"./catalog-defs-3056c6Mr.js";const St="bevibe_admin_token_v1",zt="bevibe_admin_prefs_v1",j=50,gt=["Mới","Đã xác nhận","Đang giao","Hoàn tất","Đã hủy","Hoàn hàng"],V=["Đã hủy","Hoàn hàng"],me=["Đã xác nhận","Đang giao","Hoàn tất"],ht={Mới:"new","Đã xác nhận":"confirmed","Đang giao":"shipping","Hoàn tất":"done","Đã hủy":"cancelled","Hoàn hàng":"returned"},Et={"Chưa thanh toán":"unpaid","Đã thanh toán":"paid","Đã hoàn tiền":"refunded"},Xt={Mới:"new","Đã liên hệ":"confirmed","Tiềm năng":"shipping","Chờ đặt đơn":"returned","Đã mua":"done","Không phù hợp":"cancelled"},X="Chờ đặt đơn",pe={"Khách lẻ":"b2c","Khách sỉ":"wholesale","Tư vấn viên":"consultant"},Yt={"don-hang":{title:"Đơn hàng",period:!0},"khach-hang":{title:"Khách hàng",period:!0},"huy-hoan":{title:"Đổi trả & Hoàn hàng",period:!0},"tiem-nang":{title:"Khách tiềm năng",period:!0},"chi-phi":{title:"Chi phí & giá vốn",period:!0},"bao-cao":{title:"Báo cáo",period:!0}},Wt="don-hang",bt=[{key:"",label:"Tất cả"},{key:"b2c",label:"Khách lẻ"},{key:"wholesale",label:"Khách sỉ"},{key:"consultant",label:"Tư vấn viên"}],ct=[{key:"lead",label:"Lead / liên hệ",color:"#3b4cb8"},{key:"order",label:"Đặt đơn",color:"#2f6fe0"},{key:"confirmed",label:"Đã xác nhận",color:"#2a8fd6"},{key:"done",label:"Hoàn tất",color:"#f2b51d"},{key:"repeat",label:"Khách trung thành",color:"#2fb35a"}],f=(e,t=document)=>t.querySelector(e);function Qt(e){const t=f("#admSidebar .adm-nav");if(!t)return;const a=t.querySelectorAll("a[data-view]"),n={admin:["don-hang","khach-hang","huy-hoan","tiem-nang","chi-phi","bao-cao"],cskh:["don-hang","khach-hang","huy-hoan","tiem-nang"],kho:["don-hang"],shipper:["don-hang"]},o=n[e]||n.admin;a.forEach(d=>{const s=d.getAttribute("data-view");d.hidden=!o.includes(s)})}function r(e){return String(e??"").replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t])}function $(e){return`${Math.round(Number(e)||0).toLocaleString("vi-VN")}đ`}function Nt(e){const t=Math.abs(Number(e)||0),a=e<0?"-":"";return t>=1e9?`${a}${(t/1e9).toFixed(t>=1e10?0:1).replace(".",",")} tỷ`:t>=1e6?`${a}${(t/1e6).toFixed(t>=1e8?0:1).replace(".",",")} tr`:t>=1e3?`${a}${Math.round(t/1e3)}k`:`${a}${Math.round(t)}`}function Q(e,t){if(!t)return"0%";const a=e/t*100;return`${a>=10||a===0?Math.round(a):a.toFixed(1).replace(".",",")}%`}function pt(e){if(!e)return null;const t=e instanceof Date?e:new Date(e);return Number.isNaN(t.getTime())?null:t}function I(e){const t=pt(e);return t?t.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric"}):""}function Y(e){const t=pt(e);return t?`${t.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"})} ${t.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"})}`:""}function st(e){const t=a=>String(a).padStart(2,"0");return`${e.getFullYear()}-${t(e.getMonth()+1)}-${t(e.getDate())}`}function ge(e){return new Date(e.getFullYear(),e.getMonth(),e.getDate())}function Tt(e,t,a){try{const n=e.getItem(t);return n?JSON.parse(n):a}catch{return a}}function dt(e,t,a){try{a===null?e.removeItem(t):e.setItem(t,JSON.stringify(a))}catch{}}function K(e,t){return`<span class="adm-chip adm-chip-${t||"muted"}">${r(e)}</span>`}function J(e){return pe[e]||"b2c"}const Zt=Tt(localStorage,zt,{}),l={token:Tt(sessionStorage,St,""),staff:null,demo:!1,data:null,derived:null,view:Wt,period:{key:Zt.period||"30d",from:"",to:""},funnelStage:0,returnsSubTab:"failed",returnsFilterStatus:"",returnRequests:[],counselors:[],counselorsByPhone:{},filters:{processing:{q:"",status:"",type:"",pay:"",payStatus:"",reason:"",page:1},success:{q:"",status:"",type:"",pay:"",payStatus:"",reason:"",page:1},failed:{q:"",status:"",type:"",pay:"",payStatus:"",reason:"",page:1},customers:{q:"",type:"",seg:"",mode:"directory",page:1},leads:{q:"",status:"",source:"",page:1},pricing:{q:"",brand:"",show:"",page:1}}};async function A(e,t={}){if(l.demo)return sa(e,t);let a;try{a=await fetch(he,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({action:e,token:l.token,...t})})}catch{throw new Error("Không kết nối được hệ thống (Google Apps Script). Kiểm tra mạng hoặc bản triển khai mới nhất của Code.gs.")}let n;try{n=await a.json()}catch{throw new Error("Hệ thống trả về dữ liệu không đọc được. Hãy triển khai lại Code.gs phiên bản mới (xem HUONG-DAN-ADMIN.md).")}if(!n||!n.ok){const o=new Error(n&&n.error||"Thao tác không thành công.");throw n&&n.auth&&(o.auth=!0,re(!0)),o}return n}function Ot(e,t,a,n){const o=String(e||"").replace(/[^\d]/g,"");if(o.length>=9)return`p:${o}`;const d=String(t||"").trim().toLowerCase();if(d)return`e:${d}`;const s=String(a||"").trim().toLowerCase();return s?`n:${s}`:n?`id:${n}`:""}function G(){const e=l.data,t={};e.items.forEach(d=>{(t[d.code]=t[d.code]||[]).push(d)}),e.orders.forEach(d=>{d._date=pt(d.time),d.net=Math.max(0,d.subtotal-d.discount),d.total=d.net+d.shipping,d.typeKey=J(d.customerType),d.key=Ot(d.phone,d.email,d.name,d.code),d.items=t[d.code]||[],d.cogs=d.items.reduce((s,i)=>s+(Number(e.costs[i.id])||0)*i.qty,0)}),e.orders.sort((d,s)=>(s._date?s._date.getTime():0)-(d._date?d._date.getTime():0)),e.leads.forEach(d=>{d._date=pt(d.time),d.key=Ot(d.phone,d.email,d.name,d.id)}),e.leads.sort((d,s)=>(s._date?s._date.getTime():0)-(d._date?d._date.getTime():0)),e.expenses.forEach(d=>{d._date=pt(d.date)}),e.expenses.sort((d,s)=>(s._date?s._date.getTime():0)-(d._date?d._date.getTime():0));const a={},n=(d,s)=>{if(!d)return null;const i=a[d]||(a[d]={key:d,name:"",phone:"",email:"",type:"",org:"",city:"",address:"",orders:[],leads:[]});return["name","phone","email","org","city","address"].forEach(u=>{!i[u]&&s[u]&&(i[u]=s[u])}),i};e.orders.forEach(d=>{const s=n(d.key,d);s&&(s.type||(s.type=d.customerType),s.orders.push(d))}),e.leads.forEach(d=>{const s=n(d.key,d);s&&(s.type||(s.type=d.customerType||d.buyerType||"Khách lẻ"),s.leads.push(d))});const o=Object.values(a).map(d=>{const s=d.orders.filter(h=>!V.includes(h.status)),i=d.orders.filter(h=>h.status==="Hoàn tất"),u=d.orders.length?d.orders[d.orders.length-1]._date:null;return{...d,type:d.type||"Khách lẻ",validCount:s.length,doneCount:i.length,revenue:i.reduce((h,c)=>h+c.net,0),ordered:s.reduce((h,c)=>h+c.net,0),lastDate:d.orders.length?d.orders[0]._date:d.leads[0]?d.leads[0]._date:null,latestStatus:d.orders.length?d.orders[0].status:d.leads[0]?d.leads[0].status:"Mới",latestOrder:d.orders[0]||null,firstOrder:u,seg:d.orders.length?i.length>=2?"repeat":"buyer":"lead"}});o.sort((d,s)=>(s.lastDate?s.lastDate.getTime():0)-(d.lastDate?d.lastDate.getTime():0)),l.derived={customers:o,customerByKey:Object.fromEntries(o.map(d=>[d.key,d]))},e.leads.forEach(d=>{const s=d.key?l.derived.customerByKey[d.key]:null;d.orders=s?s.orders:[],d.converted=d.orders.length>0,d.fromBuyer=d.converted&&d.orders.some(i=>i._date&&d._date&&i._date<d._date)})}function Z(){const e=new Date,t=ge(e),a=864e5,n=l.period;switch(n.key){case"today":return[t,new Date(t.getTime()+a)];case"7d":return[new Date(t.getTime()-6*a),new Date(t.getTime()+a)];case"30d":return[new Date(t.getTime()-29*a),new Date(t.getTime()+a)];case"month":return[new Date(e.getFullYear(),e.getMonth(),1),new Date(t.getTime()+a)];case"lastmonth":return[new Date(e.getFullYear(),e.getMonth()-1,1),new Date(e.getFullYear(),e.getMonth(),1)];case"year":return[new Date(e.getFullYear(),0,1),new Date(t.getTime()+a)];case"custom":{const o=n.from?new Date(`${n.from}T00:00:00`):null,d=n.to?new Date(new Date(`${n.to}T00:00:00`).getTime()+a):null;return[o,d]}default:return[null,null]}}function U(e,t){return e?(!t[0]||e>=t[0])&&(!t[1]||e<t[1]):t[0]===null&&t[1]===null}function be(){const e=f("#admFrom"),t=f("#admTo"),a=st(new Date);if(e.max=a,t.max=a,l.period.key==="custom"){e.value=l.period.from||"",t.value=l.period.to||"";return}const[n,o]=Z();let d=n;if(!d&&l.data){const s=[...l.data.orders,...l.data.leads,...l.data.expenses].map(i=>i._date).filter(Boolean);d=s.length?new Date(Math.min(...s.map(i=>i.getTime()))):null}e.value=d?st(d):"",t.value=o?st(new Date(o.getTime()-1)):a}function _t(){const e=f("#admPeriod");if(l.period.key==="custom"){const[t,a]=Z();return`${t?I(t):"…"} – ${a?I(new Date(a.getTime()-1)):"…"}`}return e?e.options[e.selectedIndex].text:""}function fe(){const e=l.data,t=Z(),a=e.orders.filter(g=>U(g._date,t)),n=a.filter(g=>!V.includes(g.status)),o=a.filter(g=>g.status==="Hoàn tất"),d=n.filter(g=>g.status!=="Hoàn tất"),s=a.filter(g=>V.includes(g.status)),i=e.leads.filter(g=>U(g._date,t)),u=e.expenses.filter(g=>U(g._date,t)),h=o.reduce((g,k)=>g+k.net,0),c=d.reduce((g,k)=>g+k.net,0),b=o.reduce((g,k)=>g+k.cogs,0),m=u.reduce((g,k)=>g+k.amount,0),C=a.filter(g=>g.payStatus==="Đã thanh toán").reduce((g,k)=>g+k.total,0),O=o.some(g=>g.items.some(k=>!(Number(e.costs[k.id])>0))),E=new Set(n.map(g=>g.key).filter(Boolean));let H=0;E.forEach(g=>{const k=l.derived.customerByKey[g];k&&k.firstOrder&&U(k.firstOrder,t)&&(H+=1)});const w=(t[0]&&t[1]?(t[1]-t[0])/864e5:999)>62,p=new Map,S=g=>w?`${g.getFullYear()}-${String(g.getMonth()+1).padStart(2,"0")}`:st(g);if(!w&&t[0]&&t[1])for(let g=t[0].getTime();g<t[1].getTime();g+=864e5)p.set(st(new Date(g)),{done:0,open:0});n.forEach(g=>{if(!g._date)return;const k=S(g._date),rt=p.get(k)||{done:0,open:0};g.status==="Hoàn tất"?rt.done+=g.net:rt.open+=g.net,p.set(k,rt)});const _=[...p.entries()].sort((g,k)=>g[0].localeCompare(k[0])).map(([g,k])=>({k:g,...k})),N={};n.forEach(g=>{const k=N[g.customerType]||(N[g.customerType]={orders:0,ordered:0,revenue:0});k.orders+=1,k.ordered+=g.net,g.status==="Hoàn tất"&&(k.revenue+=g.net)});const R={bank:{orders:0,amount:0,paid:0,unpaid:0},cod:{orders:0,amount:0,paid:0,unpaid:0}};n.forEach(g=>{const k=R[g.pay];k.orders+=1,k.amount+=g.total,g.payStatus==="Đã thanh toán"?k.paid+=g.total:k.unpaid+=g.total});const yt=Object.fromEntries(gt.map(g=>[g,a.filter(k=>k.status===g).length])),ut={};n.forEach(g=>g.items.forEach(k=>{const rt=ut[k.id]||(ut[k.id]={id:k.id,name:k.name,qty:0,amount:0});rt.qty+=k.qty,rt.amount+=k.line}));const Dt=Object.values(ut).sort((g,k)=>k.amount-g.amount).slice(0,8),v={};u.forEach(g=>{v[g.category]=(v[g.category]||0)+g.amount});const D={};n.forEach(g=>{const k=(g.city||"Khác").trim();D[k]=(D[k]||0)+g.net});const F=Object.entries(D).sort((g,k)=>k[1]-g[1]).slice(0,6),W=n.filter(g=>g.pay==="bank"&&g.payStatus!=="Đã thanh toán"&&g.status!=="Hoàn tất"),Lt=n.filter(g=>g.pay==="cod"&&g.payStatus!=="Đã thanh toán"&&g.status==="Đang giao");return{range:t,orders:a,valid:n,done:o,cancelled:s,leads:i,expenses:u,revenue:h,pipeline:c,cogs:b,opex:m,profit:h-b-m,collected:C,missingCost:O,aov:n.length?n.reduce((g,k)=>g+k.net,0)/n.length:0,customers:E.size,newCust:H,returning:E.size-H,series:_,byMonth:w,byType:N,byPay:R,byStatus:yt,topProducts:Dt,byCategory:v,topCities:F,unpaidBank:W,codToCollect:Lt,funnel:ye(a,i)}}function ye(e,t){const a=new Map,n=(s,i)=>{if(!s)return null;a.has(s)||a.set(s,{key:s,name:i.name||"",phone:i.phone||"",email:i.email||"",orders:[],leads:[]});const u=a.get(s);return!u.name&&i.name&&(u.name=i.name),u};t.forEach(s=>{const i=n(s.key,s);i&&i.leads.push(s)}),e.forEach(s=>{const i=n(s.key,s);i&&i.orders.push(s)});const o=[...a.values()].map(s=>{const i=s.orders.filter(c=>c.status==="Hoàn tất").length;let u=1;s.orders.length&&(u=2),s.orders.some(c=>me.includes(c.status))&&(u=3),i>=1&&(u=4),i>=2&&(u=5);const h=s.orders.length>0&&s.orders.every(c=>V.includes(c.status))||!s.orders.length&&s.leads.length>0&&s.leads.every(c=>c.status==="Không phù hợp");return{...s,reached:u,lost:h}}),d=ct.map((s,i)=>o.filter(u=>u.reached>=i+1).length);return{list:o,reachedCount:d,lost:o.filter(s=>s.lost)}}const tt=()=>f("#admContent");function T(e,t){const a=f("#admToast");a.textContent=e,a.classList.toggle("is-error",!!t),a.hidden=!1,clearTimeout(T.t),T.t=setTimeout(()=>{a.hidden=!0},t?5e3:2600)}function ot(e){f("#admDrawerBody").innerHTML=e,f("#admDrawer").classList.add("is-open"),f("#admDrawer").setAttribute("aria-hidden","false"),f("#admDrawerBackdrop").hidden=!1,f("#admDrawer").focus()}function z(){f("#admDrawer").classList.remove("is-open"),f("#admDrawer").setAttribute("aria-hidden","true"),f("#admDrawerBackdrop").hidden=!0}function $e(){const e=(window.location.hash||"").replace(/^#\/?/,"").split("/")[0];return Yt[e]?e:Wt}function x(){if(!l.data)return;l.view=$e();const e=Yt[l.view];f("#admTitle").textContent=e.title,document.title=`${e.title} · beVIBE Admin`,f("#admPeriodWrap").hidden=!e.period,be(),document.querySelectorAll(".adm-nav a").forEach(s=>s.classList.toggle("is-active",s.dataset.view===l.view)),f("#admUpdated").textContent=`${l.demo?"Dữ liệu mẫu · ":""}Cập nhật ${Y(l.data.generatedAt)}${e.period?` · ${_t()}`:""}`;const t=l.data.orders.filter(s=>s.status==="Mới").length,a=l.data.leads.filter(s=>s.status==="Mới").length,n=(l.returnRequests||[]).filter(s=>s.status==="cho_duyet").length;f("#admNewOrders").hidden=!t,f("#admNewOrders").textContent=t,f("#admNewLeads").hidden=!a,f("#admNewLeads").textContent=a;const o=f("#admNewReturns");o&&(o.hidden=!n,o.textContent=n),Bt();const d={"bao-cao":Se,"don-hang":Te,"khach-hang":Me,"huy-hoan":_e,"tiem-nang":Ie,"chi-phi":Xe};tt().innerHTML=d[l.view]()}const qt="bevibe_admin_read_notifs_v1";function Jt(){return Tt(localStorage,qt,[])}function ve(){const t=te().map(a=>a.id);dt(localStorage,qt,t),Bt()}function te(){if(!l.data||!l.data.leads)return[];const e=[];return l.data.leads.forEach(t=>{const a=String(t.type||"").toLowerCase().includes("quên")||String(t.note||"").toLowerCase().includes("lấy lại mã"),n=String(t.type||"").toLowerCase().includes("tư vấn viên")||String(t.customerType||"").toLowerCase().includes("tư vấn viên"),o=String(t.customerType||"").toLowerCase().includes("sỉ");a?e.push({id:t.id,badge:"Quên mã Counselor",badgeCls:"danger",title:"Counselor yêu cầu lấy lại mã",desc:`${t.name} · SĐT: ${t.phone||"Chưa có"}${t.email?` · ${t.email}`:""}`,date:t._date,leadId:t.id}):n?e.push({id:t.id,badge:"Counselor mới",badgeCls:"primary",title:"Đăng ký Counselor mới",desc:`${t.name} · SĐT: ${t.phone||"Chưa có"}`,date:t._date,leadId:t.id}):o&&e.push({id:t.id,badge:"Khách sỉ",badgeCls:"warn",title:"Yêu cầu hợp tác sỉ / Spa",desc:`${t.name} · SĐT: ${t.phone||"Chưa có"}${t.interest?` (${t.interest})`:""}`,date:t._date,leadId:t.id})}),e.sort((t,a)=>(a.date?a.date.getTime():0)-(t.date?t.date.getTime():0)),e}function Bt(){const e=f("#admNotifyBtn"),t=f("#admNotifyBadge"),a=f("#admNotifyList");if(!e||!t||!a)return;const n=te(),o=new Set(Jt()),d=n.filter(s=>!o.has(s.id)).length;if(t.hidden=d===0,t.textContent=d>99?"99+":d,!n.length){a.innerHTML='<li class="adm-notify-empty">Không có thông báo nào</li>';return}a.innerHTML=n.slice(0,30).map(s=>`
      <li class="adm-notify-item ${!o.has(s.id)?"is-unread":""}" data-act="open-lead" data-id="${r(s.leadId)}">
        <div class="adm-notify-item-title">
          <span>${r(s.title)}</span>
          <span class="adm-chip adm-chip-${s.badgeCls||"muted"}" style="font-size:0.68rem;padding:1px 6px;">${r(s.badge)}</span>
        </div>
        <div class="adm-notify-item-desc">${r(s.desc)}</div>
        <div class="adm-notify-item-time">${Y(s.date)}</div>
      </li>
    `).join("")}function P(e,t,a,n){return`<div class="adm-kpi ${n?`adm-kpi-${n}`:""}"><span class="adm-kpi-label">${e}</span><strong class="adm-kpi-value">${t}</strong>${a?`<span class="adm-kpi-sub">${a}</span>`:""}</div>`}function mt(e,t,a,n,o){const d=a>0?Math.max(2,t/a*100):0;return`<div class="adm-bar-row"><span class="adm-bar-label" title="${r(e)}">${r(e)}</span><span class="adm-bar-track"><span class="adm-bar-fill" style="width:${d}%;${o?`background:${o}`:""}"></span></span><span class="adm-bar-value">${n}</span></div>`}function ke(e){const t=[100,84,68,53,40],a=e.reachedCount[0],n=ct.map((c,b)=>{const m=t[b],C=t[b+1]||m*.78,O=(m-C)/2/m*100,E=`<button type="button" class="adm-funnel-band ${l.funnelStage===b?"is-active":""}" data-act="funnel-stage" data-stage="${b}"
        style="width:${m}%;background:${c.color};clip-path:polygon(0 0,100% 0,${100-O}% 100%,${O}% 100%)">
        <span>B${b+1} · ${c.label}</span><b>${e.reachedCount[b]}</b></button>`,H=b<ct.length-1?`<div class="adm-funnel-conv" style="width:${C}%">${Q(e.reachedCount[b+1],e.reachedCount[b])} chuyển tiếp</div>`:"";return E+H}).join(""),o=l.funnelStage,d=e.reachedCount[o],s=e.list.filter(c=>c.reached===o+1&&!c.lost),i=e.list.filter(c=>c.reached===o+1&&c.lost).length,u=e.reachedCount[o+1]||0,h=s.slice(0,40).map(c=>`<li><button type="button" class="adm-linkish" data-act="open-customer" data-key="${r(c.key)}">${r(c.name||c.phone||c.email)}</button><small>${r(c.phone||c.email)}</small></li>`).join("");return`
    <section class="adm-card adm-funnel-card">
      <div class="adm-card-head">
        <div><h2>Phễu khách hàng</h2><p class="adm-muted">${a} liên hệ · ${_t()} · bấm một bậc để xem chi tiết</p></div>
        <button type="button" class="adm-btn adm-btn-ghost adm-btn-sm" data-goto="khach-hang">Danh sách khách →</button>
      </div>
      <div class="adm-funnel-wrap">
        <div class="adm-funnel">${a?n:'<p class="adm-empty">Chưa có liên hệ hoặc đơn hàng trong khoảng thời gian này.</p>'}</div>
        ${a?`
        <div class="adm-funnel-side">
          <div class="adm-funnel-detail">
            ${K(`B${o+1} · ${ct[o].label}`,"info")}
            <dl>
              <div><dt>Đã từng đạt bậc</dt><dd>${d}</dd></div>
              <div><dt>Đang ở bậc này</dt><dd>${s.length}</dd></div>
              <div><dt>Đã đi tiếp</dt><dd>${o<ct.length-1?u:"—"}</dd></div>
              <div><dt>Rời phễu tại bậc này</dt><dd>${i}</dd></div>
              <div><dt>So với đầu phễu</dt><dd>${Q(d,a)}</dd></div>
              <div><dt>Lên bậc kế</dt><dd>${o<ct.length-1?Q(u,d):"—"}</dd></div>
            </dl>
            ${h?`<p class="adm-mini-title">Đang ở bậc này</p><ul class="adm-people">${h}</ul>${s.length>40?`<p class="adm-muted">… và ${s.length-40} khách khác</p>`:""}`:""}
          </div>
          <div class="adm-funnel-lost">${K("Rời phễu","cancelled")}<strong>${e.lost.length}</strong><small>Mọi đơn đều hủy / hoàn hàng, hoặc lead "Không phù hợp"</small></div>
        </div>`:""}
      </div>
      <p class="adm-fineprint">Mỗi bậc đếm số khách ĐÃ TỪNG ĐẠT bậc đó (gồm cả khách đã đi tiếp). Một khách = một số điện thoại (hoặc email nếu không có số).
      B1: để lại thông tin hoặc đặt đơn · B2: có đơn · B3: có đơn đã xác nhận / đang giao · B4: có đơn hoàn tất · B5: khách trung thành (từ 2 đơn hoàn tất).</p>
    </section>`}function we(e){if(!e.series.length)return'<p class="adm-empty">Chưa có đơn hàng.</p>';const t=Math.max(...e.series.map(i=>i.done+i.open),1),a=e.series.length,n=Math.max(a*22,320),o=180,d=Math.max(4,n/a*.62),s=e.series.map((i,u)=>{const h=(u+.5)*(n/a)-d/2,c=i.done/t*(o-20),b=i.open/t*(o-20),m=e.byMonth?`T${Number(i.k.slice(5))}/${i.k.slice(2,4)}`:`${i.k.slice(8)}/${i.k.slice(5,7)}`,C=a<=16||u%Math.ceil(a/12)===0||u===a-1;return`<g><title>${m}: hoàn tất ${$(i.done)} · đang xử lý ${$(i.open)}</title>
      <rect x="${h}" y="${o-c-b}" width="${d}" height="${b}" rx="2" class="adm-bar-open"></rect>
      <rect x="${h}" y="${o-c}" width="${d}" height="${c}" rx="2" class="adm-bar-done"></rect>
      ${C?`<text x="${h+d/2}" y="${o+16}" text-anchor="middle">${m}</text>`:""}</g>`}).join("");return`<div class="adm-chart-scroll"><svg class="adm-chart" viewBox="0 0 ${n} ${o+22}" style="min-width:${Math.min(n,900)}px" role="img" aria-label="Doanh thu theo ${e.byMonth?"tháng":"ngày"}">
      <line x1="0" y1="${o}" x2="${n}" y2="${o}" class="adm-axis"></line>${s}</svg></div>
    <p class="adm-legend"><span class="adm-dot adm-dot-done"></span>Hoàn tất <span class="adm-dot adm-dot-open"></span>Đang xử lý (mới, đã xác nhận, đang giao) · cao nhất ${$(t)}</p>`}function Se(){const e=fe(),t=Object.entries(e.byType).sort((h,c)=>c[1].ordered-h[1].ordered),a=Math.max(...t.map(([,h])=>h.ordered),1),n={"Khách lẻ":"#2f6fe0","Khách sỉ":"#1a5092","Tư vấn viên":"#2fb35a"},o=Object.entries(e.byCategory).sort((h,c)=>c[1]-h[1]),d=Math.max(...o.map(([,h])=>h),1),s=Math.max(...e.topProducts.map(h=>h.amount),1),i=Math.max(...e.topCities.map(([,h])=>h),1),u=e.orders.length;return`
    ${e.unpaidBank.length||e.codToCollect.length||e.byStatus.Mới?`
    <div class="adm-alerts">
      ${e.byStatus.Mới?`<button type="button" class="adm-alert" data-act="filter-orders" data-status="Mới"><b>${e.byStatus.Mới}</b> đơn mới chờ xác nhận</button>`:""}
      ${e.unpaidBank.length?`<button type="button" class="adm-alert" data-act="filter-orders" data-pay="bank" data-pay-status="Chưa thanh toán"><b>${e.unpaidBank.length}</b> đơn "Thanh toán ngay" chưa nhận tiền · ${$(e.unpaidBank.reduce((h,c)=>h+c.total,0))}</button>`:""}
      ${e.codToCollect.length?`<button type="button" class="adm-alert" data-act="filter-orders" data-pay="cod" data-pay-status="Chưa thanh toán"><b>${e.codToCollect.length}</b> đơn COD đang giao / đã giao chưa thu tiền · ${$(e.codToCollect.reduce((h,c)=>h+c.total,0))}</button>`:""}
    </div>`:""}

    <section class="adm-kpis">
      ${P("Doanh thu (đơn hoàn tất)",$(e.revenue),`+ ${$(e.pipeline)} đang xử lý`,"primary")}
      ${P("Lợi nhuận",$(e.profit),`Biên lợi nhuận ${Q(e.profit,e.revenue)}${e.missingCost?" · thiếu giá vốn":""}`,e.profit>=0?"good":"bad")}
      ${P("Chi phí",$(e.cogs+e.opex),`Giá vốn ${Nt(e.cogs)} · Vận hành ${Nt(e.opex)}`)}
      ${P("Đã thu tiền",$(e.collected),'Đơn có trạng thái "Đã thanh toán"')}
      ${P("Đơn hàng",e.valid.length,`Hủy / hoàn ${e.cancelled.length} (${Q(e.cancelled.length,u)})`)}
      ${P("Giá trị đơn TB",$(e.aov),"Không tính đơn hủy")}
      ${P("Khách mua hàng",e.customers,`Mới ${e.newCust} · Quay lại ${e.returning}`)}
      ${P("Khách tiềm năng",e.leads.length,"Form liên hệ, báo giá sỉ, đăng ký")}
    </section>

    ${ke(e.funnel)}

    <section class="adm-card">
      <div class="adm-card-head"><div><h2>Doanh thu theo ${e.byMonth?"tháng":"ngày"}</h2><p class="adm-muted">Giá trị hàng (tạm tính − giảm giá), không gồm phí vận chuyển, không tính đơn hủy</p></div></div>
      ${we(e)}
    </section>

    <div class="adm-grid-2">
      <section class="adm-card">
        <div class="adm-card-head"><h2>Theo loại khách</h2></div>
        ${t.length?t.map(([h,c])=>mt(h,c.ordered,a,`${$(c.ordered)}<small>${c.orders} đơn · hoàn tất ${Nt(c.revenue)}</small>`,n[h])).join(""):'<p class="adm-empty">Chưa có đơn.</p>'}
      </section>
      <section class="adm-card">
        <div class="adm-card-head"><h2>Theo hình thức thanh toán</h2></div>
        <div class="adm-pay-split">
          ${[["bank","Thanh toán ngay (chuyển khoản)"],["cod","Thanh toán khi nhận hàng (COD)"]].map(([h,c])=>{const b=e.byPay[h];return`<div class="adm-pay-box"><span>${c}</span><strong>${$(b.amount)}</strong><small>${b.orders} đơn</small>
              <div class="adm-pay-progress"><span style="width:${b.amount?b.paid/b.amount*100:0}%"></span></div>
              <small>Đã thu ${$(b.paid)} · Chưa thu ${$(b.unpaid)}</small></div>`}).join("")}
        </div>
      </section>
      <section class="adm-card">
        <div class="adm-card-head"><h2>Sản phẩm bán chạy</h2></div>
        ${e.topProducts.length?e.topProducts.map(h=>mt(h.name,h.amount,s,`${$(h.amount)}<small>${h.qty} sp</small>`)).join(""):'<p class="adm-empty">Chưa có dữ liệu.</p>'}
      </section>
      <section class="adm-card">
        <div class="adm-card-head"><h2>Trạng thái đơn</h2></div>
        <div class="adm-status-grid">
          ${gt.map(h=>`<button type="button" class="adm-status-box" data-act="filter-orders" data-status="${r(h)}">${K(h,ht[h])}<strong>${e.byStatus[h]}</strong></button>`).join("")}
        </div>
        <div class="adm-card-head adm-mt"><h2>Tỉnh / thành mua nhiều</h2></div>
        ${e.topCities.length?e.topCities.map(([h,c])=>mt(h,c,i,$(c))).join(""):'<p class="adm-empty">Chưa có dữ liệu.</p>'}
      </section>
      <section class="adm-card">
        <div class="adm-card-head"><div><h2>Chi phí vận hành</h2><p class="adm-muted">Tổng ${$(e.opex)}</p></div><button type="button" class="adm-btn adm-btn-ghost adm-btn-sm" data-goto="chi-phi">Nhập chi phí →</button></div>
        ${o.length?o.map(([h,c])=>mt(h,c,d,$(c),"#e07a2f")).join(""):'<p class="adm-empty">Chưa nhập chi phí trong khoảng thời gian này.</p>'}
      </section>
      <section class="adm-card">
        <div class="adm-card-head"><h2>Kết quả kinh doanh</h2></div>
        <table class="adm-pl">
          <tr><td>Doanh thu (đơn hoàn tất)</td><td>${$(e.revenue)}</td></tr>
          <tr><td>− Giá vốn hàng bán</td><td>${$(e.cogs)}</td></tr>
          <tr class="adm-pl-sub"><td>= Lợi nhuận gộp</td><td>${$(e.revenue-e.cogs)}</td></tr>
          <tr><td>− Chi phí vận hành</td><td>${$(e.opex)}</td></tr>
          <tr class="adm-pl-total"><td>= Lợi nhuận</td><td>${$(e.profit)}</td></tr>
        </table>
        ${e.missingCost?'<p class="adm-fineprint adm-warn-text">Một số sản phẩm đã bán chưa có giá vốn nên lợi nhuận đang cao hơn thực tế. Nhập giá vốn ở mục "Chi phí & giá vốn".</p>':""}
      </section>
    </div>`}const et={processing:{statuses:["Mới","Đã xác nhận","Đang giao","Hoàn tất","Đã hủy","Hoàn hàng"],view:"don-hang",label:"Đơn hàng"},success:{statuses:["Hoàn tất"],view:"khach-hang",label:"Khách hàng"},failed:{statuses:V,view:"huy-hoan",label:"Hủy & hoàn hàng"}};function kt(e){return Object.keys(et).find(t=>et[t].statuses.includes(e))||"processing"}function wt(e,t){const a=l.filters[e],n=Z(),o=a.q.trim().toLowerCase(),d=et[e].statuses;return l.data.orders.filter(s=>d.includes(s.status)&&U(s._date,n)&&(!a.status||s.status===a.status)&&(t||!a.type||s.typeKey===a.type)&&(!a.pay||s.pay===a.pay)&&(!a.payStatus||s.payStatus===a.payStatus)&&(!a.reason||s.failReason===a.reason)&&(!o||[s.code,s.name,s.phone,s.email,s.org,s.city,s.products,s.failReason].some(i=>String(i||"").toLowerCase().includes(o))))}function nt(e,t,a,n,o=""){return`<select data-filter="${e}" ${o}>${n?`<option value="">${n}</option>`:""}${a.map(([d,s])=>`<option value="${r(d)}" ${String(d)===String(t)?"selected":""}>${r(s)}</option>`).join("")}</select>`}function ft(e,t,a){const n=Math.ceil(e/j);return n<=1?"":`<div class="adm-pager"><button type="button" class="adm-btn adm-btn-ghost adm-btn-sm" data-act="page" data-scope="${a}" data-page="${t-1}" ${t<=1?"disabled":""}>‹ Trước</button>
    <span>Trang ${t}/${n}</span>
    <button type="button" class="adm-btn adm-btn-ghost adm-btn-sm" data-act="page" data-scope="${a}" data-page="${t+1}" ${t>=n?"disabled":""}>Sau ›</button></div>`}function Kt(e,t,a){return`<div class="adm-tabs" role="tablist">${bt.map(n=>{const o=a[n.key]||{count:0};return`<button type="button" role="tab" aria-selected="${t===n.key}" class="adm-tab ${t===n.key?"is-active":""}" data-act="type-tab" data-scope="${e}" data-type="${n.key}">
      <span>${n.label}</span><b>${o.count}</b>${o.alert?`<em title="${r(o.alertTitle||"")}">${r(o.alert)}</em>`:""}</button>`}).join("")}</div>`}function M(e,t,a){return`<div><span>${e}</span><strong class="${a||""}">${t}</strong></div>`}function It(e,t={}){const a=l.filters[e],n=wt(e),o=n.reduce((p,S)=>p+S.total,0),d=n.filter(p=>p.payStatus!=="Đã thanh toán").reduce((p,S)=>p+S.total,0),s=et[e].statuses,i=e==="processing",u=Math.min(a.page,Math.max(1,Math.ceil(n.length/j))),h=n.slice((u-1)*j,u*j),c=wt(e,!0),b={};bt.forEach(p=>{const S=c.filter(N=>!p.key||N.typeKey===p.key);let _="";if(i){const N=S.filter(R=>R.status==="Mới").length;_=N?`${N} mới`:""}if(e==="failed"){const N=S.filter(R=>R.status==="Hoàn hàng").length;_=N?`${N} hoàn`:""}b[p.key]={count:S.length,alert:_,alertTitle:i?"Đơn mới chờ xác nhận":"Đơn hoàn hàng"}});let m;if(i){const p=n.filter(S=>S.status==="Mới").length;m=M("Đang xử lý",n.length)+M("Chờ xác nhận",p,p?"adm-warn-text":"")+M("Tổng tiền",$(o))+M("Chưa thu",$(d),d?"adm-warn-text":"")}else if(e==="success")m=M("Khách đã mua",new Set(n.map(p=>p.key||p.code)).size)+M("Lượt mua thành công",n.length)+M("Doanh thu",$(n.reduce((p,S)=>p+S.net,0)))+M("Chưa thu",$(d),d?"adm-warn-text":"");else{const p=Z(),S=l.data.orders.filter(_=>U(_._date,p)&&(!a.type||_.typeKey===a.type)).length;m=M("Đã hủy",n.filter(_=>_.status==="Đã hủy").length)+M("Hoàn hàng",n.filter(_=>_.status==="Hoàn hàng").length,n.some(_=>_.status==="Hoàn hàng")?"adm-warn-text":"")+M("Giá trị đơn mất",$(n.reduce((_,N)=>_+N.net,0)))+M("Tỷ lệ hủy / hoàn",Q(n.length,S))}const C=a.type==="wholesale"||a.type==="consultant",O=a.type==="wholesale"?"Spa / Clinic / Đại lý":a.type==="consultant"?"Mã / tên tư vấn viên":"Loại khách",E=p=>C?`<span class="adm-cell-main">${r(p.org||"—")}</span>`:`${r(p.customerType)}${p.org?`<small>${r(p.org)}</small>`:""}`,H=bt.find(p=>p.key===a.type).label,y=e==="failed",w=l.data.options.failReasons||[];return`
    ${t.before||""}
    ${Kt(e,a.type,b)}
    <section class="adm-card adm-card-tabbed">
      <div class="adm-tab-summary">${m}</div>
      <div class="adm-toolbar" data-scope="${e}">
        <input type="search" data-filter="q" value="${r(a.q)}" placeholder="Tìm mã đơn, tên, SĐT, ${a.type==="wholesale"?"tên spa, ":a.type==="consultant"?"mã TVV, ":""}${y?"lý do, ":""}sản phẩm…" aria-label="Tìm đơn hàng">
        ${s.length>1?nt("status",a.status,s.map(p=>[p,p]),"Mọi trạng thái"):""}
        ${y?nt("reason",a.reason,w.map(p=>[p,p]),"Mọi lý do"):""}
        ${nt("pay",a.pay,[["bank","Thanh toán ngay"],["cod","COD"]],"Mọi hình thức TT")}
        ${nt("payStatus",a.payStatus,l.data.options.payStatuses.map(p=>[p,p]),"Mọi trạng thái TT")}
        <button type="button" class="adm-btn adm-btn-ghost adm-btn-sm" data-act="export-orders" data-group="${e}">Xuất CSV</button>
      </div>
      <p class="adm-muted adm-result-meta">${H} · ${n.length} ${t.purchase?"lần mua thành công":"đơn"}${t.note?` · ${t.note}`:""}</p>
      ${h.length&&t.purchase?`
      <div class="adm-table-wrap"><table class="adm-table">
        <thead><tr><th>Khách hàng</th><th>${O}</th><th>Sản phẩm đã mua</th><th>Ngày mua</th><th class="num">Thành tiền</th><th>Thanh toán</th></tr></thead>
        <tbody>${h.map(p=>`
          <tr data-act="open-order" data-code="${r(p.code)}" tabindex="0">
            <td><span class="adm-cell-main">${r(p.name)}</span><small>${r(p.phone)}${p.city?` · ${r(p.city)}`:""}</small></td>
            <td>${E(p)}</td>
            <td class="adm-products-cell">${p.items.length?p.items.map(S=>`<span>${r(S.name)} <b>×${S.qty}</b></span>`).join(""):`<span>${r(p.products)}</span>`}</td>
            <td>${I(p._date)}<small>${r(p.code)}</small></td>
            <td class="num"><b>${$(p.total)}</b></td>
            <td>${p.pay==="bank"?"Thanh toán ngay":"COD"}<br>${K(p.payStatus,Et[p.payStatus])}</td>
          </tr>`).join("")}</tbody>
      </table></div>${ft(n.length,u,e)}`:h.length?`
      <div class="adm-table-wrap"><table class="adm-table">
        <thead><tr><th>Mã đơn</th><th>Thời gian</th><th>Khách hàng</th><th>${O}</th><th class="num">Tổng tiền</th>${y?"<th>Lý do</th>":"<th>Thanh toán</th>"}<th>Trạng thái</th>${i?'<th style="min-width:180px">Thao tác nhanh</th>':""}</tr></thead>
        <tbody>${h.map(p=>`
          <tr data-act="open-order" data-code="${r(p.code)}" tabindex="0">
            <td><b>${r(p.code)}</b></td>
            <td>${Y(p._date)}</td>
            <td><span class="adm-cell-main">${r(p.name)}</span><small>${r(p.phone)}${p.city?` · ${r(p.city)}`:""}</small></td>
            <td>${E(p)}</td>
            <td class="num"><b>${$(p.total)}</b></td>
            ${y?`<td>${r(p.failReason||"Chưa ghi lý do")}${p.payStatus!=="Chưa thanh toán"?`<br>${K(p.payStatus,Et[p.payStatus])}`:""}</td>`:`<td>${p.pay==="bank"?"Thanh toán ngay":"COD"}<br>${K(p.payStatus,Et[p.payStatus])}</td>`}
            <td>${K(p.status,ht[p.status])}</td>
            ${i?`
            <td>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                ${p.status==="Mới"?`<button type="button" class="adm-btn adm-btn-ghost adm-btn-xs" data-act="quick-status-inline" data-code="${r(p.code)}" data-status="Đã xác nhận" title="Xác nhận đơn">Duyệt</button>`:""}
                ${p.status==="Đã xác nhận"?`<button type="button" class="adm-btn adm-btn-ghost adm-btn-xs" data-act="quick-status-inline" data-code="${r(p.code)}" data-status="Đang giao" title="Bàn giao đơn cho bưu tá / shipper">Giao hàng</button>`:""}
                <button type="button" class="adm-btn adm-btn-xs adm-btn-success" data-act="quick-complete-inline" data-code="${r(p.code)}" title="Shipper đã giao xong và thu tiền COD (ghi nhận doanh thu)">✓ Thu tiền & Hoàn tất</button>
              </div>
            </td>`:""}
          </tr>`).join("")}</tbody>
      </table></div>${ft(n.length,u,e)}`:`<p class="adm-empty">${t.empty||"Không có đơn nào phù hợp."}</p>`}
    </section>
    ${t.after||""}`}function Te(){const e=(l.returnRequests||[]).filter(a=>a.status==="cho_duyet").length;return(e?`
    <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:12px 16px; margin-bottom:16px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
      <div style="display:flex; align-items:center; gap:10px;">
        <span style="font-size:1.3rem;">⚠️</span>
        <div>
          <strong style="color:#b91c1c; font-size:0.95rem;">Có ${e} yêu cầu đổi trả hàng mới từ khách cần duyệt!</strong>
          <p style="margin:2px 0 0; font-size:0.85rem; color:#7f1d1d;">Khách hàng đã gửi yêu cầu đổi trả hoặc báo lỗi sản phẩm. Bấm nút bên phải để kiểm tra ngay.</p>
        </div>
      </div>
      <a href="#/huy-hoan" class="adm-btn adm-btn-sm" style="background:#dc2626; color:#fff; text-decoration:none; padding:6px 14px; font-weight:700;" data-act="returns-subtab" data-subtab="returns">
        Xem yêu cầu đổi trả (${e}) →
      </a>
    </div>
  `:"")+It("processing",{note:"Toàn bộ đơn hàng trong hệ thống beVIBE",empty:"Chưa có đơn hàng nào trong hệ thống."})}function _e(){const e=(l.returnRequests||[]).filter(c=>c.status==="cho_duyet").length;!l.returnsSubTab&&e>0&&(l.returnsSubTab="returns");const t=l.returnsSubTab||(e>0?"returns":"failed"),a=`
    <div class="adm-tabs" role="tablist" style="margin-bottom: 20px;">
      <button type="button" role="tab" class="adm-tab ${t==="returns"?"is-active":""}" data-act="returns-subtab" data-subtab="returns">
        <span>Yêu cầu đổi trả</span>
        ${e?`<span style="display:inline-block;background:#dc2626;color:#fff;font-size:0.75rem;font-weight:700;padding:1px 7px;border-radius:10px;margin-left:6px;">${e}</span>`:""}
      </button>
      <button type="button" role="tab" class="adm-tab ${t==="failed"?"is-active":""}" data-act="returns-subtab" data-subtab="failed">
        <span>Đơn hủy &amp; hoàn</span>
      </button>
    </div>
  `;if(t==="returns")return a+xe();const n=l.filters.failed,o=wt("failed"),d={};o.forEach(c=>{const b=c.failReason||"Chưa ghi lý do";d[b]=(d[b]||0)+1});const s=Object.entries(d).sort((c,b)=>b[1]-c[1]),i=Math.max(...s.map(([,c])=>c),1),u=l.derived.customers.map(c=>({c,n:c.orders.filter(b=>b.status==="Hoàn hàng").length,m:c.orders.filter(b=>V.includes(b.status)).length})).filter(c=>c.n>=1&&c.m>=2&&(!n.type||J(c.c.type)===n.type)).sort((c,b)=>b.m-c.m).slice(0,12),h=`
    <div class="adm-grid-2">
      <section class="adm-card">
        <div class="adm-card-head"><div><h2>Lý do hủy / hoàn</h2><p class="adm-muted">${_t()}</p></div></div>
        ${s.length?s.map(([c,b])=>mt(c,b,i,`${b} đơn`,c==="Khách không nhận hàng khi giao"?"#e07a2f":"#c62828")).join(""):'<p class="adm-empty">Không có đơn hủy hoặc hoàn trong khoảng thời gian này.</p>'}
      </section>
      <section class="adm-card">
        <div class="adm-card-head"><div><h2>Khách cần lưu ý</h2><p class="adm-muted">Từng hoàn hàng và có từ 2 đơn hủy / hoàn trở lên (toàn bộ thời gian)</p></div></div>
        ${u.length?`<ul class="adm-people adm-people-wide">${u.map(({c,n:b,m})=>`<li><button type="button" class="adm-linkish" data-act="open-customer" data-key="${r(c.key)}">${r(c.name||c.phone)}</button><small>${r(c.phone)} · ${m} đơn hủy / hoàn, ${b} lần hoàn hàng</small></li>`).join("")}</ul>`:'<p class="adm-empty">Chưa có khách nào hủy / hoàn nhiều lần.</p>'}
      </section>
    </div>`;return a+It("failed",{empty:"Không có đơn hủy hoặc hoàn hàng trong khoảng thời gian này.",after:h})}function xe(){const e=l.returnRequests||[],t=l.returnsFilterStatus||"",a={all:e.length,cho_duyet:e.filter(s=>s.status==="cho_duyet").length,da_duyet:e.filter(s=>s.status==="da_duyet").length,da_gui_bu:e.filter(s=>s.status==="da_gui_bu").length,da_hoan_tien:e.filter(s=>s.status==="da_hoan_tien").length,tu_choi:e.filter(s=>s.status==="tu_choi").length},n=t?e.filter(s=>s.status===t):e,o={cho_duyet:{label:"Chờ duyệt",color:"#b45309",bg:"#fef3c7"},da_duyet:{label:"Đã duyệt",color:"#1d4ed8",bg:"#eff6ff"},da_gui_bu:{label:"Đã gửi bù",color:"#15803d",bg:"#f0fdf4"},da_hoan_tien:{label:"Đã hoàn tiền",color:"#0f766e",bg:"#f0fdfa"},tu_choi:{label:"Từ chối",color:"#b91c1c",bg:"#fef2f2"}},d={loi_san_pham:"Lỗi / Vỡ / Thiếu (24h)",doi_y:"Đổi ý sản phẩm (5 ngày)",kich_ung:"Kích ứng da (Hoàn tiền)"};return`
    <div class="adm-card" style="margin-bottom:20px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="adm-btn adm-btn-sm ${t?"adm-btn-ghost":"adm-btn-primary"}" data-act="returns-filter" data-status="">
            Tất cả (${a.all})
          </button>
          <button type="button" class="adm-btn adm-btn-sm ${t==="cho_duyet"?"adm-btn-primary":"adm-btn-ghost"}" data-act="returns-filter" data-status="cho_duyet" style="${a.cho_duyet?"font-weight:700;":""}">
            Chờ duyệt (${a.cho_duyet})
          </button>
          <button type="button" class="adm-btn adm-btn-sm ${t==="da_duyet"?"adm-btn-primary":"adm-btn-ghost"}" data-act="returns-filter" data-status="da_duyet">
            Đã duyệt (${a.da_duyet})
          </button>
          <button type="button" class="adm-btn adm-btn-sm ${t==="da_gui_bu"?"adm-btn-primary":"adm-btn-ghost"}" data-act="returns-filter" data-status="da_gui_bu">
            Đã gửi bù (${a.da_gui_bu})
          </button>
          <button type="button" class="adm-btn adm-btn-sm ${t==="da_hoan_tien"?"adm-btn-primary":"adm-btn-ghost"}" data-act="returns-filter" data-status="da_hoan_tien">
            Đã hoàn tiền (${a.da_hoan_tien})
          </button>
          <button type="button" class="adm-btn adm-btn-sm ${t==="tu_choi"?"adm-btn-primary":"adm-btn-ghost"}" data-act="returns-filter" data-status="tu_choi">
            Từ chối (${a.tu_choi})
          </button>
        </div>
      </div>

      ${n.length?`
        <div style="overflow-x:auto;">
          <table class="adm-table" style="width:100%; border-collapse:collapse;">
            <thead>
              <tr>
                <th style="width:70px;">Mã Y/C</th>
                <th style="width:110px;">Mã đơn</th>
                <th style="width:150px;">Khách hàng</th>
                <th style="width:140px;">Loại yêu cầu</th>
                <th>Lý do & Minh chứng</th>
                <th style="width:150px;">Tài khoản hoàn tiền</th>
                <th style="width:110px;">Trạng thái</th>
                <th style="width:170px; text-align:right;">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${n.map(s=>{const i=o[s.status]||{label:s.status,color:"#4b5563",bg:"#f3f4f6"},u=Array.isArray(s.photos)?s.photos:[];return`
                  <tr>
                    <td><strong>#${s.id}</strong><br><small style="color:#6b7280;">${I(s.created_at)}</small></td>
                    <td><button type="button" class="adm-linkish" data-act="open-order" data-code="${r(s.order_code)}"><b>${r(s.order_code)}</b></button></td>
                    <td>
                      <strong>${r(s.customer_name||"Khách hàng")}</strong><br>
                      <small><a href="tel:${r(s.phone)}">${r(s.phone)}</a></small>
                    </td>
                    <td>
                      <span style="font-size:0.78rem; font-weight:600; padding:2px 6px; border-radius:4px; background:#f1f5f9; color:#334155;">
                        ${d[s.request_type]||s.request_type}
                      </span>
                    </td>
                    <td>
                      <div style="font-size:0.86rem; color:#1f2937; margin-bottom:4px;">${r(s.reason)}</div>
                      ${u.length?`
                        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
                          ${u.map((h,c)=>`
                            <a href="${r(h)}" target="_blank" rel="noopener noreferrer" title="Bấm để xem ảnh phóng to">
                              <img src="${r(h)}" alt="Ảnh minh chứng ${c+1}" style="width:38px; height:38px; object-fit:cover; border-radius:4px; border:1px solid #cbd5e1;">
                            </a>
                          `).join("")}
                        </div>
                      `:""}
                      ${s.staff_note?`<div style="margin-top:4px; font-size:0.8rem; color:#0369a1; background:#f0f9ff; padding:2px 6px; border-radius:4px;">💬 Ghi chú: ${r(s.staff_note)}</div>`:""}
                    </td>
                    <td>
                      ${s.bank_account?`
                        <div style="font-size:0.82rem; line-height:1.4;">
                          <strong>${r(s.bank_name||"")}</strong><br>
                          STK: <code>${r(s.bank_account)}</code><br>
                          Tên: ${r(s.bank_owner||"")}
                        </div>
                      `:'<span style="color:#9ca3af; font-size:0.82rem;">—</span>'}
                    </td>
                    <td>
                      <span style="display:inline-block; font-size:0.78rem; font-weight:700; padding:3px 8px; border-radius:12px; color:${i.color}; background:${i.bg};">
                        ${i.label}
                      </span>
                    </td>
                    <td style="text-align:right;">
                      <div style="display:flex; gap:4px; justify-content:flex-end; flex-wrap:wrap;">
                        ${s.status==="cho_duyet"?`
                          <button type="button" class="adm-btn adm-btn-sm adm-btn-primary" data-act="resolve-return" data-id="${s.id}" data-status="da_duyet" title="Duyệt yêu cầu">
                            ✓ Duyệt
                          </button>
                          <button type="button" class="adm-btn adm-btn-sm adm-btn-ghost" data-act="resolve-return" data-id="${s.id}" data-status="tu_choi" style="color:#dc2626;" title="Từ chối yêu cầu">
                            ✕ Từ chối
                          </button>
                        `:""}
                        ${s.status==="da_duyet"?`
                          ${s.request_type==="loi_san_pham"?`
                            <button type="button" class="adm-btn adm-btn-sm adm-btn-success" data-act="resolve-return" data-id="${s.id}" data-status="da_gui_bu" title="Xác nhận đã gửi hàng bù cho khách">
                              🚚 Đã gửi bù
                            </button>
                          `:""}
                          ${s.request_type==="kich_ung"||s.bank_account?`
                            <button type="button" class="adm-btn adm-btn-sm adm-btn-success" data-act="resolve-return" data-id="${s.id}" data-status="da_hoan_tien" title="Xác nhận đã chuyển khoản hoàn tiền">
                              💰 Đã hoàn tiền
                            </button>
                          `:""}
                          <button type="button" class="adm-btn adm-btn-sm adm-btn-ghost" data-act="resolve-return" data-id="${s.id}" data-status="tu_choi" style="color:#dc2626;" title="Từ chối yêu cầu">
                            ✕ Từ chối
                          </button>
                        `:""}
                        ${s.status==="da_gui_bu"||s.status==="da_hoan_tien"||s.status==="tu_choi"?`
                          <small style="color:#6b7280;">Hoàn tất</small>
                        `:""}
                      </div>
                    </td>
                  </tr>
                `}).join("")}
            </tbody>
          </table>
        </div>
      `:`
        <div class="adm-empty" style="padding:40px 20px; text-align:center;">
          <p style="font-size:1.05rem; color:#6b7280;">Không có yêu cầu đổi trả nào trong mục này.</p>
        </div>
      `}
    </div>
  `}async function Ce(e,t){const a=(l.returnRequests||[]).find(o=>String(o.id)===String(e));if(!a)return;let n="";if(t==="tu_choi"){const o=window.prompt(`Lý do từ chối yêu cầu đổi trả #${e}:`);if(o===null)return;n=o.trim()}else if(t==="da_gui_bu"){const o=window.prompt(`Nhập mã vận đơn / thông tin gửi bù cho yêu cầu #${e}:`);if(o===null)return;n=o.trim()}else if(t==="da_hoan_tien"){const o=window.prompt(`Nhập mã giao dịch chuyển khoản hoàn tiền cho yêu cầu #${e}:`);if(o===null)return;n=o.trim()}else if(!window.confirm(`Xác nhận DUYỆT yêu cầu đổi trả #${e} của đơn ${a.order_code}?`))return;try{const{data:o,error:d}=await q.rpc("staff_resolve_return",{p_request_id:Number(e),p_status:t,p_note:n});if(d){T(d.message||"Lỗi xử lý đổi trả",!0);return}T(`Đã cập nhật yêu cầu đổi trả #${e} thành công! ✓`),await Ct(!1)}catch(o){T(o.message||"Lỗi kết nối máy chủ",!0)}}function ee(e){const t=l.data.orders.find(c=>c.code===e);if(!t)return;const a=l.data.options,n=t.items.length&&t.items.every(c=>Number(l.data.costs[c.id])>0),o=String(t.phone||"").replace(/[^\d+]/g,""),d=V.includes(t.status),s=t.key?l.derived.customerByKey[t.key]:null,i=s?s.orders.filter(c=>c.code!==t.code&&V.includes(c.status)).length:0,u=s?s.orders.filter(c=>c.code!==t.code&&c.status==="Hoàn hàng").length:0,h=a.failReasons||[];ot(`
    <form class="adm-order-form" data-code="${r(t.code)}">
      <p class="adm-muted">${Y(t._date)} · đang ở mục <b>${et[kt(t.status)].label}</b></p>
      <h2>Đơn ${r(t.code)} ${K(t.status,ht[t.status])}</h2>

      ${d?`<p class="adm-note adm-note-bad">${t.status==="Hoàn hàng"?"Đã giao đến nơi nhưng khách không nhận.":"Đơn đã hủy trước khi giao."} Lý do: <b>${r(t.failReason||"chưa ghi")}</b></p>`:`<div class="adm-steps">${gt.slice(0,4).map((c,b)=>`<span class="${gt.indexOf(t.status)>=b?"is-done":""}">${c}</span>`).join("")}</div>`}
      ${i?`<p class="adm-note adm-note-warn">Khách này đã có ${i} đơn hủy / hoàn trước đó${u?` (${u} lần không nhận hàng)`:""}. Nên gọi xác nhận kỹ trước khi giao.</p>`:""}

      <section class="adm-d-section">
        <h3>Khách hàng</h3>
        <p><b>${r(t.name)}</b> · ${r(t.customerType)}${t.org?` – ${r(t.org)}`:""}</p>
        <p><a href="tel:${r(o)}">${r(t.phone)}</a> · <a href="https://zalo.me/${r(o)}" target="_blank" rel="noopener noreferrer">Zalo</a>${t.email?` · <a href="mailto:${r(t.email)}">${r(t.email)}</a>`:""}</p>
        <p>${r([t.address,t.district,t.city].filter(Boolean).join(", "))}</p>
        ${t.account?`<p class="adm-muted">Tài khoản: ${r(t.account)}</p>`:""}
        ${t.note?`<p class="adm-note">Ghi chú của khách: ${r(t.note)}</p>`:""}
        ${(()=>{const c=l.data.leads.filter(b=>b.key&&b.key===t.key&&b._date&&t._date&&b._date<=t._date).sort((b,m)=>m._date-b._date)[0];return c?`<p class="adm-note">Khách tiềm năng từ <b>${r(c.type)}</b>${c.consultant?` · tư vấn: <b>${r(c.consultant)}</b>`:""}${c.closedAt?` · chốt ${I(c.closedAt)}`:""} · <button type="button" class="adm-linkish" data-act="open-lead" data-id="${r(c.id)}">xem</button></p>`:""})()}
        ${t.key?`<button type="button" class="adm-linkish" data-act="open-customer" data-key="${r(t.key)}">Xem lịch sử mua hàng →</button>`:""}
      </section>

      <section class="adm-d-section">
        <h3>Sản phẩm</h3>
        ${t.items.length?`<table class="adm-mini-table">${t.items.map(c=>`<tr><td>${r(c.name)}<small>${r(c.unit)} · ${$(c.price)}</small></td><td>×${c.qty}</td><td class="num">${$(c.line)}</td></tr>`).join("")}</table>`:`<p class="adm-pre">${r(t.products)}</p>`}
        <div class="adm-d-grid">
          <label class="adm-field"><span>Giảm giá (đ)</span><input type="number" name="discount" min="0" step="1000" value="${t.discount}"></label>
          <label class="adm-field"><span>Phí vận chuyển thu khách (đ)</span><input type="number" name="shipping" min="0" step="1000" value="${t.shipping}"></label>
        </div>
        <table class="adm-pl">
          <tr><td>Tạm tính</td><td>${$(t.subtotal)}</td></tr>
          <tr class="adm-pl-total"><td>Khách cần thanh toán</td><td data-total>${$(t.total)}</td></tr>
          ${n?`<tr><td class="adm-muted">Giá vốn ước tính · lãi gộp</td><td class="adm-muted">${$(t.cogs)} · ${$(t.net-t.cogs)}</td></tr>`:""}
        </table>
        ${t.priceNote&&t.priceNote!=="OK"?`<p class="adm-fineprint adm-warn-text">Kiểm tra giá: ${r(t.priceNote)}</p>`:""}
      </section>

      <section class="adm-d-section">
        <h3>Xử lý đơn</h3>
        <div class="adm-d-grid">
          <label class="adm-field"><span>Trạng thái đơn</span><select name="status">${a.statuses.map(c=>`<option ${c===t.status?"selected":""}>${r(c)}</option>`).join("")}</select></label>
          <label class="adm-field"><span>Thanh toán · ${t.pay==="bank"?"Thanh toán ngay (CK)":"COD"}</span><select name="payStatus">${a.payStatuses.map(c=>`<option ${c===t.payStatus?"selected":""}>${r(c)}</option>`).join("")}</select></label>
          <label class="adm-field"><span>Loại khách</span><select name="customerType">${Object.entries(a.customerTypes).map(([c,b])=>`<option value="${c}" ${c===t.typeKey?"selected":""}>${r(b)}</option>`).join("")}</select></label>
          <label class="adm-field adm-fail-field" ${d?"":"hidden"}><span>Lý do hủy / hoàn *</span><select name="failReason"><option value="">— Chọn lý do —</option>${h.map(c=>`<option ${c===t.failReason?"selected":""}>${r(c)}</option>`).join("")}</select></label>
        </div>
        <label class="adm-field"><span>Ghi chú nội bộ</span><textarea name="internalNote" rows="3" placeholder="Đã gọi xác nhận, mã vận đơn, hẹn giao, phí ship hoàn…">${r(t.internalNote)}</textarea></label>
        <p class="adm-error" data-order-error hidden></p>
      </section>

      <div class="adm-d-actions">
        ${t.status==="Mới"?'<button type="button" class="adm-btn adm-btn-ghost" data-act="quick-status" data-status="Đã xác nhận">Xác nhận đơn</button>':""}
        ${t.status==="Đã xác nhận"?'<button type="button" class="adm-btn adm-btn-ghost" data-act="quick-status" data-status="Đang giao">Chuyển sang đang giao</button>':""}
        ${t.status!=="Hoàn tất"&&!d?'<button type="button" class="adm-btn adm-btn-success" data-act="quick-complete-drawer" style="font-weight:700">✓ Đã thu tiền & Hoàn tất</button>':""}
        ${t.status==="Mới"||t.status==="Đã xác nhận"?'<button type="button" class="adm-btn adm-btn-danger" data-act="mark-failed" data-status="Đã hủy">Hủy đơn</button>':""}
        ${t.status==="Đang giao"?'<button type="button" class="adm-btn adm-btn-danger" data-act="mark-failed" data-status="Hoàn hàng" data-reason="Khách không nhận hàng khi giao">Khách không nhận (hoàn hàng)</button>':""}
        <button type="submit" class="adm-btn adm-btn-primary">Lưu thay đổi</button>
      </div>
      ${t.updatedAt?`<p class="adm-fineprint">Cập nhật lần cuối ${Y(t.updatedAt)}</p>`:""}
    </form>`)}function De(e,t,a){e.querySelector('[name="status"]').value=t;const n=e.querySelector(".adm-fail-field");n.hidden=!1;const o=e.querySelector('[name="failReason"]');a&&!o.value&&(o.value=a);const d=e.querySelector("[data-order-error]");d.textContent=o.value?'Kiểm tra lý do rồi bấm "Lưu thay đổi".':'Chọn lý do rồi bấm "Lưu thay đổi".',d.hidden=!1,o.focus()}function Le(e){switch(e){case"Mới":return"cho_xac_nhan";case"Đã xác nhận":return"da_xac_nhan";case"Đang giao":return"shop_dang_giao";case"Hoàn tất":return"giao_thanh_cong";case"Đã hủy":return"da_huy";case"Hoàn hàng":return"dang_hoan";default:return"da_xac_nhan"}}function At(e){switch(e){case"cho_xac_nhan":case"khong_lien_lac":return"Mới";case"da_xac_nhan":case"dang_dong_goi":case"cho_giao":return"Đã xác nhận";case"shop_dang_giao":case"da_gui_van_chuyen":case"dang_giao_grab":case"giao_that_bai":return"Đang giao";case"giao_thanh_cong":return"Hoàn tất";case"da_huy":return"Đã hủy";case"dang_hoan":case"da_hoan":return"Hoàn hàng";default:return"Mới"}}async function Ht(e,t,a={}){let n=e.sbId;if(!n&&e.code)try{const{data:s}=await q.from("orders").select("id, order_status").eq("code",e.code).maybeSingle();s&&s.id&&(n=s.id,e.sbId=s.id,s.order_status&&(e.order_status=s.order_status))}catch{}if(!n)return;const o=a.order_status||Le(t);let d=!1;try{const{data:s,error:i}=await q.rpc("staff_transition",{p_order_id:Number(n),p_to:o,p_data:{reason:a.failReason||a.reason||"",...a}});i?console.warn("staff_transition rpc warning:",i):d=!0}catch(s){console.warn("staff_transition exception:",s)}if(!d){const s={order_status:o,status:t,updated_at:new Date().toISOString()};a.payStatus&&(s.pay_status=a.payStatus),o==="da_xac_nhan"&&(s.confirmed_at=new Date().toISOString()),o==="giao_thanh_cong"&&(!a.payStatus||a.payStatus==="Chưa thanh toán")&&(s.pay_status="Đã thanh toán"),a.failReason&&(s.fail_reason=a.failReason);const{error:i}=await q.from("orders").update(s).eq("id",Number(n));if(i)throw console.error("Lỗi direct update orders:",i),new Error(i.message||"Lỗi cập nhật đơn hàng trên Supabase")}e.order_status=o,e.status=t}async function Ft(e,t={}){const a=e.dataset.code,n=l.data.orders.find(h=>h.code===a),o=new FormData(e),d={status:o.get("status"),payStatus:o.get("payStatus"),customerType:o.get("customerType"),shipping:Math.max(0,Math.round(Number(o.get("shipping"))||0)),discount:Math.max(0,Math.round(Number(o.get("discount"))||0)),internalNote:String(o.get("internalNote")||""),failReason:String(o.get("failReason")||""),...t},s=e.querySelector("[data-order-error]");if(V.includes(d.status)&&!d.failReason){e.querySelector(".adm-fail-field").hidden=!1,s.textContent=`Chọn lý do trước khi chuyển đơn sang "${d.status}".`,s.hidden=!1,e.querySelector('[name="failReason"]').focus();return}V.includes(d.status)||(d.failReason=""),t.status==="Hoàn tất"&&n.pay==="cod"&&d.payStatus==="Chưa thanh toán"&&(d.payStatus="Đã thanh toán");const i=kt(n.status),u=e.querySelectorAll("button");u.forEach(h=>{h.disabled=!0});try{n.sbId&&await Ht(n,d.status,{payStatus:d.payStatus,failReason:d.failReason}),await A("admin.updateOrder",{code:a,fields:d}).catch(()=>{}),Object.assign(n,{status:d.status,payStatus:d.payStatus,shipping:d.shipping,discount:d.discount,internalNote:d.internalNote,failReason:d.failReason,customerType:l.data.options.customerTypes[d.customerType]||n.customerType,updatedAt:new Date().toISOString()}),G(),x(),ee(a);const h=kt(d.status);T(h!==i?`Đã lưu · đơn ${a} chuyển sang mục ${et[h].label}`:`Đã lưu đơn ${a}`)}catch(h){u.forEach(c=>{c.disabled=!1}),h.auth||T(h.message,!0)}}async function Vt(e){const t=l.data.orders.find(o=>o.code===e);if(!t)return;const a=t.status,n=t.payStatus;t.status="Hoàn tất",t.payStatus="Đã thanh toán",t.failReason="",t.updatedAt=new Date().toISOString(),G(),x(),z(),T(`✓ Đã thu tiền & hoàn tất đơn ${e}! Doanh thu +${$(t.net)} đã được ghi nhận.`);try{t.sbId&&await Ht(t,"Hoàn tất",{payStatus:"Đã thanh toán"}),await A("admin.updateOrder",{code:e,fields:{status:"Hoàn tất",payStatus:"Đã thanh toán",customerType:t.typeKey,shipping:t.shipping||0,discount:t.discount||0,internalNote:t.internalNote||"",failReason:""}}).catch(()=>{})}catch(o){t.status=a,t.payStatus=n,G(),x(),T(`Lỗi khi cập nhật đơn: ${o.message}`,!0)}}async function Ee(e,t){const a=l.data.orders.find(o=>o.code===e);if(!a)return;const n=a.status;a.status=t,a.updatedAt=new Date().toISOString(),G(),x(),T(`Đã cập nhật đơn ${e} sang "${t}"`);try{a.sbId&&await Ht(a,t),await A("admin.updateOrder",{code:e,fields:{status:t,payStatus:a.payStatus,customerType:a.typeKey,shipping:a.shipping||0,discount:a.discount||0,internalNote:a.internalNote||"",failReason:""}}).catch(()=>{})}catch(o){a.status=n,G(),x(),T(`Lỗi khi cập nhật trạng thái: ${o.message}`,!0)}}function Ne(e){const t=wt(e),a=["Mã đơn","Thời gian","Trạng thái","Lý do hủy / hoàn","Họ tên","Điện thoại","Email","Loại khách","Cơ sở / Mã TVV","Tỉnh/TP","Địa chỉ","Hình thức TT","Trạng thái TT","Tạm tính","Giảm giá","Phí vận chuyển","Tổng thanh toán","Sản phẩm","Ghi chú nội bộ"],n=t.map(i=>[i.code,Y(i._date),i.status,i.failReason,i.name,i.phone,i.email,i.customerType,i.org,i.city,[i.address,i.district].filter(Boolean).join(", "),i.pay==="bank"?"Thanh toán ngay":"COD",i.payStatus,i.subtotal,i.discount,i.shipping,i.total,i.products,i.internalNote]),o=[a,...n].map(i=>i.map(u=>{let h=String(u??"");return/^[=+\-@]/.test(h)&&(h=`'${h}`),`"${h.replace(/"/g,'""')}"`}).join(",")).join(`\r
`),d=new Blob([`\uFEFF${o}`],{type:"text/csv;charset=utf-8"}),s=document.createElement("a");s.href=URL.createObjectURL(d),s.download=`bevibe-${{processing:"don-dang-xu-ly",success:"don-thanh-cong",failed:"don-huy-hoan"}[e]}-${st(new Date)}.csv`,document.body.appendChild(s),s.click(),setTimeout(()=>{URL.revokeObjectURL(s.href),s.remove()},500)}const at=2;function Me(){const e=l.filters.customers,t=e.mode||"directory",a=l.derived.customers.length,n=l.derived.customers.filter(y=>y.doneCount>=at||y.orders.length>=at).length,o=l.data.orders.filter(y=>y.status==="Hoàn tất").length,d=`<div class="adm-mode-switch" role="tablist">
      <button type="button" role="tab" class="${t==="directory"||t==="list"?"is-active":""}" aria-selected="${t==="directory"||t==="list"}" data-act="customer-mode" data-mode="directory">Danh bạ khách hàng (${a})</button>
      <button type="button" role="tab" class="${t==="success"?"is-active":""}" aria-selected="${t==="success"}" data-act="customer-mode" data-mode="success">Đơn mua thành công (${o})</button>
      <button type="button" role="tab" class="${t==="loyal"?"is-active":""}" aria-selected="${t==="loyal"}" data-act="customer-mode" data-mode="loyal">Khách thân thiết (${n})</button>
    </div>`;if(t==="success")return It("success",{before:d,purchase:!0,note:`khách mua từ ${at} lần trở lên được tổng hợp ở "Khách thân thiết"`,empty:'Chưa có đơn hàng nào hoàn tất trong kỳ. Khi bạn bấm "✓ Thu tiền & Hoàn tất" ở mục Đơn hàng đang xử lý, đơn sẽ xuất hiện tại đây và doanh thu được ghi nhận.'});if(t==="loyal"){const y=Z(),w=e.q.trim().toLowerCase(),p=l.derived.customers.filter(v=>(v.doneCount>=at||v.orders.length>=at)&&v.orders.some(D=>U(D._date,y))),S={};bt.forEach(v=>{S[v.key]={count:p.filter(D=>!v.key||J(D.type)===v.key).length}});const _=p.filter(v=>!e.type||J(v.type)===e.type),N=_.filter(v=>!w||[v.name,v.phone,v.email,v.org,v.city,v.address].some(D=>String(D||"").toLowerCase().includes(w))).sort((v,D)=>D.doneCount-v.doneCount||D.orders.length-v.orders.length||D.revenue-v.revenue),R=Math.min(e.page,Math.max(1,Math.ceil(N.length/j))),yt=N.slice((R-1)*j,R*j),ut=l.derived.customers.filter(v=>v.doneCount>0&&v.orders.some(D=>U(D._date,y))&&(!e.type||J(v.type)===e.type)).length,Dt=v=>{const D={};return v.orders.forEach(F=>{F.items&&F.items.length?F.items.forEach(W=>{D[W.name]=(D[W.name]||0)+W.qty}):F.products&&(D[F.products]=(D[F.products]||0)+1)}),Object.entries(D).sort((F,W)=>W[1]-F[1]).slice(0,3)};return`
      ${d}
      ${Kt("customers",e.type,S)}
      <section class="adm-card adm-card-tabbed">
        <div class="adm-tab-summary">
          ${M("Khách thân thiết",_.length)}
          ${M("Trên tổng khách có đơn",Q(_.length,ut||_.length))}
          ${M("Tổng chi tiêu",$(_.reduce((v,D)=>v+D.revenue,0)))}
          ${M("Số lần đặt trung bình",_.length?(_.reduce((v,D)=>v+D.orders.length,0)/_.length).toFixed(1).replace(".",","):"0")}
        </div>
        <div class="adm-toolbar" data-scope="customers">
          <input type="search" data-filter="q" value="${r(e.q)}" placeholder="Tìm tên, SĐT, email, cơ sở…" aria-label="Tìm khách thân thiết">
        </div>
        <p class="adm-muted adm-result-meta">${N.length} khách hàng có từ ${at} đơn trở lên · xếp theo số đơn đặt</p>
        ${yt.length?`
        <div class="adm-table-wrap"><table class="adm-table">
          <thead><tr><th>Khách hàng</th><th>Loại khách</th><th class="num">Số đơn</th><th class="num">Tổng chi tiêu</th><th>Sản phẩm hay đặt</th><th>Lần đầu · gần nhất</th></tr></thead>
          <tbody>${yt.map(v=>{const D=v.firstOrder?I(v.firstOrder):"—",F=v.lastDate?I(v.lastDate):"—";return`
            <tr data-act="open-customer" data-key="${r(v.key)}" tabindex="0">
              <td><span class="adm-cell-main">${r(v.name||"(chưa có tên)")}</span><small>${r(v.phone)}${v.email?` · ${r(v.email)}`:""}</small></td>
              <td>${r(v.type)}${v.org?`<small>${r(v.org)}</small>`:""}</td>
              <td class="num"><b>${v.orders.length}</b><small>đơn (${v.doneCount} xong)</small></td>
              <td class="num"><b>${$(v.revenue||v.ordered)}</b></td>
              <td class="adm-products-cell">${Dt(v).map(([W,Lt])=>`<span>${r(W)} <b>×${Lt}</b></span>`).join("")}</td>
              <td>${D}<small>gần nhất ${F}</small></td>
            </tr>`}).join("")}</tbody>
        </table></div>${ft(N.length,R,"customers")}`:`<p class="adm-empty">Chưa có khách nào đặt từ ${at} đơn trở lên trong khoảng thời gian này.</p>`}
      </section>`}const s=e.q.trim().toLowerCase(),i=l.derived.customers,u={};bt.forEach(y=>{u[y.key]={count:i.filter(w=>!y.key||J(w.type)===y.key).length}});const h=i.filter(y=>!e.type||J(y.type)===e.type),c=h.filter(y=>!s||[y.name,y.phone,y.email,y.org,y.city,y.address].some(w=>String(w||"").toLowerCase().includes(s))).sort((y,w)=>(w.lastDate?w.lastDate.getTime():0)-(y.lastDate?y.lastDate.getTime():0)),b=Math.min(e.page,Math.max(1,Math.ceil(c.length/j))),m=c.slice((b-1)*j,b*j),C=h.reduce((y,w)=>y+w.ordered,0),O=h.reduce((y,w)=>y+w.revenue,0),E=h.filter(y=>y.doneCount>0).length,H=h.filter(y=>y.orders.some(w=>w.status!=="Hoàn tất"&&!V.includes(w.status))).length;return`
    ${d}
    ${Kt("customers",e.type,u)}
    <section class="adm-card adm-card-tabbed">
      <div class="adm-tab-summary">
        ${M("Tổng khách hàng",h.length)}
        ${M("Khách đã mua xong",E)}
        ${M("Đang có đơn xử lý",H,H?"adm-warn-text":"")}
        ${M("Tổng tiền đã đặt",$(C))}
        ${M("Doanh thu thực thu",$(O),"adm-good-text")}
      </div>
      <div class="adm-toolbar" data-scope="customers">
        <input type="search" data-filter="q" value="${r(e.q)}" placeholder="Tìm tên, SĐT, email, địa chỉ, cơ sở…" aria-label="Tìm khách hàng">
      </div>
      <p class="adm-muted adm-result-meta">${c.length} khách hàng trong danh bạ · hiển thị người mới tương tác gần nhất trước</p>
      ${m.length?`
      <div class="adm-table-wrap"><table class="adm-table">
        <thead><tr><th>Khách hàng</th><th>Địa chỉ / Tỉnh thành</th><th>Phân loại</th><th class="num">Số đơn</th><th class="num">Tổng tiền đặt</th><th>Đơn gần nhất</th><th>Thao tác</th></tr></thead>
        <tbody>${m.map(y=>{const w=String(y.phone||"").replace(/[^\d+]/g,""),p=y.city||y.address||"—";return`
          <tr data-act="open-customer" data-key="${r(y.key)}" tabindex="0">
            <td>
              <span class="adm-cell-main">${r(y.name||"(chưa có tên)")}</span>
              <small>${y.phone?`<a href="tel:${r(w)}" onclick="event.stopPropagation()">${r(y.phone)}</a> · <a href="https://zalo.me/${r(w)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">Zalo</a>`:"Chưa có SĐT"}${y.email?` · ${r(y.email)}`:""}</small>
            </td>
            <td><span class="adm-cell-main">${r(p)}</span>${y.address&&y.city&&y.address!==y.city?`<small>${r(y.address)}</small>`:""}</td>
            <td>${r(y.type)}${y.org?`<small>${r(y.org)}</small>`:""}</td>
            <td class="num"><b>${y.orders.length}</b><small>đơn (${y.doneCount} xong)</small></td>
            <td class="num"><b>${$(y.ordered)}</b>${y.revenue>0?`<small>Đã thu: ${$(y.revenue)}</small>`:""}</td>
            <td>${y.lastDate?I(y.lastDate):"—"}<br>${K(y.latestStatus,ht[y.latestStatus])}</td>
            <td onclick="event.stopPropagation()"><button type="button" class="adm-btn adm-btn-ghost adm-btn-xs" data-act="open-customer" data-key="${r(y.key)}">Chi tiết →</button></td>
          </tr>`}).join("")}</tbody>
      </table></div>${ft(c.length,b,"customers")}`:'<p class="adm-empty">Chưa có khách hàng nào trong hệ thống.</p>'}
    </section>`}function Oe(e){const t=l.derived.customerByKey[e];if(!t)return;const a=String(t.phone||"").replace(/[^\d+]/g,"");ot(`
    <h2>${r(t.name||"(chưa có tên)")}</h2>
    <p>${r(t.type)}${t.org?` – ${r(t.org)}`:""}</p>
    <p>${t.phone?`<a href="tel:${r(a)}">${r(t.phone)}</a> · <a href="https://zalo.me/${r(a)}" target="_blank" rel="noopener noreferrer">Zalo</a>`:""}${t.email?` · <a href="mailto:${r(t.email)}">${r(t.email)}</a>`:""}</p>
    <div class="adm-kpis adm-kpis-3 adm-kpis-compact">
      ${P("Đơn hợp lệ",t.validCount)}
      ${P("Doanh thu",$(t.revenue))}
      ${P("Mua lần đầu",t.firstOrder?I(t.firstOrder):"—")}
    </div>
    <section class="adm-d-section">
      <h3>Đơn hàng (${t.orders.length})</h3>
      ${t.orders.length?`<table class="adm-mini-table">${t.orders.map(n=>`<tr class="adm-click" data-act="open-order" data-code="${r(n.code)}"><td><b>${r(n.code)}</b><small>${Y(n._date)}</small></td><td>${K(n.status,ht[n.status])}</td><td class="num">${$(n.total)}</td></tr>`).join("")}</table>`:'<p class="adm-muted">Chưa có đơn hàng.</p>'}
    </section>
    <section class="adm-d-section">
      <h3>Liên hệ / yêu cầu (${t.leads.length})</h3>
      ${t.leads.length?t.leads.map(n=>`<div class="adm-lead-mini adm-click" data-act="open-lead" data-id="${r(n.id)}"><b>${r(n.type)}</b> ${K(n.status,Xt[n.status])}<small>${Y(n._date)}${n.interest?` · ${r(n.interest)}`:""}</small></div>`).join(""):'<p class="adm-muted">Không có.</p>'}
    </section>`)}const ae=["Gọi điện","Zalo","Facebook / Instagram","TikTok","Khách giới thiệu","Hội chợ / sự kiện","Khách đến trực tiếp","Tư vấn viên giới thiệu","Khác"];function Ke(e){return String(e.type||"").indexOf("Nhập tay")===0}function Pe(){const e=l.data.options.leadSources||ae,t=l.data.options.leadStatuses;ot(`
    <form class="adm-lead-add-form" autocomplete="off">
      <h2>Thêm khách tiềm năng</h2>
      <p class="adm-muted">Khách liên hệ qua điện thoại, Zalo, Facebook, được giới thiệu, gặp ở sự kiện…</p>
      <section class="adm-d-section">
        <div class="adm-d-grid">
          <label class="adm-field"><span>Họ tên *</span><input name="name" maxlength="80" required></label>
          <label class="adm-field"><span>Số điện thoại</span><input name="phone" inputmode="tel" maxlength="20" placeholder="VD: 0912 345 678"></label>
          <label class="adm-field"><span>Email</span><input name="email" type="email" maxlength="120"></label>
          <label class="adm-field"><span>Spa / Clinic / Công ty</span><input name="org" maxlength="160"></label>
          <label class="adm-field"><span>Nguồn khách</span><select name="source">${e.map(a=>`<option>${r(a)}</option>`).join("")}</select></label>
          <label class="adm-field"><span>Trạng thái</span><select name="status">${t.map((a,n)=>`<option ${n===0?"selected":""}>${r(a)}</option>`).join("")}</select></label>
        </div>
        <label class="adm-field"><span>Quan tâm</span><input name="interest" maxlength="300" placeholder="VD: Báo giá sỉ Dr.BARGO, nhập hàng cho spa, gia công OEM…"></label>
        <label class="adm-field"><span>Nội dung khách hỏi</span><textarea name="note" rows="3" maxlength="2000"></textarea></label>
        <label class="adm-field"><span>Ghi chú nội bộ</span><textarea name="internalNote" rows="2" maxlength="1000" placeholder="Hẹn gọi lại, đã gửi báo giá…"></textarea></label>
        <div class="adm-d-grid">
          <label class="adm-field"><span>Người tư vấn</span><input name="consultant" maxlength="80" placeholder="Tên tư vấn viên phụ trách" value="${r(Tt(localStorage,"bevibe_admin_consultant",""))}"></label>
          <label class="adm-field adm-check"><input type="checkbox" name="converted"><span>Đã chốt, chờ khách đặt đơn trên web</span></label>
        </div>
        <p class="adm-note adm-note-warn" data-dup hidden></p>
        <p class="adm-error" data-lead-error hidden></p>
      </section>
      <div class="adm-d-actions"><button type="submit" class="adm-btn adm-btn-primary">Lưu khách tiềm năng</button></div>
    </form>`),setTimeout(()=>{const a=f('.adm-lead-add-form [name="name"]');a&&a.focus()},50)}function qe(e,t){const a=Ot(e,t);return a?l.derived.customerByKey[a]:null}async function Be(e){const t=new FormData(e),a=Object.fromEntries(["name","phone","email","org","source","status","interest","note","internalNote","consultant"].map(c=>[c,String(t.get(c)||"").trim()]));t.get("converted")==="on"&&(a.status=X),dt(localStorage,"bevibe_admin_consultant",a.consultant||null);const n=e.querySelector("[data-lead-error]"),o=c=>{n.textContent=c,n.hidden=!1};n.hidden=!0;const d=a.phone.replace(/[\s.\-()]/g,""),s=/^\+?84\d{9,10}$/.test(d)?`0${d.replace(/^\+?84/,"")}`:d;if(!a.name)return o("Vui lòng nhập họ tên khách.");if(!s&&!a.email)return o("Vui lòng nhập số điện thoại hoặc email.");if(s&&!/^(\+?84|0)\d{9,10}$/.test(s))return o("Số điện thoại chưa đúng định dạng.");if(a.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email))return o("Email chưa đúng định dạng.");const i=e.querySelector("[data-dup]"),u=qe(s,a.email);if(u&&i.hidden){const c=u.orders.filter(b=>b.status==="Hoàn tất").length;i.innerHTML=`Số / email này đã có trong hệ thống: <b>${r(u.name||u.phone||u.email)}</b>
      (${u.orders.length} đơn${c?`, ${c} đơn hoàn tất`:""}, ${u.leads.length} lần liên hệ).
      <button type="button" class="adm-linkish" data-act="open-customer" data-key="${r(u.key)}">Xem hồ sơ</button> · bấm <b>Lưu</b> lần nữa để vẫn thêm lần liên hệ mới.`,i.hidden=!1;return}const h=e.querySelector('button[type="submit"]');h.disabled=!0;try{const c=await A("admin.addLead",{lead:{...a,phone:s}});l.data.leads.push({time:c.time||new Date().toISOString(),id:c.id,status:a.status,type:c.type||`Nhập tay – ${a.source}`,name:a.name,phone:c.phone||s,email:a.email,org:a.org,interest:a.interest,note:a.note,internalNote:a.internalNote,consultant:a.consultant,closedAt:a.status===X?new Date().toISOString():""}),G(),l.filters.leads.page=1;const b=l.data.leads.find(C=>C.id===c.id),m=b&&b.converted;!m&&!U(new Date,Z())&&(l.period.key="30d",f("#admPeriod").value="30d"),z(),x(),T(m?`${a.name} đã từng đặt đơn: yêu cầu được đưa vào mục Đơn hàng`:`Đã thêm khách tiềm năng ${a.name}`)}catch(c){h.disabled=!1,c.auth||o(c.message)}}function Ie(){const e=l.filters.leads,t=Z(),a=e.q.trim().toLowerCase(),n=l.data.leads.filter(i=>U(i._date,t)&&!i.converted&&(!e.status||i.status===e.status)&&(!e.source||e.source==="manual"===Ke(i))&&(!a||[i.name,i.phone,i.email,i.org,i.type,i.interest,i.note].some(u=>String(u||"").toLowerCase().includes(a)))),o=Math.min(e.page,Math.max(1,Math.ceil(n.length/j))),d=n.slice((o-1)*j,o*j),s=l.data.options.leadStatuses;return`
    <p class="adm-muted adm-mode-hint adm-mode-hint-top">Người chưa đặt đơn. Tư vấn chốt được (Zalo, điện thoại…) thì tích <b>Chuyển đổi</b> và hướng dẫn khách đặt trên website. Khi khách đặt đơn với cùng số điện thoại / email, khách tự rời khỏi đây và đơn vào mục Đơn hàng.</p>
    ${(()=>{const i=l.data.leads.filter(u=>!u.converted&&u.status===X);return i.length?`<div class="adm-alerts"><button type="button" class="adm-alert" data-act="filter-leads-waiting"><b>${i.length}</b> khách đã chốt, đang chờ đặt đơn trên web</button></div>`:""})()}
    <section class="adm-card">
      <div class="adm-toolbar" data-scope="leads">
        <input type="search" data-filter="q" value="${r(e.q)}" placeholder="Tìm tên, SĐT, công ty, nội dung…" aria-label="Tìm khách tiềm năng">
        ${nt("status",e.status,s.map(i=>[i,i]),"Mọi trạng thái")}
        ${nt("source",e.source,[["web","Từ website"],["manual","Nhập tay"]],"Mọi nguồn")}
        <button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-act="add-lead">+ Thêm khách tiềm năng</button>
      </div>
      <p class="adm-muted adm-result-meta">${n.length} yêu cầu ·${s.map(i=>`${i}: ${n.filter(u=>u.status===i).length}`).join(" · ")}</p>
      ${d.length?`
      <div class="adm-table-wrap"><table class="adm-table">
        <thead><tr><th>Thời gian</th><th>Loại yêu cầu</th><th>Khách</th><th>Cơ sở / quan tâm</th><th>Người tư vấn</th><th>Chuyển đổi</th><th>Trạng thái</th></tr></thead>
        <tbody>${d.map(i=>`
          <tr data-act="open-lead" data-id="${r(i.id)}" tabindex="0">
            <td>${Y(i._date)}</td>
            <td>${r(i.type)}${i.fromBuyer?"<small>Khách cũ gửi yêu cầu mới</small>":""}</td>
            <td><span class="adm-cell-main">${r(i.name)}</span><small>${r(i.phone)}${i.email?` · ${r(i.email)}`:""}</small></td>
            <td>${r(i.org)}<small>${r(i.interest)}</small></td>
            <td>${r(i.consultant||"—")}</td>
            <td><label class="adm-convert" title="Đã chốt trên Zalo / điện thoại, chờ khách đặt đơn trên web"><input type="checkbox" data-act="lead-convert" data-id="${r(i.id)}" ${i.status===X?"checked":""}><span>${i.status===X?`Chờ đặt đơn${i.closedAt?`<small>chốt ${I(i.closedAt)}</small>`:""}`:"Chuyển đổi"}</span></label></td>
            <td><select class="adm-inline-select adm-chip-${Xt[i.status]||"muted"}" data-act="lead-status" data-id="${r(i.id)}" aria-label="Trạng thái">${s.map(u=>`<option ${u===i.status?"selected":""}>${r(u)}</option>`).join("")}</select></td>
          </tr>`).join("")}</tbody>
      </table></div>${ft(n.length,o,"leads")}`:'<p class="adm-empty">Chưa có khách tiềm năng trong khoảng thời gian này.</p>'}
    </section>`}function Pt(e){const t=l.data.leads.find(n=>n.id===e);if(!t)return;const a=String(t.phone||"").replace(/[^\d+]/g,"");ot(`
    <form class="adm-lead-form" data-id="${r(t.id)}">
      <p class="adm-muted">${Y(t._date)} · ${r(t.id)}</p>
      <h2>${r(t.name||"(chưa có tên)")}</h2>
      <p>${r(t.type)}</p>
      <section class="adm-d-section">
        <p>${t.phone?`<a href="tel:${r(a)}">${r(t.phone)}</a> · <a href="https://zalo.me/${r(a)}" target="_blank" rel="noopener noreferrer">Zalo</a>`:""}${t.email?` · <a href="mailto:${r(t.email)}">${r(t.email)}</a>`:""}</p>
        ${t.org?`<p><b>Cơ sở / công ty:</b> ${r(t.org)}</p>`:""}
        ${t.interest?`<p><b>Quan tâm:</b> ${r(t.interest)}</p>`:""}
        ${t.note?`<p class="adm-pre">${r(t.note)}</p>`:""}
      </section>
      ${t.converted?`
      <section class="adm-d-section">
        <h3>${t.fromBuyer?"Khách cũ gửi yêu cầu mới":"Đã chuyển thành khách đặt đơn"}</h3>
        <p class="adm-muted">Cùng số điện thoại / email với ${t.orders.length} đơn trên website. Đơn được xử lý ở mục Đơn hàng.</p>
        <table class="adm-mini-table">${t.orders.slice(0,5).map(n=>`<tr class="adm-click" data-act="open-order" data-code="${r(n.code)}"><td><b>${r(n.code)}</b><small>${Y(n._date)}</small></td><td>${K(n.status,ht[n.status])}</td><td class="num">${$(n.total)}</td></tr>`).join("")}</table>
        <button type="button" class="adm-linkish" data-act="open-customer" data-key="${r(t.key)}">Xem hồ sơ khách →</button>
      </section>`:""}
      <section class="adm-d-section">
        <div class="adm-d-grid">
          <label class="adm-field"><span>Trạng thái</span><select name="status">${l.data.options.leadStatuses.map(n=>`<option ${n===t.status?"selected":""}>${r(n)}</option>`).join("")}</select></label>
          <label class="adm-field"><span>Người tư vấn</span><input name="consultant" maxlength="80" value="${r(t.consultant||"")}"></label>
        </div>
        ${t.status===X?`<p class="adm-note adm-note-warn">Đã chốt${t.closedAt?` ngày ${I(t.closedAt)}`:""}, đang chờ khách đặt đơn trên website. Nhắc khách dùng đúng số ${r(t.phone||t.email)} khi đặt để hệ thống nhận ra.</p>`:""}
        <label class="adm-field"><span>Ghi chú nội bộ</span><textarea name="internalNote" rows="4" placeholder="Nội dung đã tư vấn, hẹn gọi lại…">${r(t.internalNote)}</textarea></label>
      </section>
      <div class="adm-d-actions"><button type="submit" class="adm-btn adm-btn-primary">Lưu</button></div>
    </form>`)}async function Mt(e,t,a){const n=l.data.leads.find(d=>d.id===e),o={status:n.status,internalNote:n.internalNote,consultant:n.consultant,closedAt:n.closedAt};Object.assign(n,t),t.status===X&&o.status!==X?n.closedAt=new Date().toISOString():t.status&&t.status!==X&&t.status!=="Đã mua"&&(n.closedAt=""),G();try{n.sbId&&le(n.sbId,{status:t.status}).catch(()=>{}),await A("admin.updateLead",{id:e,fields:t}),T("Đã lưu khách tiềm năng"),x(),a&&Pt(e)}catch(d){Object.assign(n,o),G(),x(),d.auth||T(d.message,!0)}}function Rt(){const e=l.data.customBrands||[];return[...it.map(t=>({id:t.id,name:t.name,builtin:!0,visible:!0,lines:t.lines||[],image:t.coverImage})),...e.filter(t=>!it.some(a=>a.id===t.id)).map(t=>({...t,builtin:!1,lines:[]}))]}function ne(e){const t=Rt().find(a=>a.id===e);return t?t.name:e}function He(e,t=1400){return new Promise((a,n)=>{if(!/^image\/(jpeg|png|webp)$/.test(e.type)){n(new Error("Chỉ nhận ảnh JPG, PNG hoặc WEBP."));return}const o=new FileReader;o.onerror=()=>n(new Error("Không đọc được ảnh.")),o.onload=()=>{const d=new Image;d.onerror=()=>n(new Error("Ảnh bị lỗi, hãy thử ảnh khác.")),d.onload=()=>{const s=Math.min(1,t/Math.max(d.width,d.height)),i=document.createElement("canvas");i.width=Math.round(d.width*s),i.height=Math.round(d.height*s);const u=i.getContext("2d");u.fillStyle="#ffffff",u.fillRect(0,0,i.width,i.height),u.drawImage(d,0,0,i.width,i.height),a(i.toDataURL("image/jpeg",.86))},d.src=o.result},o.readAsDataURL(e)})}function se(e){return e.length?e.map((t,a)=>`<figure class="adm-img-item ${a===0?"is-main":""}">
        <img src="${r(t)}" alt="">
        ${a===0?'<span class="adm-img-main">Ảnh chính</span>':`<button type="button" class="adm-img-btn" data-act="img-main" data-i="${a}" title="Đặt làm ảnh chính">★</button>`}
        <button type="button" class="adm-img-btn adm-img-del" data-act="img-del" data-i="${a}" aria-label="Xóa ảnh" title="Xóa ảnh">×</button>
      </figure>`).join(""):'<p class="adm-muted">Chưa có ảnh. Ảnh đầu tiên là ảnh chính hiện trên thẻ sản phẩm.</p>'}let B=[];function vt(){const e=f("#admDrawerBody [data-images]");e&&(e.innerHTML=se(B))}async function Re(e,t){for(const a of e){t.textContent=`Đang tải ảnh ${a.name}…`,t.hidden=!1;try{const n=await He(a),o=await A("admin.uploadImage",{name:a.name.replace(/\.[^.]+$/,""),dataUrl:n});B.push(o.url),vt()}catch(n){n.auth||T(n.message,!0)}}t.hidden=!0}function ie(e){return`
    <div class="adm-field">
      <span>${e}</span>
      <div class="adm-img-grid" data-images>${se(B)}</div>
      <div class="adm-img-add">
        <label class="adm-btn adm-btn-ghost adm-btn-sm adm-file-btn">Tải ảnh lên<input type="file" accept="image/jpeg,image/png,image/webp" multiple data-upload hidden></label>
        <input type="url" data-img-url placeholder="hoặc dán link ảnh (https://…)">
        <button type="button" class="adm-btn adm-btn-ghost adm-btn-sm" data-act="img-add-url">Thêm link</button>
      </div>
      <small data-upload-status hidden></small>
    </div>`}function Gt(e,t){const a=e?(l.data.customProducts||[]).find(i=>i.id===e):null,n=e?(l.pricing||[]).find(i=>i.id===e)||{}:{};B=a?[a.image,...a.gallery||[]].filter(Boolean):[];const o=Rt(),d=a&&a.brandId||t||o[0].id,s=(it.find(i=>i.id===d)||{}).lines||[];ot(`
    <form class="adm-product-form" data-id="${r(e||"")}" autocomplete="off">
      <h2>${a?"Sửa sản phẩm":"Thêm sản phẩm mới"}</h2>
      <p class="adm-muted">${a?r(a.id):"Sản phẩm sẽ hiện trên website (danh mục, tìm kiếm, trang chi tiết) sau khi lưu."}</p>
      <section class="adm-d-section">
        <h3>Thông tin chính</h3>
        <label class="adm-field"><span>Tên sản phẩm *</span><input name="name" maxlength="160" required value="${r(a?a.name:"")}" placeholder="VD: Dr.BARGO Cleansing Oil"></label>
        <div class="adm-d-grid">
          <label class="adm-field"><span>Thương hiệu *</span><select name="brandId" data-brand-select>${o.map(i=>`<option value="${r(i.id)}" ${i.id===d?"selected":""}>${r(i.name)}</option>`).join("")}</select></label>
          <label class="adm-field"><span>Dòng sản phẩm</span><select name="line" data-line-select><option value="">— Không thuộc dòng nào —</option>${s.map(i=>`<option value="${r(i.id)}" ${a&&a.line===i.id?"selected":""}>${r(i.nameVi)}</option>`).join("")}</select></label>
          <label class="adm-field"><span>Danh mục</span><select name="category">${ue.map(i=>`<option value="${i.id}" ${(a?a.category:"moisturizer")===i.id?"selected":""}>${r(i.vi)}</option>`).join("")}</select></label>
          <label class="adm-field"><span>Quy cách</span><input name="spec" maxlength="80" value="${r(a?a.spec:"")}" placeholder="VD: Chai 150ml"></label>
        </div>
        <label class="adm-field"><span>Mô tả ngắn (hiện trên thẻ sản phẩm)</span><input name="tag" maxlength="200" value="${r(a?a.tag:"")}" placeholder="VD: Dầu tẩy trang dịu nhẹ cho da nhạy cảm"></label>
        <label class="adm-field"><span>Tên tiếng Hàn (không bắt buộc)</span><input name="nameKo" maxlength="160" value="${r(a?a.nameKo:"")}"></label>
      </section>
      <section class="adm-d-section">
        <h3>Ảnh sản phẩm *</h3>
        ${ie("Ảnh (tối đa 9)")}
      </section>
      <section class="adm-d-section">
        <h3>Giá &amp; tình trạng</h3>
        <div class="adm-d-grid">
          <label class="adm-field"><span>Giá bán (đ)</span><input type="number" name="price" min="0" step="1000" value="${n.price||""}" placeholder="Để trống = Liên hệ"></label>
          <label class="adm-field"><span>Giá vốn (đ)</span><input type="number" name="cost" min="0" step="1000" value="${n.cost||""}"></label>
          <label class="adm-field"><span>Trạng thái</span><select name="status">${jt.map(i=>`<option ${i===(n.status||"Đang bán")?"selected":""}>${i}</option>`).join("")}</select></label>
          <label class="adm-field adm-check"><input type="checkbox" name="visible" ${!a||a.visible?"checked":""}><span>Hiện trên website</span></label>
        </div>
        <p class="adm-fineprint">Giá khuyến mãi đặt ở mục Chi phí &amp; giá vốn.</p>
      </section>
      <section class="adm-d-section">
        <h3>Nội dung trang chi tiết</h3>
        <label class="adm-field"><span>Mô tả chi tiết</span><textarea name="desc" rows="4" maxlength="4000">${r(a?a.desc:"")}</textarea></label>
        <label class="adm-field"><span>Công dụng (mỗi dòng một ý)</span><textarea name="benefits" rows="3">${r(a?(a.benefits||[]).join(`
`):"")}</textarea></label>
        <label class="adm-field"><span>Thành phần (mỗi dòng: Tên thành phần: tác dụng)</span><textarea name="ingredients" rows="3" placeholder="Ceramide NP: phục hồi hàng rào da">${r(a?(a.ingredients||[]).map(i=>i.desc?`${i.name}: ${i.desc}`:i.name).join(`
`):"")}</textarea></label>
        <label class="adm-field"><span>Cách dùng</span><textarea name="usage" rows="2" maxlength="2000">${r(a?a.usage:"")}</textarea></label>
      </section>
      <p class="adm-error" data-product-error hidden></p>
      <div class="adm-d-actions">
        ${a?`<button type="button" class="adm-btn adm-btn-danger" data-act="delete-product" data-id="${r(a.id)}">Xóa sản phẩm</button>`:""}
        <button type="submit" class="adm-btn adm-btn-primary">${a?"Lưu thay đổi":"Thêm sản phẩm"}</button>
      </div>
    </form>`)}function Ut(e){const t=e?(l.data.customBrands||[]).find(a=>a.id===e):null;B=t&&t.image?[t.image]:[],ot(`
    <form class="adm-brand-form" data-id="${r(e||"")}" autocomplete="off">
      <h2>${t?"Sửa thương hiệu":"Thêm thương hiệu"}</h2>
      <p class="adm-muted">Thương hiệu sẽ hiện trong menu Thương hiệu và trang thương hiệu trên website.</p>
      <section class="adm-d-section">
        <label class="adm-field"><span>Tên thương hiệu *</span><input name="name" maxlength="80" required value="${r(t?t.name:"")}"></label>
        <div class="adm-d-grid">
          <label class="adm-field"><span>Nhãn ngắn</span><input name="badge" maxlength="60" value="${r(t?t.badge:"")}" placeholder="VD: Clinical Formula"></label>
          <label class="adm-field"><span>Xuất xứ</span><input name="origin" maxlength="80" value="${r(t?t.origin:"")}" placeholder="VD: Seoul, Korea"></label>
        </div>
        <label class="adm-field"><span>Khẩu hiệu</span><input name="tagline" maxlength="200" value="${r(t?t.tagline:"")}"></label>
        <label class="adm-field"><span>Giới thiệu ngắn</span><textarea name="desc" rows="3" maxlength="3000">${r(t?t.desc:"")}</textarea></label>
        <label class="adm-field"><span>Câu chuyện thương hiệu</span><textarea name="story" rows="4" maxlength="4000">${r(t?t.story:"")}</textarea></label>
        ${ie("Ảnh đại diện (ảnh đầu tiên được dùng)")}
        <label class="adm-field adm-check"><input type="checkbox" name="visible" ${!t||t.visible?"checked":""}><span>Hiện trên website</span></label>
      </section>
      <p class="adm-error" data-brand-error hidden></p>
      <div class="adm-d-actions"><button type="submit" class="adm-btn adm-btn-primary">${t?"Lưu thay đổi":"Thêm thương hiệu"}</button></div>
    </form>`)}async function je(e){const t=new FormData(e),a=e.querySelector("[data-product-error]"),n=h=>{a.textContent=h,a.hidden=!1},o=String(t.get("name")||"").trim();if(!o)return n("Vui lòng nhập tên sản phẩm.");if(!B.length)return n("Vui lòng thêm ít nhất 1 ảnh sản phẩm.");const d=e.dataset.id||"",s={id:d,name:o,nameKo:String(t.get("nameKo")||"").trim(),brandId:t.get("brandId"),line:t.get("line")||"",category:t.get("category"),spec:String(t.get("spec")||"").trim(),tag:String(t.get("tag")||"").trim(),desc:String(t.get("desc")||"").trim(),usage:String(t.get("usage")||"").trim(),visible:t.get("visible")==="on",image:B[0],gallery:B.slice(1,9),benefits:String(t.get("benefits")||"").split(`
`).map(h=>h.trim()).filter(Boolean),ingredients:String(t.get("ingredients")||"").split(`
`).map(h=>h.trim()).filter(Boolean).map(h=>{const c=h.indexOf(":");return c>0?{name:h.slice(0,c).trim(),desc:h.slice(c+1).trim()}:{name:h,desc:""}})},i=(l.pricing||[]).find(h=>h.id===d)||{};s.pricing={price:Math.max(0,Math.round(Number(t.get("price"))||0)),cost:Math.max(0,Math.round(Number(t.get("cost"))||0)),status:t.get("status"),salePrice:i.salePrice||0,saleFrom:i.saleFrom||"",saleTo:i.saleTo||""},s.pricing.salePrice&&s.pricing.salePrice>=s.pricing.price&&(s.pricing.salePrice=0,s.pricing.saleFrom="",s.pricing.saleTo="");const u=e.querySelectorAll("button");u.forEach(h=>{h.disabled=!0});try{const h=await A("admin.saveProduct",{product:s}),c={...s,id:h.id,updatedAt:new Date().toISOString()};delete c.pricing;const b=l.data.customProducts||(l.data.customProducts=[]),m=b.findIndex(C=>C.id===h.id);if(m>=0?b[m]={...b[m],...c}:b.push(c),l.data.pricing={...l.data.pricing||{},[h.id]:{name:o,unit:s.spec,...s.pricing}},l.data.costs={...l.data.costs,[h.id]:s.pricing.cost},!l.pricingDirty||!l.pricingDirty.size)l.pricing=null;else{const C={id:h.id,brand:ne(s.brandId),brandId:s.brandId,image:s.image,custom:!0,visible:s.visible,name:o,unit:s.spec,...s.pricing},O=l.pricing.findIndex(E=>E.id===h.id);O>=0?l.pricing[O]=C:l.pricing.push(C)}G(),z(),x(),T(d?`Đã lưu ${o}`:`Đã thêm ${o} · khách thấy sản phẩm khi tải lại trang`)}catch(h){u.forEach(c=>{c.disabled=!1}),h.auth||n(h.message)}}async function Ae(e){const t=new FormData(e),a=e.querySelector("[data-brand-error]"),n=String(t.get("name")||"").trim();if(!n){a.textContent="Vui lòng nhập tên thương hiệu.",a.hidden=!1;return}const o=e.dataset.id||"",d={id:o,name:n,badge:String(t.get("badge")||"").trim(),origin:String(t.get("origin")||"").trim(),tagline:String(t.get("tagline")||"").trim(),desc:String(t.get("desc")||"").trim(),story:String(t.get("story")||"").trim(),image:B[0]||"",visible:t.get("visible")==="on"},s=e.querySelector('button[type="submit"]');s.disabled=!0;try{const i=await A("admin.saveBrand",{brand:d}),u=l.data.customBrands||(l.data.customBrands=[]),h=u.findIndex(b=>b.id===i.id),c={...d,id:i.id};h>=0?u[h]={...u[h],...c}:u.push(c),l.filters.pricing.brand=i.id,z(),x(),T(o?`Đã lưu thương hiệu ${n}`:`Đã thêm thương hiệu ${n} · bấm "+ Thêm sản phẩm" để thêm sản phẩm`)}catch(i){s.disabled=!1,i.auth||(a.textContent=i.message,a.hidden=!1)}}async function Fe(e){const t=(l.data.customProducts||[]).find(n=>n.id===e);if(!t)return;const a=(l.pricing||[]).find(n=>n.id===e)||{};try{await A("admin.saveProduct",{product:{...t,visible:!t.visible,pricing:{price:a.price||0,cost:a.cost||0,status:a.status||"Đang bán",salePrice:a.salePrice||0,saleFrom:a.saleFrom||"",saleTo:a.saleTo||""}}}),t.visible=!t.visible;const n=(l.pricing||[]).find(o=>o.id===e);n&&(n.visible=t.visible),x(),T(t.visible?`Đã hiện ${t.name} trên website`:`Đã ẩn ${t.name} khỏi website`)}catch(n){n.auth||T(n.message,!0)}}async function Ve(e){const t=(l.data.customProducts||[]).find(a=>a.id===e);if(!(!t||!window.confirm(`Xóa sản phẩm "${t.name}"? Sản phẩm sẽ biến mất khỏi website. Đơn hàng cũ vẫn giữ nguyên.`)))try{await A("admin.deleteProduct",{id:e}),l.data.customProducts=l.data.customProducts.filter(a=>a.id!==e),l.data.pricing&&delete l.data.pricing[e],!l.pricingDirty||!l.pricingDirty.size?l.pricing=null:(l.pricing=l.pricing.filter(a=>a.id!==e),l.pricingDirty.delete(e)),z(),x(),T(`Đã xóa ${t.name}`)}catch(a){a.auth||T(a.message,!0)}}async function Ge(e){const t=(l.data.customBrands||[]).find(a=>a.id===e);if(t){if((l.data.customProducts||[]).some(a=>a.brandId===e)){T("Thương hiệu này còn sản phẩm. Hãy xóa hoặc chuyển sản phẩm sang thương hiệu khác trước.",!0);return}if(window.confirm(`Xóa thương hiệu "${t.name}" khỏi website?`))try{await A("admin.deleteBrand",{id:e}),l.data.customBrands=l.data.customBrands.filter(a=>a.id!==e),l.filters.pricing.brand="",x(),T(`Đã xóa thương hiệu ${t.name}`)}catch(a){a.auth||T(a.message,!0)}}}const jt=["Đang bán","Hết hàng","Ngừng bán"],Ue=it.flatMap(e=>e.productsVi.map(t=>({id:t.id,name:t.name,spec:t.spec||"",brand:e.name,brandId:e.id})));function de(){const e=l.data.pricing||{},t=l.data.products||{},a=(l.data.customProducts||[]).map(s=>({id:s.id,name:s.name,spec:s.spec||"",brand:ne(s.brandId),brandId:s.brandId,image:s.image,custom:!0,visible:s.visible!==!1})),o=[...Ue.map(s=>{const i=it.find(u=>u.id===s.brandId).productsVi.find(u=>u.id===s.id)||{};return{...s,image:i.image||"",custom:!1,visible:!0}}),...a],d=[...new Set([...o.map(s=>s.id),...Object.keys(e),...Object.keys(t)])];l.pricing=d.map(s=>{const i=o.find(b=>b.id===s)||{name:s,brand:"",spec:""},u=e[s]||{},h=t[s]||{},c=$t[s]||{};return{id:s,brand:i.brand,brandId:i.brandId||"",image:i.image||"",custom:!!i.custom,visible:i.visible!==!1,name:u.name||h.name||i.name,unit:u.unit||h.unit||c.unit||i.spec||"",price:Number(u.price??h.price??0)||0,cost:Number(u.cost??l.data.costs[s]??0)||0,salePrice:Number(u.salePrice)||0,saleFrom:u.saleFrom||"",saleTo:u.saleTo||"",status:jt.includes(u.status)?u.status:"Đang bán"}}),l.pricingDirty=new Set}function lt(e){const t=st(new Date),a=e.salePrice>0&&e.price>0&&e.salePrice<e.price&&(!e.saleFrom||e.saleFrom<=t)&&(!e.saleTo||t<=e.saleTo),n=e.salePrice>0&&e.salePrice<e.price&&e.saleFrom&&e.saleFrom>t,o=e.salePrice>0&&e.saleTo&&e.saleTo<t;return{price:a?e.salePrice:e.price,onSale:a,upcoming:n,ended:o}}function oe(e){if(!(e.price>0))return'<span class="adm-muted">Liên hệ (chưa có giá)</span>';const t=lt(e),a=e.status!=="Đang bán"?` ${K(e.status,e.status==="Hết hàng"?"returned":"cancelled")}`:"";return t.onSale?`<b class="adm-sale-price">${$(t.price)}</b> <del class="adm-muted">${$(e.price)}</del> ${K(`-${Math.round((1-t.price/e.price)*100)}%`,"cancelled")}${a}`:`<b>${$(e.price)}</b>${t.upcoming?` <small>KM bắt đầu ${I(`${e.saleFrom}T00:00:00`)}</small>`:""}${t.ended?" <small>KM đã kết thúc</small>":""}${a}`}function ze(e,t){const a=(t.q||"").trim().toLowerCase();if(a&&![e.name,e.id,e.brand,e.unit].some(o=>String(o||"").toLowerCase().includes(a))||t.brand&&e.brandId!==t.brand)return!1;const n=lt(e);switch(t.show){case"sale":return n.onSale||n.upcoming;case"out":return e.status==="Hết hàng";case"stop":return e.status==="Ngừng bán";case"noprice":return!(e.price>0);case"nocost":return e.price>0&&!(e.cost>0);default:return!0}}function Xe(){l.pricing||de();const e=l.filters.pricing,t=l.pricing.filter(m=>ze(m,e)),a=l.pricing,n=m=>a.filter(m).length,o=Rt();e.brand&&!o.some(m=>m.id===e.brand)&&(e.brand="");const d=o.find(m=>m.id===e.brand),s=l.pricingDirty.size,i=`<div class="adm-tabs adm-brand-tabs" role="tablist">
      ${[{id:"",name:"Tất cả"},...o].map(m=>{const C=a.filter(O=>!m.id||O.brandId===m.id).length;return`<button type="button" role="tab" aria-selected="${e.brand===m.id}" class="adm-tab ${e.brand===m.id?"is-active":""}" data-act="brand-tab" data-brand="${r(m.id)}">
          <span>${r(m.name)}</span><b>${C}</b>${m.id&&!m.builtin?`<em class="adm-tab-new" title="${m.visible?"Thương hiệu thêm từ admin":"Đang ẩn trên website"}">${m.visible?"mới":"ẩn"}</em>`:""}</button>`}).join("")}
      <button type="button" class="adm-tab adm-tab-add" data-act="add-brand">+ Thêm thương hiệu</button>
    </div>`,u=d&&!d.builtin?`
    <div class="adm-brand-head">
      ${d.image?`<img src="${r(d.image)}" alt="" loading="lazy">`:""}
      <div>
        <h2>${r(d.name)} ${K(d.visible?"Thêm từ admin":"Đang ẩn trên web",d.visible?"done":"muted")}</h2>
        <p class="adm-muted">${r(d.tagline||d.desc||"Hiện trong menu Thương hiệu của website.")}</p>
      </div>
      <div class="adm-brand-actions">
        <button type="button" class="adm-btn adm-btn-ghost adm-btn-sm" data-act="edit-brand" data-id="${r(d.id)}">Sửa thương hiệu</button>
        <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-act="delete-brand" data-id="${r(d.id)}">Xóa</button>
      </div>
    </div>`:"",h=Z(),c=l.data.expenses.filter(m=>U(m._date,h)),b=c.reduce((m,C)=>m+C.amount,0);return`
    <section class="adm-kpis">
      ${P("Sản phẩm đang bán",n(m=>m.price>0&&m.status==="Đang bán"),`${n(m=>!(m.price>0))} sản phẩm để "Liên hệ"`,"primary")}
      ${P("Đang khuyến mãi",n(m=>lt(m).onSale),`${n(m=>lt(m).upcoming)} chương trình sắp bắt đầu`)}
      ${P("Hết hàng / ngừng bán",n(m=>m.status!=="Đang bán"),"Khách không thêm vào giỏ được")}
      ${P("Thiếu giá vốn",n(m=>m.price>0&&!(m.cost>0)),"Cần nhập để báo cáo tính đúng lợi nhuận",n(m=>m.price>0&&!(m.cost>0))?"bad":"good")}
    </section>

    ${i}
    <section class="adm-card adm-card-tabbed">
      ${u}
      <div class="adm-card-head">
        <div><h2>Sản phẩm &amp; bảng giá${d?` · ${r(d.name)}`:""}</h2>
        <p class="adm-muted">Sửa giá bán, giá vốn, khuyến mãi, trạng thái ngay trong bảng rồi bấm "Lưu bảng giá". Giá vốn chỉ hiện trong admin.</p></div>
      </div>
      <div class="adm-toolbar" data-scope="pricing">
        <input type="search" data-filter="q" value="${r(e.q)}" placeholder="Tìm tên, mã sản phẩm…" aria-label="Tìm sản phẩm">
        ${nt("show",e.show,[["sale","Đang / sắp khuyến mãi"],["out","Hết hàng"],["stop","Ngừng bán"],["noprice","Chưa có giá (Liên hệ)"],["nocost","Thiếu giá vốn"]],"Tất cả sản phẩm")}
        <button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-act="add-product">+ Thêm sản phẩm${d?` cho ${r(d.name)}`:""}</button>
      </div>
      <p class="adm-muted adm-result-meta">${t.length} sản phẩm${d?` của ${r(d.name)}`:""} · để trống giá bán = website hiện "Liên hệ" · giá khuyến mãi chỉ áp dụng trong khoảng ngày đã chọn (để trống = không giới hạn)</p>
      <form id="admPricingForm" novalidate>
        <div class="adm-table-wrap"><table class="adm-table adm-pricing-table">
          <thead><tr>
            <th></th><th>Sản phẩm</th><th>Quy cách</th><th class="num">Giá bán (đ)</th><th class="num">Giá vốn (đ)</th><th class="num">Lãi gộp</th>
            <th>Khuyến mãi</th><th>Trạng thái</th><th>Website đang hiện</th><th></th>
          </tr></thead>
          <tbody>${t.map(m=>{const C=lt(m),O=m.price>0&&m.cost>0?Q(C.price-m.cost,C.price):"—";return`
            <tr data-price-row="${r(m.id)}" class="${l.pricingDirty.has(m.id)?"is-dirty":""}">
              <td class="adm-thumb-cell">${m.image?`<img src="${r(m.image)}" alt="" loading="lazy">`:'<span class="adm-thumb-empty"></span>'}</td>
              <td><span class="adm-cell-main">${r(m.name)}</span><small>${r(m.brand)} · ${r(m.id)}</small>${m.custom?`<small>${K(m.visible?"Thêm từ admin":"Đang ẩn trên web",m.visible?"done":"muted")}</small>`:""}</td>
              <td><input class="adm-pin adm-pin-unit" data-field="unit" value="${r(m.unit)}" maxlength="80" aria-label="Quy cách ${r(m.name)}"></td>
              <td class="num"><input class="adm-pin" type="number" min="0" step="1000" data-field="price" value="${m.price||""}" placeholder="Liên hệ" aria-label="Giá bán ${r(m.name)}"></td>
              <td class="num"><input class="adm-pin" type="number" min="0" step="1000" data-field="cost" value="${m.cost||""}" placeholder="0" aria-label="Giá vốn ${r(m.name)}"></td>
              <td class="num" data-cell="margin">${O}</td>
              <td class="adm-sale-cell">
                <input class="adm-pin" type="number" min="0" step="1000" data-field="salePrice" value="${m.salePrice||""}" placeholder="Giá KM" aria-label="Giá khuyến mãi ${r(m.name)}">
                <span class="adm-sale-dates"><input type="date" class="adm-pin" data-field="saleFrom" value="${r(m.saleFrom)}" aria-label="Khuyến mãi từ ngày"><span>–</span><input type="date" class="adm-pin" data-field="saleTo" value="${r(m.saleTo)}" aria-label="Khuyến mãi đến ngày"></span>
              </td>
              <td><select class="adm-pin adm-pin-status adm-status-${m.status==="Đang bán"?"on":m.status==="Hết hàng"?"out":"stop"}" data-field="status" aria-label="Trạng thái ${r(m.name)}">${jt.map(E=>`<option ${E===m.status?"selected":""}>${E}</option>`).join("")}</select></td>
              <td data-cell="preview">${oe(m)}</td>
              <td class="adm-row-actions">${m.custom?`<button type="button" class="adm-linkish" data-act="edit-product" data-id="${r(m.id)}">Sửa</button><button type="button" class="adm-linkish" data-act="toggle-product" data-id="${r(m.id)}">${m.visible?"Ẩn":"Hiện"}</button>`:'<span class="adm-muted" title="Tên, ảnh, mô tả nằm trong code website">Có sẵn</span>'}</td>
            </tr>`}).join("")}</tbody>
        </table></div>
        <div class="adm-save-bar ${s?"is-dirty":""}">
          <span>${s?`<b>${s}</b> sản phẩm có thay đổi chưa lưu`:"Chưa có thay đổi"}</span>
          ${s?'<button type="button" class="adm-btn adm-btn-ghost" data-act="pricing-reset">Hoàn tác</button>':""}
          <button type="submit" class="adm-btn adm-btn-primary" ${s?"":"disabled"}>Lưu bảng giá</button>
        </div>
      </form>
    </section>

    <section class="adm-card">
      <div class="adm-card-head"><div><h2>Chi phí vận hành trong kỳ</h2><p class="adm-muted">${_t()} · tổng ${$(b)} · nhập ở sheet "Chi phí" trong Google Sheet, dùng để tính lợi nhuận trong Báo cáo</p></div></div>
      ${c.length?`<div class="adm-table-wrap adm-table-short"><table class="adm-table adm-table-plain">
        <thead><tr><th>Ngày</th><th>Hạng mục</th><th class="num">Số tiền</th><th></th></tr></thead>
        <tbody>${c.map(m=>`<tr><td>${I(m._date)}</td><td>${r(m.category)}${m.note?`<small>${r(m.note)}</small>`:""}</td><td class="num">${$(m.amount)}</td>
          <td class="num"><button type="button" class="adm-icon-btn" data-act="delete-expense" data-id="${r(m.id)}" aria-label="Xóa khoản chi" title="Xóa">×</button></td></tr>`).join("")}</tbody>
      </table></div>`:'<p class="adm-empty">Chưa có khoản chi nào trong khoảng thời gian này.</p>'}
    </section>`}function Ye(e){const t=e.closest("[data-price-row]"),a=l.pricing.find(s=>s.id===t.dataset.priceRow),n=e.dataset.field;a[n]=["price","cost","salePrice"].includes(n)?Math.max(0,Math.round(Number(e.value)||0)):e.value,l.pricingDirty.add(a.id),t.classList.add("is-dirty"),n==="status"&&(e.className=`adm-pin adm-pin-status adm-status-${a.status==="Đang bán"?"on":a.status==="Hết hàng"?"out":"stop"}`);const o=lt(a);t.querySelector('[data-cell="margin"]').textContent=a.price>0&&a.cost>0?Q(o.price-a.cost,o.price):"—",t.querySelector('[data-cell="preview"]').innerHTML=oe(a);const d=tt().querySelector(".adm-save-bar");d&&(d.classList.add("is-dirty"),d.querySelector("span").innerHTML=`<b>${l.pricingDirty.size}</b> sản phẩm có thay đổi chưa lưu`,d.querySelector('button[type="submit"]').disabled=!1,d.querySelector('[data-act="pricing-reset"]')||d.querySelector('button[type="submit"]').insertAdjacentHTML("beforebegin",'<button type="button" class="adm-btn adm-btn-ghost" data-act="pricing-reset">Hoàn tác</button>'))}async function We(e){for(const a of l.pricing)if(l.pricingDirty.has(a.id)){if(a.salePrice&&!(a.price>0))return T(`"${a.name}": cần nhập giá bán trước khi đặt giá khuyến mãi.`,!0);if(a.salePrice&&a.salePrice>=a.price)return T(`"${a.name}": giá khuyến mãi phải thấp hơn giá bán.`,!0);if(a.saleFrom&&a.saleTo&&a.saleFrom>a.saleTo)return T(`"${a.name}": ngày khuyến mãi chưa đúng (từ ngày sau đến ngày).`,!0)}const t=e.querySelector('button[type="submit"]');t.disabled=!0,t.textContent="Đang lưu…";try{const a=l.pricing.map(({brand:n,brandId:o,image:d,custom:s,visible:i,...u})=>u);await A("admin.savePricing",{rows:a}),l.data.pricing=Object.fromEntries(a.map(n=>[n.id,n])),l.data.costs=Object.fromEntries(a.map(n=>[n.id,n.cost])),l.pricingDirty=new Set,G(),x(),T("Đã lưu bảng giá · khách thấy giá mới khi tải lại trang")}catch(a){t.disabled=!1,t.textContent="Lưu bảng giá",a.auth||T(a.message,!0)}}function Qe(){window.addEventListener("hashchange",()=>{z(),x(),window.scrollTo(0,0)}),window.addEventListener("beforeunload",s=>{l.pricingDirty&&l.pricingDirty.size&&(s.preventDefault(),s.returnValue="")}),f("#admPeriod").value=l.period.key,f("#admPeriod").addEventListener("change",s=>{l.period.key=s.target.value,l.period.key==="custom"&&(l.period.from=f("#admFrom").value,l.period.to=f("#admTo").value),dt(localStorage,zt,{...Zt,period:l.period.key==="custom"?"30d":l.period.key}),Object.values(l.filters).forEach(i=>{i.page=1}),x()}),["#admFrom","#admTo"].forEach(s=>f(s).addEventListener("change",()=>{let i=f("#admFrom").value,u=f("#admTo").value;i&&u&&i>u&&([i,u]=[u,i]),Object.assign(l.period,{key:"custom",from:i,to:u}),f("#admPeriod").value="custom",Object.values(l.filters).forEach(h=>{h.page=1}),x()})),f("#admRefresh").addEventListener("click",()=>Ct(!0));const e=f("#admNotifyBtn"),t=f("#admNotifyDropdown"),a=f("#admNotifyClear");e&&t&&(e.addEventListener("click",s=>{s.stopPropagation(),t.hidden=!t.hidden}),document.addEventListener("click",s=>{!t.hidden&&!s.target.closest("#admNotifyWrap")&&(t.hidden=!0)})),a&&a.addEventListener("click",s=>{s.stopPropagation(),ve()});const n=f("#admNotifyList");n&&n.addEventListener("click",s=>{const i=s.target.closest(".adm-notify-item");if(!i)return;const u=i.dataset.id;if(u){const h=Jt();h.includes(u)||(dt(localStorage,qt,[...h,u]),Bt()),t&&(t.hidden=!0),Pt(u)}}),f("#admLogout").addEventListener("click",()=>re(!1)),f("#admChangePw").addEventListener("click",Ze),f("#admDrawerClose").addEventListener("click",z),f("#admDrawerBackdrop").addEventListener("click",z),document.addEventListener("keydown",s=>{s.key==="Escape"&&z(),s.key==="Enter"&&s.target.matches("tr[data-act]")&&s.target.click()});let o;tt().addEventListener("input",s=>{const i=s.target;if(i.matches(".adm-pin")){Ye(i);return}if(!i.matches("[data-filter]"))return;const u=i.closest("[data-scope]").dataset.scope;clearTimeout(o);const h=()=>{if(l.filters[u][i.dataset.filter]=i.value,l.filters[u].page=1,x(),i.type==="search"){const c=tt().querySelector(`[data-scope="${u}"] [data-filter="q"]`);c&&(c.focus(),c.setSelectionRange(c.value.length,c.value.length))}};i.type==="search"?o=setTimeout(h,250):h()}),tt().addEventListener("change",s=>{const i=s.target;if(i.matches("[data-filter]")){const u=i.closest("[data-scope]")?i.closest("[data-scope]").dataset.scope:"";if(u&&l.filters[u]){l.filters[u][i.dataset.filter]=i.value,l.filters[u].page=1,x();return}}i.matches('[data-act="lead-status"]')&&Mt(i.dataset.id,{status:i.value}),i.matches('[data-act="lead-convert"]')&&Mt(i.dataset.id,{status:i.checked?X:"Tiềm năng"})});const d=s=>{const i=s.target.closest("[data-goto]");if(i){window.location.hash=`#/${i.dataset.goto}`;return}if(s.target.closest(".adm-convert"))return;const u=s.target.closest("[data-act]");if(!u||u.matches("select"))return;const h=u.dataset.act;if(h==="open-order")ee(u.dataset.code);else if(h==="open-customer")Oe(u.dataset.key);else if(h==="open-lead")Pt(u.dataset.id);else if(h==="type-tab")l.filters[u.dataset.scope].type=u.dataset.type,l.filters[u.dataset.scope].page=1,x();else if(h==="funnel-stage")l.funnelStage=Number(u.dataset.stage),x();else if(h==="page")l.filters[u.dataset.scope].page=Number(u.dataset.page),x(),window.scrollTo(0,0);else if(h==="returns-subtab")l.returnsSubTab=u.dataset.subtab,x();else if(h==="returns-filter")l.returnsFilterStatus=u.dataset.status,x();else if(h==="resolve-return")Ce(u.dataset.id,u.dataset.status);else if(h==="export-orders")Ne(u.dataset.group);else if(h==="filter-orders"){const c=kt(u.dataset.status||"Mới"),b=et[c].statuses.length>1;Object.assign(l.filters[c],{q:"",status:b&&u.dataset.status||"",type:"",pay:u.dataset.pay||"",payStatus:u.dataset.payStatus||"",reason:"",page:1}),c==="success"&&(l.filters.customers.mode="list"),window.location.hash=`#/${et[c].view}`,x()}else if(h==="customer-mode")l.filters.customers.mode=u.dataset.mode,x();else if(h==="brand-tab")l.filters.pricing.brand=u.dataset.brand,x();else if(h==="add-brand")Ut();else if(h==="edit-brand")Ut(u.dataset.id);else if(h==="delete-brand")Ge(u.dataset.id);else if(h==="add-product")Gt("",l.filters.pricing.brand);else if(h==="edit-product")Gt(u.dataset.id);else if(h==="toggle-product")Fe(u.dataset.id);else if(h==="delete-product")Ve(u.dataset.id);else if(h==="img-del")B.splice(Number(u.dataset.i),1),vt();else if(h==="img-main"){const[c]=B.splice(Number(u.dataset.i),1);B.unshift(c),vt()}else if(h==="img-add-url"){const c=f("#admDrawerBody [data-img-url]"),b=c?c.value.trim():"";if(!/^https:\/\/[^\s"'<>]+$/.test(b)){T("Link ảnh cần bắt đầu bằng https://",!0);return}B.push(b),c.value="",vt()}else if(h==="pricing-reset")de(),x();else if(h==="filter-leads-waiting")Object.assign(l.filters.leads,{status:X,q:"",source:"",page:1}),l.period.key="all",f("#admPeriod").value="all",x();else if(h==="add-lead")Pe();else if(h==="mark-failed")De(u.closest("form"),u.dataset.status,u.dataset.reason||"");else if(h==="quick-status"){const c=u.closest("form");Ft(c,{status:u.dataset.status})}else if(h==="quick-status-inline")s.stopPropagation(),Ee(u.dataset.code,u.dataset.status);else if(h==="quick-complete-inline")s.stopPropagation(),Vt(u.dataset.code);else if(h==="quick-complete-drawer"){const c=u.closest("form");c&&Vt(c.dataset.code)}else h==="delete-expense"&&ta(u.dataset.id)};tt().addEventListener("click",d),f("#admDrawerBody").addEventListener("click",d),f("#admDrawerBody").addEventListener("submit",s=>{s.preventDefault();const i=s.target;if(i.matches(".adm-order-form"))Ft(i);else if(i.matches(".adm-pw-form"))Je(i);else if(i.matches(".adm-lead-add-form"))Be(i);else if(i.matches(".adm-product-form"))je(i);else if(i.matches(".adm-brand-form"))Ae(i);else if(i.matches(".adm-lead-form")){const u=new FormData(i);Mt(i.dataset.id,{status:u.get("status"),internalNote:String(u.get("internalNote")||""),consultant:String(u.get("consultant")||"").trim()},i)}}),f("#admDrawerBody").addEventListener("change",s=>{const i=s.target;if(i.matches("[data-upload]")&&i.files&&i.files.length){const u=Math.max(0,9-B.length);Re(Array.from(i.files).slice(0,u),f("#admDrawerBody [data-upload-status]")),i.value=""}else if(i.matches("[data-brand-select]")){const u=(it.find(c=>c.id===i.value)||{}).lines||[],h=f("#admDrawerBody [data-line-select]");h&&(h.innerHTML=`<option value="">— Không thuộc dòng nào —</option>${u.map(c=>`<option value="${r(c.id)}">${r(c.nameVi)}</option>`).join("")}`)}}),f("#admDrawerBody").addEventListener("change",s=>{if(s.target.name!=="status"||!s.target.closest(".adm-order-form"))return;const i=s.target.closest(".adm-order-form");i.querySelector(".adm-fail-field").hidden=!V.includes(s.target.value)}),f("#admDrawerBody").addEventListener("input",s=>{const i=s.target.closest(".adm-order-form");if(!i||!["discount","shipping"].includes(s.target.name))return;const u=l.data.orders.find(b=>b.code===i.dataset.code),h=new FormData(i),c=Math.max(0,u.subtotal-(Number(h.get("discount"))||0))+(Number(h.get("shipping"))||0);i.querySelector("[data-total]").textContent=$(c)}),tt().addEventListener("submit",async s=>{s.preventDefault();const i=s.target;i.id==="admPricingForm"&&We(i)})}function Ze(){ot(`
    <form class="adm-pw-form" autocomplete="off">
      <h2>Đổi mật khẩu admin</h2>
      <p class="adm-muted">Sau khi đổi, các máy khác đang đăng nhập sẽ bị đăng xuất. Máy này vẫn giữ đăng nhập.</p>
      ${l.demo?'<p class="adm-note">Đang xem dữ liệu mẫu: thử đổi ở đây không ảnh hưởng mật khẩu thật.</p>':""}
      <section class="adm-d-section">
        <label class="adm-field"><span>Mật khẩu hiện tại</span><input type="password" name="current" autocomplete="current-password" required></label>
        <label class="adm-field"><span>Mật khẩu mới (ít nhất 8 ký tự)</span><input type="password" name="next" autocomplete="new-password" minlength="8" required></label>
        <label class="adm-field"><span>Nhập lại mật khẩu mới</span><input type="password" name="confirm" autocomplete="new-password" minlength="8" required></label>
        <p class="adm-error" data-pw-error hidden></p>
      </section>
      <div class="adm-d-actions"><button type="submit" class="adm-btn adm-btn-primary">Lưu mật khẩu mới</button></div>
      <p class="adm-fineprint">Quên mật khẩu: mở Google Sheet nhận đơn → menu <b>beVIBE Admin</b> → <b>Đặt / đổi mật khẩu admin</b>.</p>
    </form>`)}async function Je(e){const t=new FormData(e),a=String(t.get("next")||""),n=e.querySelector("[data-pw-error]"),o=s=>{n.textContent=s,n.hidden=!1};if(a.length<6)return o("Mật khẩu mới cần ít nhất 6 ký tự.");if(a!==String(t.get("confirm")||""))return o("Hai lần nhập mật khẩu mới không khớp.");const d=e.querySelector('button[type="submit"]');d.disabled=!0;try{const{error:s}=await q.auth.updateUser({password:a});if(s)throw s;z(),T("Đã đổi mật khẩu thành công")}catch(s){d.disabled=!1,o(s.message||"Không đổi được mật khẩu.")}}async function ta(e){const t=l.data.expenses.find(a=>a.id===e);if(!(!t||!window.confirm(`Xóa khoản chi ${t.category} ${$(t.amount)} ngày ${I(t._date)}?`)))try{await A("admin.deleteExpense",{id:e}),l.data.expenses=l.data.expenses.filter(a=>a.id!==e),G(),x(),T("Đã xóa khoản chi")}catch(a){a.auth||T(a.message,!0)}}function xt(e){f("#admShell").hidden=!0,f("#admLogin").hidden=!1;const t=f("#admLoginError");t.hidden=!e,t.textContent=e||"",f("#admEndpointNote").textContent="",setTimeout(()=>f("#admPassword").focus(),50)}async function re(e){try{await q.auth.signOut()}catch{}l.token="",l.staff=null,l.data=null,l.demo=!1,dt(sessionStorage,St,null),z(),xt(e?"Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.":"")}function ce(){const e={},t={},a=["Nhập hàng","Vận chuyển","Marketing / Quảng cáo","Nhân sự","Mặt bằng","Hoa hồng tư vấn viên","Khác"];return typeof $t=="object"&&$t&&Object.entries($t).forEach(([n,o])=>{e[n]={name:n,unit:"Sản phẩm",price:o},t[n]=Math.round(o*.5)}),{ok:!0,generatedAt:new Date().toISOString(),orders:[],items:[],leads:[],expenses:[],costs:t,products:e,sheetUrl:"",customProducts:[],customBrands:[],pricing:{},options:{statuses:gt,failReasons:["Khách đổi ý / không mua nữa","Không liên lạc được khách","Đặt trùng / đặt nhầm","Sai địa chỉ / thông tin","Hết hàng","Khách không nhận hàng khi giao","Khách hẹn giao lại quá lâu","Hàng lỗi / giao sai","Khác"],payStatuses:["Chưa thanh toán","Đã thanh toán","Đã hoàn tiền"],leadStatuses:["Mới","Đã liên hệ","Tiềm năng","Chờ đặt đơn","Đã mua","Không phù hợp"],leadSources:ae,customerTypes:{b2c:"Khách lẻ",wholesale:"Khách sỉ",consultant:"Tư vấn viên"},expenseCategories:a}}}function ea(e,t){if(!Array.isArray(t)||!e)return;const a={"0364187238":"BV0004","0352584505":"BV0012","0912345678":"BV0001","0987654321":"BV0002","0903112233":"BV0003",...l.counselorsByPhone||{}};t.forEach(n=>{const o=String(n.phone||"").replace(/[^\d]/g,"");if(!o||a[o])return;const s=`${n.order_type||""} ${n.customer_name||""} ${n.clinic_or_spa||""} ${n.note||""}`.match(/\b(BV\d{4,8})\b/i);s&&(a[o]=s[1].toUpperCase())}),t.forEach(n=>{if(n.order_type==="SKIP_MOCK")return;const o=String(n.order_type||"").toLowerCase(),d=String(n.phone||"").replace(/[^\d]/g,""),s=a[d]||(o.match(/\b(bv\d{4,8})\b/i)?o.match(/\b(bv\d{4,8})\b/i)[1].toUpperCase():""),i=!!s||o.includes("counselor")||o.includes("tư vấn viên"),u=!i&&(o.includes("wholesale")||o.includes("sỉ")||o.includes("hợp tác")||o.includes("đối tác")||o.includes("spa")||o.includes("clinic"));let h=String(n.customer_name||"Khách hàng").replace(/\s*\(BV\d+\)/gi,"").trim();h||(h="Khách hàng");const c=i&&s?`${h} (${s})`:h,b=n.shipping_address||"",m=b.split(",").map(w=>w.trim()).filter(Boolean),C=m.length>1?m[m.length-1]:b,E=(Array.isArray(n.order_items)?n.order_items:[]).map(w=>({id:w.product_id,name:w.name,price:Number(w.unit_price)||0,qty:Number(w.qty)||1})),H=E.length?E.map(w=>`${w.name} ×${w.qty}`).join(", "):n.collaboration_need||n.note||"Sản phẩm beVIBE";if(!!n.code||Number(n.total_amount)>0||o.includes("đơn sỉ")||o.includes("đơn đặt hàng")||!!n.order_status){const w=n.code||`DH${n.id}`;let p=e.orders.find(S=>S.code===w||S.sbId&&S.sbId===n.id||n.code&&S.code===n.code);if(p)p.sbId=n.id,n.code&&(p.code=n.code),n.order_status&&(p.order_status=n.order_status),p.status=n.status||At(n.order_status),n.pay_status&&(p.payStatus=n.pay_status),E.length&&(p.items=E,p.products=H);else{const S=String(n.note||"").toLowerCase(),_=S.includes("chuyển khoản")||S.includes("chuyen khoan")||S.includes("bank"),N=Number(n.total_amount)||0,R=i?"Tư vấn viên":u?"Khách sỉ":"Khách lẻ";e.orders.push({code:w,time:n.created_at,customerType:R,typeKey:J(R),name:c,phone:n.phone||"",email:n.email||"",clinic:u&&n.clinic_or_spa||"",org:i?s||"Counselor beVIBE":n.clinic_or_spa||"",address:b,city:C,status:n.status||At(n.order_status),order_status:n.order_status||"cho_xac_nhan",pay:_?"bank":"cod",payStatus:n.pay_status||"Chưa thanh toán",subtotal:Number(n.subtotal)||Number(n.total_amount)||N,shipping:Number(n.shipping_fee)||0,discount:Number(n.discount)||0,total:Number(n.total_amount)||N,products:H,note:n.note||"",items:E,sbId:n.id})}}else{const w=`LD${n.id}`;if(!e.leads.some(p=>p.id===w||p.sbId&&p.sbId===n.id)){let p="Đăng ký tài khoản",S="Khách lẻ",_="";i?(S="Tư vấn viên",p=o.includes("quên")?"Quên mã Counselor":"Đăng ký Tư vấn viên",_=s||"Counselor beVIBE"):u?(S="Khách sỉ",p="Báo giá sỉ / Hợp tác",_=n.clinic_or_spa||""):(S="Khách lẻ",p="Đăng ký tài khoản",_=""),e.leads.push({id:w,time:n.created_at,status:n.status||"Mới",type:p,customerType:S,buyerType:S,buyerOrg:_,name:c,phone:n.phone||"",email:n.email||"",org:_,address:b,city:C,interest:n.collaboration_need||"",note:n.note||"",internalNote:"",sbId:n.id})}}})}async function Ct(e){const t=f("#admRefresh");t.disabled=!0,t.classList.add("is-loading"),l.data||(tt().innerHTML='<div class="adm-loading">Đang tải dữ liệu…</div>');try{const a=ce();a.orders=[],a.leads=[],a.expenses=[];try{const{data:o,error:d}=await q.from("counselors").select("*");!d&&Array.isArray(o)&&(l.counselors=o,l.counselorsByPhone={},o.forEach(s=>{const i=String(s.phone||"").replace(/[^\d]/g,"");i&&(l.counselorsByPhone[i]=s.code)}))}catch(o){console.warn("Lỗi lấy counselors:",o)}try{let o=null;try{const{data:d,error:s}=await q.rpc("get_admin_return_requests");!s&&Array.isArray(d)&&(o=d)}catch{}if(!o){const{data:d,error:s}=await q.from("return_requests").select("*").order("created_at",{ascending:!1});!s&&Array.isArray(d)&&(o=d)}o&&(l.returnRequests=o)}catch(o){console.warn("Lỗi lấy return_requests:",o)}try{const{data:o,error:d}=await q.from("orders").select("*, order_items(*)").order("created_at",{ascending:!1});d?console.warn("Lỗi lấy dữ liệu Supabase:",d):o&&o.length&&ea(a,o)}catch(o){console.warn("Lỗi lấy dữ liệu Supabase:",o)}l.data=a,(!l.pricingDirty||!l.pricingDirty.size)&&(l.pricing=null),G(),f("#admLogin").hidden=!0,f("#admShell").hidden=!1,f("#admDemoTag").hidden=!0;const n=f("#admSheetLink");n.hidden=!a.sheetUrl,a.sheetUrl&&(n.href=a.sheetUrl),x(),e&&T("Đã cập nhật dữ liệu thực tế từ Supabase")}catch(a){a.auth||(l.data?T(a.message,!0):xt(a.message))}finally{t.disabled=!1,t.classList.remove("is-loading")}}function aa(){f("#admLoginForm").addEventListener("submit",async e=>{e.preventDefault();const t=f("#admEmail"),a=(t?t.value:"").trim(),n=f("#admPassword").value;if(!a||!n)return;const o=f("#admLoginBtn");o.disabled=!0,o.textContent="Đang đăng nhập…",l.demo=!1;try{const{data:d,error:s}=await q.auth.signInWithPassword({email:a,password:n});if(s){let h=s.message;throw h==="Invalid login credentials"?h="Email hoặc mật khẩu không chính xác.":h.includes("Email not confirmed")&&(h="Email chưa được xác nhận trên Supabase."),new Error(h)}if(!d||!d.user)throw new Error("Đăng nhập không thành công.");const{data:i,error:u}=await q.from("staff").select("*").eq("user_id",d.user.id).maybeSingle();if(u||!i||!i.active)throw await q.auth.signOut(),new Error("Tài khoản này chưa được cấp quyền nhân viên trong bảng staff (hoặc đã bị khóa).");l.staff=i,l.token=d.session?d.session.access_token:"",dt(sessionStorage,St,l.token),f("#admPassword").value="",Qt(i.role),await Ct()}catch(d){xt(d.message)}finally{o.disabled=!1,o.textContent="Đăng nhập"}})}function na(){return ce()}let L=null;async function sa(e,t){if(await new Promise(a=>setTimeout(a,150)),L||(L=na()),e==="admin.data")return JSON.parse(JSON.stringify({...L,generatedAt:new Date().toISOString()}));if(e==="admin.updateOrder"){const a=L.orders.find(n=>n.code===t.code);if(a){const{customerType:n,...o}=t.fields;Object.assign(a,o,n?{customerType:L.options.customerTypes[n]}:{},{updatedAt:new Date().toISOString()})}}else if(e==="admin.addLead"){const a=t.lead,n=`LDDEMO${Date.now()}`,o={time:new Date().toISOString(),id:n,status:a.status,type:`Nhập tay – ${a.source}`,name:a.name,phone:a.phone,email:a.email,org:a.org,interest:a.interest,note:a.note,internalNote:a.internalNote};return L.leads.push(o),{ok:!0,id:n,time:o.time,type:o.type,phone:a.phone}}else if(e==="admin.updateLead"){const a=L.leads.find(n=>n.id===t.id);a&&Object.assign(a,t.fields)}else if(e==="admin.addExpense"){const a=`CPDEMO${Date.now()}`,n=t.expense;return L.expenses.push({id:a,date:`${n.date}T12:00:00+07:00`,category:n.category,amount:n.amount,note:n.note}),{ok:!0,id:a}}else if(e==="admin.deleteExpense")L.expenses=L.expenses.filter(a=>a.id!==t.id);else{if(e==="admin.uploadImage")return{ok:!0,url:t.dataUrl};if(e==="admin.saveProduct"){const a=t.product,n=a.id||`sp-demo-${Date.now().toString(36)}`,o={...a,id:n};delete o.pricing;const d=L.customProducts.findIndex(s=>s.id===n);return d>=0?L.customProducts[d]=o:L.customProducts.push(o),a.pricing&&(L.pricing[n]={name:a.name,unit:a.spec,...a.pricing}),{ok:!0,id:n}}else if(e==="admin.deleteProduct")L.customProducts=L.customProducts.filter(a=>a.id!==t.id),delete L.pricing[t.id];else if(e==="admin.saveBrand"){const a=t.brand,n=a.id||a.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||`brand-${Date.now()}`;if(!a.id&&(it.some(d=>d.id===n)||L.customBrands.some(d=>d.id===n)))throw new Error(`Đã có thương hiệu tên "${a.name}".`);const o=L.customBrands.findIndex(d=>d.id===n);return o>=0?L.customBrands[o]={...a,id:n}:L.customBrands.push({...a,id:n}),{ok:!0,id:n}}else e==="admin.deleteBrand"?L.customBrands=L.customBrands.filter(a=>a.id!==t.id):e==="admin.savePricing"?(L.pricing=Object.fromEntries(t.rows.map(a=>[a.id,{...a}])),L.costs=Object.fromEntries(t.rows.map(a=>[a.id,a.cost]))):e==="admin.saveCosts"&&(L.costs={...t.costs})}return{ok:!0}}async function ia(){aa(),Qe();try{const{data:{session:e}}=await q.auth.getSession();if(e&&e.user){const{data:t}=await q.from("staff").select("*").eq("user_id",e.user.id).maybeSingle();if(t&&t.active){l.staff=t,l.token=e.access_token,dt(sessionStorage,St,l.token),Qt(t.role),await Ct();return}}}catch(e){console.warn("Lỗi kiểm tra session:",e)}xt("")}ia();
