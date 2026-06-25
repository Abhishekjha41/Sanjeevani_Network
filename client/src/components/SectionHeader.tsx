import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

export default function SectionHeader({
  title, subtitle, icon, action
}: {
  title: string;
  subtitle: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6 flex flex-wrap items-end justify-between gap-4"
    >
      <div className="flex items-center gap-3">
        {icon && (
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sanjeevani-500/15 text-sanjeevani-300">
            {icon}
          </span>
        )}
        <div>
          <h2 className="font-display text-2xl font-bold text-white">{title}</h2>
          <p className="text-sm text-emerald-50/55">{subtitle}</p>
        </div>
      </div>
      {action}
    </motion.div>
  );
}
