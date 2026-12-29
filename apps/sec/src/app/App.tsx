import { BrowserRouter } from 'react-router-dom'
import { AppRoutes } from './routes'

export function App() {
  return (
    <BrowserRouter basename={window.location.pathname.startsWith("/sec/") ? "/sec" : "/"}>
      <AppRoutes />
    </BrowserRouter>
  )
}
