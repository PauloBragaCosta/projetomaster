import { redirect } from "next/navigation";
import Link from "next/link";
import { requireLabAccess } from "@/lib/auth/guards";
import { getLabBySlug } from "@/lib/actions/labs";
import { ROLES } from "@/lib/auth/roles";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export default async function LabLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ labSlug: string }>;
}) {
    const { labSlug } = await params;

    // This guard redirects to /forbidden if no access
    const { user, role } = await requireLabAccess(labSlug);

    const lab = await getLabBySlug(labSlug);
    if (!lab || lab.status !== "active") {
        redirect("/forbidden");
    }

    const isManager =
        role === ROLES.PLATFORM_OWNER || role === ROLES.LAB_MANAGER;

    return (
        <div className="flex min-h-screen">
            <aside className="hidden w-64 flex-col border-r bg-muted/40 md:flex">
                <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
                    <Link href={`/${labSlug}`} className="flex items-center gap-2 font-semibold">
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
                            <path d="M10 2v8L4.72 20.55a1 1 0 00.9 1.45h12.76a1 1 0 00.9-1.45L14 10V2" />
                            <line x1="8.5" y1="2" x2="15.5" y2="2" />
                            <line x1="7" y1="16" x2="17" y2="16" />
                        </svg>
                        <span className="">{lab.name}</span>
                    </Link>
                </div>

                <nav className="grid items-start px-2 text-sm font-medium lg:px-4 space-y-2 py-4">
                    <Button asChild variant="ghost" className="justify-start">
                        <Link href={`/${labSlug}`}>
                            <span className="mr-2">📊</span> Dashboard
                        </Link>
                    </Button>
                    <Button asChild variant="ghost" className="justify-start">
                        <Link href={`/${labSlug}/patients`}>
                            <span className="mr-2">🧑‍⚕️</span> Pacientes
                        </Link>
                    </Button>
                    <Button asChild variant="ghost" className="justify-start">
                        <Link href={`/${labSlug}/exams`}>
                            <span className="mr-2">🔬</span> Exames
                        </Link>
                    </Button>

                    {isManager && (
                        <>
                            <Separator className="my-2" />
                            <Button asChild variant="ghost" className="justify-start">
                                <Link href={`/${labSlug}/employees`}>
                                    <span className="mr-2">👥</span> Funcionários
                                </Link>
                            </Button>
                            <Button asChild variant="ghost" className="justify-start">
                                <Link href={`/${labSlug}/settings`}>
                                    <span className="mr-2">⚙️</span> Configurações
                                </Link>
                            </Button>
                        </>
                    )}
                </nav>

                <div className="mt-auto p-4">
                    <nav className="grid gap-2 text-sm font-medium">
                        <Button asChild variant="ghost" className="justify-start">
                            <Link href={`/${labSlug}/account`}>
                                <span className="mr-2">👤</span> Minha Conta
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
