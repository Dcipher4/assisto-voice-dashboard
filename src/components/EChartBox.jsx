import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

export default function EChartBox({ option, height = '260px' }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const instance = echarts.init(containerRef.current);
    chartRef.current = instance;

    const handleResize = () => instance.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      instance.dispose();
    };
  }, []);

  useEffect(() => {
    if (chartRef.current && option) {
      chartRef.current.setOption({ backgroundColor: 'transparent', ...option }, true);
    }
  }, [option]);

  return <div ref={containerRef} style={{ width: '100%', height }} />;
}
