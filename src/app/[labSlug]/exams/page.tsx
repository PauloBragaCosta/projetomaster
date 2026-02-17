import Link from "next/link";
import { listExams } from "@/lib/actions/exams";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

export default async function ExamsPage({
    params,
}: {
    params: Promise<{ labSlug: string }>;
}) {
    const { labSlug } = await params;
    const exams = await listExams(labSlug);

    const getStatusBadgeVariant = (status: string) => {
        switch (status) {
            case "completed":
                return "default"; // or specific variant for success if available, else default/secondary
            case "in_progress":
                return "secondary";
            case "cancelled":
                return "destructive";
            default:
                return "outline"; // pending
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case "completed":
                return "Concluído";
            case "in_progress":
                return "Em Análise";
            case "cancelled":
                return "Cancelado";
            default:
                return "Pendente";
        }
    };

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Exames</h2>
                    <p className="text-muted-foreground">
                        Gerencie os pedidos de exames do laboratório
                    </p>
                </div>
                <Button asChild>
                    <Link href={`/${labSlug}/exams/new`}>+ Novo Exame</Link>
                </Button>
            </div>

            <div className="rounded-md border">
                {exams.length === 0 ? (
                    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-md bg-muted/40 p-8 text-center animate-in fade-in-50">
                        <h3 className="mt-4 text-lg font-semibold">Nenhum exame registrado</h3>
                        <p className="mb-4 mt-2 text-sm text-muted-foreground">
                            Clique em "+ Novo Exame" para começar.
                        </p>
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Data</TableHead>
                                <TableHead>Paciente</TableHead>
                                <TableHead>Tipo de Exame (ID)</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {exams.map(({ exam, patient }) => (
                                <TableRow key={exam.id}>
                                    <TableCell>
                                        {new Date(exam.requestedAt).toLocaleDateString("pt-BR")}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        {patient ? (
                                            <Link
                                                href={`/${labSlug}/patients/${patient.id}`}
                                                className="hover:underline"
                                            >
                                                {patient.fullName}
                                            </Link>
                                        ) : (
                                            <span className="text-muted-foreground italic">
                                                Removido
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell>{exam.examType}</TableCell>
                                    <TableCell>
                                        <Badge variant={getStatusBadgeVariant(exam.status)}>
                                            {getStatusLabel(exam.status)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Button asChild variant="outline" size="sm">
                                            <Link href={`/${labSlug}/exams/${exam.id}`}>Ver</Link>
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </div>
        </div>
    );
}
