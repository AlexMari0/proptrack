import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import { appQuery, createAppQueryClient } from './plugins/vueQuery'
import './style.css'
import App from './App.vue'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(appQuery, createAppQueryClient())
app.use(router)

app.mount('#app')

