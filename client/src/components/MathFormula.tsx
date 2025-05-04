import React, { useEffect, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathFormulaProps {
  formula: string;
  display?: boolean;
  className?: string;
}

/**
 * Chuyển đổi một chuỗi HTML để hiển thị các công thức toán học
 * Tìm tất cả các thẻ <span class="math-formula" data-latex="..."> và chuyển đổi
 */
export function processMathInHTML(html: string): string {
  if (!html) return html;
  
  // Đây chỉ là một hàm đơn giản để trả về HTML nguyên bản
  // Khi render trên client, MathFormula component sẽ xử lý công thức
  return html;
}

/**
 * Component hiển thị công thức toán học sử dụng KaTeX
 */
const MathFormula: React.FC<MathFormulaProps> = ({ 
  formula, 
  display = false, 
  className = ''
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current && formula) {
      try {
        katex.render(formula, containerRef.current, {
          displayMode: display,
          throwOnError: false,
          output: 'html',
          trust: true,
          strict: false // Cho phép các lệnh không chuẩn
        });
      } catch (error) {
        console.error('Error rendering math formula:', error);
        if (containerRef.current) {
          containerRef.current.textContent = formula;
        }
      }
    }
  }, [formula, display]);

  return (
    <div 
      ref={containerRef} 
      className={`katex-container ${display ? 'katex-display' : ''} ${className}`} 
      data-latex={formula}
    >
      {formula}
    </div>
  );
};

export default MathFormula;