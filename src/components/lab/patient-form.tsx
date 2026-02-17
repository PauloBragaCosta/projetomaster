"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createPatient, updatePatient } from "@/lib/actions/patients";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

type PatientFormProps = {
    labSlug: string;
    patient?: any;
};

export function PatientForm({ labSlug, patient }: PatientFormProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (formData: FormData) => {
        setError(null);
        startTransition(async () => {
            try {
                if (patient) {
                    await updatePatient(labSlug, patient.id, formData);
                } else {
                    await createPatient(labSlug, formData);
                }
                router.push(`/${labSlug}/patients`);
            } catch (err) {
                setError(
                    err instanceof Error ? err.message : "Erro ao salvar paciente"
                );
            }
        });
    };

    return (
        <Card>
            <CardContent className="pt-6">
                <form action={handleSubmit} className="space-y-6">
                    {error && (
                        <Alert variant="destructive">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="fullName">Nome Completo *</Label>
                        <Input
                            id="fullName"
                            name="fullName"
                            defaultValue={patient?.fullName}
                            required
                            minLength={2}
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="cpf">CPF</Label>
                            <Input
                                id="cpf"
                                name="cpf"
                                defaultValue={patient?.cpf}
                                placeholder="000.000.000-00"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="dateOfBirth">Data de Nascimento</Label>
                            <Input
                                id="dateOfBirth"
                                type="date"
                                name="dateOfBirth"
                                defaultValue={patient?.dateOfBirth}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="gender">Gênero</Label>
                            <Select name="gender" defaultValue={patient?.gender || ""}>
                                <SelectTrigger id="gender">
                                    <SelectValue placeholder="Selecione..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="M">Masculino</SelectItem>
                                    <SelectItem value="F">Feminino</SelectItem>
                                    <SelectItem value="other">Outro</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="phone">Contato (Tel/Email)</Label>
                            <Input
                                id="phone"
                                name="phone"
                                defaultValue={patient?.phone}
                                placeholder="Telefone ou Celular"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="address">Endereço</Label>
                        <Textarea
                            id="address"
                            name="address"
                            defaultValue={patient?.address}
                            rows={3}
                        />
                    </div>

                    <div className="flex justify-end space-x-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => router.back()}
                            disabled={isPending}
                        >
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={isPending}>
                            {isPending
                                ? "Salvando..."
                                : patient
                                    ? "Atualizar Paciente"
                                    : "Criar Paciente"}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
