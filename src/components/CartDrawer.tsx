import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, Check, MapPin, Minus, Plus, Trash2, Truck, X, Zap } from 'lucide-react';
import { useCart } from '../hooks/useCart';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useStudio } from '../context/StudioContext';

type CartDrawerProps = {
  open: boolean;
  onClose: () => void;
};

type Step = 'bag' | 'delivery' | 'details' | 'review' | 'done';
type Method = 'standard' | 'express' | 'fitting';

type Details = { name: string; email: string; phone: string; address: string; city: string; postcode: string; country: string };

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const FREE_SHIPPING = 150;
const STEPS: Step[] = ['bag', 'delivery', 'details', 'review'];
const STEP_LABEL: Record<Step, string> = { bag: 'Bag', delivery: 'Delivery', details: 'Details', review: 'Review', done: 'Done' };

const studios = [
  { id: 'oslo', name: 'Atelier North Oslo', area: 'Grünerløkka' },
  { id: 'copenhagen', name: 'Atelier North Copenhagen', area: 'Vesterbro' },
  { id: 'london', name: 'Atelier North London', area: 'Marylebone' },
];
const TIMES = ['10:30', '12:00', '13:30', '15:00', '16:30', '18:00'];

function upcomingDays(count: number) {
  const days: Date[] = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  while (days.length < count) {
    cursor.setDate(cursor.getDate() + 1);
    if (cursor.getDay() !== 0) days.push(new Date(cursor));
  }
  return days;
}

/** A stable pseudo-random "already booked" pattern so the calendar feels lived-in. */
function isBooked(studio: string, day: Date, time: string) {
  const key = `${studio}${day.toDateString()}${time}`;
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) | 0;
  return Math.abs(hash) % 4 === 0;
}

const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const longDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

const emptyDetails: Details = { name: '', email: '', phone: '', address: '', city: '', postcode: '', country: 'Norway' };

export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const { items, subtotal, itemCount, setQuantity, removeFromCart, clearCart } = useCart();
  const { colorways } = useStudio();
  const [chosenStep, setStep] = useState<Step>('bag');
  // An emptied bag always shows the first step.
  const step: Step = items.length === 0 && chosenStep !== 'done' ? 'bag' : chosenStep;
  const [method, setMethod] = useState<Method>('standard');
  const [studio, setStudio] = useState(studios[0].id);
  const days = useMemo(() => upcomingDays(6), []);
  const [day, setDay] = useState(0);
  const [time, setTime] = useState<string | null>(null);
  const [details, setDetails] = useState<Details>(emptyDetails);
  const [errors, setErrors] = useState<Partial<Record<keyof Details, string>>>({});
  const [payment, setPayment] = useState<'online' | 'studio'>('online');
  const [order, setOrder] = useState<{ number: string; total: number; method: Method; when?: string; where?: string } | null>(null);

  const closeDrawer = useCallback(() => {
    if (step === 'done') {
      setStep('bag');
      setOrder(null);
    }
    onClose();
  }, [onClose, step]);

  useEscapeKey(closeDrawer, open);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add('overlay-open');
    return () => document.body.classList.remove('overlay-open');
  }, [open]);

  if (!open) return null;

  const shipping = method === 'fitting' ? 0 : method === 'express' ? 24 : subtotal >= FREE_SHIPPING ? 0 : 12;
  const total = subtotal + shipping;
  const studioInfo = studios.find((item) => item.id === studio) ?? studios[0];
  const needsAddress = method !== 'fitting';

  const validate = () => {
    const next: Partial<Record<keyof Details, string>> = {};
    if (details.name.trim().length < 2) next.name = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email.trim())) next.email = 'Please enter a valid email address.';
    if (needsAddress) {
      if (!details.address.trim()) next.address = 'Please enter a delivery address.';
      if (!details.city.trim()) next.city = 'Please enter a city.';
      if (!/^[A-Za-z0-9 -]{3,10}$/.test(details.postcode.trim())) next.postcode = 'Please enter a valid postcode.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submitDetails = (event: FormEvent) => {
    event.preventDefault();
    if (validate()) setStep('review');
  };

  const placeOrder = () => {
    const number = `AN-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    setOrder({
      number,
      total,
      method,
      when: method === 'fitting' && time ? `${longDay.format(days[day])} at ${time}` : undefined,
      where: method === 'fitting' ? `${studioInfo.name}, ${studioInfo.area}` : undefined,
    });
    clearCart();
    setStep('done');
  };

  const field = (key: keyof Details, label: string, props: { type?: string; autoComplete?: string; optional?: boolean } = {}) => (
    <label className={`checkout-field${errors[key] ? ' invalid' : ''}`}>
      <span>{label}{props.optional && <em> · optional</em>}</span>
      <input
        type={props.type ?? 'text'}
        autoComplete={props.autoComplete}
        value={details[key]}
        onChange={(event) => setDetails({ ...details, [key]: event.target.value })}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `err-${key}` : undefined}
      />
      {errors[key] && <small id={`err-${key}`}>{errors[key]}</small>}
    </label>
  );

  const stepIndex = STEPS.indexOf(step);

  return (
    <div className="overlay-backdrop drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDrawer(); }}>
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="bag-title">
        <div className="drawer-header">
          <div>
            <span className="eyebrow">{step === 'done' ? 'Thank you' : 'A few good things'}</span>
            <h2 id="bag-title">{step === 'bag' || step === 'done' ? <>Your bag <span>({itemCount})</span></> : STEP_LABEL[step]}</h2>
          </div>
          <button className="icon-button" onClick={closeDrawer} aria-label="Close shopping bag"><X size={20} /></button>
        </div>

        {step !== 'done' && items.length > 0 && (
          <ol className="checkout-steps" aria-label="Checkout progress">
            {STEPS.map((item, index) => (
              <li key={item} className={index < stepIndex ? 'complete' : index === stepIndex ? 'current' : ''} aria-current={index === stepIndex ? 'step' : undefined}>
                <span>{index < stepIndex ? <Check size={10} /> : index + 1}</span>{STEP_LABEL[item]}
              </li>
            ))}
          </ol>
        )}

        {step === 'done' && order ? (
          <div className="checkout-success">
            <span className="success-icon"><Check size={24} /></span>
            <span className="eyebrow">Order {order.number}</span>
            <h3>Consider it yours.</h3>
            {order.method === 'fitting' ? (
              <p>Your pieces will be waiting at <strong>{order.where}</strong> on <strong>{order.when}</strong>. We’ll hold them for 48 hours.</p>
            ) : (
              <p>Your order of {currency.format(order.total)} is confirmed and will leave the atelier {order.method === 'express' ? 'today' : 'within two working days'}.</p>
            )}
            <p className="demo-note">This storefront is a demo: no payment was taken and no confirmation email is sent.</p>
            <button className="button button-dark" onClick={closeDrawer}>Continue exploring <ArrowRight size={16} /></button>
          </div>
        ) : items.length === 0 ? (
          <div className="empty-bag">
            <span className="eyebrow">Nothing here just yet</span>
            <p>Your next favourite is waiting on the rail.</p>
            <button className="button button-dark" onClick={closeDrawer}><ArrowLeft size={16} /> Explore the collection</button>
          </div>
        ) : step === 'bag' ? (
          <>
            <div className="shipping-note">
              {subtotal >= FREE_SHIPPING
                ? <>You’re enjoying <strong>complimentary shipping</strong> on this order.</>
                : <>You’re <strong>{currency.format(FREE_SHIPPING - subtotal)} away</strong> from complimentary shipping.</>}
              <span className="shipping-meter" aria-hidden="true"><span style={{ width: `${Math.min(subtotal / FREE_SHIPPING, 1) * 100}%` }} /></span>
            </div>
            <div className="cart-items">
              {items.map(({ product, size, quantity }) => (
                <article className="cart-item" key={`${product.id}-${size}`}>
                  <img src={product.image} alt={product.name} />
                  <div className="cart-item-copy">
                    <span className="product-category">{product.category}</span>
                    <h3>{product.name}</h3>
                    <p>Size {size} · {(product.colors[colorways[product.id] ?? 0] ?? product.colors[0]).name}</p>
                    <div className="quantity-control">
                      <button onClick={() => quantity === 1 ? removeFromCart(product.id, size) : setQuantity(product.id, size, quantity - 1)} aria-label="Decrease quantity"><Minus size={13} /></button>
                      <span>{quantity}</span>
                      <button onClick={() => setQuantity(product.id, size, quantity + 1)} aria-label="Increase quantity"><Plus size={13} /></button>
                    </div>
                  </div>
                  <div className="cart-item-end">
                    <strong>{currency.format(product.price * quantity)}</strong>
                    <button className="remove-item" onClick={() => removeFromCart(product.id, size)} aria-label={`Remove ${product.name}`}><Trash2 size={15} /></button>
                  </div>
                </article>
              ))}
            </div>
            <div className="drawer-footer">
              <div className="subtotal-row"><span>Subtotal</span><strong>{currency.format(subtotal)}</strong></div>
              <p>Delivery or a free fitting chosen at the next step.</p>
              <button className="button button-dark checkout-button" onClick={() => setStep('delivery')}>Continue to checkout <ArrowRight size={16} /></button>
              <button className="continue-shopping" onClick={closeDrawer}>Continue shopping</button>
            </div>
          </>
        ) : step === 'delivery' ? (
          <>
            <div className="checkout-body">
              <fieldset className="delivery-options">
                <legend className="sr-only">Delivery method</legend>
                {([
                  { id: 'standard', icon: <Truck size={17} />, title: 'Standard delivery', note: '2–4 working days', price: subtotal >= FREE_SHIPPING ? 'Free' : currency.format(12) },
                  { id: 'express', icon: <Zap size={17} />, title: 'Express delivery', note: 'Next working day', price: currency.format(24) },
                  { id: 'fitting', icon: <CalendarDays size={17} />, title: 'Reserve a fitting', note: 'Try everything on at the Atelier, then decide', price: 'Free' },
                ] as const).map((option) => (
                  <label key={option.id} className={`delivery-option${method === option.id ? ' selected' : ''}`}>
                    <input type="radio" name="delivery" checked={method === option.id} onChange={() => setMethod(option.id)} />
                    {option.icon}
                    <span><strong>{option.title}</strong><small>{option.note}</small></span>
                    <em>{option.price}</em>
                  </label>
                ))}
              </fieldset>

              {method === 'fitting' && (
                <div className="fitting-booking">
                  <span className="eyebrow"><MapPin size={11} /> Choose an atelier</span>
                  <div className="studio-list">
                    {studios.map((item) => (
                      <button key={item.id} className={studio === item.id ? 'selected' : ''} onClick={() => { setStudio(item.id); setTime(null); }} aria-pressed={studio === item.id}>
                        <strong>{item.name.replace('Atelier North ', '')}</strong><span>{item.area}</span>
                      </button>
                    ))}
                  </div>
                  <span className="eyebrow"><CalendarDays size={11} /> Pick a day</span>
                  <div className="day-list">
                    {days.map((date, index) => (
                      <button key={date.toISOString()} className={day === index ? 'selected' : ''} onClick={() => { setDay(index); setTime(null); }} aria-pressed={day === index}>
                        {dayFormat.format(date)}
                      </button>
                    ))}
                  </div>
                  <div className="time-list" role="group" aria-label="Available times">
                    {TIMES.map((slot) => {
                      const booked = isBooked(studio, days[day], slot);
                      return (
                        <button key={slot} disabled={booked} className={time === slot ? 'selected' : ''} onClick={() => setTime(slot)} aria-pressed={time === slot}>
                          {slot}{booked && <span className="sr-only"> (booked)</span>}
                        </button>
                      );
                    })}
                  </div>
                  <p className="fitting-note">A stylist prepares your pieces in your sizes, plus one size either side. Nothing is charged until you decide.</p>
                </div>
              )}
            </div>
            <div className="drawer-footer">
              <div className="subtotal-row"><span>Total</span><strong>{currency.format(total)}</strong></div>
              <button className="button button-dark checkout-button" disabled={method === 'fitting' && !time} onClick={() => setStep('details')}>
                {method === 'fitting' && !time ? 'Choose a time to continue' : <>Continue <ArrowRight size={16} /></>}
              </button>
              <button className="continue-shopping" onClick={() => setStep('bag')}><ArrowLeft size={12} /> Back to bag</button>
            </div>
          </>
        ) : step === 'details' ? (
          <form className="checkout-form" onSubmit={submitDetails} noValidate>
            <div className="checkout-body">
              {field('name', 'Full name', { autoComplete: 'name' })}
              {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
              {field('phone', 'Phone', { type: 'tel', autoComplete: 'tel', optional: true })}
              {needsAddress && (
                <>
                  {field('address', 'Address', { autoComplete: 'street-address' })}
                  <div className="checkout-row">
                    {field('city', 'City', { autoComplete: 'address-level2' })}
                    {field('postcode', 'Postcode', { autoComplete: 'postal-code' })}
                  </div>
                  <label className="checkout-field">
                    <span>Country</span>
                    <select value={details.country} autoComplete="country-name" onChange={(event) => setDetails({ ...details, country: event.target.value })}>
                      {['Norway', 'Denmark', 'Sweden', 'United Kingdom', 'Germany', 'United States', 'Tanzania', 'Kenya'].map((country) => <option key={country}>{country}</option>)}
                    </select>
                  </label>
                </>
              )}
            </div>
            <div className="drawer-footer">
              <button type="submit" className="button button-dark checkout-button">Review order <ArrowRight size={16} /></button>
              <button type="button" className="continue-shopping" onClick={() => setStep('delivery')}><ArrowLeft size={12} /> Back to delivery</button>
            </div>
          </form>
        ) : (
          <>
            <div className="checkout-body">
              <div className="review-block">
                <span className="eyebrow">Pieces</span>
                {items.map(({ product, size, quantity }) => (
                  <div className="review-line" key={`${product.id}-${size}`}><span>{quantity} × {product.name} · {size}</span><span>{currency.format(product.price * quantity)}</span></div>
                ))}
              </div>
              <div className="review-block">
                <span className="eyebrow">{method === 'fitting' ? 'Fitting' : 'Delivery'}</span>
                {method === 'fitting'
                  ? <p>{studioInfo.name}, {studioInfo.area}<br />{longDay.format(days[day])} at {time}</p>
                  : <p>{details.name}<br />{details.address}, {details.postcode} {details.city}<br />{details.country}</p>}
                <button className="text-link" onClick={() => setStep('delivery')}>Change</button>
              </div>
              <fieldset className="review-block payment-choice">
                <legend className="eyebrow">Payment</legend>
                <label className={payment === 'online' ? 'selected' : ''}><input type="radio" name="payment" checked={payment === 'online'} onChange={() => setPayment('online')} /> Pay securely online</label>
                {method === 'fitting' && (
                  <label className={payment === 'studio' ? 'selected' : ''}><input type="radio" name="payment" checked={payment === 'studio'} onChange={() => setPayment('studio')} /> Pay at the Atelier for what you keep</label>
                )}
              </fieldset>
              <div className="review-totals">
                <div><span>Subtotal</span><span>{currency.format(subtotal)}</span></div>
                <div><span>{method === 'fitting' ? 'Fitting' : 'Delivery'}</span><span>{shipping === 0 ? 'Free' : currency.format(shipping)}</span></div>
                <div className="grand"><span>Total</span><strong>{currency.format(total)}</strong></div>
              </div>
            </div>
            <div className="drawer-footer">
              <button className="button button-dark checkout-button" onClick={placeOrder}>
                {method === 'fitting' ? 'Confirm reservation' : 'Place order'} <ArrowRight size={16} />
              </button>
              <p className="demo-note">Demo storefront: no payment is taken.</p>
              <button className="continue-shopping" onClick={() => setStep('details')}><ArrowLeft size={12} /> Back to details</button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
