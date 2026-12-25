import React from 'react';
import { Route, Routes, Outlet } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import FloatingButtons from './components/layout/FloatingButtons';
import AdminLayout from './components/admin/AdminLayout';

import HomePage from './pages/HomePage';
import BlogPage from './pages/BlogPage';
import PostDetailPage from './pages/PostDetailPage';
import CustomPageView from './pages/CustomPageView';
import ResumePage from './pages/ResumePage';
import VideosPage from './pages/VideosPage';
import ContactPage from './pages/ContactPage';
import UnsubscribePage from './pages/UnsubscribePage';

import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminPostsPage from './pages/admin/AdminPostsPage';
import AdminPostEditorPage from './pages/admin/AdminPostEditorPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminFrontPageBuilder from './pages/admin/AdminFrontPageBuilder';
import AdminMenusPage from './pages/admin/AdminMenusPage';
import AdminMailingListPage from './pages/admin/AdminMailingListPage';
import AdminCrmPage from './pages/admin/AdminCrmPage';
import AdminCommentsPage from './pages/admin/AdminCommentsPage';
import AdminResumePage from './pages/admin/AdminResumePage';
import AdminVideosPage from './pages/admin/AdminVideosPage';
import AdminMediaPage from './pages/admin/AdminMediaPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      <Navbar />
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
      <Footer />
      <FloatingButtons />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<PostDetailPage />} />
        <Route path="/p/:slug" element={<CustomPageView />} />
        <Route path="/resume" element={<ResumePage />} />
        <Route path="/videos" element={<VideosPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/unsubscribe" element={<UnsubscribePage />} />
      </Route>

      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="posts" element={<AdminPostsPage />} />
        <Route path="posts/new" element={<AdminPostEditorPage />} />
        <Route path="posts/:id" element={<AdminPostEditorPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="frontpage" element={<AdminFrontPageBuilder />} />
        <Route path="menus" element={<AdminMenusPage />} />
        <Route path="mailing-list" element={<AdminMailingListPage />} />
        <Route path="crm" element={<AdminCrmPage />} />
        <Route path="comments" element={<AdminCommentsPage />} />
        <Route path="resume" element={<AdminResumePage />} />
        <Route path="videos" element={<AdminVideosPage />} />
        <Route path="media" element={<AdminMediaPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>
    </Routes>
  );
}
