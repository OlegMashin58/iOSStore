import { Navigate, Route, Routes } from 'react-router-dom'
import {
  MainPage,
  CatalogPage,
  GuidePage,
  ProfilePage,
  AdminAppsPage,
  DownloadPage,
  Page404,
} from '../pages'

import './styles/reset.less'
import './styles/global.less'

import { RequireAuth } from './providers/auth/RequireAuth'
import { AccountLayout, MainLayout } from './layouts'
import { Seo } from '@shared/seo'
import { AdminSettingsPage } from '../pages/admin-settings-page/AdminSettingsPage'
import { AdminAccountsPage } from '../pages/accounts/AdminAccountsPage'
import { AccountAccessPage } from '../pages/accounts/AccountAccessPage'

export const App = () => {
  return (
    <>
      <Seo />
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<MainPage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/guide" element={<GuidePage />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route path="/account" element={<AccountLayout />}>
            <Route index element={<Navigate to="profile" replace />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="apps" element={<AdminAppsPage />} />
            <Route path="accounts" element={<AdminAccountsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Route>

        <Route path="/download/:token" element={<DownloadPage />} />
        <Route path="/access" element={<AccountAccessPage />} />

        <Route path="*" element={<Page404 />} />
      </Routes>
    </>
  )
}
