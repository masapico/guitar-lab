import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 相対パスで出力し、どの静的ホスティングのサブディレクトリにも置けるようにする
export default defineConfig({ base: './', plugins: [react()] })
