import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@fontsource/source-sans-3'
import App from './App.vue'
import router from './router'

import '@fontsource-variable/source-sans-3'
import './assets/main.css' 

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
