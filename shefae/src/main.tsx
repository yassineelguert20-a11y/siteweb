import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/fonts.css'
import './styles/base.css'
import './styles/layout.css'
import './styles/pages.css'
import './styles/motion.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
;(window as { appReady?: () => void }).appReady?.() // lets the opening screen in index.html fade away
