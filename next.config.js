import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Imágenes sin optimización server-side
  images: {
    unoptimized: true,
  },
  
  // Trailing slash para compatibilidad de rutas de la app.
  // skipTrailingSlashRedirect: el redirect automático rompe el helper de
  // Firebase Auth (/__/auth/handler): con slash final, los scripts relativos
  // (handler.js, experiments.js, iframe.js) resuelven a 404 y el popup de
  // Google se queda pegado. El middleware aplica trailing slash excepto en /__/auth.
  trailingSlash: true,
  skipTrailingSlashRedirect: true,

  allowedDevOrigins: [
    'http://localhost:3003',
    'http://192.168.100.190:3003',
    'http://[2800:300:6f53:6290:bc24:415e:8d6c:b7d7]:3003'
  ],
  outputFileTracingRoot: path.join(__dirname, './'),


  async rewrites() {
    // Proxy del helper de Firebase Auth en el mismo origen.
    // Necesario para signInWithRedirect en Safari/iOS y Chrome modernos
    // (bloquean storage de terceros hacia *.firebaseapp.com).
    //
    // Las reglas /__/auth/handler|iframe/:asset+ cubren el caso en que la URL
    // del helper quedó con trailing slash y el navegador pide
    // /__/auth/handler/handler.js en vez de /__/auth/handler.js.
    return {
      beforeFiles: [
        {
          source: '/__/auth/handler/:asset+',
          destination: 'https://micerebroapp.firebaseapp.com/__/auth/:asset*',
        },
        {
          source: '/__/auth/iframe/:asset+',
          destination: 'https://micerebroapp.firebaseapp.com/__/auth/:asset*',
        },
        {
          source: '/__/auth/:path*',
          destination: 'https://micerebroapp.firebaseapp.com/__/auth/:path*',
        },
      ],
      afterFiles: [
        {
          source: '/',
          has: [{ type: 'header', key: 'x-device-type', value: 'mobile' }],
          destination: '/movil/board/auto-load-board',
        },
      ],
    };
  },

  async redirects() {
    return [
      {
        source: '/movil/',
        destination: '/movil/board/auto-load-board',
        permanent: false,
      },
    ];
  },


  // Habilitar detección de errores (mejor práctica)
  // typescript: {
  //   ignoreBuildErrors: false, // default behavior
  // },
  
  // eslint: {
  //   ignoreDuringBuilds: false, // default behavior
  // },
  
  // FIX: Vercel build fallaba por ESLint "circular structure to JSON"
  // (configuración flat/compat de ESLint + plugins). No bloqueamos el build.
  eslint: {
    ignoreDuringBuilds: true,
  },
  



  // Webpack config mejorado para evitar problemas de chunks
  webpack: (config, { isServer, dev }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }

    // Configuración adicional para desarrollo
    if (dev) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          ...config.optimization.splitChunks,
          cacheGroups: {
            ...config.optimization.splitChunks?.cacheGroups,
            default: false,
            vendors: false,
          },
        },
      };
    }

    return config;
  },
};

export default nextConfig;
