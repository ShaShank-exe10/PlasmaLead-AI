import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MagnifyingGlass, Flask, Heart, Virus, TestTube, Syringe, CaretRight } from '@phosphor-icons/react';
import { PRODUCTS, THERAPEUTIC_AREAS } from '../data/sampleData';

const AREA_ICONS = {
  Oncology:          Flask,
  Cardiology:        Heart,
  'Anti-Infectives': Virus,
  Diagnostics:       TestTube,
  Vaccines:          Syringe,
};

const AREA_GRADIENTS = {
  Oncology:          'from-purple-700 to-purple-900',
  Cardiology:        'from-rose-600 to-red-800',
  'Anti-Infectives': 'from-teal-600 to-teal-800',
  Diagnostics:       'from-blue-600 to-blue-800',
  Vaccines:          'from-emerald-600 to-emerald-800',
};

// Map area → local image for card header banners
const AREA_IMAGES = {
  Oncology:    '/images/oncology-card.jpg',
  Cardiology:  '/images/cardiology-card.jpg',
  Diagnostics: '/images/diagnostics-card.jpg',
};

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
};

const cardVariants = {
  hidden:  { opacity: 0, y: 20, scale: 0.97 },
  visible: { opacity: 1, y: 0,  scale: 1,
    transition: { type: 'spring', stiffness: 80, damping: 18 } },
};

export default function ProductCatalog({ onRequestQuote }) {
  const [activeFilter, setActiveFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = PRODUCTS.filter(p =>
    (activeFilter === 'All' || p.area === activeFilter) &&
    (p.name.toLowerCase().includes(search.toLowerCase()) ||
     p.formulation.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <section id="catalog" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <motion.div
          className="text-center mb-12"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ type: 'spring', stiffness: 70, damping: 18 }}
        >
          <span className="inline-block bg-blue-50 text-blue-700 text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-4">
            Therapeutic Portfolio
          </span>
          <h2 className="text-3xl font-bold text-[#0F2942] mb-3">
            WHO-GMP Certified Formulations
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto">
            Browse Aetheris Biopharma's portfolio across 5 therapeutic divisions. Request bulk quotations directly from any product.
          </p>
        </motion.div>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-10 items-center justify-between">
          <div className="relative w-full sm:w-72">
            <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search formulations..."
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          {/* Filter pills with layoutId sliding indicator */}
          <div className="flex flex-wrap gap-2">
            {THERAPEUTIC_AREAS.map(area => (
              <button key={area}
                onClick={() => setActiveFilter(area)}
                className={`relative px-4 py-1.5 rounded-full text-sm font-medium transition-colors z-0 ${
                  activeFilter === area ? 'text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {activeFilter === area && (
                  <motion.span
                    layoutId="catalog-filter-bg"
                    className="absolute inset-0 bg-[#0F2942] rounded-full z-[-1]"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                {area}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <motion.div
          layout
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
        >
          <AnimatePresence mode="popLayout">
            {filtered.map(product => {
              const Icon = AREA_ICONS[product.area] || Flask;
              const gradient = AREA_GRADIENTS[product.area] || 'from-slate-500 to-slate-700';
              const bgImage = AREA_IMAGES[product.area];
              return (
                <motion.div
                  key={product.id}
                  layout
                  variants={cardVariants}
                  exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                  whileHover={{ y: -4, boxShadow: '0 12px 32px rgba(15,41,66,0.12)' }}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col overflow-hidden group transition-shadow"
                >
                  {/* Card header — image + gradient overlay */}
                  <div className={`relative bg-gradient-to-br ${gradient} p-5 flex items-center gap-3 overflow-hidden`}>
                    {bgImage && (
                      <img
                        src={bgImage}
                        alt={product.area}
                        className="absolute inset-0 w-full h-full object-cover object-center opacity-20 mix-blend-luminosity"
                        onError={e => { e.target.style.display = 'none'; }}
                      />
                    )}
                    <div className="relative z-10 flex items-center gap-3">
                      <Icon size={28} weight="duotone" className="text-white/80" />
                      <div>
                        <span className="text-white/60 text-[10px] font-semibold uppercase tracking-widest">{product.area}</span>
                        <h3 className="text-white font-bold text-base leading-tight">{product.name}</h3>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 flex flex-col flex-1">
                    <span className="inline-block bg-slate-100 text-slate-600 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded mb-2">
                      {product.formulation}
                    </span>
                    <p className="text-slate-500 text-xs flex-1 mb-3 leading-relaxed">{product.description}</p>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs text-slate-400">MOQ: <span className="text-slate-600 font-medium">{product.moq}</span></span>
                      <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">{product.tag}</span>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onRequestQuote(product)}
                      className="w-full flex items-center justify-center gap-1.5 bg-[#0F2942] hover:bg-sky-600 text-white text-xs font-semibold py-2 rounded-lg transition-colors"
                    >
                      Request Quote / Bulk Inquiry <CaretRight size={12} />
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>

        {filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="text-center py-16 text-slate-400"
          >
            No formulations match your filter. Try a different search.
          </motion.div>
        )}
      </div>
    </section>
  );
}
