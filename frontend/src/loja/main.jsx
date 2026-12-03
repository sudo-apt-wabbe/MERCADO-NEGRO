import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../shared/base.css'
import './loja.css'
import LojaApp from './LojaApp.jsx'
import { animacoesLigadas } from '../shared/preferencias'

// Animações desligadas no rodapé: o CSS corta transições e efeitos.
if (!animacoesLigadas()) document.documentElement.classList.add('sem-animacoes')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LojaApp />
  </StrictMode>,
)
