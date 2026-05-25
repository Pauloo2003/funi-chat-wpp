import { createRouter, createWebHistory } from "vue-router";
import LoginView from "../views/LoginView.vue";
import DashboardView from "../views/DashboardView.vue";
import QRView from "../views/QRView.vue";
import ConversationsView from "../views/ConversationsView.vue";
import FunnelsView from "../views/FunnelsView.vue";
import MediaLibraryView from "../views/MediaLibraryView.vue";
import MainLayout from "../layouts/MainLayout.vue";

import { STORAGE_LOGGED } from "../constants/brand.js";

const isLogged = () => localStorage.getItem(STORAGE_LOGGED) === "1";

const routes = [
  { path: "/login", name: "login", component: LoginView },
  {
    path: "/",
    component: MainLayout,
    children: [
      { path: "", redirect: "/dashboard" },
      { path: "dashboard", name: "dashboard", component: DashboardView },
      { path: "qr", name: "qr", component: QRView },
      { path: "conversas", name: "conversas", component: ConversationsView },
      { path: "funis", name: "funis", component: FunnelsView },
      { path: "midias", name: "midias", component: MediaLibraryView }
    ]
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach((to, _from, next) => {
  if (to.path !== "/login" && !isLogged()) {
    next("/login");
    return;
  }

  if (to.path === "/login" && isLogged()) {
    next("/dashboard");
    return;
  }

  next();
});

export default router;
