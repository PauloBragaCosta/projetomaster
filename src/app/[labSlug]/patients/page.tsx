import Link from "next/link";
import { listPatients } from "@/lib/actions/patients";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

export default async function PatientsPage({
    params,
}: {
    params: Promise<{ labSlug: string }>;
}) {
    const { labSlug } = await params;
    const patients = await listPatients(labSlug);

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Pacientes</h2>
                    <p className="text-muted-foreground">
                        Gerencie o cadastro de pacientes do laboratório
                    </p>
                </div>
                <Button asChild>
                    <Link href={`/${labSlug}/patients/new`}>+ Novo Paciente</Link>
                </Button>
            </div>

            <div className="rounded-md border">
                {patients.length === 0 ? (
                    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-md bg-muted/40 p-8 text-center animate-in fade-in-50">
                        <h3 className="mt-4 text-lg font-semibold">Nenhum paciente cadastrado</h3>
                        <p className="mb-4 mt-2 text-sm text-muted-foreground">
                            Clique em "+ Novo Paciente" para começar.
                        </p>
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Nome</TableHead>
                                <TableHead>CPF</TableHead>
                                <TableHead>Data de Nasc.</TableHead>
                                <TableHead>Contato</TableHead>
                                <TableHead>Cadastrado em</TableHead>
                                <TableHead>Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {patients.map((patient) => (
                                <TableRow key={patient.id}>
                                    <TableCell className="font-medium">
                                        {patient.fullName}
                                    </TableCell>
                                    <TableCell>{patient.cpf || "-"}</TableCell>
                                    <TableCell>
                                        {patient.dateOfBirth
                                            ? new Date(
                                                patient.dateOfBirth + "T12:00:00"
                                            ).toLocaleDateString("pt-BR")
                                            : "-"}
                                    </TableCell>
                                    <TableCell>{patient.phone || patient.email || "-"}</TableCell>
                                    <TableCell>
                                        {new Date(patient.createdAt).toLocaleDateString("pt-BR")}
                                    </TableCell>
                                    <TableCell>
                                        <Button asChild variant="outline" size="sm">
                                            <Link href={`/${labSlug}/patients/${patient.id}`}>
                                                Ver
                                            </Link>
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
