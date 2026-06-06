import { Outlet } from "react-router-dom";
import Navbar from "../common/Navbar";

export default function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col" style={{background:'#f5f7f5'}}>
      <Navbar />
      <div className="flex-1 flex flex-col">
        <Outlet />
      </div>
    </div>
  );
}
