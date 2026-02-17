import Link from "next/link";
import { notFound } from "next/navigation";
import { getLabById } from "@/lib/actions/labs";
import { masterDb, schema } from "@/lib/db/master";
import { eq, sql } from "drizzle-orm";
import { DeleteLabButton } from "@/components/admin/delete-lab-button";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Users } from "lucide-react";

export default async function LabDetailPage({
    params,
}: {
    params: Promise<{ labId: string }>;
}) {
    const { labId } = await params;
    const lab = await getLabById(labId);

    if (!lab) {
        notFound();
    }

    // Get employee count for this lab
    const [empCount] = await masterDb
        .select({ count: sql<number>`count(*)` })
        .from(schema.labUsers)
        .where(eq(schema.labUsers.labId, labId));

    // Get DB connection info
    const [dbConn] = await masterDb
        .select()
        .from(schema.dbConnections)
        .where(eq(schema.dbConnections.labId, labId))
        .limit(1);

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">{lab.name}</h2>
                    <p className="text-muted-foreground">/{lab.slug}</p>
                </div>
                <div className="flex space-x-2">
                    <Button asChild>
                        <Link href={`/${lab.slug}`}>
                            <ExternalLink className="mr-2 h-4 w-4" />
                            Abrir Laboratório
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            <Badge
                                variant={lab.status === "active" ? "default" : "secondary"}
                                className={
                                    lab.status === "active"
                                        ? "bg-green-500 hover:bg-green-600"
                                        : "bg-yellow-500 hover:bg-yellow-600"
                                }
                            >
                                {lab.status}
                            </Badge>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Funcionários</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{empCount?.count ?? 0}</div>
                    </CardContent>
                </Card>
                <Card className="col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Banco de Dados
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold flex items-center gap-2">
                            <Badge variant="outline">
                                {dbConn?.provider ?? "N/A"}
                            </Badge>
                            <span className="text-sm font-normal text-muted-foreground">
                                {dbConn?.status ?? "sem conexão"}
                            </span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <Card className="col-span-4">
                    <CardHeader>
                        <CardTitle>Informações Detalhadas</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {[
                                { label: "Email", value: lab.email },
                                { label: "Telefone", value: lab.phone },
                                { label: "CNPJ", value: lab.cnpj },
                                { label: "Endereço", value: lab.address },
                                {
                                    label: "Criado em",
                                    value: lab.createdAt
                                        ? new Date(lab.createdAt).toLocaleDateString("pt-BR")
                                        : null,
                                },
                            ].map(
                                (item) =>
                                    item.value && (
                                        <div
                                            key={item.label}
                                            className="grid grid-cols-3 items-center gap-4 border-b pb-2 last:border-0"
                                        >
                                            <span className="font-medium text-sm text-muted-foreground">
                                                {item.label}
                                            </span>
                                            <span className="col-span-2 text-sm">{item.value}</span>
                                        </div>
                                    )
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card className="col-span-3">
                    <CardHeader>
                        <CardTitle>Ações Rápidas</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <Button
                            variant="outline"
                            className="w-full justification-start"
                            asChild
                        >
                            <Link href={`/admin/labs/${labId}/employees`}>
                                <Users className="mr-2 h-4 w-4" />
                                Gerenciar Funcionários
                            </Link>
                        </Button>
                        <div className="pt-4">
                            <DeleteLabButton labId={labId} labName={lab.name} />
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
