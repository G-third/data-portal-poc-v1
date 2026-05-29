import { createBrowserRouter, Navigate } from "react-router-dom";

import { AppShell } from "./components/layout/AppShell";
import { DashboardPage } from "./pages/DashboardPage";
import { CompaniesPage } from "./pages/CompaniesPage";
import { CompanyDetailPage } from "./pages/CompanyDetailPage";
import { SitesPage } from "./pages/SitesPage";
import { SiteDetailPage } from "./pages/SiteDetailPage";
import { ContactsPage } from "./pages/ContactsPage";
import { ContactDetailPage } from "./pages/ContactDetailPage";
import { CompliancePage } from "./pages/CompliancePage";
import { NewSubmissionPage } from "./pages/NewSubmissionPage";
import { SubmissionDetailPage } from "./pages/SubmissionDetailPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: "dashboard", element: <DashboardPage /> },
      { path: "companies", element: <CompaniesPage /> },
      { path: "companies/:id", element: <CompanyDetailPage /> },
      { path: "sites", element: <SitesPage /> },
      { path: "sites/:id", element: <SiteDetailPage /> },
      { path: "contacts", element: <ContactsPage /> },
      { path: "contacts/:id", element: <ContactDetailPage /> },
      { path: "compliance", element: <CompliancePage /> },
      {
        path: "compliance/new/:typeSlug/:scopeId",
        element: <NewSubmissionPage />,
      },
      { path: "submissions/:id", element: <SubmissionDetailPage /> },
    ],
  },
]);
