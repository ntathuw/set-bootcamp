import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { TodosProvider } from './context/TodosContext.jsx'
import './index.css'

// StrictMode bật ở đây để thấy ngay lỗi "component không pure" (slide 12).
// Provider đặt ở trên cùng: mọi component bên dưới đều nghe được "loa phát thanh".
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <TodosProvider>
      <App />
    </TodosProvider>
  </StrictMode>,
)
