"use client";

import { useState } from "react";
import {
    inviteEmployee,
    updateEmployeeRole,
    removeEmployee,
} from "@/lib/actions/employees";
import type { LabUser } from "@/lib/db/master/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Plus, Trash, UserCog } from "lucide-react";

interface EmployeeListProps {
    employees: LabUser[];
    labId: string;
    labSlug: string;
}

export function EmployeeList({ employees, labId, labSlug }: EmployeeListProps) {
    const [showInvite, setShowInvite] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const handleInvite = async (formData: FormData) => {
        setLoading(true);
        setError(null);
        setSuccess(null);

        try {
            formData.set("labId", labId);
            await inviteEmployee(formData);
            setSuccess("Funcionário adicionado com sucesso!");
            setShowInvite(false);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Erro ao convidar funcionário"
            );
        } finally {
            setLoading(false);
        }
    };

    const handleRoleChange = async (
        labUserId: string,
        newRole: "lab_manager" | "lab_technician"
    ) => {
        try {
            await updateEmployeeRole(labUserId, newRole);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Erro ao atualizar papel");
        }
    };

    const handleRemove = async (labUserId: string) => {
        if (!confirm("Tem certeza que deseja remover este funcionário?")) return;
        try {
            await removeEmployee(labUserId);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Erro ao remover funcionário"
            );
        }
    };

    return (
        <div className="space-y-4">
            {error && (
                <Alert variant="destructive">
                    <AlertTitle>Erro</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}
            {success && (
                <Alert className="text-green-600 border-green-600/20 bg-green-50 dark:bg-green-900/10">
                    <AlertTitle>Sucesso</AlertTitle>
                    <AlertDescription>{success}</AlertDescription>
                </Alert>
            )}

            <div className="flex justify-end">
                <Button onClick={() => setShowInvite(!showInvite)}>
                    {showInvite ? "Cancelar" : (
                        <>
                            <Plus className="mr-2 h-4 w-4" /> Adicionar Funcionário
                        </>
                    )}
                </Button>
            </div>

            {showInvite && (
                <Card>
                    <CardHeader>
                        <CardTitle>Convidar Funcionário</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form action={handleInvite} className="grid gap-4 py-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email *</Label>
                                    <Input
                                        id="email"
                                        name="email"
                                        type="email"
                                        required
                                        placeholder="funcionario@email.com"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="displayName">Nome *</Label>
                                    <Input
                                        id="displayName"
                                        name="displayName"
                                        required
                                        placeholder="Nome do Funcionário"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="role">Papel *</Label>
                                    <Select name="role" required defaultValue="lab_technician">
                                        <SelectTrigger>
                                            <SelectValue placeholder="Selecione..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="lab_technician">Técnico</SelectItem>
                                            <SelectItem value="lab_manager">Gerente</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="flex justify-end">
                                <Button type="submit" disabled={loading}>
                                    {loading ? "Adicionando..." : "Adicionar"}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>User ID</TableHead>
                            <TableHead>Papel</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Adicionado em</TableHead>
                            <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {employees.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center">
                                    Nenhum funcionário encontrado.
                                </TableCell>
                            </TableRow>
                        ) : (
                            employees.map((emp) => (
                                <TableRow key={emp.id}>
                                    <TableCell className="font-mono text-xs">
                                        {emp.stackAuthUserId.slice(0, 16)}...
                                    </TableCell>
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
                                    <TableCell>
                                        {emp.invitedAt
                                            ? new Date(emp.invitedAt).toLocaleDateString("pt-BR")
                                            : "—"}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {emp.status !== "removed" && (
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    title="Alterar papel"
                                                    onClick={() =>
                                                        handleRoleChange(
                                                            emp.id,
                                                            emp.role === "lab_manager"
                                                                ? "lab_technician"
                                                                : "lab_manager"
                                                        )
                                                    }
                                                >
                                                    <UserCog className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-destructive hover:text-destructive/90"
                                                    title="Remover"
                                                    onClick={() => handleRemove(emp.id)}
                                                >
                                                    <Trash className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        )}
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
