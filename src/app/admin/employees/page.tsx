import { eq } from "drizzle-orm";
import { masterDb, schema } from "@/lib/db/master";
import { requirePlatformOwner } from "@/lib/auth/guards";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default async function AllEmployeesPage() {
    await requirePlatformOwner();

    const employees = await masterDb
        .select({
            id: schema.labUsers.id,
            stackAuthUserId: schema.labUsers.stackAuthUserId,
            role: schema.labUsers.role,
            status: schema.labUsers.status,
            labName: schema.laboratories.name,
            labSlug: schema.laboratories.slug,
            invitedAt: schema.labUsers.invitedAt,
        })
        .from(schema.labUsers)
        .innerJoin(
            schema.laboratories,
            eq(schema.labUsers.labId, schema.laboratories.id)
        )
        .orderBy(schema.labUsers.invitedAt);

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">
                        Todos os Funcionários
                    </h2>
                    <p className="text-muted-foreground">
                        Visão geral de todos os funcionários da plataforma
                    </p>
                </div>
            </div>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>User ID</TableHead>
                            <TableHead>Laboratório</TableHead>
                            <TableHead>Papel</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Adicionado em</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {employees.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center">
                                    Nenhum funcionário cadastrado.
                                </TableCell>
                            </TableRow>
                        ) : (
                            employees.map((emp) => (
                                <TableRow key={emp.id}>
                                    <TableCell className="font-mono text-xs">
                                        {emp.stackAuthUserId.slice(0, 12)}...
                                    </TableCell>
                                    <TableCell>{emp.labName}</TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                emp.role === "lab_manager" ? "default" : "secondary"
                                            }
                                        >
                                            {emp.role === "lab_manager" ? "Gerente" : "Técnico"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant="outline"
                                            className={
                                                emp.status === "active"
                                                    ? "border-green-500 text-green-500"
                                                    : "border-yellow-500 text-yellow-500"
                                            }
                                        >
                                            {emp.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {emp.invitedAt
                                            ? new Date(emp.invitedAt).toLocaleDateString("pt-BR")
                                            : "—"}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
