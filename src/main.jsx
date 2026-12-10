import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import SfPlanner from './components/SfPlanner.jsx'
import './index.css'

// nexplore.us/sf-christmas is the SF Christmas Day Planner, a page of its own.
// Netlify's /* catch-all already serves index.html for that path.
const isSfPlanner = /^\/sf-christmas\/?$/.test(window.location.pathname)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isSfPlanner ? <SfPlanner /> : <App />}
  </React.StrictMode>
)
