"use client";

import React, { useState } from "react";
import { Package } from "lucide-react";

interface ProtectedProductImageProps {
  src?: string;
  alt: string;
  className?: string;
  badgeContent?: React.ReactNode;
  aspectClass?: string;
}

export default function ProtectedProductImage({
  src,
  alt,
  className = "w-full h-full object-cover",
  badgeContent,
  aspectClass = "aspect-square"
}: ProtectedProductImageProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className={`relative select-none overflow-hidden flex items-center justify-center w-full bg-slate-100 dark:bg-slate-800/60 ${aspectClass}`}>
      {/* 1. Imagem Real do Produto no Fundo com Fallback automático para 404 no R2 */}
      {src && !imgFailed ? (
        <img
          src={src}
          alt={alt}
          className={`${className} pointer-events-none`}
          loading="lazy"
          draggable={false}
          onError={() => setImgFailed(true)}
          onContextMenu={(e) => e.preventDefault()}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 p-4 text-center text-slate-400 dark:text-slate-500">
          <Package className="w-8 h-8 opacity-60" />
          <span className="text-[10px] font-bold uppercase tracking-wider">PlayTech Brasil</span>
        </div>
      )}

      {/* 2. Marca d'Água Oficial do Favicon no Rodapé Direito */}
      <div className="absolute bottom-2.5 right-2.5 pointer-events-none z-10 flex items-center gap-1 bg-white/85 dark:bg-gray-900/85 backdrop-blur-md px-1.5 py-0.5 rounded-md border border-gray-200/60 dark:border-gray-700/60 shadow-xs">
        <img
          src="/favicon.png"
          alt="PlayTech Official Verified"
          className="w-3.5 h-3.5 object-contain"
        />
        <span className="text-[9px] font-black tracking-wider uppercase text-blue-600 dark:text-blue-400">
          PlayTech
        </span>
      </div>

      {/* 3. Escudo Protetor Superior (Camada Invisível Anti-Download) */}
      <img
        src="/favicon.png"
        alt="PlayTech Security Protected"
        className="absolute inset-0 w-full h-full object-cover opacity-0 z-20 cursor-pointer"
        title={alt}
        onDragStart={(e) => e.preventDefault()}
      />

      {/* Badges Opcionais (ex: Desconto, Black Friday) */}
      {badgeContent && (
        <div className="relative z-30 pointer-events-none w-full h-full absolute inset-0">
          {badgeContent}
        </div>
      )}
    </div>
  );
}

