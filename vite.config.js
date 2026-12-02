import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the built site also opens from any folder.
export default defineConfig({ plugins: [react()], base: './' });
