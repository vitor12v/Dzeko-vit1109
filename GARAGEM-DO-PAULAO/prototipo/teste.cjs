// Percorre o protótipo como comprador e vendedor. Uso: node teste.cjs [pasta-para-prints]
const {chromium}=require('playwright'),path=require('path'),assert=require('assert');
(async()=>{const out=process.argv[2],b=await chromium.launch(),errs=[];
const ctx=await b.newContext({viewport:{width:1280,height:850},locale:'pt-BR'}),p=await ctx.newPage();
p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>m.type()=='error'&&!/ERR_|Failed to load/.test(m.text())&&errs.push(m.text()));
const url='file://'+path.join(__dirname,'index.html'),go=h=>p.evaluate(h=>{location.hash=h},h).then(()=>p.waitForTimeout(60)),c=t=>p.getByRole('button',{name:t,exact:true}).click(),shot=n=>out&&p.screenshot({path:`${out}/${n}.png`});
const ok=(n,v)=>{assert(v,n);console.log('ok  '+n)},txt=()=>p.innerText('#app');
await p.goto(url);await p.waitForTimeout(700);await shot('home-a');await c('Perua');await shot('home-b');await c('Oficina');
await go('p-furadeira');await p.fill('#cep','01001-000');await c('Calcular');ok('frete aparece no produto',/SEDEX/.test(await txt()));await shot('produto');
await p.fill('#perg','<img src=x onerror=window.xss=1>');await c('Perguntar');ok('pergunta com HTML vira texto',(await txt()).includes('<img src=x')&&!await p.evaluate(()=>window.xss));
await go('carrinho');await p.fill('#cup','PAULAO10');await c('Aplicar');ok('cupom aplica',/Cupom/.test(await p.innerText('.side dl')));
await go('checkout');await c('Continuar para entrega');await shot('checkout');await c('Continuar para pagamento');await c('Revisar pedido');
// 249,90+129,90=379,80; cupom 37,98; Pix 5% de 341,82=17,09; frete PAC 14,90+5*2,10=25,40 → 350,13
ok('total confere',(await txt()).replace(/\s/g,' ').includes('R$ 350,13'));
await p.getByRole('button',{name:/Fechar pedido/}).click();await p.waitForTimeout(80);ok('pedido 1043 aguardando',/Falta pagar/.test(await txt()));
await c('Simular pagamento aprovado');await go('venda-1043');await c('Começar a preparar');
ok('etiqueta travada sem documento',await p.getByRole('button',{name:/Comprar etiqueta/}).isDisabled());ok('postar travado sem rastreio',await p.getByRole('button',{name:'Marcar como postado'}).isDisabled());
await c('Preencher chave de exemplo');await c('Anexar');await p.getByRole('button',{name:/Comprar etiqueta/}).click();await shot('venda');await c('Marcar como postado');await c('Simular “em trânsito”');await c('Simular entrega');
await go('pedido-1043');ok('comprador vê entregue e rastreio',/EX000001043BR/.test(await txt()));await shot('pedido');
await c('Devolver em até 7 dias');await go('venda-1043');await c('Recebi o produto, reembolsar');ok('devolvido',/Devolvido e reembolsado/.test(await txt()));
await go('pedido-1042');ok('pedido de outro comprador não abre',/não é sua/.test(await txt()));
await go('p-panela');await c('Pôr no carrinho');await go('carrinho');await p.fill('#cup','PAULAO10');await c('Aplicar');ok('cupom não vale 2ª vez',!/Cupom/.test(await p.innerText('.side dl')));
await go('anunciar');for(const[k,v]of Object.entries({'n-t':'Rede de descanso azul','n-p':'1.149,90','n-g':'1200','n-a':'10','n-l':'30','n-k':'40'}))await p.fill('#'+k,v);await p.selectOption('#n-c','Outra categoria');await p.fill('#n-o','Lazer');await c('Publicar anúncio');await p.waitForTimeout(80);
ok('anúncio criado com preço certo',(await txt()).includes('1.149,90'));await go('busca');ok('categoria nova espera aprovação',!(await txt()).includes('Rede de descanso'));
await go('painel');await shot('painel');await go('constructor');ok('rota inexistente',/Não encontramos/.test(await txt()));
for(const w of[360,700,1280])for(const id of['Oficina','Perua']){await p.setViewportSize({width:w,height:800});await c(id);for(const r of['inicio','busca','p-tenis','p-carro','carrinho','checkout','pedidos','pedido-1041','painel','vendas','venda-1042','anuncios','anunciar','perguntas','financeiro']){await go(r);const o=await p.evaluate(()=>[...document.querySelectorAll('#app *,header *')].some(e=>!e.closest('.cats,svg,.pn nav')&&e.getBoundingClientRect().right>innerWidth+1));assert(!o,`transborda ${w} ${id} ${r}`)}}
ok('15 telas sem transbordar em 360, 700 e 1280 px, nas 2 identidades',true);
await p.setViewportSize({width:390,height:844});await c('Perua');await go('inicio');await shot('m-home');await go('p-tenis');ok('no celular a compra vem antes da ficha',await p.evaluate(()=>document.querySelector('[data-a^=buy]').getBoundingClientRect().top<[...document.querySelectorAll('h2')].find(h=>/Ficha/.test(h.textContent)).getBoundingClientRect().top));await shot('m-produto');await go('vendas');await shot('m-vendas');
await p.emulateMedia({colorScheme:'dark'});await go('p-fone');await shot('m-escuro');
assert.deepEqual(errs,[]);console.log('ok  nenhum erro de script');await b.close()})().catch(e=>{console.error('FALHOU',e.message);process.exit(1)});
