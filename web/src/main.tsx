import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import './desktop.css'
import { installDesktop } from './lib/desktop'

installDesktop()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
