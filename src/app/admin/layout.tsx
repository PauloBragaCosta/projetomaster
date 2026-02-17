import { redirect } from "next/navigation";
import Link from "next/link";
import { requirePlatformOwner } from "@/lib/auth/guards";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // This guard redirects to /forbidden if not platform_owner
    await requirePlatformOwner();

    return (
        <div className="flex min-h-screen">
            <aside className="hidden w-64 flex-col border-r bg-muted/40 md:flex underline-none">
                <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
                    <Link href="/admin" className="flex items-center gap-2 font-semibold hover:no-underline">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-6 w-6"
                        >
                            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                        </svg>
                        <span className="">Admin Panel</span>
                    </Link>
                </div>

                <nav className="grid items-start px-2 text-sm font-medium lg:px-4 space-y-2 py-4">
                    <Button asChild variant="ghost" className="justify-start">
                        <Link href="/admin/labs">
                            <span className="mr-2">🏢</span> Laboratórios
                        </Link>
                    </Button>
                    <Button asChild variant="ghost" className="justify-start">
                        <Link href="/admin/employees">
                            <span className="mr-2">👥</span> Funcionários
                        </Link>
                    </Button>
                </nav>

                <div className="mt-auto p-4">
                    <nav className="grid gap-2 text-sm font-medium">
                        <Button asChild variant="ghost" className="justify-start">
                            <Link href="/">
                                <span className="mr-2">🏠</span> Voltar ao Início
                            </Link>
                        </Button>
                        <Button asChild variant="destructive" className="justify-start">
                            <Link href="/handler/sign-out">
                                <span className="mr-2">🚪</span> Sair
                            </Link>
                        </Button>
                    </nav>
                </div>
            </aside>
            <main className="flex-1 overflow-y-auto bg-background">
                {children}
            </main>
        </div>
    );
}
