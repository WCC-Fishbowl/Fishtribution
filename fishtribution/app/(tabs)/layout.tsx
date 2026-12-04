import BottomNav from '@/components/BottomNav'

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh w-full flex-col" data-fishtribution-viewport-shell>
      <main
        className="min-h-0 w-full flex-1"
        style={{ paddingBottom: "var(--tab-nav-height)" }}
      >
        {children}
      </main>
      <BottomNav />
    </div>
  )
}
