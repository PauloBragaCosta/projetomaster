import { PatientForm } from "@/components/lab/patient-form";
import Link from "next/link";
import { getPatient } from "@/lib/actions/patients";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export default async function PatientDetailsPage({
    params,
}: {
    params: Promise<{ labSlug: string; patientId: string }>;
}) {
    const { labSlug, patientId } = await params;
    const patient = await getPatient(labSlug, patientId);

    if (!patient) {
        notFound();
    }

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">
                        {patient.fullName}
                    </h2>
                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <Link
                            href={`/${labSlug}/patients`}
                            className="hover:text-foreground transition-colors"
                        >
                            Pacientes
                        </Link>
                        <span>/</span>
                        <span className="text-foreground">Detalhes</span>
                    </div>
                </div>
            </div>

            <PatientForm labSlug={labSlug} patient={patient} />

            <div className="mt-8 space-y-6">
                <Separator />
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-medium">Histórico de Exames</h3>
                        <Button asChild size="sm">
                            <Link href={`/${labSlug}/exams/new?patientId=${patient.id}`}>
                                Novo Exame para {patient.fullName.split(" ")[0]}
                            </Link>
                        </Button>
                    </div>
                    <div className="rounded-md border p-8 text-center text-muted-foreground bg-muted/20">
                        <p>O histórico de exames aparecerá aqui.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
