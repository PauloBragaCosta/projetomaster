"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createExam } from "@/lib/actions/exams";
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

type Patient = {
    id: string;
    fullName: string;
    cpf: string | null;
};

type ExamFormProps = {
    labSlug: string;
    patients: Patient[];
    exam?: any;
    initialPatientId?: string;
};

export function ExamForm({
    labSlug,
    patients,
    exam,
    initialPatientId,
}: ExamFormProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (formData: FormData) => {
        setError(null);
        startTransition(async () => {
            try {
                if (exam) {
                    // Update logic not fully active here, mostly for creating
                } else {
                    await createExam(labSlug, formData);
                }
                router.push(`/${labSlug}/exams`);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Erro ao salvar exame");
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
                        <Label htmlFor="patientId">Paciente *</Label>
                        <Select
                            name="patientId"
                            defaultValue={initialPatientId || exam?.patientId || ""}
                            required
                        >
                            <SelectTrigger id="patientId">
                                <SelectValue placeholder="Selecione um paciente..." />
                            </SelectTrigger>
                            <SelectContent>
                                {patients.map((p) => (
                                    <SelectItem key={p.id} value={p.id}>
                                        {p.fullName} {p.cpf ? `(CPF: ${p.cpf})` : ""}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="examType">Tipo de Exame *</Label>
                        <Input
                            id="examType"
                            name="examType"
                            defaultValue={exam?.examType}
                            placeholder="Ex: Hemograma, Raio-X, etc."
                            required
                            minLength={2}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="notes">Observações</Label>
                        <Textarea
                            id="notes"
                            name="notes"
                            defaultValue={exam?.notes}
                            rows={3}
                            placeholder="Instruções adicionais ou observações clínicas"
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
                            {isPending ? "Criando..." : "Criar Pedido de Exame"}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
