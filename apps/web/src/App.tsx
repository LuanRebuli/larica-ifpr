import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChefHat, CircleAlert, Layers, MapPin, Minus, PackageCheck, Plus, ReceiptText, RefreshCw, ShieldCheck, ShoppingBag, ShoppingCart, Truck, Utensils, X } from 'lucide-react';
import { FoodArt } from './FoodArt';
import type { CartItem, CartValidation, Entry, Option, Order, Product, Restaurant } from './types';
import { money, restaurantSchema, productSchema, cartValidationSchema, orderSchema } from './types';
import { z } from 'zod';
import { request } from './api';

type Screen = 'stores' | 'menu' | 'cart' | 'checkout' | 'track' | 'restaurant' | 'delivery';
type Role = 'cliente' | 'restaurante' | 'entregador';
const statusNames: Record<string, string> = { RECEBIDO: 'Pedido recebido', EM_PREPARO: 'Em preparo', PRONTO: 'Pronto para retirada', SAIU_PARA_ENTREGA: 'Saiu para entrega', ENTREGUE: 'Entregue' };
const steps = ['RECEBIDO', 'EM_PREPARO', 'PRONTO', 'SAIU_PARA_ENTREGA', 'ENTREGUE'];


function Logo({ compact = false }: { compact?: boolean }) { return <div className={`brand ${compact ? 'brand-compact' : ''}`}><img src="/larica-logo.png" width={2046} height={609} alt="Larica" /></div>; }
function Price({ value, large = false }: { value: number; large?: boolean }) { return <strong className={large ? 'price-large' : ''}>{money(value)}</strong>; }
function PaymentNote() { return <span className="sim-note"><Check size={16} /> Pagamento simulado, sem cobrança</span>; }
function ErrorBox({ children }: { children: React.ReactNode }) { return <div className="error-box" role="alert"><CircleAlert size={18} /><span>{children}</span></div>; }

export default function App() {
  const [screen, setScreen] = useState<Screen>('stores');
  const [role, setRole] = useState<Role>('cliente');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [catalog, setCatalog] = useState<Record<string, Product>>({});
  const submittingRef = useRef(false);
  const [loadError, setLoadError] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [validation, setValidation] = useState<CartValidation | null>(null);
  const [cartPending, setCartPending] = useState(false);
  const [customizing, setCustomizing] = useState<Product | null>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const customizeTrigger = useRef<HTMLButtonElement | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [customValidation, setCustomValidation] = useState<CartValidation | null>(null);
  const [customPending, setCustomPending] = useState(false);
  const [error, setError] = useState('');
  const [checkoutAddress, setCheckoutAddress] = useState('');
  const [payment, setPayment] = useState('PIX');
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState<Order | null>(() => { try { const raw = localStorage.getItem('larica-order'); return raw ? orderSchema.parse(JSON.parse(raw)) : null; } catch { return null; } });
  const [orders, setOrders] = useState<Order[]>([]);
  const validationSeq = useRef(0); const customSeq = useRef(0);

  const loadRestaurants = useCallback(async () => { setLoadError(''); try { setRestaurants(await request('/restaurantes', z.array(restaurantSchema))); } catch (e) { setLoadError((e as Error).message); } }, []);
  useEffect(() => { void loadRestaurants(); }, [loadRestaurants]);
  useEffect(() => { window.scrollTo(0, 0); }, [screen]);
  const openRestaurant = async (item: Restaurant) => {
    setLoadError(''); setError(''); setRestaurant(item); setProducts([]);
    try { const loaded = await request(`/restaurantes/${item.id}/produtos`, z.array(productSchema)); setProducts(loaded); setCatalog(prev => ({ ...prev, ...Object.fromEntries(loaded.map(p => [p.id, p])) })); setScreen('menu'); } catch (e) { setLoadError((e as Error).message); }
  };
  const validateItems = useCallback(async (items: Entry[], setter: (v: CartValidation | null) => void, pending: (v: boolean) => void, isCurrent: () => boolean) => {
    if (!items.length) { setter(null); pending(false); return; }
    pending(true);
    try { const result = await request('/carrinho/validar', cartValidationSchema, { method: 'POST', body: JSON.stringify({ itens: items }) }); if (isCurrent()) setter(result); }
    catch (e) { if (isCurrent()) { setter({ itens: [], subtotal: 0, taxaEntrega: 600, total: 600, erros: [{ indice: 0, codigo: 'REDE', mensagem: (e as Error).message }] }); } }
    finally { if (isCurrent()) pending(false); }
  }, []);
  useEffect(() => {
    const current = ++validationSeq.current;
    if (!cart.length) { setValidation(null); setCartPending(false); return; }
    setValidation(null); setCartPending(true);
    const timer = window.setTimeout(() => { void validateItems(cart.map(({ key: _key, ...item }) => item), setValidation, setCartPending, () => validationSeq.current === current); }, 260);
    return () => window.clearTimeout(timer);
  }, [cart, validateItems]);
  useEffect(() => {
    const current = ++customSeq.current;
    if (!customizing) { setCustomValidation(null); setCustomPending(false); return; }
    setCustomValidation(null); setCustomPending(true);
    const timer = window.setTimeout(() => { void validateItems([{ produtoId: customizing.id, quantidade: 1, opcoes: chosen }], setCustomValidation, setCustomPending, () => customSeq.current === current); }, 250);
    return () => window.clearTimeout(timer);
  }, [customizing, chosen, validateItems]);

  const toggleChoice = (option: Option) => {
    if (!option.disponivel) return;
    const selected = chosen.includes(option.id);
    let next = chosen.filter(id => id !== option.id);
    if (!selected) {
      if (option.grupo === 'sabor' && chosen.filter(id => customizing?.opcoes.find(o => o.id === id)?.grupo === 'sabor').length >= 2) { setError('Pizza pode ter no máximo 2 sabores. Remova um sabor para escolher outro.'); return; }
      const maxAdd = customizing?.tipo === 'PIZZA' ? 2 : 3;
      if (option.grupo === 'adicional' && chosen.filter(id => customizing?.opcoes.find(o => o.id === id)?.grupo === 'adicional').length >= maxAdd) { setError(`Você pode escolher até ${maxAdd} adicionais.`); return; }
      if (['pao', 'ponto', 'tamanho', 'borda'].includes(option.grupo)) next = next.filter(id => customizing?.opcoes.find(o => o.id === id)?.grupo !== option.grupo);
      next.push(option.id);
    }
    setError(''); setChosen(next);
  };
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!customizing || !dialog) return;
    const trigger = customizeTrigger.current;
    const backdrop = dialog.parentElement;
    const background = Array.from(backdrop?.parentElement?.children ?? [])
      .filter((element): element is HTMLElement => element instanceof HTMLElement && element !== backdrop);
    background.forEach(element => { element.inert = true; });
    dialog.querySelector('button')?.focus({ preventScroll: true });

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setCustomizing(null);
      }
      if (event.key !== 'Tab' || !dialog) return;
      const buttons = dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus({ preventScroll: true });
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus({ preventScroll: true });
      }
    }

    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      background.forEach(element => { element.inert = false; });
      trigger?.focus({ preventScroll: true });
    };
  }, [customizing]);

  const startCustomize = (product: Product, trigger: HTMLButtonElement) => {
    if (!product.disponivel) return;
    customizeTrigger.current = trigger;
    setChosen(product.tipo === 'HAMBURGUER' ? [product.opcoes.find(o => o.grupo === 'pao' && o.nome === 'Tradicional')?.id, product.opcoes.find(o => o.grupo === 'ponto' && o.nome === 'Ao ponto')?.id].filter((id): id is string => Boolean(id)) : []);
    setCustomValidation(null); setError(''); setCustomizing(product);
  };
  const addToCart = () => {
    if (!customizing || customPending || !customValidation || customValidation.erros.length || !customValidation.itens.length) return;
    const key = `${Date.now()}-${Math.random()}`;
    setCart(prev => [...prev, { key, produtoId: customizing.id, quantidade: 1, opcoes: [...chosen], observacao: '' }]);
    setCustomizing(null); setScreen('menu'); setError('');
  };
  const updateItem = (key: string, patch: Partial<CartItem>) => setCart(prev => prev.map(item => item.key === key ? { ...item, ...patch } : item));
  const removeItem = (key: string) => setCart(prev => prev.filter(item => item.key !== key));
  const cartIsValid = Boolean(validation && !cartPending && validation.erros.length === 0 && validation.itens.length === cart.length);
  const createOrder = async () => {
    if (submittingRef.current || !cartIsValid || !checkoutAddress.trim()) { if (!checkoutAddress.trim()) setError('Informe o endereço de entrega para continuar.'); return; }
    submittingRef.current = true; setSubmitting(true); setError('');
    try { const created = await request('/pedidos', orderSchema, { method: 'POST', body: JSON.stringify({ itens: cart.map(({ key: _key, ...item }) => item), endereco: checkoutAddress, pagamento: payment }) }); setOrder(created); localStorage.setItem('larica-order', JSON.stringify(created)); setCart([]); setScreen('track'); }
    catch (e) { setError((e as Error).message); } finally { submittingRef.current = false; setSubmitting(false); }
  };
  const refreshOrder = async () => { if (!order) return; setError(''); try { const current = await request(`/pedidos/${order.id}`, orderSchema); setOrder(current); localStorage.setItem('larica-order', JSON.stringify(current)); } catch (e) { setError((e as Error).message); } };
  const loadOrders = async () => { setError(''); try { setOrders(await request('/restaurante/pedidos', z.array(orderSchema))); } catch (e) { setError((e as Error).message); } };
  useEffect(() => { if (screen === 'restaurant' || screen === 'delivery') void loadOrders(); }, [screen]);
  const updateStatus = async (id: string, status: string) => { try { const updated = await request(`/pedidos/${id}/status`, orderSchema, { method: 'PATCH', body: JSON.stringify({ status }) }); setOrders(prev => prev.map(o => o.id === id ? updated : o)); if (order?.id === id) { setOrder(updated); localStorage.setItem('larica-order', JSON.stringify(updated)); } } catch (e) { setError((e as Error).message); } };
  const cartCount = cart.reduce((sum, item) => sum + item.quantidade, 0);
  const pick = (product: Product | undefined, ids: string[]) => product ? product.opcoes.filter(o => ids.includes(o.id)) : [];
  const kindOf = (produtoId: string, opts: Option[]): 'HAMBURGUER' | 'PIZZA' => catalog[produtoId]?.tipo ?? (opts.some(o => o.grupo === 'sabor' || o.grupo === 'tamanho') ? 'PIZZA' : 'HAMBURGUER');
  const sample = (product: Product) => product.tipo === 'PIZZA'
    ? product.opcoes.filter(o => (o.grupo === 'tamanho' && o.nome === 'G') || (o.grupo === 'sabor' && ['Marguerita', 'Calabresa'].includes(o.nome)))
    : product.opcoes.filter(o => (o.grupo === 'pao' && o.nome === 'Tradicional') || (o.grupo === 'ponto' && o.nome === 'Ao ponto'));
  const productLine = (product: Product) => product.tipo === 'PIZZA' ? 'Tamanho, até 2 sabores, borda e adicionais.' : product.nome.includes('Duplo') ? 'Duas carnes, alface, tomate, cebola e molho.' : product.nome.includes('Larica') ? 'Alface, tomate, picles e molho especial da casa.' : 'Alface, tomate, cebola e molho.';
  const selectedNow = customizing ? pick(customizing, chosen) : [];
  const stepIndex = order ? steps.indexOf(order.status) : 0;

  return <div className="app-shell" data-profile={role} data-screen={screen}>
    <header className="topbar">
      <button className="brand-button" aria-label="Larica, início" onClick={() => { setScreen('stores'); setRole('cliente'); }}><Logo compact /></button>
      <nav className="main-nav" aria-label="Perfis">
        <button className={screen === 'stores' || screen === 'menu' ? 'nav-active' : ''} aria-current={screen === 'stores' || screen === 'menu' ? 'page' : undefined} onClick={() => { setScreen('stores'); setRole('cliente'); }}>Cardápio</button>
        <button className={screen === 'restaurant' ? 'nav-active' : ''} aria-current={screen === 'restaurant' ? 'page' : undefined} onClick={() => { setRole('restaurante'); setScreen('restaurant'); }}>Restaurante</button>
        <button className={screen === 'delivery' ? 'nav-active' : ''} aria-current={screen === 'delivery' ? 'page' : undefined} onClick={() => { setRole('entregador'); setScreen('delivery'); }}>Entregas</button>
      </nav>
      <div className="top-actions">
        {order && <button className="icon-button tracking-link" onClick={() => { setRole('cliente'); setScreen('track'); }}><PackageCheck size={18} /><span>Acompanhar</span></button>}
        <button className="cart-button" onClick={() => { setRole('cliente'); setScreen('cart'); }}><ShoppingCart size={18} /><span>Carrinho</span>{cartCount > 0 && <b>{cartCount}</b>}</button>
      </div>
    </header>
    <main className="page-wrap">
      {loadError && <div className="page-error"><ErrorBox>{loadError}</ErrorBox><button className="button button-outline" onClick={() => restaurant ? void openRestaurant(restaurant) : void loadRestaurants()}><RefreshCw size={16} /> Tentar novamente</button></div>}

      {screen === 'stores' && <section className="hero-screen">
        <div className="hero-copy">
          <span className="eyebrow">Feito na hora, do seu jeito</span>
          <h1>A fome pediu.<br /><em>A gente montou.</em></h1>
          <p>Escolha a casa, monte cada camada e veja o preço confirmado antes de pedir.</p>
          <div className="hero-actions"><button className="button button-primary button-large" onClick={() => document.getElementById('stores')?.scrollIntoView({ behavior: 'smooth' })}>Escolher meu pedido <ArrowRight size={18} /></button><PaymentNote /></div>
          <ul className="hero-points"><li><Layers size={18} /> Monte camada por camada</li><li><ShieldCheck size={18} /> Preço calculado pelo servidor</li><li><Truck size={18} /> Acompanhe até a entrega</li></ul>
        </div>
        <div className="hero-art">
          <div className="hero-stage">
            <img src="/larica-logo.png" width={2046} height={609} alt="" />
            <FoodArt className="hero-burger" tipo="HAMBURGUER" nome="Hero" decorative selected={[demo('pao', 'Brioche'), demo('adicional', 'Queijo'), demo('adicional', 'Bacon')]} />
            <FoodArt className="hero-pizza" tipo="PIZZA" nome="Hero" decorative selected={[demo('tamanho', 'G'), demo('sabor', 'Marguerita'), demo('sabor', 'Calabresa'), demo('borda', 'Catupiry')]} />
            <span className="hero-tag hero-tag-burger">Queijo e bacon</span>
            <span className="hero-tag hero-tag-pizza">Meio a meio</span>
          </div>
        </div>
        <div id="stores" className="store-section">
          <div className="section-heading"><div><span className="eyebrow">Duas casas</span><h2>Por onde vamos começar?</h2></div></div>
          {loadError ? null : restaurants.length === 0 ? <div className="store-grid store-loading" aria-busy="true"><div /><div /></div> : <div className="store-grid">{restaurants.map(item => { const pizza = item.tipo === 'PIZZARIA'; return <button key={item.id} className={`store-card ${pizza ? 'store-pizza' : 'store-burger'}`} onClick={() => void openRestaurant(item)}>
            <span className="store-art">{pizza ? <FoodArt tipo="PIZZA" nome={item.nome} decorative selected={[demo('tamanho', 'G'), demo('sabor', 'Quatro queijos'), demo('sabor', 'Frango com catupiry')]} /> : <FoodArt tipo="HAMBURGUER" nome={item.nome} decorative selected={[demo('adicional', 'Queijo')]} />}</span>
            <span className="store-card-body"><span className="store-type">{pizza ? 'Pizzas artesanais' : 'Hambúrgueres da casa'}</span><h3>{item.nome}</h3><span className="store-desc">{pizza ? 'Até dois sabores, borda e adicionais.' : 'Pão, ponto da carne e cada ingrediente.'}</span><span className="store-link">Ver cardápio <ArrowRight size={17} /></span></span>
          </button>; })}</div>}
        </div>
      </section>}

      {screen === 'menu' && restaurant && <section className="menu-screen">
        <button className="back-link" onClick={() => setScreen('stores')}><ArrowLeft size={18} /> Todas as lojas</button>
        <div className={`menu-heading ${restaurant.tipo === 'PIZZARIA' ? 'menu-pizza' : 'menu-burger'}`}><div><span className="eyebrow">{restaurant.tipo === 'PIZZARIA' ? 'Pizzas artesanais' : 'Hambúrgueres da casa'}</span><h1>{restaurant.nome}</h1><p>{restaurant.tipo === 'PIZZARIA' ? 'Uma massa, do seu jeito: escolha tamanho, sabores e borda.' : 'Escolha a base e ajuste pão, ponto e ingredientes.'}</p></div></div>
        <div className={`product-grid ${products.length === 1 ? 'product-grid-single' : ''}`}>{products.map(product => <article className={`product-card ${!product.disponivel ? 'product-unavailable' : ''}`} key={product.id}>
          <div className={`product-art ${product.tipo === 'PIZZA' ? 'product-pizza' : ''}`}><FoodArt tipo={product.tipo} nome={product.nome} all={product.opcoes} selected={sample(product)} muted={!product.disponivel} decorative />{!product.disponivel && <span className="sold-out">Indisponível hoje</span>}</div>
          <div className="product-body"><div className="product-kicker">{product.tipo === 'PIZZA' ? 'Monte sua pizza' : 'Hambúrguer'}</div><h3>{product.nome}</h3><p>{productLine(product)}</p>
            <div className="product-bottom"><div className="product-price"><small>A partir de</small><Price value={product.precoInicial ?? product.precoBase} /></div><button className="button button-primary" disabled={!product.disponivel} onClick={event => startCustomize(product, event.currentTarget)}>{product.disponivel ? 'Personalizar' : 'Sem estoque'} {product.disponivel && <ArrowRight size={17} />}</button></div>
          </div>
        </article>)}</div>
      </section>}

      {screen === 'cart' && <section className="checkout-layout">
        <div className="checkout-main"><button className="back-link" onClick={() => setScreen(restaurant ? 'menu' : 'stores')}><ArrowLeft size={18} /> Voltar ao cardápio</button><span className="eyebrow">Seu pedido</span><h1>Carrinho</h1>
          {cart.length === 0 ? <div className="empty-state"><div className="empty-icon"><ShoppingBag size={26} /></div><h3>Seu carrinho está esperando.</h3><p>Escolha algo no cardápio e personalize do seu jeito.</p><button className="button button-primary" onClick={() => setScreen('stores')}>Ver lojas <ArrowRight size={17} /></button></div> : <div className="cart-list">{cart.map((item, i) => { const product = catalog[item.produtoId]; const priced = validation?.itens.find(v => v.produtoId === item.produtoId && v.quantidade === item.quantidade && v.opcoes.map(o => o.id).sort().join() === item.opcoes.slice().sort().join()); const selected = pick(product, item.opcoes); return <article className="cart-item" key={item.key}>
            <div className={`cart-thumb ${product?.tipo === 'PIZZA' ? 'thumb-pizza' : ''}`}><FoodArt tipo={product?.tipo ?? 'HAMBURGUER'} nome={product?.nome ?? ''} all={product?.opcoes} selected={selected} decorative /></div>
            <div className="cart-item-body"><div className="cart-item-head"><div><small>{product?.tipo === 'PIZZA' ? 'Pizza personalizada' : 'Hambúrguer'}</small><h3>{priced?.nome ?? product?.nome ?? item.produtoId}</h3></div><button className="remove-button" aria-label="Remover item" onClick={() => removeItem(item.key)}><X size={18} /></button></div>
              <div className="selected-summary">{item.opcoes.map(id => (() => { const option = product?.opcoes.find(o => o.id === id); return option ? `${option.grupo === 'ingrediente' ? 'Sem ' : ''}${option.nome}` : undefined; })()).filter(Boolean).join(' · ') || 'Opções em seleção'}</div>
              <label className="observation-label">Observação <span>{(item.observacao ?? '').length}/100</span><input maxLength={100} value={item.observacao ?? ''} placeholder="Ex.: sem guardanapo" onChange={e => updateItem(item.key, { observacao: e.target.value })} /></label>
              <div className="cart-item-foot"><div className="quantity-control"><button aria-label="Diminuir quantidade" onClick={() => item.quantidade > 1 ? updateItem(item.key, { quantidade: item.quantidade - 1 }) : removeItem(item.key)}><Minus size={16} /></button><strong>{item.quantidade}</strong><button aria-label="Aumentar quantidade" onClick={() => updateItem(item.key, { quantidade: item.quantidade + 1 })}><Plus size={16} /></button></div><div className="item-price">{priced ? <><small>Unitário {money(priced.precoUnitario)}</small><Price value={priced.subtotal} /></> : <span className="price-wait">{cartPending ? 'Atualizando…' : 'Verificando preço'}</span>}</div></div>
              {validation?.erros.filter(err => err.indice === i).map(err => <ErrorBox key={err.codigo}>{err.mensagem}</ErrorBox>)}
            </div>
          </article>; })}</div>}
        </div>
        <aside className="summary-card"><div className="summary-heading"><span>Resumo</span><ShoppingBag size={18} /></div><div className="summary-rows"><div><span>Subtotal</span><span>{validation ? money(validation.subtotal) : '—'}</span></div><div><span>Entrega</span><span>{validation ? money(validation.taxaEntrega) : '—'}</span></div></div><div className="summary-total"><span>Total</span><strong>{validation ? money(validation.total) : '—'}</strong></div>{cart.length > 0 && (validation?.erros.length || validation?.itens.length !== cart.length) && !cartPending && <ErrorBox>{validation?.erros[0]?.mensagem || 'Revise os itens para continuar.'}</ErrorBox>}<button className="button button-primary summary-action" disabled={!cart.length || !cartIsValid} onClick={() => { setScreen('checkout'); setError(''); }}>Continuar <ArrowRight size={18} /></button><PaymentNote /><div className="summary-safe"><ShieldCheck size={16} /> Os valores vêm do servidor, em centavos.</div></aside>
      </section>}

      {screen === 'checkout' && <section className="checkout-layout">
        <div className="checkout-main"><button className="back-link" onClick={() => setScreen('cart')}><ArrowLeft size={18} /> Voltar ao carrinho</button><span className="eyebrow">Quase lá</span><h1>Onde entregamos?</h1><p className="lead-copy">Só falta o endereço para levar seu pedido.</p>
          <div className="form-card"><label className="field-label" htmlFor="address">Endereço de entrega <span>obrigatório</span></label><div className="input-with-icon"><MapPin size={20} /><input id="address" value={checkoutAddress} onChange={e => setCheckoutAddress(e.target.value)} placeholder="Rua, número, bairro e complemento" autoComplete="street-address" aria-required="true" aria-describedby="address-hint" /></div><p id="address-hint" className="field-hint">Confira o número e o bairro antes de confirmar.</p></div>
          <div className="form-card payment-card"><div className="form-section-heading"><div><span className="eyebrow">Pagamento</span><h3>Como prefere pagar?</h3></div><span className="sim-pill">100% simulado</span></div><div className="payment-options">{[['PIX', 'Pix', 'Aprovação simulada'], ['CARTAO', 'Cartão', 'Sem dados de cartão'], ['DINHEIRO', 'Dinheiro', 'Na entrega']].map(([code, label, hint]) => <button key={code} className={`payment-option ${payment === code ? 'payment-selected' : ''}`} aria-pressed={payment === code} onClick={() => { if (code) setPayment(code); }}><span className="radio-dot" /><span className="pay-label">{label}<small>{hint}</small></span>{payment === code && <Check className="pay-check" size={18} />}</button>)}</div><PaymentNote /></div>
          {error && <ErrorBox>{error}</ErrorBox>}
        </div>
        <aside className="summary-card"><div className="summary-heading"><span>Seu pedido</span><ShoppingBag size={18} /></div>{validation?.itens.map((item, i) => <div className="summary-product" key={`${item.produtoId}-${i}`}><span>{item.quantidade} × {item.nome}</span><strong>{money(item.subtotal)}</strong><small>{item.opcoes.map(o => o.nome).join(' · ')}</small></div>)}<div className="summary-rows"><div><span>Subtotal</span><span>{validation ? money(validation.subtotal) : '—'}</span></div><div><span>Entrega</span><span>{validation ? money(validation.taxaEntrega) : '—'}</span></div></div><div className="summary-total"><span>Total</span><strong>{validation ? money(validation.total) : '—'}</strong></div><button disabled={!cartIsValid || !checkoutAddress.trim() || submitting} className="button button-primary submit-order" onClick={() => void createOrder()}>{submitting ? 'Confirmando pedido…' : 'Confirmar pedido'} <ArrowRight size={18} /></button><p className="no-charge-note">Nenhum dado real de pagamento é solicitado ou cobrado.</p><PaymentNote /></aside>
      </section>}

      {screen === 'track' && <section className="track-page"><button className="back-link" onClick={() => setScreen('stores')}><ArrowLeft size={18} /> Voltar ao cardápio</button>
        {order ? <>
          <div className="track-header"><div><span className="eyebrow">Acompanhamento</span><h1>{order.status === 'ENTREGUE' ? 'Bom apetite!' : 'Estamos cuidando disso.'}</h1><p>Pedido <strong>#{order.id.slice(0, 8).toUpperCase()}</strong> · {new Date(order.criadoEm).toLocaleString('pt-BR')}</p></div><button className="button button-outline" onClick={() => void refreshOrder()}><RefreshCw size={17} /> Atualizar status</button></div>
          <div className="track-card"><div className="track-status-top"><span className={`status-badge status-${order.status.toLowerCase()}`}><span />{statusNames[order.status] ?? order.status}</span><span className="track-total">Total <strong>{money(order.total)}</strong></span></div>
            <div className="track-progress" aria-hidden="true"><span style={{ width: `${(stepIndex / (steps.length - 1)) * 100}%` }} /></div>
            <div className="timeline" role="list">{steps.map((step, i) => { const active = stepIndex >= i; return <div className={`timeline-step ${active ? 'step-done' : ''} ${order.status === step ? 'step-current' : ''}`} key={step} role="listitem" aria-current={order.status === step ? 'step' : undefined}><div className="timeline-icon" aria-hidden="true">{i === 0 ? <ReceiptText size={20} /> : i === 1 ? <ChefHat size={20} /> : i === 2 ? <PackageCheck size={20} /> : i === 3 ? <Truck size={20} /> : <Check size={20} />}</div><strong>{statusNames[step]}</strong></div>; })}</div>
          </div>
          <div className="order-detail-card"><div className="summary-heading"><span>Detalhes do pedido</span><span className="sim-pill">Pagamento simulado</span></div>{order.itens.map((item, i) => { const kind = kindOf(item.produtoId, item.opcoesSnapshot); return <div className="order-detail-item" key={item.id ?? i}><div className="order-thumb"><FoodArt tipo={kind} nome={item.nomeSnapshot} all={catalog[item.produtoId]?.opcoes} selected={item.opcoesSnapshot} decorative /></div><div className="order-detail-copy"><div className="order-name"><strong>{item.quantidade} × {item.nomeSnapshot}</strong><Price value={item.precoUnitario * item.quantidade} /></div><div className="order-options">{item.opcoesSnapshot.map(o => <span key={o.id}>{o.grupo === 'ingrediente' ? `Sem ${o.nome}` : o.nome}{o.acrescimo > 0 ? ` + ${money(o.acrescimo)}` : ''}</span>)}</div>{item.observacao && <small className="order-observation">Obs.: {item.observacao}</small>}</div></div>; })}<div className="detail-footer"><span><MapPin size={16} /> {order.endereco}</span><strong>{order.pagamento} · {order.resultadoPagamento}</strong></div></div>
        </> : <div className="empty-state"><div className="empty-icon"><PackageCheck size={26} /></div><h3>Nenhum pedido por aqui.</h3><p>Assim que confirmar um pedido, você acompanha cada etapa nesta tela.</p><button className="button button-primary" onClick={() => setScreen('stores')}>Escolher uma loja <ArrowRight size={17} /></button></div>}
      </section>}

      {(screen === 'restaurant' || screen === 'delivery') && <section className="ops-page">
        <div className="ops-heading"><div><span className="eyebrow">Modo demonstração · {screen === 'restaurant' ? 'Cozinha' : 'Entregas'}</span><h1>{screen === 'restaurant' ? 'Painel do restaurante' : 'Painel do entregador'}</h1><p>{screen === 'restaurant' ? 'Pedidos em ordem de chegada. Cada etapa avança uma vez.' : 'Retire os pedidos prontos e confirme quando entregar.'}</p></div><button className="button button-outline" onClick={() => void loadOrders()}><RefreshCw size={17} /> Atualizar fila</button></div>
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="ops-stats"><div><span>Na fila</span><strong>{orders.filter(o => o.status !== 'ENTREGUE').length}</strong></div><div><span>{screen === 'restaurant' ? 'Em preparo' : 'Prontos'}</span><strong>{orders.filter(o => screen === 'restaurant' ? o.status === 'EM_PREPARO' : o.status === 'PRONTO').length}</strong></div><div><span>Entregues</span><strong>{orders.filter(o => o.status === 'ENTREGUE').length}</strong></div></div>
        {(() => { const visible = orders.filter(o => screen === 'restaurant' ? ['RECEBIDO', 'EM_PREPARO', 'PRONTO'].includes(o.status) : ['PRONTO', 'SAIU_PARA_ENTREGA'].includes(o.status)); return visible.length === 0 ? <div className="empty-state ops-empty"><div className="empty-icon"><Utensils size={26} /></div><h3>A fila está tranquila.</h3><p>{screen === 'restaurant' ? 'Pedidos confirmados aparecem aqui em ordem de criação.' : 'Pedidos prontos para retirada aparecem aqui.'}</p></div> : <div className="ops-list">{visible.map(o => <article className={`ops-card ops-${o.status.toLowerCase()}`} key={o.id}>
          <div className="ops-card-head"><div><h3>#{o.id.slice(0, 8).toUpperCase()}</h3><small>{new Date(o.criadoEm).toLocaleString('pt-BR')}</small></div><span className={`status-badge status-${o.status.toLowerCase()}`}><span />{statusNames[o.status]}</span></div>
          <div className="ops-items">{o.itens.map((item, ix) => <div className="ops-item" key={item.id ?? ix}><div className="ops-thumb"><FoodArt tipo={kindOf(item.produtoId, item.opcoesSnapshot)} nome={item.nomeSnapshot} all={catalog[item.produtoId]?.opcoes} selected={item.opcoesSnapshot} decorative /></div><div className="ops-item-copy"><strong>{item.quantidade} × {item.nomeSnapshot}</strong><span>{money(item.precoUnitario * item.quantidade)}</span><small>{item.opcoesSnapshot.map(x => `${x.grupo === 'ingrediente' ? 'Sem ' : ''}${x.nome}`).join(' · ')}</small>{item.observacao && <small className="ops-note">Observação: {item.observacao}</small>}</div></div>)}</div>
          <div className="ops-card-foot"><div className="ops-address"><MapPin size={16} /><span>{o.endereco}</span></div><div className="ops-total"><span>{o.pagamento} · simulado</span><strong>{money(o.total)}</strong></div></div>
          {screen === 'restaurant' && (o.status === 'RECEBIDO' || o.status === 'EM_PREPARO') && <button className="button button-primary ops-action" onClick={() => void updateStatus(o.id, o.status === 'RECEBIDO' ? 'EM_PREPARO' : 'PRONTO')}>{o.status === 'RECEBIDO' ? <><ChefHat size={18} /> Iniciar preparo</> : <><Check size={18} /> Marcar como pronto</>}</button>}
          {screen === 'restaurant' && o.status === 'PRONTO' && <p className="ops-wait"><Truck size={16} /> Aguardando o entregador</p>}
          {screen === 'delivery' && <button className="button button-primary ops-action" onClick={() => void updateStatus(o.id, o.status === 'PRONTO' ? 'SAIU_PARA_ENTREGA' : 'ENTREGUE')}>{o.status === 'PRONTO' ? <><Truck size={18} /> Confirmar retirada</> : <><PackageCheck size={18} /> Confirmar entrega</>}</button>}
        </article>)}</div>; })()}
      </section>}
    </main>

    {customizing && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setCustomizing(null); }}><section ref={dialogRef} className={`custom-modal ${customizing.tipo === 'PIZZA' ? 'modal-pizza' : 'modal-burger'}`} role="dialog" aria-modal="true" aria-labelledby="custom-title">
      <header className="modal-header"><div><span className="eyebrow">Personalize do seu jeito</span><h2 id="custom-title">{customizing.nome}</h2></div><button className="close-button" onClick={() => setCustomizing(null)} aria-label="Fechar"><X size={22} /></button></header>
      <div className="custom-body">
        <div className="custom-preview"><FoodArt tipo={customizing.tipo} nome={customizing.nome} all={customizing.opcoes} selected={selectedNow} title={`Prévia: ${customizing.nome}${selectedNow.length ? `, ${selectedNow.map(o => o.grupo === 'ingrediente' ? `sem ${o.nome}` : o.nome).join(', ')}` : ''}`} /><p className="preview-caption">{selectedNow.length ? selectedNow.map(o => o.grupo === 'ingrediente' ? `Sem ${o.nome}` : o.nome).join(' · ') : customizing.tipo === 'PIZZA' ? 'Escolha o tamanho e os sabores' : 'Monte do seu jeito'}</p></div>
        <div className="custom-scroll">{customizing.tipo === 'HAMBURGUER' ? <><OptionGroup title="Escolha o pão" hint="Obrigatório · 1 opção" options={customizing.opcoes.filter(o => o.grupo === 'pao')} chosen={chosen} onChoose={toggleChoice} required /><OptionGroup title="Ponto da carne" hint="Obrigatório · 1 opção" options={customizing.opcoes.filter(o => o.grupo === 'ponto')} chosen={chosen} onChoose={toggleChoice} required /><OptionGroup title="Ingredientes" hint="Toque para retirar" options={customizing.opcoes.filter(o => o.grupo === 'ingrediente')} chosen={chosen} onChoose={toggleChoice} removedMode /><OptionGroup title="Adicionais" hint="Até 3 opções" options={customizing.opcoes.filter(o => o.grupo === 'adicional')} chosen={chosen} onChoose={toggleChoice} showPrice /></> : <><OptionGroup title="Tamanho" hint="Obrigatório · 1 opção" options={customizing.opcoes.filter(o => o.grupo === 'tamanho')} chosen={chosen} onChoose={toggleChoice} required showPrice /><OptionGroup title="Sabores" hint="Escolha 1 ou 2 sabores" options={customizing.opcoes.filter(o => o.grupo === 'sabor')} chosen={chosen} onChoose={toggleChoice} required showPrice /><OptionGroup title="Borda" hint="Obrigatório · 1 opção" options={customizing.opcoes.filter(o => o.grupo === 'borda')} chosen={chosen} onChoose={toggleChoice} required showPrice /><OptionGroup title="Adicionais" hint="Até 2 opções" options={customizing.opcoes.filter(o => o.grupo === 'adicional')} chosen={chosen} onChoose={toggleChoice} showPrice /></>}</div>
      </div>
      <footer className="modal-footer">{(error || !!customValidation?.erros.length) && <div className="modal-feedback">{error && <div className="modal-error" role="alert"><CircleAlert size={18} /> {error}</div>}{customValidation?.erros.map((e, i) => <div className="modal-error" role="alert" key={i}><CircleAlert size={18} /> {e.mensagem}</div>)}</div>}<div className="modal-price" aria-live="polite"><span>Preço confirmado</span><strong>{customPending ? 'Calculando…' : customValidation?.itens[0] ? money(customValidation.itens[0].precoUnitario) : '—'}</strong></div><button className="button button-primary add-button" disabled={customPending || !customValidation || customValidation.erros.length > 0 || !customValidation.itens.length} onClick={addToCart}>Adicionar ao carrinho <ArrowRight size={18} /></button><PaymentNote /></footer>
    </section></div>}
    <footer className="site-footer"><Logo compact /><span>Projeto acadêmico · IFPR Paranaguá</span><span>Pagamento simulado em todas as etapas.</span></footer>
  </div>;
}

function demo(grupo: string, nome: string): Option { return { id: `demo-${grupo}-${nome}`, produtoId: 'demo', grupo, nome, acrescimo: 0, disponivel: true }; }

function OptionGroup({ title, hint, options, chosen, onChoose, required = false, showPrice = false, removedMode = false }: { title: string; hint: string; options: Option[]; chosen: string[]; onChoose: (option: Option) => void; required?: boolean; showPrice?: boolean; removedMode?: boolean }) {
  const radio = required && !removedMode && options[0]?.grupo !== 'sabor';
  return <section className="option-group"><div className="option-group-heading"><h3>{title}{required && <span className="required-star" aria-hidden="true">*</span>}</h3><small>{hint}</small></div><div className={`option-grid ${removedMode ? 'option-grid-remove' : ''}`}>{options.map(option => { const active = chosen.includes(option.id); return <button type="button" aria-pressed={active} key={option.id} disabled={!option.disponivel} onClick={() => onChoose(option)} className={`option-tile ${active ? 'option-active' : ''} ${!option.disponivel ? 'option-disabled' : ''} ${removedMode ? 'option-remove' : ''}`}><span className={`selection-mark ${radio ? 'selection-radio' : ''}`}>{removedMode ? (active ? <X size={13} /> : <Check size={13} />) : active && <Check size={13} />}</span><span className="option-copy"><strong>{removedMode ? (active ? `Sem ${option.nome}` : `Com ${option.nome}`) : option.nome}</strong>{!option.disponivel && <small>Indisponível</small>}{showPrice && option.acrescimo > 0 && <small>+ {money(option.acrescimo)}</small>}</span></button>; })}</div></section>;
}
