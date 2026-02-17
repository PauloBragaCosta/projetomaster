import { listLabs } from "@/lib/actions/labs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import Link from "next/link";
import { formatDate } from "@/lib/utils"; // Assuming utils exists, otherwise I'll define it or omit it.

// Simple date formatter if utils is missing
const formatDateFallback = (date: Date) => {
    return new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
};


export default async function AdminLabsPage() {
    const labs = await listLabs();

    return (
        <div className="container mx-auto py-10 space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Laboratórios</h2>
                    <p className="text-muted-foreground">
                        Gerencie os laboratórios cadastrados na plataforma.
                    </p>
                </div>
                <Link href="/admin/labs/new">
                    <Button>Novo Laboratório</Button>
                </Link>
            </div>

            {labs.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 border border-dashed rounded-lg bg-muted/50">
                    <p className="text-lg font-medium">Nenhum laboratório encontrado</p>
                    <p className="text-sm text-muted-foreground mb-4">
                        Comece criando o primeiro laboratório da plataforma.
                    </p>
                    <Link href="/admin/labs/new">
                        <Button variant="outline">Criar Laboratório</Button>
                    </Link>
                </div>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {labs.map((lab) => (
                        <Card key={lab.id} className="flex flex-col">
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <CardTitle className="truncate">{lab.name}</CardTitle>
                                    <Badge variant={lab.status === "active" ? "default" : "secondary"}>
                                        {lab.status === "active" ? "Ativo" : "Inativo"}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="flex-1 space-y-2 text-sm">
                                <div>
                                    <span className="font-semibold">Slug:</span> {lab.slug}
                                </div>
                                {lab.createdAt && (
                                    <div>
                                        <span className="font-semibold">Criado em:</span>{" "}
                                        {formatDateFallback(new Date(lab.createdAt))}
                                    </div>
                                )}
                            </CardContent>
                            <CardFooter className="pt-4 border-t bg-muted/20">
                                <Link href={`/admin/labs/${lab.id}`} className="w-full">
                                    <Button variant="outline" className="w-full">
                                        Gerenciar
                                    </Button>
                                </Link>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
