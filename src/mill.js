// Original decorative mill skyline. All geometry is local and independent of the sources.
function skyline(){
  const ns="http://www.w3.org/2000/svg";
  const svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 640 260");
  svg.setAttribute("aria-hidden","true");
  svg.setAttribute("class","skyline");
  let out=`<defs>
    <pattern id="lines" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1H4" stroke="#a5bcfc" stroke-width=".8"/></pattern>
    <pattern id="shade" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 5L5 0M4 6L6 4" stroke="#8ba3e9" stroke-width=".8"/></pattern>
    <pattern id="brick" width="15" height="7" patternUnits="userSpaceOnUse"><path d="M0 0H15M0 3.5H15M0 0V3.5M8 3.5V7" stroke="#a5bcfc" stroke-width=".65" fill="none"/></pattern>
    <g id="window"><path d="M0 18V3Q5 -2 10 3V18Z" fill="#132b71" stroke-width=".85"/><path d="M1 7H9M1 12H9M5 2V18" stroke-width=".7"/></g>
    </defs><circle cx="461" cy="120" r="77" fill="#ff9273"/>
    <g fill="none" stroke="#b6c7fc" stroke-linecap="round">`;
  for(let i=0;i<11;i++)out+=`<path opacity=".62" d="M${15+i*6} ${90+i*3} h${136-i*11} M${554+i*5} ${65+i*3}h${73-i*4}"/>`;
  function stack(x,y,w){
    out+=`<g transform="translate(${x} ${y})"><path d="M-3 180L1 0h${w}l4 180Z" fill="#142974"/><path d="M-3 180L1 0h${w}l4 180Z" fill="url(#brick)"/><path d="M2 7L0 158M5 7L4 160M-1 9H${w+2}M-2 4H${w+3}V-1H-2Z" fill="#162d77" stroke-width="2"/></g>`;
  }
  stack(146,67,15);stack(203,18,21);stack(365,72,14);stack(567,109,11);
  out+='<path fill="#172e7b" d="M0 179L62 146H168L230 174H640V264H0Z"/>';
  function factory(x,y,w,h,n,rows){
    let win="";
    for(let i=0;i<n;i++)for(let j=0;j<rows;j++)win+=`<use href="#window" x="${x+11+i*(w-32)/(n-1)}" y="${y+12+j*28}"/>`;
    out+=`<g><path fill="#1a3586" d="M${x} ${y}h${w}v${h}h-${w}Z"/><path fill="url(#lines)" d="M${x} ${y}h${w}v${h}h-${w}Z"/><path d="M${x-3} ${y-3}h${w+6}v6h-${w+6}Z" fill="#142b75"/>${win}</g>`;
  }
  factory(-20,172,175,94,9,3);factory(96,147,188,120,10,4);
  out+=`<path d="M240 142L335 101L514 133V265H240Z" fill="#162c76"/><path d="M240 142L335 101L514 133V265H240Z" fill="url(#shade)"/>
  <path d="M253 145L333 111L508 140M282 139L333 119V260" stroke-width="2"/>`;
  factory(252,151,83,114,4,4);factory(333,138,185,132,9,4);
  out+='<path fill="#142874" d="M-1 223L36 201H125L170 214L270 186H350L412 209L476 174H560L619 201H652V264H0Z"/>';
  factory(-10,223,181,52,9,2);factory(173,215,239,52,11,2);factory(411,203,249,64,12,2);
  out+='<path d="M0 251L640 247V268H0" fill="#112962"/></g>';
  svg.innerHTML=out;
  return svg;
}
