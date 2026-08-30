import nextConfig from 'eslint-config-next';

const eslintConfig = [...nextConfig, { ignores: ['drizzle/**', '.next/**'] }];

export default eslintConfig;
