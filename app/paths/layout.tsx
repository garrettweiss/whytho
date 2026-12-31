import { faceDisplay, faceBody } from "@/components/home/fonts";
import "./paths.css";
export const metadata = {
  title: "WhyTho? | Public questions",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`explore ${faceDisplay.variable} ${faceBody.variable}`}>
      {children}
    </div>
  );
}
