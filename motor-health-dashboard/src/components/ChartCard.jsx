import React from 'react';

export default function ChartCard({ title, children }) {
  return (
    <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-slate-200 hover:shadow-md transition-shadow duration-200">
      <div className="px-4 py-4 sm:px-6 border-b border-slate-100 bg-slate-50/50">
        <h3 className="text-lg leading-6 font-semibold text-slate-800">{title}</h3>
      </div>
      <div className="p-4 sm:p-6 h-80 flex flex-col justify-center items-center">
        {children}
      </div>
    </div>
  )
}
