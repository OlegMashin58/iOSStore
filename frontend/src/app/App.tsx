import { Route, Routes } from 'react-router-dom'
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
          <Route element={<AccountLayout />}>
            <Route path="/account/profile" element={<ProfilePage />} />
            <Route path="/account/apps" element={<AdminAppsPage />} />
          </Route>
        </Route>

        <Route path="/download/:token" element={<DownloadPage />} />

        <Route path="*" element={<Page404 />} />
      </Routes>
    </>
  )
}
