import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import './AiAssistant.css';
import { useAuth } from '../AuthContext';
import { getPropertyDetails, getRecentlyViewedProperties } from '../services/api';
import { Property } from '../types';
import brandLogo from '../assets/buymyplot-logo.svg';
import brandWordmark from '../assets/buymyplot-wordmark.svg';
import brandLogoExtracted from '../assets/buymyplot-logo-extracted.png';

const samplePrompts = [
  'What is the future development potential for this area?',
  'How is the connectivity near this plot?',
  'Is the plot price fair for this location?',
  'What amenities are coming nearby?',
];

type ManualPlotDetails = {
  location: string;
  price: string;
  area: string;
  nearby: string;
  verification: string;
};

type ManualDetailKey = keyof ManualPlotDetails;

const detailQuestionFlow: Array<{ key: ManualDetailKey; question: string }> = [
  { key: 'location', question: 'Please share the exact location/locality of the plot.' },
  { key: 'price', question: 'What is the listed price of the plot (INR)?' },
  { key: 'area', question: 'What is the plot area or dimensions (for example: 1200 sq ft or 30x40)?' },
  { key: 'nearby', question: 'What are key nearby points (metro, school, hospital, road, mall, etc.)?' },
  { key: 'verification', question: 'Is the plot verified, and do you know the fraud detection score or legal status?' },
];

const emptyManualPlotDetails = (): ManualPlotDetails => ({
  location: '',
  price: '',
  area: '',
  nearby: '',
  verification: '',
});

const formatPrice = (price?: number) => {
  if (!price || price <= 0) {
    return 'N/A';
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
};

const buildPromptSuggestions = (plotContext: Property | null): string[] => {
  if (!plotContext) {
    return samplePrompts;
  }

  const locality = plotContext.location || 'this location';
  return [
    `Is ${plotContext.title} priced fairly for ${locality}?`,
    `How strong is connectivity around ${plotContext.title}?`,
    `What are the top nearby advantages for this plot?`,
    `How safe is this listing based on fraud detection and verification?`,
  ];
};

const getAiResponse = (question: string, plotContext: Property | null) => {
  const normalized = question.trim().toLowerCase();
  const realEstateKeywords = [
    'area', 'development', 'connectivity', 'price', 'plot', 'location', 'future', 'growth', 'amenities', 'schools', 'highway', 'market', 'investment', 'property', 'nearby', 'zone', 'neighborhood', 'buyer', 'seller', 'valuation', 'trust', 'verified', 'land', 'estate', 'genuine', 'plot size', 'square feet', 'sq ft', 'road', 'park', 'rail', 'metro', 'airport', 'water', 'power', 'legal', 'documents', 'infrastructure', 'demand', 'supply', 'title', 'documents', 'transaction', 'risk', 'zone', 'planning'
  ];
  const matchesRealEstate = realEstateKeywords.some((keyword) => normalized.includes(keyword));

  if (!matchesRealEstate) {
    return 'I answer real estate questions best. Ask about plot details, verified documents, area development, pricing, amenities, or market demand.';
  }

  const nearby = plotContext?.nearby ?? [];
  const nearbyText = nearby.length > 0 ? nearby.join(', ') : 'no specific nearby highlights listed yet';
  const trustScore = plotContext?.trustScore ?? null;
  const aiValuation = plotContext?.aiValuation ?? 0;
  const listedPrice = plotContext?.price ?? 0;
  const valuationDelta = aiValuation > 0 && listedPrice > 0 ? aiValuation - listedPrice : 0;
  const valuationDeltaPct = aiValuation > 0 && listedPrice > 0 ? (valuationDelta / listedPrice) * 100 : 0;

  if (normalized.includes('future development') || normalized.includes('future growth') || normalized.includes('growth potential')) {
    if (plotContext) {
      return `${plotContext.title} in ${plotContext.location} can benefit from upcoming infrastructure and demand expansion. Verify zoning updates and road/transit plans in this micro-market before finalizing.`;
    }

    return 'This area looks promising for future growth. Focus on new infrastructure projects, planned transit links, and demand forecasts when evaluating value.';
  }

  if (normalized.includes('connectivity') || normalized.includes('highway') || normalized.includes('metro') || normalized.includes('airport') || normalized.includes('road')) {
    if (plotContext) {
      return `For ${plotContext.title}, nearby connectivity markers include: ${nearbyText}. Check actual travel times during peak hours to validate commute comfort and resale demand.`;
    }

    return 'The plot has strong connectivity to nearby highways, transit corridors, and regional centers. Good connectivity typically supports better resale and rental demand.';
  }

  if (normalized.includes('price') || normalized.includes('valuation') || normalized.includes('fair') || normalized.includes('investment')) {
    if (plotContext && listedPrice > 0) {
      if (aiValuation > 0) {
        const priceSignal =
          Math.abs(valuationDeltaPct) <= 5
            ? 'close to estimated fair value'
            : valuationDelta > 0
            ? 'appears slightly undervalued vs model estimate'
            : 'appears priced above model estimate';

        return `For ${plotContext.title}, listed price is ${formatPrice(listedPrice)} and AI estimate is ${formatPrice(aiValuation)} (${valuationDeltaPct >= 0 ? '+' : ''}${valuationDeltaPct.toFixed(1)}%). This looks ${priceSignal}.`; 
      }

      return `For ${plotContext.title}, listed price is ${formatPrice(listedPrice)}. Compare at least 3 nearby listings with similar area, possession, and fraud detection score before final negotiation.`;
    }

    return 'Based on current market dynamics, the pricing looks competitive. Compare similar nearby plots and ask for verified title documents before making an offer.';
  }

  if (normalized.includes('amenities') || normalized.includes('schools') || normalized.includes('shopping') || normalized.includes('hospital')) {
    if (plotContext) {
      return `For ${plotContext.title}, highlighted nearby points are: ${nearbyText}. Prioritize essentials within 15-20 minutes like schools, hospitals, and daily shopping.`;
    }

    return 'Nearby amenities are a key value driver. Check for schools, healthcare, grocery, and entertainment options within a 15-20 minute drive.';
  }

  if (normalized.includes('verified') || normalized.includes('trust')) {
    if (plotContext) {
      const verificationText = plotContext.verified ? 'This listing is marked verified.' : 'This listing is not yet marked verified.';
      const trustText = trustScore !== null ? `Fraud detection score is ${trustScore}%.` : 'Fraud detection score is not available yet.';
      return `${verificationText} ${trustText} Always confirm title deed, tax receipts, and encumbrance status before payment.`;
    }

    return 'Look for verified listings and fraud detection signals before proceeding. Verified plots usually have better documentation and a safer buying process.';
  }

  if (plotContext) {
    return `For ${plotContext.title}, key checks are pricing vs nearby plots, fraud detection/verification, legal papers, and locality growth around ${plotContext.location}.`;
  }

  return 'I recommend focusing on local development, infrastructure plans, plot title verification, and realistic budget expectations for the property.';
};

const AiAssistant: React.FC = () => {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [plotContext, setPlotContext] = useState<Property | null>(null);
  const [manualDetails, setManualDetails] = useState<ManualPlotDetails>(emptyManualPlotDetails);
  const [manualContextActive, setManualContextActive] = useState(false);
  const [detailStepIndex, setDetailStepIndex] = useState<number>(-1);
  const [pendingQuestion, setPendingQuestion] = useState<string>('');
  const [contextLoading, setContextLoading] = useState(false);
  const { user } = useAuth();
  const displayName = user?.name || (user?.userType === 'seller' ? 'Seller' : 'Buyer');
  const greetingName = user ? displayName : 'Buddy';

  const introText = useMemo(() => {
    if (plotContext) {
      return `Hi ${greetingName}! I am focused on ${plotContext.title} in ${plotContext.location}. Ask about pricing fairness, fraud detection, connectivity, or nearby value drivers for this specific plot.`;
    }

    if (manualContextActive) {
      return `Hi ${greetingName}! I am using the plot details you shared manually. Ask anything and I will answer specifically for that plot.`;
    }

    return `Hi ${greetingName}! I can give accurate advice for one specific plot. Ask your question, and if no plot is selected I will first ask a few key plot details.`;
  }, [greetingName, plotContext]);

  const [messages, setMessages] = useState<Array<{ id: string; role: 'user' | 'assistant'; text: string }>>([
    { id: 'intro', role: 'assistant', text: introText },
  ]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const chatClasses = open ? 'ai-assistant open' : 'ai-assistant';

  const promptSuggestions = useMemo(() => buildPromptSuggestions(plotContext), [plotContext]);

  const startDetailIntake = () => {
    setManualContextActive(false);
    setManualDetails(emptyManualPlotDetails());
    setDetailStepIndex(0);
    setPendingQuestion(detailQuestionFlow[0].question);
  };

  const applyDetailAnswer = (answer: string): { completed: boolean; summary?: string; nextQuestion?: string } => {
    if (detailStepIndex < 0 || detailStepIndex >= detailQuestionFlow.length) {
      return { completed: false };
    }

    const step = detailQuestionFlow[detailStepIndex];
    const updated = { ...manualDetails, [step.key]: answer.trim() };
    setManualDetails(updated);

    const nextIndex = detailStepIndex + 1;
    if (nextIndex >= detailQuestionFlow.length) {
      setDetailStepIndex(-1);
      setPendingQuestion('');
      setManualContextActive(true);
      const summary = `Great, I captured your plot details: Location: ${updated.location || 'N/A'} | Price: ${updated.price || 'N/A'} | Area: ${updated.area || 'N/A'} | Nearby: ${updated.nearby || 'N/A'} | Verification: ${updated.verification || 'N/A'}. Now ask your question and I will answer based on this plot.`;
      return { completed: true, summary };
    }

    setDetailStepIndex(nextIndex);
    const nextQuestion = detailQuestionFlow[nextIndex].question;
    setPendingQuestion(nextQuestion);
    return { completed: false, nextQuestion };
  };

  const getManualContextPrefix = (): string => {
    if (!manualContextActive) {
      return '';
    }

    return `Using your plot details: location ${manualDetails.location || 'N/A'}, price ${manualDetails.price || 'N/A'}, area ${manualDetails.area || 'N/A'}, nearby ${manualDetails.nearby || 'N/A'}, verification ${manualDetails.verification || 'N/A'}. `;
  };

  useEffect(() => {
    let active = true;
    const match = location.pathname.match(/^\/property\/([^/]+)/);

    const resolveContext = async () => {
      setContextLoading(true);
      try {
        if (match?.[1]) {
          const property = await getPropertyDetails(match[1]);
          if (active) {
            setPlotContext(property);
          }
          return;
        }

        const recent = await getRecentlyViewedProperties();
        if (active) {
          setPlotContext(recent[0] || null);
        }
      } catch {
        if (active) {
          setPlotContext(null);
        }
      } finally {
        if (active) {
          setContextLoading(false);
        }
      }
    };

    resolveContext();

    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 0) {
        return [{ id: 'intro', role: 'assistant', text: introText }];
      }

      if (prev[0].id !== 'intro') {
        return prev;
      }

      if (prev[0].text === introText) {
        return prev;
      }

      return [{ ...prev[0], text: introText }, ...prev.slice(1)];
    });
  }, [introText]);

  const handleSend = () => {
    const trimmed = message.trim();
    if (!trimmed) return;

    const userMessage = { id: `user-${Date.now()}`, role: 'user' as const, text: trimmed };

    if (detailStepIndex >= 0) {
      const intakeResult = applyDetailAnswer(trimmed);
      const assistantText = intakeResult.completed
        ? intakeResult.summary || 'Details saved.'
        : intakeResult.nextQuestion || 'Please continue.';
      const assistantMessage = { id: `assistant-${Date.now()}`, role: 'assistant' as const, text: assistantText };
      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      setMessage('');
      return;
    }

    const hasRealEstateIntent = /(plot|price|valuation|location|nearby|trust|fraud|verified|connectivity|amenities|area|development|future|investment)/i.test(trimmed);
    if (!plotContext && !manualContextActive && hasRealEstateIntent) {
      startDetailIntake();
      const assistantMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant' as const,
        text: `To give accurate advice for a specific plot, I need a few details first. ${detailQuestionFlow[0].question}`,
      };
      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      setMessage('');
      return;
    }

    const response = `${getManualContextPrefix()}${getAiResponse(trimmed, plotContext)}`;
    const assistantMessage = { id: `assistant-${Date.now()}`, role: 'assistant' as const, text: response };
    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setMessage('');
  };

  const handlePrompt = (prompt: string) => {
    setMessage('');
    const userMessage = { id: `user-${Date.now()}`, role: 'user' as const, text: prompt };
    if (!plotContext && !manualContextActive) {
      startDetailIntake();
      const assistantMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant' as const,
        text: `Before I answer that accurately, please share details of your plot. ${detailQuestionFlow[0].question}`,
      };
      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      return;
    }

    const response = `${getManualContextPrefix()}${getAiResponse(prompt, plotContext)}`;
    const assistantMessage = { id: `assistant-${Date.now()}`, role: 'assistant' as const, text: response };
    setMessages((prev) => [...prev, userMessage, assistantMessage]);
  };

  const bodyMessages = useMemo(() => messages, [messages]);

  useEffect(() => {
    if (!open || !messagesEndRef.current) return;
    messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, open]);

  const toggleClass = open ? 'assistant-toggle' : 'assistant-toggle pulse';

  return (
    <div className={chatClasses}>
      <button type="button" className={toggleClass} onClick={() => setOpen((prev) => !prev)} aria-label="Toggle assistant">
        {open ? '👋 Close BuyMyPlot Connect' : '👋 BuyMyPlot Connect'}
      </button>

      {open && (
        <div className="assistant-panel">
          <div className="assistant-header">
            <div className="assistant-branding">
              <div className="assistant-welcome-badge">
                <div className="assistant-brand-reel" aria-label="BuyMyPlot brand images">
                  <img src={brandLogo} alt="BuyMyPlot logo" className="assistant-brand-frame frame-1" />
                  <img src={brandLogoExtracted} alt="BuyMyPlot icon" className="assistant-brand-frame frame-2" />
                  <img src={brandWordmark} alt="BuyMyPlot wordmark" className="assistant-brand-frame frame-3" />
                </div>
              </div>
              <div className="assistant-header-copy">
                <div className="assistant-welcome-label">👋 We Are Here!</div>
                <strong>Hello {displayName}!</strong>
                <p>
                  {plotContext
                    ? `Focused on ${plotContext.title}${plotContext.location ? `, ${plotContext.location}` : ''}`
                    : 'Welcome back — I’m here to help with your buying or selling questions.'}
                </p>
                {plotContext && (
                  <div className="assistant-context-chip">
                    <span>Price: {formatPrice(plotContext.price)}</span>
                    <span>AI: {formatPrice(plotContext.aiValuation)}</span>
                    <span>Fraud Detection: {plotContext.trustScore ?? 'N/A'}%</span>
                  </div>
                )}
                {!plotContext && manualContextActive && (
                  <div className="assistant-context-chip">
                    <span>Location: {manualDetails.location || 'N/A'}</span>
                    <span>Price: {manualDetails.price || 'N/A'}</span>
                    <span>Area: {manualDetails.area || 'N/A'}</span>
                  </div>
                )}
                {!plotContext && detailStepIndex >= 0 && (
                  <small className="assistant-context-loading">Waiting for detail: {pendingQuestion}</small>
                )}
                {contextLoading && <small className="assistant-context-loading">Updating plot context...</small>}
              </div>
            </div>
          </div>
          <div className="assistant-messages">
            {bodyMessages.map((item) => (
              <div key={item.id} className={`assistant-message ${item.role}`}>
                <span>{item.text}</span>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="assistant-suggestions">
            {promptSuggestions.map((suggestion) => (
              <button key={suggestion} type="button" onClick={() => handlePrompt(suggestion)}>
                {suggestion}
              </button>
            ))}
          </div>
          <div className="assistant-input-row">
            <input
              type="text"
              placeholder="Ask about area development, pricing, or future growth..."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleSend();
                }
              }}
            />
            <button type="button" className="assistant-send" onClick={handleSend}>
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AiAssistant;
