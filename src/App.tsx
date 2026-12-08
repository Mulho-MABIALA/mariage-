import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes } from "react-router";
import { useStore } from "@/lib/store";
import Home from "@/pages/Home";
import InvitationPage from "@/pages/Invitation";
import PhotosPage from "@/pages/Photos";
import Toasts from "@/components/ui/Toasts";

// Le dashboard est chargé à la demande : les invités ne téléchargent pas son code
const AdminApp = lazy(() => import("@/admin/AdminApp"));

export default function App() {
  const load = useStore((s) => s.load);
  const refreshGuest = useStore((s) => s.refreshGuest);
  useEffect(() => { load(); refreshGuest(); }, [load, refreshGuest]);

  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/invitation/:token" element={<InvitationPage />} />
        <Route path="/invitation" element={<InvitationPage />} />
        <Route path="/photos" element={<PhotosPage />} />
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<div className="grid min-h-screen place-items-center bg-night text-ivory script text-5xl">Virna</div>}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toasts />
    </>
  );
}
